import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../js/chordtube/chordtube-html.js',import.meta.url),'utf8');
assert(!/node:|Buffer\.|fetch\(|eval\(|new Function/.test(source),'HTML parsing must run without Node, network or executing scripts');
const {parseChordTubeHtml}=await import('../js/chordtube/chordtube-html.js');
const {parseChordTubeHtml:serverParser}=await import('../scripts/chordtube-backend.mjs');
const html=fs.readFileSync(new URL('fixtures/unified-sample.html',import.meta.url),'utf8');
const savedFetch=globalThis.fetch;
try {
 globalThis.fetch=()=>{throw Error('HTML input must never make network requests');};
 const result=parseChordTubeHtml(html+'<script>throw Error("must not execute")</script>');
 assert(result.bars.length>0);
 assert.equal(serverParser,parseChordTubeHtml,'local server and browser must share the same parser');
 assert.throws(()=>parseChordTubeHtml('<html>曲データなし</html>'),/解析データ/);
 assert.throws(()=>parseChordTubeHtml('あ'.repeat(1_666_667)),/5MB/,'limit must count UTF-8 bytes');
 assert.throws(()=>parseChordTubeHtml(null),/HTMLテキスト/);
} finally { globalThis.fetch=savedFetch; }
const controller=fs.readFileSync(new URL('../js/conversion/conversion-tools-page.js',import.meta.url),'utf8');
const loadFunction=controller.match(/async function loadTube\(endpoint,body,label\)\{[\s\S]*?\n\}/)?.[0];
assert(loadFunction);
const elements={};let converted=null,requests=0;
const context={tubeBusy:false,tubeRevision:0,tubeUi:null,$:id=>elements[id]??={},tubeStatus(){},updateApiControls(){},refreshQuota(){requests++;},requestChordTube(){requests++;throw Error('must not call API');},parseChordTubeHtml,setTubeData(data){converted=data;return true;},html};
await vm.runInNewContext(loadFunction+";loadTube('/parse',{html},'HTML')",context);
assert(converted?.bars.length>0,'the actual input controller must convert saved HTML without a server');
assert.equal(requests,0,'HTML input must not call fetch, parse or quota API endpoints');
assert.equal(context.tubeBusy,false);
console.log('PASS: saved ChordTube HTML parses locally without server, network or script execution');
