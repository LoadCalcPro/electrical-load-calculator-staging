const assert=require('node:assert/strict');
const lcpx=require('../shared/lcpx-file.js');
const types=Object.keys(lcpx.types);
for(const source of types){
 const data={name:'Test',circuits:[{number:1,load:1200}]};
 const text=lcpx.encode(source,data);
 for(const target of types){
  if(source===target)assert.deepEqual(lcpx.decode(text,target),data);
  else assert.throws(()=>lcpx.decode(text,target),/This file contains/);
 }
}
assert.throws(()=>lcpx.decode('{}','panel'));
assert.throws(()=>lcpx.decode('invalid','panel'));
assert.throws(()=>lcpx.decode(JSON.stringify({format:'LoadCalcProX',version:2,fileType:'panel',data:{}}),'panel'));
assert.equal(lcpx.filename('Panel A'),'Panel A.lcpx');
assert.equal(lcpx.filename('Panel A.lcpx'),'Panel A.lcpx');
console.log('PASS: all 25 LCPX application compatibility combinations');
