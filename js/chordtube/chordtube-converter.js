export function convertChordTube(d,opt={}){
 const step=opt.precision===8?2:1, per=opt.per||4, names='C Db D Eb E F Gb G Ab A Bb B'.split(' '), warnings=[], warningDetails=[], lines=[], rows=[], keys=new Map(d.raw.keys.map(([n,k,m])=>[n,names[k]+(m==='minor'?'m':'')]));
 const firstStart=d.bars[0]?.start,initialKey=[...keys].filter(([position])=>position<=firstStart).sort((a,b)=>b[0]-a[0])[0];
 if(initialKey)keys.set(firstStart,initialKey[1]);
 const safe=s=>String(s||'').replace(/[{}\r\n]/g,' '), credit=Object.entries(d.credits||{}).map(([k,v])=>k+'：'+v).join('　');
 lines.push('{t:'+safe(d.title)+'}');if(d.artist||credit)lines.push('{st:'+safe([d.artist?'アーティスト：'+d.artist:'',credit].filter(Boolean).join('　'))+'}');
 lines.push('{c:'+safe([d.meta['テンポ']?'BPM='+d.meta['テンポ'].replace(/\s*BPM/i,''):'',d.meta['拍子']?d.meta['拍子']+'拍子':'','-：8分音符　=：16分音符'].filter(Boolean).join('　'))+'}');
 let meter='',sec='',last=null;const flush=()=>{if(rows.length){lines.push('|'+rows.join('|')+'|');rows.length=0;}};
 for(const b of d.bars){const m=b.beats+'/'+b.den;const changed=b.section!==sec; if(changed||meter!==m||keys.has(b.start)){flush();if(changed&&b.section&&opt.sections!==false)lines.push('{c:'+safe(b.section)+'}');if(keys.has(b.start)&&opt.keys!==false)lines.push('{key:'+keys.get(b.start)+'}');if(meter!==m&&(meter||!d.meta['拍子']))lines.push('{c:'+m+'拍子}');}sec=b.section;meter=m;
 const total=b.beats*16/b.den,group=b.beats===6&&b.den===8?6:8; if(!Number.isInteger(total))throw Error('未対応の拍子: '+m);let pos=0,txt='';const rhythm=(a,z)=>{let s='';while(a<z){if(a>0&&a%group===0&&!s.endsWith(' '))s+=' ';const n=(a%2===0&&z-a>=2)?2:1;s+=n===2?'-':'=';a+=n;}return s;};
 let previous=-1;
 for(const e of b.events){
  const exact=e.left*total/100;let n=Math.min(total,Math.round(exact/step)*step);
  const rounded=Math.abs(n-exact)>.02,boundary=n===total,collision=n===previous;
  if(rounded)warnings.push(`${b.number}小節 ${e.name}: ${exact.toFixed(3)} → ${n} (16分単位)`);
  if(boundary||collision)warnings.push(`${b.number}小節 ${e.name}: 丸めによる境界・同位置。要確認`);
  if(boundary)n=Math.max(pos,total-step);n=Math.max(n,pos);
  if(rounded)warningDetails.push({type:'rounding',severity:'normal',bar:b.number,code:e.name,before:exact,after:n});
  if(boundary||collision)warningDetails.push({type:boundary?'boundary':'collision',severity:'important',bar:b.number,code:e.name,before:exact,after:n});
  txt+=rhythm(pos,n);const continuation=e.name.startsWith('(')&&e.name.endsWith(')');const name=continuation?e.name.slice(1,-1):e.name;if(!(opt.omit&&n===0&&name===last))txt+='['+name+']';last=name;pos=n;previous=n;
 }
 txt+=rhythm(pos,total);rows.push(txt.trim());if(rows.length===per)flush();
 }
 flush();return {text:lines.join('\n')+'\n',warnings,warningDetails};
}

export function parseChordTubeJson(text){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>5_000_000)throw Error('JSONは5MB以下にしてください。');
 let data;try{data=JSON.parse(text);}catch{throw Error('JSONを読み取れません。変換用JSONの全体を貼り付けてください。');}
 return validateChordTubeData(data);
}

// Validate the untrusted API boundary before converting or drawing any data.
export function validateChordTubeData(d) {
 const fail = message => { throw new Error(message); };
 if (!d || typeof d !== 'object' || !Array.isArray(d.bars) || !d.bars.length || d.bars.length>10000) fail('小節データがありません、または上限（10000小節）を超えています。');
 const text=(s,max=2000)=>typeof s==='string'&&s.length<=max;
 if(!text(d.title)||!text(d.artist??'')||!d.meta||typeof d.meta!=='object'||Array.isArray(d.meta)||!d.credits||typeof d.credits!=='object'||Array.isArray(d.credits)) fail('楽曲情報が不正です。');
 for(const obj of [d.meta,d.credits]) if(Object.keys(obj).length>40||!Object.entries(obj).every(([k,v])=>text(k,100)&&text(v))) fail('楽曲情報が不正です。');
 if(!Array.isArray(d.raw?.keys)||d.raw.keys.length>10000||!d.raw.keys.every(k=>Array.isArray(k)&&k.length===3&&Number.isFinite(k[0])&&Number.isInteger(k[1])&&k[1]>=0&&k[1]<12&&['major','minor'].includes(k[2]))) fail('転調データが不正です。');
 for(const b of d.bars){
  if(!b||!text(String(b.number),40)||!Number.isFinite(b.start)||!Number.isInteger(b.beats)||b.beats<1||b.beats>32||![1,2,4,8,16].includes(b.den)||!text(b.section??'',200)||!Array.isArray(b.events)||b.events.length>256) fail('小節・拍子データが不正です。');
  let last=-1;
  for(const e of b.events){
   if(!e||!text(e.name,100)||!e.name||/[\[\]{}\r\n<>]/.test(e.name)) fail('コード名に不正な文字があります。');
   if(!Number.isFinite(e.left)||!Number.isFinite(e.right)||e.left<0||e.right<0||e.left>100||e.right>100||e.left+e.right>100.001||e.left<last) fail('コードの拍位置が不正です。');
   last=e.left;
  }
 }
 return d;
}
