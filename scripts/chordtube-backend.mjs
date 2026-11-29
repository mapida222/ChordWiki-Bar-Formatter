import https from 'node:https';
import dns from 'node:dns';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import {validateChordTubeData} from '../js/chordtube-converter.js';

const MAX_BYTES=5_000_000;
// Local preview only: retain URL/timestamp pairs for ten minutes, never song content.
const recentFetches=new Map();
const fail=(message,status=400)=>Object.assign(new Error(message),{status});
const pitchNames='C Db D Eb E F Gb G Ab A Bb B'.split(' ');
const roleNames={vocal:'歌唱',composer:'作曲',lyricist:'作詞',arranger:'編曲'};
const sectionNames={intro:'イントロ',verse:'Aメロ','pre-chorus':'Bメロ',chorus:'サビ',interlude:'間奏',bridge:'ブリッジ',outro:'アウトロ',solo:'ソロ'};

export function validateSourceUrl(value){
 let url;try{url=new URL(value);}catch{throw fail('ChordTubeの曲ページURLを入力してください。');}
 if(url.protocol!=='https:'||url.hostname!=='chordtube.net'||url.port||url.username||url.password||url.search||url.hash||!/^\/videos\/[A-Za-z0-9_-]{11}\/?$/.test(url.pathname))throw fail('取得できるのは https://chordtube.net/videos/動画ID の曲ページです。');
 return url;
}
export function isPublicAddress(address){
 if(net.isIP(address)===4){
  const [a,b,c]=address.split('.').map(Number);
  return !(a===0||a===10||a===127||a>=224||(a===100&&b>=64&&b<=127)||(a===169&&b===254)||(a===172&&b>=16&&b<=31)||(a===192&&(b===168||b===0||b===2))||(a===198&&(b===18||b===19||(b===51&&c===100)))||(a===203&&b===0&&c===113));
 }
 // Global IPv6 unicast only; mapped IPv4, loopback and local/special ranges fail closed.
 return net.isIP(address)===6&&/^[23]/i.test(address)&&!/^2001:(?:0*:|db8:|10:|20:)/i.test(address)&&!/^2002:/i.test(address);
}
function publicLookup(hostname,options,callback){
 dns.lookup(hostname,{all:true,verbatim:true},(error,addresses)=>{
  if(error)return callback(error);
  if(!addresses.length||addresses.some(a=>!isPublicAddress(a.address)))return callback(fail('取得先のネットワークアドレスを許可できません。',502));
  const family=typeof options==='number'?options:options?.family;
  const allowed=family?addresses.filter(a=>a.family===family):addresses;
  if(!allowed.length)return callback(fail('取得先を解決できません。',502));
  if(options?.all)return callback(null,allowed);
  callback(null,allowed[0].address,allowed[0].family);
 });
}
export function fetchSourcePage(value){
 const url=validateSourceUrl(value);
 return new Promise((resolve,reject)=>{
  const request=https.get(url,{lookup:publicLookup,headers:{'User-Agent':'Kobatter-Local-Conversion-Preview/1.0','Accept':'text/html'},timeout:15000},response=>{
   if(response.statusCode!==200){response.resume();reject(fail(`ChordTubeからHTTP ${response.statusCode}が返されました。転送先へは追従しません。`,502));return;}
   if(!response.headers['content-type']?.toLowerCase().includes('text/html')){response.resume();reject(fail('取得先がHTMLを返しませんでした。',502));return;}
   const chunks=[];let size=0;
   response.on('data',chunk=>{size+=chunk.length;if(size>MAX_BYTES){response.destroy(fail('取得HTMLが5MBを超えています。',502));return;}chunks.push(chunk);});
   response.on('end',()=>resolve(Buffer.concat(chunks).toString('utf8')));response.on('error',reject);
  });
  const deadline=setTimeout(()=>request.destroy(fail('取得が15秒を超えたため停止しました。',504)),15000);
  request.on('close',()=>clearTimeout(deadline));
  request.on('timeout',()=>request.destroy(fail('ChordTubeの応答が時間内に返りませんでした。',504)));request.on('error',reject);
 });
}
function chartProps(html){
 if(typeof html!=='string')throw fail('HTMLテキストを指定してください。');
 if(Buffer.byteLength(html)>MAX_BYTES)throw fail('HTMLは5MB以下のテキストにしてください。',413);
 const chunks=[];
 for(const match of html.matchAll(/self\.__next_f\.push\(\s*(\[1,\s*"(?:\\.|[^"\\])*"\])\s*\)/g)){
  try{chunks.push(JSON.parse(match[1])[1]);}catch{}
 }
 for(const line of chunks.join('').split('\n')){
  const colon=line.indexOf(':');if(colon<0)continue;
  let value;try{value=JSON.parse(line.slice(colon+1));}catch{continue;}
  const stack=[{value,depth:0}];
  while(stack.length){const item=stack.pop(),node=item.value;if(!node||typeof node!=='object')continue;if(item.depth>100)throw fail('HTML内のデータ構造が深すぎます。');
   if(node.chart&&node.information&&typeof node.youtubeId==='string')return node;
   for(const child of Object.values(node))if(child&&typeof child==='object')stack.push({value:child,depth:item.depth+1});
  }
 }
 throw fail('ChordTubeの解析データが見つかりません。曲ページのHTMLを保存して読み込んでください。');
}
export function parseChordTubeHtml(html){
 const props=chartProps(html),chart=props.chart,info=props.information;
 if(![chart.bars,chart.chords,chart.keys,chart.sections].every(Array.isArray)||chart.bars.length>10000||chart.chords.length>100000)throw fail('小節・コードの解析データが不正です。');
 if(!chart.sections.every(s=>Array.isArray(s)&&Number.isFinite(s[0])&&typeof s[1]==='string'))throw fail('曲構成データが不正です。');
 const chords=chart.chords.map((entry,index)=>{
  if(!Array.isArray(entry)||!Number.isInteger(entry[0])||entry[0]<0||!Number.isFinite(entry[1])||entry[1]<0||entry[1]>=1)throw fail('コードの拍位置が不正です。');
  const [beat,fraction,root,quality,bass]=entry;
  const note=(value,spelling)=>{if(!Number.isInteger(value)||value<0||value>11)throw fail('コードの音名が不正です。');return typeof spelling==='string'&&/^[A-G](?:#|b){0,2}$/.test(spelling)?spelling:pitchNames[value];};
  const spelling=props.spellings?.[index];
  const name=root===null?'N.C.':note(root,spelling?.root)+String(quality??'')+(bass===null||bass===undefined?'':'/'+note(bass,spelling?.bass));
  return {position:beat+fraction,name};
 });
 if(chords.some((e,i)=>i&&e.position<chords[i-1].position))throw fail('コードの拍位置が順番通りではありません。');
 const sections=[...chart.sections].sort((a,b)=>a[0]-b[0]);let sectionIndex=-1,chordIndex=0,previous=null;
 const bars=chart.bars.map((entry,index)=>{
  if(!Array.isArray(entry)||!Number.isFinite(entry[0])||!Number.isInteger(entry[1])||entry[1]<1||entry[1]>32||![1,2,4,8,16].includes(entry[2]))throw fail('小節データが不正です。');
  const [start,beats,den]=entry,end=start+beats;
  if(start<0||(index&&start<chart.bars[index-1][0]+chart.bars[index-1][1]))throw fail('小節が重なっているか順序が不正です。');
  while(sectionIndex+1<sections.length&&sections[sectionIndex+1][0]<=start)sectionIndex++;
  while(chordIndex<chords.length&&chords[chordIndex].position<start)previous=chords[chordIndex++];
  const events=[];
  if(previous&&(chordIndex===chords.length||chords[chordIndex].position>start))events.push({name:'('+previous.name+')',left:0});
  while(chordIndex<chords.length&&chords[chordIndex].position<end){const chord=chords[chordIndex++];events.push({name:chord.name,left:(chord.position-start)/beats*100});previous=chord;}
  return {number:index+1,start,beats,den,section:sectionIndex>=0?(sectionNames[sections[sectionIndex][1]]||sections[sectionIndex][1]):'',events:events.map((event,i)=>({...event,right:Math.max(0,100-(events[i+1]?.left??100))}))};
 });
 const credits={};for(const credit of Array.isArray(info.credits)?info.credits:[]){if(typeof credit.role!=='string'||typeof credit.name!=='string')continue;const role=roleNames[credit.role]||credit.role;Object.defineProperty(credits,role,{value:[credits[role],credit.name].filter(Boolean).join('、'),enumerable:true,configurable:true});}
 const sourceWarnings=[],starts=new Set(bars.map(b=>b.start));
 let rangeIndex=0;
 for(const chord of chords){while(rangeIndex<bars.length&&chord.position>=bars[rangeIndex].start+bars[rangeIndex].beats)rangeIndex++;
  if(rangeIndex===bars.length||chord.position<bars[rangeIndex].start)sourceWarnings.push(`小節範囲外のコード ${chord.name}（拍位置 ${chord.position}）は出力できません。元データを確認してください。`);
 }
 for(const [changes,label] of [[chart.keys,'転調'],[chart.sections,'曲構成']])for(const change of changes){
  const position=change[0];if(starts.has(position))continue;
  let low=0,high=bars.length-1;while(low<=high){const mid=(low+high)>>1;if(bars[mid].start<=position)low=mid+1;else high=mid-1;}
  const bar=bars[high];if(bar&&position<bar.start+bar.beats)sourceWarnings.push(`${bar.number}小節 ${Number((position-bar.start+1).toFixed(3))}拍目の${label}：小節途中の変更は出力に正確に反映できません。元データと確認してください。`);
 }
 return {...validateChordTubeData({title:info.title,artist:info.artist||'',credits,meta:{'テンポ':info.bpm?String(info.bpm)+' BPM':'','拍子':info.meter||''},raw:chart,bars}),sourceWarnings};
}
const japanDay=now=>new Date(now+9*60*60*1000).toISOString().slice(0,10);
export function createQuota({clock=Date.now,load=()=>undefined,save=()=>{},limit=10,interval=10}={}){
 const validate=value=>{if(!value||typeof value!=='object'||Array.isArray(value)||!/^\d{4}-\d{2}-\d{2}$/.test(value.date)||!Number.isSafeInteger(value.used)||value.used<0||!Number.isFinite(value.lastFetchAt)||value.lastFetchAt<0)throw fail('利用回数の記録が不正です。',503);return value;};
 const loaded=load();let state=loaded===undefined?{date:japanDay(clock()),used:0,lastFetchAt:0}:validate(loaded);
 const current=()=>{
  const latest=load();if(latest!==undefined)state=validate(latest);
  return state.date===japanDay(clock())?state:{...state,date:japanDay(clock()),used:0};
 };
 return {get(){const value=current();return {scope:'local-preview',used:value.used,limit,remaining:Math.max(0,limit-value.used),interval};},reserve(){
  const value=current(),now=clock();if(value.used>=limit)throw fail('この検証サーバーの本日のURL取得上限です。日本時間0時にリセットします。',429);
  if(value.lastFetchAt&&now-value.lastFetchAt<interval*1000)throw fail(`取得間隔を空けてください。あと${Math.ceil((interval*1000-now+value.lastFetchAt)/1000)}秒です。`,429);
  const next={date:japanDay(now),used:value.used+1,lastFetchAt:now};try{save(next);}catch{throw fail('利用回数を記録できないため、取得を停止しました。',503);}state=next;
 }};
}
async function readJson(request,maxBytes=MAX_BYTES){
 if(!request.headers['content-type']?.toLowerCase().startsWith('application/json'))throw fail('JSON形式のリクエストが必要です。',415);
 const chunks=[];let bytes=0;for await(const chunk of request){bytes+=chunk.length;if(bytes>maxBytes)throw fail('リクエストが大きすぎます。HTMLは5MB以下にしてください。',413);chunks.push(chunk);}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw fail('リクエストJSONが不正です。');}
}
export function createChordTubeMiddleware({root,fetchPage=fetchSourcePage}){
 const ledger=path.join(root,'.chordtube-quota.json');let quota;
 const getQuota=()=>quota??=createQuota({load:()=>{try{return JSON.parse(fs.readFileSync(ledger,'utf8'));}catch(e){if(e.code==='ENOENT')return undefined;throw fail('利用回数の記録を読めません。',503);}},save:state=>{const temp=ledger+'.tmp';fs.writeFileSync(temp,JSON.stringify(state));fs.renameSync(temp,ledger);}});
 return async(request,response,next)=>{
  const pathname=request.url?.split('?')[0];if(!pathname?.startsWith('/chordtube-api/'))return next();
  const send=(status,value)=>{response.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});response.end(JSON.stringify(value));};
  try{
   if(!/^(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(request.headers.host||''))throw fail('ローカル接続だけを許可します。',403);
   if(request.headers.origin&&request.headers.origin!=='http://'+request.headers.host)throw fail('別のサイトからのAPI呼び出しは許可しません。',403);
   if(pathname==='/chordtube-api/status'&&request.method==='GET')return send(200,{scope:'local-preview',parse:true});
   if(pathname==='/chordtube-api/quota'&&request.method==='GET')return send(200,getQuota().get());
   if(request.method!=='POST'||!request.headers.origin)throw fail('同一サイトからのPOSTが必要です。',405);
   const body=await readJson(request,pathname==='/chordtube-api/parse'?MAX_BYTES*6+1024:4096);if(!body||typeof body!=='object')throw fail('入力が不正です。');
   if(pathname==='/chordtube-api/parse')return send(200,parseChordTubeHtml(body.html));
   if(pathname==='/chordtube-api/fetch'){
    const url=validateSourceUrl(body.url);let lock;
    try{lock=fs.openSync(ledger+'.lock','wx');}catch{throw fail('別の取得処理が利用回数を更新中か、記録先に書き込めません。少し待って再試行してください。',503);}
    try{
     const recent=recentFetches.get(ledger)||new Map();recentFetches.set(ledger,recent);
     const now=Date.now(),canonical=url.origin+url.pathname.replace(/\/$/,'');
     for(const [key,time] of recent)if(now-time>=600000)recent.delete(key);
     if(recent.has(canonical))throw fail('同じ曲のURL取得は10分間隔です。取得済みの結果を利用してください。',429);
     getQuota().reserve();recent.set(canonical,now);
    }finally{fs.closeSync(lock);fs.unlinkSync(ledger+'.lock');}
    const html=await fetchPage(url.href);const result=parseChordTubeHtml(html);return send(200,result);
   }
   throw fail('APIがありません。',404);
  }catch(error){send(error.status||502,{error:error.status?error.message:'取得・解析に失敗しました。'+error.message});}
 };
}
export function chordTubeLocalApi(){return {name:'chordtube-local-api',configureServer(server){server.middlewares.use(createChordTubeMiddleware({root:server.config.root}));},configurePreviewServer(server){server.middlewares.use(createChordTubeMiddleware({root:server.config.root}));}};}
