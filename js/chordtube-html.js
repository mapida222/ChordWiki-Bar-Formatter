import {validateChordTubeData} from './chordtube-converter.js';
const MAX_BYTES=5_000_000;
const fail=(message,status=400)=>Object.assign(new Error(message),{status});
const pitchNames='C Db D Eb E F Gb G Ab A Bb B'.split(' ');
const roleNames={vocal:'歌唱',composer:'作曲',lyricist:'作詞',arranger:'編曲'};
const sectionNames={intro:'イントロ',verse:'Aメロ','pre-chorus':'Bメロ',chorus:'サビ',interlude:'間奏',bridge:'ブリッジ',outro:'アウトロ',solo:'ソロ'};

function chartProps(html){
 if(typeof html!=='string')throw fail('HTMLテキストを指定してください。');
 if(new TextEncoder().encode(html).length>MAX_BYTES)throw fail('HTMLは5MB以下のテキストにしてください。',413);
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
