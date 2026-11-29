import {loadFile} from './musicxml-converter-page.js';
import sampleXml from '../sample-conversion.musicxml?raw';
const $=id=>document.getElementById(id),xml=$('panel-musicxml'),tube=$('panel-chordtube');
const node=(tag,cls,text)=>{const n=document.createElement(tag);n.className=cls;if(text)n.textContent=text;return n;};
const details=(title,cls='')=>{const d=node('details',cls);d.append(node('summary','',title));return d;};
document.body.classList.add('unified-ui');
document.querySelector('.converter-topbar').classList.add('unified-header');
const lead=node('p','unified-lead','コード進行をChordWiki形式のコード譜に変換します。');document.querySelector('.conversion-title').after(lead);
$('tab-chordtube').querySelector('small').textContent='解析済みの楽曲から変換';
// Keep every input/output node and its controller; reshape only their containers.
const xmlInput=node('section','unified-input'),heading=xml.querySelector('.converter-heading');xml.prepend(xmlInput);xmlInput.append(node('h2','','楽譜ファイルを選択'));
const intro=node('p','unified-intro','MusicXMLファイルを読み込むと、自動で変換します。');xmlInput.append(intro);
const inputCard=xml.querySelector('.converter-input-card');xmlInput.append(inputCard);
const drop=$('drop-zone');drop.querySelector('strong').classList.add('unified-primary');drop.querySelector('small').textContent='.musicxml / .xml';
const helpers=node('div','unified-helper'),help=details('MusicXMLファイルの入手方法'),helpBody=node('div','unified-detailbody');helpBody.append(node('p','','以下のツールで楽譜をMusicXML形式に出力できます。'));
const links=node('div','unified-help-links');for(const a of heading.querySelectorAll('a')){a.textContent+=' ↗';links.append(a);}helpBody.append(links,node('span','unified-hint','対応形式：score-partwise ／ ブラウザ内で処理'));help.append(helpBody);
const actions=node('div','unified-actions'),sample=node('button','unified-linkbutton','サンプルで試す');sample.id='xml-sample';sample.type='button';sample.addEventListener('click',()=>loadFile(new File([sampleXml],'サンプル.musicxml',{type:'application/xml'})));actions.append(sample,$('clear-button'));helpers.append(help,actions);xmlInput.append(helpers);
const fileError=node('p','unified-file-error');fileError.id='xml-file-error';fileError.hidden=true;fileError.setAttribute('role','status');xmlInput.append(fileError);heading.remove();
const xmlEmpty=$('tube-empty-output').cloneNode(true);xmlEmpty.id='xml-empty-output';xmlEmpty.className='unified-empty';xmlInput.after(xmlEmpty);
const report=xml.querySelector('.report-card');report.classList.add('unified-metadata');const name=node('h2','');name.id='xml-result-name';report.prepend(name);report.dataset.resultOnly='';
const xmlTools=xml.querySelector('.comparison-controls');xmlTools.classList.add('unified-tools');
const compareLabel=node('label',''),compare=node('input','');compare.id='xml-show-source';compare.type='checkbox';compareLabel.append(compare,document.createTextNode(' 変換前も表示'));xmlTools.prepend(compareLabel);
const layout=xmlTools.querySelector('[data-layout-select]');const syncCompare=()=>{compare.checked=layout.value!=='output';layout.closest('label').hidden=!compare.checked;};compare.addEventListener('change',()=>{layout.value=compare.checked?'side':'output';layout.dispatchEvent(new Event('change'));syncCompare();});layout.addEventListener('change',syncCompare);syncCompare();
const tempo=node('div','unified-tempo');tempo.append(node('span','','BPM'),xml.querySelector('[aria-label="テンポ倍率"]'));xmlTools.insertBefore(tempo,$('musicxml-settings'));
const xmlWarnings=details('変換時の注意・警告','unified-warnings');xmlWarnings.dataset.resultOnly='';xmlWarnings.append($('warnings'));$('musicxml-comparison').after(xmlWarnings);
const follow=xml.querySelector('.converter-output-followup');follow.classList.add('unified-followup');const nav=follow.querySelector('nav');nav.prepend($('musicxml-open-realtime'),$('musicxml-open-formatter'));for(const a of nav.querySelectorAll('a'))a.classList.add('unified-output-link');
const xmlSync=()=>{const ready=xml.classList.contains('has-result');xmlEmpty.hidden=ready;report.hidden=!ready;xmlWarnings.hidden=!ready;$('clear-button').hidden=!ready;intro.hidden=ready;if($('result-status').textContent==='読み取り失敗')fileError.textContent=$('warnings').textContent||'MusicXMLを読み取れませんでした。';fileError.hidden=!fileError.textContent;name.textContent=ready?($('output-source-name').textContent||'楽曲情報'):'';};new MutationObserver(xmlSync).observe(xml,{attributes:true,attributeFilter:['class']});document.addEventListener('musicxml-result',xmlSync);xmlSync();
// ChordTube input mirrors the adopted reference: search, URL, quota/info, alternatives.
$('tube-first-use').remove();const input=tube.querySelector('.tube-input');input.classList.add('unified-input');input.prepend(node('h2','','楽曲ページのURLを入力'));
const body=input.querySelector('.tube-row-body');const alt=tube.querySelector('.tube-other-input');alt.querySelector('summary').textContent='別の方法で読み込む';alt.classList.add('unified-alt');
const searchRow=tube.querySelector('.tube-search-row');searchRow.classList.add('unified-intro');
const quotaDetails=node('div','unified-detailbody');quotaDetails.id='quota-details';quotaDetails.hidden=true;const conditions=tube.querySelector('.tube-environment');quotaDetails.append(node('strong','','取得条件'));for(const child of [...conditions.children])if(child.tagName!=='SUMMARY')quotaDetails.append(child);conditions.remove();
const quota=node('div','unified-quota'),info=node('button','unified-info','ⓘ');info.id='quota-info';info.type='button';info.setAttribute('aria-label','取得条件');info.setAttribute('aria-controls','quota-details');info.setAttribute('aria-expanded','false');info.addEventListener('click',()=>{quotaDetails.hidden=!quotaDetails.hidden;info.setAttribute('aria-expanded',String(!quotaDetails.hidden));});quota.append($('tube-quota'),info);
const helper=tube.querySelector('.tube-aux');helper.className='unified-helper';helper.replaceChildren(quota,tube.querySelector('.tube-aux-actions'));body.append(helper,quotaDetails,alt,$('tube-reconnect'),$('tube-status'));
const manual=alt.querySelector('.tube-manual-input');manual.querySelector('summary').textContent='HTML・JSONを貼り付ける';const altBody=node('div','unified-detailbody');const htmlLabel=$('tube-file').closest('label'),dropZone=node('div','unified-ct-drop');dropZone.id='ct-drop-zone';const choice=node('div','unified-file-choice'),filename=node('span','unified-hint');filename.id='ct-filename';filename.hidden=true;choice.append(htmlLabel,filename);dropZone.append(choice,node('p','unified-hint','または、ここへドラッグ＆ドロップ'),node('p','unified-hint','保存済みの楽曲ページ（.html / .htm / .txt）'));
const error=node('p','unified-file-error');error.id='ct-file-error';error.hidden=true;error.setAttribute('role','status');dropZone.append(error);altBody.append(dropZone,manual);alt.querySelector('.tube-start-actions').remove();alt.append(altBody);
let depth=0;dropZone.addEventListener('dragenter',e=>{e.preventDefault();depth++;dropZone.classList.add('is-dragover');});dropZone.addEventListener('dragover',e=>{e.preventDefault();e.dataTransfer.dropEffect='copy';});dropZone.addEventListener('dragleave',()=>{if(--depth<=0){depth=0;dropZone.classList.remove('is-dragover');}});dropZone.addEventListener('drop',e=>{e.preventDefault();depth=0;dropZone.classList.remove('is-dragover');document.dispatchEvent(new CustomEvent('chordtube-file-drop',{detail:e.dataTransfer.files}));});
$('tube-empty-output').className='unified-empty';
const tubeSync=()=>{const ready=tube.classList.contains('has-result');searchRow.classList.toggle('is-collapsed',ready);$('tube-sample').hidden=ready;$('tube-empty-output').hidden=ready;};new MutationObserver(tubeSync).observe(tube,{attributes:true,attributeFilter:['class']});tubeSync();

// Present the existing factor actions as the adopted compact selects.
function factorSelect(container,selector,label){const group=container.querySelector('[role=group]')||container;const buttons=[...group.querySelectorAll(selector)];const select=node('select','');select.setAttribute('aria-label',label);for(const b of buttons){const o=node('option','',b.textContent);o.value=b.dataset.tempoFactor||b.dataset.durationFactor;select.append(o);}const sync=()=>{const selected=buttons.find(b=>b.getAttribute('aria-pressed')==='true');if(selected)select.value=selected.dataset.tempoFactor||selected.dataset.durationFactor;select.disabled=buttons.every(b=>b.disabled);};select.addEventListener('change',()=>{buttons.find(b=>(b.dataset.tempoFactor||b.dataset.durationFactor)===select.value)?.click();sync();});for(const b of buttons)b.hidden=true;container.append(select);for(const button of buttons)new MutationObserver(sync).observe(button,{attributes:true,attributeFilter:['aria-pressed','disabled']});sync();return select;}
factorSelect(tempo,'[data-tempo-factor]','BPM倍率');factorSelect(tube.querySelector('.tube-duration'),'[data-duration-factor]','音価倍率');
const tubeHeading=$('tube-copy').parentElement;tubeHeading.append($('tube-save'));$('tube-copy-bottom').hidden=true;const tubeJson=$('tube-json');$('tube-export-row').querySelector('.tube-row-body').append(tubeJson);
document.addEventListener('musicxml-result',e=>{if(e.detail?.result?.title)name.textContent=e.detail.result.title;});

for(const id of ['clear-button','remove-file'])$(id).addEventListener('click',()=>{fileError.textContent='';fileError.hidden=true;});
new MutationObserver(xmlSync).observe($('result-status'),{childList:true,subtree:true});

const tubeReset=node('button','unified-linkbutton','リセット');tubeReset.id='tube-reset';tubeReset.type='button';tubeReset.hidden=!tube.classList.contains('has-result');tubeReset.addEventListener('click',()=>document.dispatchEvent(new Event('chordtube-reset')));tube.querySelector('.tube-aux-actions').append(tubeReset);new MutationObserver(()=>{tubeReset.hidden=!tube.classList.contains('has-result');}).observe(tube,{attributes:true,attributeFilter:['class']});
