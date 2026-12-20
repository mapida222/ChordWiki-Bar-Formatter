import assert from 'node:assert/strict';
import https from 'node:https';
import {EventEmitter} from 'node:events';
import {PassThrough,Readable} from 'node:stream';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fetchSourcePage,validateSourceUrl,isPublicAddress,parseChordTubeHtml,createChordTubeMiddleware,createQuota} from '../scripts/chordtube-backend.mjs';
import {parseChordTubeJson} from '../js/chordtube/chordtube-converter.js';

const allowed='https://chordtube.net/videos/cw0Rel6q7oc';
for(const url of ['https://example.com/videos/cw0Rel6q7oc','http://chordtube.net/videos/cw0Rel6q7oc','https://chordtube.net.evil.test/videos/cw0Rel6q7oc','https://chordtube.net@127.0.0.1/videos/cw0Rel6q7oc','https://chordtube.net:444/videos/cw0Rel6q7oc','https://chordtube.net./videos/cw0Rel6q7oc',allowed+'?next=https://example.com',allowed+'#fragment','https://chordtube.net/admin/anything'])assert.throws(()=>validateSourceUrl(url));
for(const address of ['127.0.0.1','10.0.0.1','169.254.169.254','192.168.0.1','198.19.0.1','203.0.113.1','::1','fc00::1','::ffff:127.0.0.1'])assert.equal(isPublicAddress(address),false,address);

const originalGet=https.get;let networkCalls=0;
try{
 for(const status of [301,302,303,307,308])for(const location of ['https://example.com/private',allowed]){
  https.get=(_url,options,callback)=>{
   networkCalls++;assert.equal(typeof options.lookup,'function','public-address lookup is mandatory');
   const request=new EventEmitter();
   queueMicrotask(()=>{const response=new PassThrough();response.statusCode=status;response.headers={location,'content-type':'text/html'};callback(response);response.end();request.emit('close');});
   return request;
  };
  const before=networkCalls;await assert.rejects(fetchSourcePage(allowed),new RegExp('HTTP '+status));assert.equal(networkCalls,before+1,'redirect target must never be requested, even on the allowed host');
 }
 https.get=(_url,_options,callback)=>{networkCalls++;const request=new EventEmitter();queueMicrotask(()=>{const response=new PassThrough();response.statusCode=200;response.headers={'content-type':'text/html'};callback(response);response.end(Buffer.alloc(5_000_001,32));request.emit('close');});return request;};
 await assert.rejects(fetchSourcePage(allowed),/5MB/);
}finally{https.get=originalGet;}

const props={youtubeId:'cw0Rel6q7oc',information:{title:'安全性確認用の自作データ',artist:'',bpm:120,meter:'4/4',credits:[]},chart:{bars:[[0,4,4]],chords:[[0,0,0,'',null]],keys:[[0,0,'major']],sections:[]}};
const html='<html><script>globalThis.__chordTubeExecuted=true</script><script>self.__next_f.push('+JSON.stringify([1,'f:'+JSON.stringify(['$',null,null,props])+'\n'])+')</script></html>';
globalThis.__chordTubeExecuted=false;
assert.equal(parseChordTubeHtml(html).bars.length,1);
assert.equal(globalThis.__chordTubeExecuted,false,'HTML scripts must be treated only as data');delete globalThis.__chordTubeExecuted;
assert.throws(()=>parseChordTubeJson(' '.repeat(5_000_001)),/5MB/);

const directory=fs.mkdtempSync(path.join(os.tmpdir(),'chordtube-integration-safety-'));let outgoing=0;
try{
 const middleware=createChordTubeMiddleware({root:directory,fetchPage:async()=>{outgoing++;return html;}});
 const request=async(url,body)=>{const req=Readable.from([Buffer.from(JSON.stringify(body))]);req.url='/chordtube-api/'+url;req.method='POST';req.headers={host:'127.0.0.1:8764',origin:'http://127.0.0.1:8764','content-type':'application/json'};const result={};await middleware(req,{writeHead(status){result.status=status;},end(value){result.body=JSON.parse(value);}},()=>{});return result;};
 assert.equal((await request('fetch',{url:'https://example.com/'})).status,400);assert.equal(outgoing,0);
 assert.equal((await request('fetch',{url:allowed,padding:'x'.repeat(5000)})).status,413);assert.equal(outgoing,0);
 assert.equal((await request('parse',{html:html+' '.repeat(5_000_001)})).status,413);assert.equal(outgoing,0);
 assert.equal((await request('parse',{html})).status,200);assert.equal(outgoing,0,'manual HTML parsing must not issue any external request');
}finally{for(const file of fs.readdirSync(directory))fs.unlinkSync(path.join(directory,file));fs.rmdirSync(directory);}

const savedDocument=globalThis.document,savedFetch=globalThis.fetch;
for(const invalid of [null,false,0,'',[],{}]){
 assert.throws(()=>createQuota({load:()=>invalid}),/記録が不正/);
 let stored=undefined;const quota=createQuota({load:()=>stored});stored=invalid;
 assert.throws(()=>quota.get(),/記録が不正/);
}
try{
 globalThis.document={querySelector:()=>({content:'/chordtube-api'})};
 const source=fs.readFileSync(new URL('../js/chordtube/chordtube-api.js',import.meta.url),'utf8').replace("'./chordtube-converter.js'",JSON.stringify(new URL('../js/chordtube/chordtube-converter.js',import.meta.url).href));
 const api=await import('data:text/javascript,'+encodeURIComponent(source));
 globalThis.fetch=async()=>new Response('x'.repeat(5_000_001),{headers:{'Content-Type':'application/json'}});
 await assert.rejects(api.requestChordTube('/fetch',{url:allowed}),/応答が大きすぎ/);
 const sample=JSON.parse(fs.readFileSync(new URL('fixtures/chordtube-sample.json',import.meta.url),'utf8'));
 sample.title='あ'.repeat(1_700_000);
 const oversized=JSON.stringify(sample);assert.ok(Buffer.byteLength(oversized)>5_000_000);assert.ok(oversized.length<5_000_000);
 globalThis.fetch=async()=>new Response(oversized,{headers:{'Content-Type':'application/json'}});
 await assert.rejects(api.requestChordTube('/fetch',{url:allowed}),/応答が大きすぎ/);
}finally{globalThis.document=savedDocument;globalThis.fetch=savedFetch;}
console.log('PASS: exact host/public-address restrictions, all redirects rejected, script non-execution, oversized HTML/JSON and zero external requests for manual input');
