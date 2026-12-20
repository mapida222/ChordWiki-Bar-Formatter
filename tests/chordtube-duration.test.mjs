import assert from 'node:assert/strict';
import fs from 'node:fs';
import {scaleChordTubeData} from '../js/chordtube/chordtube-duration.js';
import {convertChordTube,validateChordTubeData} from '../js/chordtube/chordtube-converter.js';
import {sampleData} from '../js/chordtube/chordtube-sample.js';

const fixture = name => JSON.parse(fs.readFileSync(new URL(`fixtures/chordtube-ux/${name}.json`,import.meta.url)));
const make = (beats=4,den=4,count=4) => ({title:'音価検証',artist:'',credits:{},meta:{'テンポ':'120 BPM','拍子':`${beats}/${den}`},raw:{keys:[[0,0,'major']]},bars:Array.from({length:count},(_,i)=>({number:i+1,start:i*beats,beats,den,section:'',events:[{name:['C','G','Am','F'][i%4],left:0,right:0}]}))});
const bpm = data => Number(data.meta['テンポ'].replace(/\s*BPM/i,''));
// ChordTube starts count denominator beats; elapsed time sums quarter-note units.
const seconds = data => data.bars.reduce((sum,b)=>sum+b.beats*4/b.den,0)*60/bpm(data);
const near = (a,b,message) => assert.ok(Math.abs(a-b)<1e-9,`${message}: ${a} != ${b}`);
const attacks = data => {
 let quarter=0,last=null;const found=[];
 for(const b of data.bars){
  for(const e of b.events){const continuation=e.name.startsWith('(')&&e.name.endsWith(')');const name=continuation?e.name.slice(1,-1):e.name;
   if(!(continuation&&e.left===0&&name===last))found.push([name,(quarter+e.left/100*b.beats*4/b.den)*60/bpm(data)]);
   last=name;
  }
  quarter+=b.beats*4/b.den;
 }
 return found;
};
const preserve = (source,factor) => {
 const before=JSON.stringify(source),result=scaleChordTubeData(source,factor);
 validateChordTubeData(result.data);near(seconds(result.data),seconds(source),'nominal duration');
 const notation=convertChordTube(result.data).text.split('\n').filter(line=>line.startsWith('|')).join('').replace(/\[[^\]]*\]/g,'');
 const renderedSlots=(notation.match(/-/g)||[]).length*2+(notation.match(/=/g)||[]).length;
 assert.equal(renderedSlots,result.data.bars.reduce((sum,b)=>sum+b.beats*16/b.den,0),'renderer retains the entire transformed duration');
 const old=attacks(source),scaled=attacks(result.data);assert.equal(scaled.length,old.length,'attack count');
 for(let i=0;i<old.length;i++){assert.equal(scaled[i][0],old[i][0],'chord attack order');near(scaled[i][1],old[i][1],'absolute attack time');}
 assert.equal(JSON.stringify(source),before,'source must remain unchanged');
 assert.equal(result.sourceBars.length,result.data.bars.length);
 return result;
};

// Fixture coverage: three synthetic arrangements and the saved real 269-bar chart.
for(const name of ['simple','pop','six','complex']){
 const source=fixture(name),before=JSON.stringify(source),original=convertChordTube(source);
 for(const factor of [.5,1,2,1]){
  if(name==='complex'&&factor===.5){assert.throws(()=>scaleChordTubeData(source,factor),/小節|拍子|結合|境界/);continue;}
  const result=preserve(source,factor);
  if(factor===1){assert.equal(result.data,source);assert.deepEqual(convertChordTube(result.data),original);}
 }
 assert.equal(JSON.stringify(source),before);
}
const basic=make();
assert.ok(sampleData.bars.every((b,i)=>!i||b.start===sampleData.bars[i-1].start+sampleData.bars[i-1].beats),'built-in sample must use beat coordinates for duration scaling');
const legacySample=JSON.parse(fs.readFileSync(new URL('fixtures/chordtube-sample.json',import.meta.url)));
assert.deepEqual(convertChordTube(sampleData),convertChordTube(legacySample),'normalizing sample positions must retain equal-size output and warnings');
preserve(sampleData,.5);preserve(sampleData,2);
assert.deepEqual(scaleChordTubeData(basic,.5).sourceBars,[[1,2],[3,4]]);
assert.deepEqual(scaleChordTubeData(basic,2).sourceBars,[[1],[1],[2],[2],[3],[3],[4],[4]]);
assert.match(convertChordTube(scaleChordTubeData(basic,.5).data).text.replaceAll(' ',''),/\|\[C\]----\[G\]----\|\[Am\]----\[F\]----\|/);
assert.match(convertChordTube(scaleChordTubeData(basic,2).data).text.replaceAll(' ',''),/\|\[C\]--------\|--------\|\[G\]--------\|--------\|/);
for(const [beats,den] of [[3,4],[6,8],[5,4],[7,8]])for(const factor of [.5,2])preserve(make(beats,den),factor);
assert.match(convertChordTube(scaleChordTubeData(make(6,8),2).data).text,/\[C\]--- ---/,'compound grouping remains 3+3');

const mixed=make();mixed.bars[2].beats=mixed.bars[3].beats=3;mixed.bars[2].den=mixed.bars[3].den=8;mixed.bars[3].start=11;
preserve(mixed,.5);preserve(mixed,2);
const keyed=make();keyed.raw.keys.push([8,7,'major']);keyed.bars[2].section=keyed.bars[3].section='B';
assert.deepEqual(preserve(keyed,.5).data.raw.keys,[[0,0,'major'],[4,7,'major']]);
assert.match(convertChordTube(scaleChordTubeData(keyed,2).data).text,/\{key:G\}/);
const midkey=make();midkey.raw.keys.push([2,7,'major']);
assert.deepEqual(preserve(midkey,2).data.raw.keys,[[0,0,'major'],[4,7,'major']],'a split may expose an exact key boundary');
assert.match(convertChordTube(scaleChordTubeData(midkey,2).data).text,/\{key:G\}/);

const held=make();held.bars[1].events=[{name:'(C)',left:0,right:50},{name:'G',left:50,right:0}];held.bars[2].events=[{name:'G',left:0,right:0}];
for(const factor of [.5,2]){
 const result=preserve(held,factor);assert.equal(attacks(result.data).filter(([n])=>n==='G').length,2,'explicit same-chord attack is retained');
}
const offgrid=make();offgrid.bars[0].events.push({name:'G7',left:13.3333333333333,right:0});
for(const factor of [.5,2]){const result=preserve(offgrid,factor);assert.ok(convertChordTube(result.data).warnings.length,'rounding stays visible in existing converter');}
const duplicate=make();duplicate.bars[0].events.push({name:'C',left:0,right:0});
for(const factor of [.5,2])preserve(duplicate,factor);
const frozen=make();const freeze=object=>{for(const value of Object.values(object))if(value&&typeof value==='object')freeze(value);return Object.freeze(object);};
freeze(frozen);preserve(frozen,.5);preserve(frozen,2);
const absent=make();absent.meta={};assert.equal(scaleChordTubeData(absent,1).data,absent);assert.throws(()=>scaleChordTubeData(absent,2),/BPM|テンポ/);
for(const change of [d=>d.bars.pop(),d=>d.bars[1].section='B',d=>d.raw.keys.push([4,7,'major']),d=>{d.bars[1].beats=3;d.bars[2].start=7;d.bars[3].start=11;}]){
 const data=make();change(data);assert.throws(()=>scaleChordTubeData(data,.5),/小節|拍子|結合|境界/);assert.equal(scaleChordTubeData(data,1).data,data);
}
for(const change of [d=>d.bars[0].start=1,d=>d.bars[1].start=5,d=>d.bars[0].events[0].left=100,d=>d.meta['テンポ']='120 → 140 BPM',d=>d.raw.tempoChanges=[[0,120],[8,140]],d=>d.raw.sections=[[2,'bridge']],d=>d.raw.keys.push([1,7,'major']),d=>d.bars[0].start=Number.MAX_VALUE]){
 const data=make();change(data);const snapshot=JSON.stringify(data);assert.throws(()=>scaleChordTubeData(data,2),/BPM|テンポ|拍位置|開始|小節|境界|曲構成|転調/);assert.equal(JSON.stringify(data),snapshot);
}
const overflow=make(4,4,5001);assert.throws(()=>scaleChordTubeData(overflow,2),/10000|上限/);
const dense=make(4,4,2);for(const b of dense.bars)b.events=Array.from({length:256},(_,i)=>({name:'C',left:i/256*100,right:0}));
assert.throws(()=>scaleChordTubeData(dense,.5),/コード|256|上限/);
const real=scaleChordTubeData(fixture('complex'),2);assert.equal(real.data.bars.length,538);assert.ok(real.warnings.some(w=>/実測|タイミング/.test(w)));assert.deepEqual(Object.keys(real.data.raw),['keys']);
for(const factor of [0,3,NaN,Infinity,'2'])assert.throws(()=>scaleChordTubeData(basic,factor),/倍率|音価/);
console.log('PASS: PROJECT-022 duration scaling; identity, exact nominal time/onsets, synthetic meters, saved 269-bar chart, continuation, mapping, safe refusals and immutability');
