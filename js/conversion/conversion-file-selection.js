export function selectConversionFile(files,kind){
 const list=Array.from(files||[]);if(!list.length)return null;
 if(list.length!==1)throw Error('ファイルを1つだけ選択してください。');
 const pattern=kind==='xml'?/\.(musicxml|xml)$/i:/\.(html?|txt)$/i;
 if(!pattern.test(list[0].name))throw Error(kind==='xml'?'対応形式は .musicxml / .xml です。':'対応形式は .html / .htm / .txt です。');
 return list[0];
}
