export const TUBE_VIEW_KEY='chordWikiBarFormatter.chordtubeLayout.v1';
export const safeSourceWarnings=value=>Array.isArray(value)?value.filter(v=>typeof v==='string'):[];
export function uniqueWarningIndex(data,source,mapping,number){const indexes=data.bars.flatMap((b,i)=>String(b.number)===String(number)?[i]:[]);if(indexes.length!==1)return -1;const index=indexes[0],numbers=mapping[index];return numbers?.length&&numbers.every(n=>source.bars.filter(b=>String(b.number)===String(n)).length===1)?index:-1;}
export function normalizeTubeView(saved,legacy){
 const valid=o=>o&&typeof o==='object'&&!Array.isArray(o);
 const value=valid(saved)?saved:null,old=valid(legacy)?legacy:null;
 return {showSource:typeof value?.showSource==='boolean'?value.showSource:!value&&['side','stack'].includes(old?.layout),orientation:['side','stack'].includes(value?.orientation)?value.orientation:!value&&old?.layout==='stack'?'stack':'side',wrap:typeof value?.wrap==='boolean'?value.wrap:!value&&typeof old?.wrap==='boolean'?old.wrap:true,ratio:Number.isFinite(value?.ratio)?Math.min(.8,Math.max(.2,value.ratio)):!value&&Number.isFinite(old?.ratio)?Math.min(.8,Math.max(.2,old.ratio)):.5};
}
export function mapOutputBars(text){
 const ranges=[];let offset=0;for(const line of text.split('\n')){if(line.startsWith('|')){let start=0,bracket=false;for(let i=1;i<line.length;i++){if(line[i]==='[')bracket=true;else if(line[i]===']')bracket=false;else if(line[i]==='|'&&!bracket){if(i>start+1)ranges.push({start:offset+start,end:offset+i+1});start=i;}}}offset+=line.length+1;}return ranges;
}
