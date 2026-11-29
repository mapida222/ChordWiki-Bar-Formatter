import {selectConversionFile} from './conversion-file-selection.js';
import { LAYOUT_KEY, normalizeLayout } from './conversion-layout-state.js';
import {convertChordTube,validateChordTubeData,parseChordTubeJson} from './chordtube-converter.js';
import {sampleData} from './chordtube-sample.js';
import {apiBase,requestChordTube,validateChordTubeUrl} from './chordtube-api.js';
import {bindOutputHighlight} from './conversion-syntax.js';

const $=id=>document.getElementById(id);
const xmlPanel=$('panel-musicxml'),tubePanel=$('panel-chordtube');
const panels=[xmlPanel,tubePanel];
const renderTubeHighlight=bindOutputHighlight($('tube-output'),$('tube-highlight'));
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}};
let layout=normalizeLayout(read(LAYOUT_KEY,{layout:'output',wrap:true}));
const grids=[...xmlPanel.querySelectorAll('.comparison-grid')];
function applyLayout(){
 for(const grid of grids){grid.dataset.layout=layout.layout;grid.style.setProperty('--comparison-left',`${layout.ratio*100}fr`);grid.style.setProperty('--comparison-right',`${(1-layout.ratio)*100}fr`);grid.classList.toggle('is-wrap',layout.wrap);grid.querySelector('.comparison-divider').setAttribute('aria-valuenow',String(Math.round(layout.ratio*100)));}
 xmlPanel.querySelectorAll('[data-layout-select]').forEach(n=>n.value=layout.layout);
 xmlPanel.querySelectorAll('[data-wrap]').forEach(n=>n.checked=layout.wrap);
 $('output-preview').wrap=layout.wrap?'soft':'off';
 renderTubeHighlight();
}
const persistLayout=()=>write(LAYOUT_KEY,layout);
xmlPanel.querySelectorAll('[data-layout-select]').forEach(n=>n.addEventListener('change',()=>{layout.layout=n.value;applyLayout();persistLayout();}));
xmlPanel.querySelectorAll('[data-wrap]').forEach(n=>n.addEventListener('change',()=>{layout.wrap=n.checked;applyLayout();persistLayout();}));
for(const grid of grids){
 const headings=[...grid.querySelectorAll(':scope > .converter-card > header')];
 function alignHeadings(){
  if(!grid.getBoundingClientRect().width)return;
  headings.forEach(n=>n.style.minHeight='48px');
  const height=Math.max(48,...headings.map(n=>n.getBoundingClientRect().height));
  headings.forEach(n=>n.style.minHeight=height+'px');
 }
 if(typeof ResizeObserver!=='undefined'){
  const observer=new ResizeObserver(alignHeadings);observer.observe(grid);headings.forEach(n=>observer.observe(n));
 }
 const divider=grid.querySelector('.comparison-divider');let dragging=false;
 divider.addEventListener('pointerdown',e=>{if(e.button!==0||layout.layout!=='side')return;e.preventDefault();dragging=true;divider.classList.add('is-dragging');divider.setPointerCapture(e.pointerId);});
 divider.addEventListener('pointermove',e=>{if(!dragging)return;const box=grid.getBoundingClientRect();layout.ratio=Math.min(.8,Math.max(.2,(e.clientX-box.left)/box.width));applyLayout();});
 const finish=()=>{if(!dragging)return;dragging=false;divider.classList.remove('is-dragging');persistLayout();};
 divider.addEventListener('pointerup',finish);divider.addEventListener('pointercancel',finish);divider.addEventListener('lostpointercapture',finish);
 divider.addEventListener('dblclick',()=>{layout.ratio=.5;applyLayout();persistLayout();});
 divider.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;e.preventDefault();layout.ratio=e.key==='Home'?.5:Math.min(.8,Math.max(.2,layout.ratio+(e.key==='ArrowRight'?.02:-.02)));applyLayout();persistLayout();});
}
applyLayout();

function selectTab(name,{focus=false}={}){

 for(const id of ['musicxml','chordtube']){const active=id===name;const tab=$('tab-'+id);tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;$('panel-'+id).hidden=!active;if(active&&focus)tab.focus();}
 const url=new URL(location.href);url.searchParams.set('tab',name);history.replaceState(null,'',url);
}
for(const name of ['musicxml','chordtube'])$('tab-'+name).addEventListener('click',()=>selectTab(name));
document.querySelector('.conversion-tabs').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();selectTab(e.key==='Home'?'chordtube':e.key==='End'?'musicxml':$('tab-musicxml').getAttribute('aria-selected')==='true'?'chordtube':'musicxml',{focus:true});});
selectTab(new URL(location.href).searchParams.get('tab')==='chordtube'?'chordtube':'musicxml');
function updateThemeLabel(){$('conversion-theme').textContent=document.documentElement.dataset.theme==='dark'?'ライトモード':'ダークモード';}
$('conversion-theme').addEventListener('click',()=>{const theme=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=theme;try{localStorage.setItem('chordWikiBarFormatter.theme.v1',theme);}catch{}updateThemeLabel();});
updateThemeLabel();
window.addEventListener('storage',e=>{if(e.key==='chordWikiBarFormatter.theme.v1'){document.documentElement.dataset.theme=e.newValue==='dark'?'dark':'light';updateThemeLabel();}});
function showResult(panel,visible){panel.classList.toggle('has-result',visible);panel.querySelectorAll('[data-result-only]').forEach(n=>n.hidden=!visible);}
function node(tag,className,text){const n=document.createElement(tag);n.className=className;if(text!==undefined)n.textContent=text;return n;}
function drawBars(target,bars){
 const fragment=document.createDocumentFragment();let section=null;
 for(const b of bars){if(section!==b.section){section=b.section;if(section)fragment.append(node('div','source-section',section));}
  const bar=node('div','source-bar');bar.append(node('div','source-bar-head',`${b.number}小節　${b.beats}/${b.den}`));const track=node('div','source-track');track.style.setProperty('--beat',100/b.beats+'%');
  for(const event of b.events){const chord=node('button','source-event',event.name);chord.type='button';chord.style.left=event.left+'%';chord.style.width=Math.max(0,100-event.left-event.right)+'%';const description=`${b.number}小節 · ${(1+event.left*b.beats/100).toFixed(3)}拍目：${event.name}`;chord.title=description;chord.setAttribute('aria-label',description+'（全文を確認）');chord.addEventListener('click',()=>{$('tube-chord-detail').textContent=description;});track.append(chord);}bar.append(track);fragment.append(bar);
 }target.replaceChildren(fragment);
}
function download(name,text,type='text/plain'){const url=URL.createObjectURL(new Blob([text],{type:type+';charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function saveName(title){return (title||'chordwiki').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').slice(0,100);}

// Keep the existing MusicXML controller and converter as owners of their state.
const xmlSettings=$('musicxml-settings').querySelector('.settings-row');
for(const n of [document.querySelector('.musicxml-transpose-control'),$('abbreviation-controls'),document.querySelector('.output-color-setting')])xmlSettings.append(n);
const xmlSave=node('button','help-open-button','TXT保存');xmlSave.type='button';xmlSave.id='musicxml-save';xmlSave.addEventListener('click',()=>download('musicxml-chordwiki.txt',$('output-preview').value));document.querySelector('.result-utility-tools').append(xmlSave);
document.addEventListener('musicxml-result',e=>{
 const result=e.detail?.result;showResult(xmlPanel,Boolean(result));
 $('musicxml-source').textContent=result?(e.detail.sourceText||'以前の保存結果にはMusicXML原文がありません。元ファイルを読み込むと比較できます。'):'';
});
new MutationObserver(()=>xmlPanel.classList.toggle('has-status',$('result-status').textContent!=='待機中')).observe($('result-status'),{childList:true,subtree:true});
await import('./musicxml-converter-page.js');

let tubeData=null,tubeGenerated='',tubeBusy=false,tubeRevision=0,apiConnected=false,quotaAvailable=false,checkingConnection=false;
let tubeUi=null,transformTubeData=data=>({data,sourceBars:data.bars.map(b=>[b.number]),warnings:[]});
const TUBE_SETTINGS_KEY='chordWikiBarFormatter.chordtubeSettings.v1';
const TUBE_URL_KEY='chordWikiBarFormatter.chordtubeUrl.v1';
const optionIds=['precision','per','omit','sections','keys'];
const savedSettings=read(TUBE_SETTINGS_KEY,{});
for(const name of optionIds){const input=$('tube-'+name);const value=savedSettings?.[name];if(input.type==='checkbox'){if(typeof value==='boolean')input.checked=value;}else if((typeof value==='string'||typeof value==='number')&&[...input.options].some(o=>o.value===String(value)))input.value=String(value);}
$('tube-url').value=typeof read(TUBE_URL_KEY,'')==='string'?read(TUBE_URL_KEY,''):'';
$('tube-url').addEventListener('input',()=>write(TUBE_URL_KEY,$('tube-url').value));
function tubeOptions(){return {precision:+$('tube-precision').value,per:+$('tube-per').value,omit:$('tube-omit').checked,sections:$('tube-sections').checked,keys:$('tube-keys').checked};}
function tubeStatus(message,error=false){$('tube-status').textContent=message;$('tube-status').classList.toggle('is-error',error);}
function renderTubeWarnings(result){
 const normal=result.warningDetails.filter(w=>w.severity==='normal'),important=result.warningDetails.filter(w=>w.severity==='important');
 const source=Array.isArray(tubeData.sourceWarnings)?tubeData.sourceWarnings.filter(w=>typeof w==='string'):[];
 $('tube-warning-summary').textContent=`拍位置の丸め警告：${normal.length}件${normal.length?'　詳細を見る':''}`;
 $('tube-warning-rows').replaceChildren(...normal.map(w=>{const row=node('tr','');for(const value of [w.bar,w.code,`${w.before.toFixed(3)} → ${w.after}`])row.append(node('td','',value));return row;}));
 const messages=important.map(w=>`${w.bar}小節 ${w.code}：${w.type==='boundary'?'小節境界へ丸められた位置を小節内に調整':'複数コードが同じ位置に重なる可能性'}（${w.before.toFixed(3)} → ${w.after}、16分音符単位）。元データと確認してください。`).concat(source);
 $('tube-important-warnings').hidden=!messages.length;
 const list=node('ul','');for(const message of messages)list.append(node('li','',message));
 $('tube-important-warnings').replaceChildren(node('strong','',`確認が必要な警告：${messages.length}件`),list);
}
function renderTubeMeta(){
 $('tube-title').textContent=tubeData.title||'曲名：未取得';
 const initial=[...tubeData.raw.keys].filter(k=>k[0]<=tubeData.bars[0].start).sort((a,b)=>b[0]-a[0])[0];
 const key=initial?'C Db D Eb E F Gb G Ab A Bb B'.split(' ')[initial[1]]+(initial[2]==='minor'?'m':''):'未取得';
 $('tube-facts').replaceChildren(...[tubeData.artist||'アーティスト：未取得',tubeData.meta['テンポ']||'BPM：未取得',tubeData.meta['拍子']?tubeData.meta['拍子']+'拍子':tubeData.bars[0].beats+'/'+tubeData.bars[0].den+'拍子','キー：'+key,tubeData.bars.length+'小節'].map(text=>node('span','',text)));
 const extra=Object.entries(tubeData.credits).concat(Object.entries(tubeData.meta).filter(([key])=>!['テンポ','拍子'].includes(key)));
 $('tube-credits').hidden=!extra.length;$('tube-credits').open=false;
 $('tube-credit-list').replaceChildren(...extra.map(([key,value])=>node('p','',key+'：'+value)));
}
function renderTubeOutput(){if(!tubeData)return;const transformed=transformTubeData(tubeData),result=convertChordTube(transformed.data,tubeOptions());tubeGenerated=result.text;$('tube-output').value=result.text;renderTubeHighlight();renderTubeWarnings(result);tubeUi?.render({result,source:tubeData,transformed});document.dispatchEvent(new Event('chordtube-rendered'));}
function hasManualTubeOutput(){return tubeData&&$('tube-output').value!==tubeGenerated;}
function confirmTubeReplace(){return !hasManualTubeOutput()||window.confirm('手動で編集した出力があります。生成結果で上書きしますか？');}
let acceptedOptions=tubeOptions();
for(const name of optionIds)$('tube-'+name).addEventListener('change',()=>{
 if(!confirmTubeReplace()){for(const id of optionIds){const n=$('tube-'+id);if(n.type==='checkbox')n.checked=acceptedOptions[id];else n.value=String(acceptedOptions[id]);}return;}
 acceptedOptions=tubeOptions();write(TUBE_SETTINGS_KEY,acceptedOptions);renderTubeOutput();
});
function setTubeData(data,label){
 const validated=validateChordTubeData(data);
 // Do not overwrite an edit made while a request was in flight.
 if(!confirmTubeReplace()){tubeStatus('読み込みを取り消しました。前の結果を保持しています。');return;}
 document.dispatchEvent(new Event('chordtube-source-changing'));
 tubeData=validated;drawBars($('tube-bars'),tubeData.bars);$('tube-count').textContent=tubeData.bars.length+'小節';
 renderTubeMeta();$('tube-chord-detail').textContent='コードを選ぶと全文と拍位置を確認できます。';$('tube-warnings').open=false;
 renderTubeOutput();showResult(tubePanel,true);tubeStatus(label+' · '+tubeData.bars.length+'小節');return true;
}
async function refreshQuota(){
 if(apiBase===null||checkingConnection)return;checkingConnection=true;
 try{
  const status=await requestChordTube('/status');if(status.parse!==true)throw Error();apiConnected=true;
  try{const q=await requestChordTube('/quota');if(![q.used,q.limit,q.remaining,q.interval].every(n=>Number.isFinite(n)&&n>=0))throw Error();quotaAvailable=true;$('tube-quota').textContent=`本日あと${q.remaining}回`;$('tube-quota-detail').textContent=`${q.used} / ${q.limit}回使用 · 日本時間0時リセット · 取得間隔${q.interval}秒。同じ曲は同一サーバープロセスで10分間隔です。`;$('tube-connection').textContent=q.scope==='local-preview'?'URL取得・HTML解析は、このPCのローカルサーバーで処理します。取得上限はこの検証版独自の設定です。':'URL・HTML本文は、設定された取得・解析サーバーへ送信されます。';}
  catch{quotaAvailable=false;$('tube-quota').textContent='利用回数・取得間隔を確認できないため、URL取得を停止しています。';$('tube-connection').textContent='HTMLファイルの解析は利用できます。利用回数の記録を確認したあと「接続を確認」を押してください。';}
 }
 catch{apiConnected=false;quotaAvailable=false;$('tube-quota').textContent='URL取得・HTML解析は利用できません（サーバー未接続）。JSON・サンプルは利用できます。';$('tube-connection').textContent='取得・解析サーバーに接続できません。起動ファイルでローカル検証版を起動し「接続を確認」を押してください。サンプルは利用できます。';}
 finally{checkingConnection=false;$('tube-reconnect').hidden=apiConnected&&quotaAvailable;updateApiControls();}
}
function updateApiControls(){
 $('tube-fetch').disabled=tubeBusy||!apiConnected||!quotaAvailable;
 $('tube-file').disabled=tubeBusy||!apiConnected;
 $('tube-file').closest('label').setAttribute('aria-disabled',String(tubeBusy||!apiConnected));
}
async function loadTube(endpoint,body,label){
 if(tubeBusy)return;tubeBusy=true;const revision=++tubeRevision;$('tube-fetch').disabled=true;$('tube-file').disabled=true;tubeStatus('取得・解析中…');
 try{const data=await requestChordTube(endpoint,body);if(revision!==tubeRevision)return;if(setTubeData(data,label))tubeUi?.setSourceUrl(endpoint==='/fetch'?body.url:null);}
 catch(e){if(revision===tubeRevision)tubeStatus(e.message+' 前の結果は保持しています。',true);}
 finally{tubeBusy=false;updateApiControls();refreshQuota();}
}
updateApiControls();
if(apiBase===null){$('tube-connection').textContent='取得・HTML解析サーバーが未設定です。サンプルは利用できます。';$('tube-fetch').title='取得サーバーが未接続です';$('tube-file').closest('label').title='HTML解析サーバーが未接続です';}
else{$('tube-connection').textContent='ローカルの取得・解析サーバーに接続しています…';refreshQuota();}
$('tube-reconnect').addEventListener('click',refreshQuota);
$('tube-fetch').addEventListener('click',()=>{try{loadTube('/fetch',{url:validateChordTubeUrl($('tube-url').value.trim())},'変換完了');}catch(e){tubeStatus(e.message,true);}});
$('tube-sample').addEventListener('click',()=>{tubeRevision++;setTubeData(structuredClone(sampleData),'自作サンプル（ライブ取得ではありません）');});
$('tube-paste-convert').addEventListener('click',()=>{try{const text=$('tube-paste').value;if(text.trimStart().startsWith('<')){if(!apiConnected)throw Error('HTML解析用のローカルサーバーに接続してください。JSONは接続なしで変換できます。');if(new TextEncoder().encode(text).length>5_000_000)throw Error('HTMLは5MB以下にしてください。');loadTube('/parse',{html:text},'貼り付けたHTMLをローカルで変換しました');return;}const data=parseChordTubeJson(text);tubeRevision++;setTubeData(data,'貼り付けたJSONを端末内で変換しました');}catch(e){tubeStatus(e.message+' 前の結果は保持しています。',true);}});
async function loadTubeFiles(files){try{const file=selectConversionFile(files,'html');if(!file)return;if(tubeBusy)throw Error('取得・解析が終わるまでお待ちください。');if(!apiConnected)throw Error('HTML解析用のローカルサーバーに接続してください。');if(file.size>5_000_000)throw Error('HTMLファイルは5MB以下にしてください。');const filename=$('ct-filename');if(filename){filename.textContent=file.name;filename.hidden=false;}if($('ct-file-error'))$('ct-file-error').hidden=true;await loadTube('/parse',{html:await file.text()},'HTML解析成功');}catch(e){tubeStatus(e.message,true);if($('ct-file-error')){$('ct-file-error').textContent=e.message;$('ct-file-error').hidden=false;}}finally{$('tube-file').value='';}}
$('tube-file').addEventListener('change',()=>loadTubeFiles($('tube-file').files));
document.addEventListener('chordtube-file-drop',e=>loadTubeFiles(e.detail));
$('tube-copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('tube-output').value);tubeStatus('コピーしました。');}catch{tubeStatus('コピーできませんでした。出力を選択してコピーしてください。',true);}});
$('tube-save').addEventListener('click',()=>download(saveName(tubeData?.title)+'.txt',$('tube-output').value));
$('tube-json').addEventListener('click',()=>{if(tubeData)download(saveName(tubeData.title)+'.json',JSON.stringify(tubeData,null,2),'application/json');});
for(const [id,target] of [['tube-realtime','realtime'],['tube-formatter','formatter'],['tube-realtime-top','realtime'],['tube-formatter-top','formatter']])$(id).addEventListener('click',e=>{
 if(!$('tube-output').value.trim()){e.preventDefault();return;}
 const success=write('chordWikiBarFormatter.musicxmlHandoff.v1',{target,text:$('tube-output').value,transpose:0,resetTranspose:true,createdAt:Date.now()});
 if(!success){e.preventDefault();tubeStatus('引き継ぎデータを保存できません。出力をコピーして貼り付けてください。',true);}
});

const {setupCompactTube}=await import('./chordtube-compact-ui.js');
tubeUi=setupCompactTube({getData:()=>tubeData,getGenerated:()=>tubeGenerated});
const tubeHooks={getData:()=>tubeData,getGenerated:()=>tubeGenerated,setTransform:fn=>{transformTubeData=fn;},render:renderTubeOutput,status:tubeStatus};
const {setupDurationControls}=await import('./chordtube-duration-controller.js');
setupDurationControls(tubeHooks);

await import('./conversion-unified-ui.js');

document.addEventListener('chordtube-reset',()=>{if(tubeBusy){tubeStatus('取得・解析が終わるまでお待ちください。');return;}if(!confirmTubeReplace())return;tubeRevision++;tubeData=null;tubeGenerated='';$('tube-output').value='';$('tube-bars').replaceChildren();showResult(tubePanel,false);document.dispatchEvent(new Event('chordtube-source-changing'));document.dispatchEvent(new Event('chordtube-rendered'));renderTubeHighlight();tubeStatus('');for(const id of ['ct-filename','ct-file-error'])if($(id)){$(id).textContent='';$(id).hidden=true;}});
