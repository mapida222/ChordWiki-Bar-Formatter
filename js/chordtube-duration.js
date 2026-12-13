import {validateChordTubeData} from './chordtube-converter.js';

// PROJECT-022: preprocess a view of the original chart; never feed a previous
// scaled view back into this function. Starts count denominator beats (6 in 6/8).
// At a fixed BPM, seconds = sum(beats * 4 / den) * 60 / BPM. Scaling both
// musical lengths and BPM by the same factor preserves nominal playback time.
export function scaleChordTubeData(source,factor) {
 if(![.5,1,2].includes(factor))throw Error('音価の倍率は1/2・等倍・2倍から選んでください。');
 validateChordTubeData(source);
 if(factor===1)return {data:source,sourceBars:source.bars.map(b=>[b.number]),warnings:[]};
 const fail = message => {throw Error(`音価を変更できません：${message} 等倍で使用するか、元データを確認してください。`);};
 const tempo=/^\s*(\d+(?:\.\d+)?)\s*(?:BPM)?\s*$/i.exec(source.meta['テンポ']||'');
 const bpm=tempo?Number(tempo[1]):NaN,scaledBpm=bpm*factor;
 if(!Number.isFinite(bpm)||bpm<=0||!Number.isFinite(scaledBpm)||scaledBpm<=0)fail('一定の正のBPMが必要です。テンポ不明・テンポ変更には対応していません。');
 // Measured raw.beats is a source timing curve, not a tempo map consumed by
 // convertChordTube. Explicit tempo maps cannot be represented by that renderer.
 for(const object of [source,source.raw,source.meta,...source.bars]){
  for(const key of ['tempos','tempo','bpm','tempoChanges','bpmChanges','テンポ変更']){
   const value=object[key];
   if(value!==undefined&&value!==null&&value!==''&&!(Array.isArray(value)&&value.length===0))fail('テンポ変更データを持つ曲には対応していません。');
  }
 }
 if(source.bars[0].start!==0)fail('開始拍位置が0ではありません。弱起・先頭の空白の長さを推測できません。');
 for(let i=0;i<source.bars.length;i++){
  const b=source.bars[i];
  if(b.start<0||Math.abs(b.start)>Number.MAX_SAFE_INTEGER/4||!Number.isFinite((b.start+b.beats)*factor))fail('小節の開始拍位置が大きすぎます。');
  if(i&&b.start!==source.bars[i-1].start+source.bars[i-1].beats)fail(`${b.number}小節の前に空白・重複があります。小節の連続性を確認してください。`);
  if(b.events.some(e=>e.left===100))fail(`${b.number}小節の末端（100%）にコードがあります。小節境界の所属を確認してください。`);
 }
 const sourceStarts=new Set(source.bars.map(b=>b.start)),end=source.bars.at(-1).start+source.bars.at(-1).beats;
 for(const change of source.raw.sections||[]){
  if(!Array.isArray(change)||!Number.isFinite(change[0]))fail('曲構成の拍位置が不正です。');
  if(change[0]>0&&change[0]<end&&!sourceStarts.has(change[0]))fail('小節途中の曲構成変更があります。曲構成を小節境界に合わせてください。');
 }
 if(factor===2&&source.bars.length*2>10000)fail('分割後の小節数が上限（10000小節）を超えます。');
 const bars=[],sourceBars=[];
 if(factor===.5){
  for(let i=0;i<source.bars.length;i+=2){
   const a=source.bars[i],b=source.bars[i+1];
   if(!b)fail(`${a.number}小節が奇数個目の最終小節になり、半分の音価では結合できません。`);
   if(a.beats!==b.beats||a.den!==b.den)fail(`${a.number}・${b.number}小節の拍子が異なり、結合できません。`);
   if((a.section||'')!==(b.section||'')||source.raw.keys.some(k=>k[0]===b.start))fail(`${b.number}小節の曲構成・転調境界を小節途中に移動できません。`);
   bars.push({number:bars.length+1,start:a.start*factor,beats:a.beats,den:a.den,section:a.section||'',events:[]});
   sourceBars.push([a.number,b.number]);
  }
 }else{
  for(const b of source.bars)for(let part=0;part<2;part++){
   bars.push({number:bars.length+1,start:b.start*factor+part*b.beats,beats:b.beats,den:b.den,section:b.section||'',events:[]});sourceBars.push([b.number]);
  }
 }
 const keys=source.raw.keys.map(([position,key,mode])=>[position*factor,key,mode]);
 const starts=new Set(bars.map(b=>b.start));
 for(const [position] of keys){
  if(!Number.isFinite(position))fail('転調の拍位置が大きすぎます。');
  if(position>0&&position<end*factor&&!starts.has(position))fail('転調が変更後の小節途中になります。転調境界を保てる倍率を選んでください。');
 }
 // Only parser-generated held-chord markers at a source bar start can be
 // suppressed. A repeated explicit chord is a new attack and must survive.
 let last=null;
 for(let i=0;i<source.bars.length;i++)for(const e of source.bars[i].events){
  const continuation=e.name.startsWith('(')&&e.name.endsWith(')'),name=continuation?e.name.slice(1,-1):e.name;
  const held=continuation&&e.left===0&&name===last;last=name;if(held)continue;
  const index=factor===.5?Math.floor(i/2):i*2+(e.left>=50?1:0);
  const left=factor===.5?(i%2*100+e.left)/2:e.left*2-(e.left>=50?100:0);
  bars[index].events.push({name:e.name,left,right:0});
 }
 for(const b of bars){
  if(b.events.length>256)fail(`${b.number}小節のコード数が上限（256件）を超えます。`);
  for(let i=0;i<b.events.length;i++)b.events[i].right=Math.max(0,100-(b.events[i+1]?.left??100));
 }
 const warnings=[];
 if(Array.isArray(source.raw.beats)&&source.raw.beats.length)warnings.push('元データの実測拍タイミングは譜面に含まれません。表示BPMを基準に音価を変更しています。実測のテンポ揺れは元データで確認してください。');
 // Keep raw timing evidence on source only: copying unscaled raw.bars/chords
 // into this derived view would falsely describe the transformed coordinates.
 const data={...source,meta:{...source.meta,'テンポ':`${scaledBpm} BPM`,'拍子':`${bars[0].beats}/${bars[0].den}`},raw:{keys},bars};
 validateChordTubeData(data);
 return {data,sourceBars,warnings};
}
