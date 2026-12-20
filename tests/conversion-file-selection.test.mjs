import assert from 'node:assert/strict';
import {selectConversionFile} from '../js/conversion/conversion-file-selection.js';
for(const kind of ['xml','html']){
 assert.equal(selectConversionFile([],kind),null);
 assert.throws(()=>selectConversionFile([{name:'a.xml'},{name:'b.xml'}],kind),/1つ/);
 assert.throws(()=>selectConversionFile([{name:'bad.exe'}],kind),/対応/);
}
for(const name of ['score.xml','SCORE.MUSICXML'])assert.equal(selectConversionFile([{name}], 'xml').name,name);
for(const name of ['a.html','a.htm','a.txt','A.HTML'])assert.equal(selectConversionFile([{name}], 'html').name,name);
console.log('PASS: single supported files accepted; empty, multiple and unsupported file inputs handled');
