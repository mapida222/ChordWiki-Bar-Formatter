import https from 'node:https';
import dns from 'node:dns';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import {parseChordTubeHtml} from '../js/chordtube/chordtube-html.js';
export {parseChordTubeHtml};

const MAX_BYTES=5_000_000;
// Local preview only: retain URL/timestamp pairs for ten minutes, never song content.
const recentFetches=new Map();
const fail=(message,status=400)=>Object.assign(new Error(message),{status});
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
