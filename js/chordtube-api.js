import { validateChordTubeData } from './chordtube-converter.js';

// Deployment configuration only. No external proxy or scraping endpoint is assumed.
const configured=document.querySelector('meta[name="chordtube-api-base"]')?.content||'';
export const apiBase=/^\/(?!\/)[a-zA-Z0-9/_-]*$/.test(configured)?configured.replace(/\/$/,''):null;
export function validateChordTubeUrl(value){
 let url;try{url=new URL(value);}catch{throw new Error('ChordTubeの曲ページURLを入力してください。');}
 if(url.protocol!=='https:'||url.hostname!=='chordtube.net'||url.port||url.username||url.password||!/^\/videos\/[A-Za-z0-9_-]{11}\/?$/.test(url.pathname)||url.search||url.hash)throw new Error('https://chordtube.net/videos/動画ID のURLを入力してください。');
 return url.href;
}
export async function requestChordTube(endpoint,body){
 if(apiBase===null)throw new Error('バックエンド未接続です。取得・HTML解析サーバーが必要です。');
 const response=await fetch(apiBase+endpoint,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(20000),credentials:'same-origin',redirect:'error'});
 if(!response.headers.get('content-type')?.includes('application/json'))throw new Error('APIがJSONを返しませんでした。接続先を確認してください。');
 const reader=response.body?.getReader(),decoder=new TextDecoder();let text='',bytes=0;
 if(reader){try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>5_000_000){await reader.cancel();throw new Error('API応答が大きすぎます。');}text+=decoder.decode(value,{stream:true});}text+=decoder.decode();}finally{reader.releaseLock();}}
 let data;try{data=JSON.parse(text);}catch{throw new Error('APIのJSONが不正です。');}
 if(!response.ok)throw new Error(typeof data.error==='string'?data.error:'取得・解析に失敗しました。');
 return endpoint==='/quota'||endpoint==='/status'?data:validateChordTubeData(data);
}
