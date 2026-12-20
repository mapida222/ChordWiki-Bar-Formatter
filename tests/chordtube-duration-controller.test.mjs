import assert from 'node:assert/strict';import fs from 'node:fs';
import {prepareDurationChange} from '../js/chordtube/chordtube-duration-controller.js';
const source=JSON.parse(fs.readFileSync(new URL('fixtures/chordtube-ux/simple.json',import.meta.url),'utf8'));
let prompts=0;const confirm=()=>{prompts++;return false;};
assert.equal(prepareDurationChange({source,factor:2,current:'manual',generated:'original',confirm}),null);assert.equal(prompts,1);
const result=prepareDurationChange({source,factor:.5,current:'same',generated:'same',confirm});assert.equal(result.data.bars.length,6);assert.equal(prompts,1);
assert.throws(()=>prepareDurationChange({source:{...source,meta:{}},factor:2,current:'same',generated:'same',confirm}),/BPM/);assert.equal(prompts,1);
assert.equal(prepareDurationChange({source,factor:1,current:'manual',generated:'original',confirm:()=>true}).data,source);
console.log('PASS: manual duration overwrite cancel/accept, invalid scale fail closed, pristine conversion does not prompt');
