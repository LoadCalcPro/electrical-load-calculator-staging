'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const c=require('../one-line/drawing-capabilities.js');
test('note types register existing shared capabilities',()=>{
  assert.equal(c.supports('numbered-note',c.CAPABILITIES.endpoints),false);
  assert.equal(c.supports('text-leader',c.CAPABILITIES.endpoints),true);
  assert.equal(c.supports('text-leader',c.CAPABILITIES.selectionOverlay),true);
});
test('unknown equipment inherits nothing until registered',()=>{
  assert.equal(c.forItem({type:'future-switchboard'}),null);
  assert.equal(c.supports('future-switchboard',c.CAPABILITIES.fill),false);
});
test('registering an equipment type enables only its applicable controls',()=>{
  const record=c.register('sample-disconnect',[c.CAPABILITIES.fill,c.CAPABILITIES.selectionOverlay]);
  assert.equal(Object.isFrozen(record.capabilities),true);
  assert.equal(c.supports('sample-disconnect',c.CAPABILITIES.fill),true);
  assert.equal(c.supports('sample-disconnect',c.CAPABILITIES.endpoints),false);
  assert.throws(()=>c.register('sample-disconnect',[]),/Already registered/);
  assert.throws(()=>c.register('invalid',['unknown']),/Unknown/);
});
test('annotations resolve to shared note adapters',()=>{
  assert.equal(c.forItem({kind:'numbered-note'}).type,'numbered-note');
  assert.equal(c.forItem({kind:'note'}).type,'text-leader');
  assert.equal(c.forItem({leader:true}).type,'text-leader');
  assert.equal(c.forItem({leader:true,originalOCR:{}}),null);
  assert.equal(c.forItem({leader:true,ocrExtracted:true}),null);
  for(const type of ['numbered-note','text-leader'])assert.equal(c.supports(type,c.CAPABILITIES.lineWeight),true);
  assert.equal(c.supports('numbered-note',c.CAPABILITIES.endpoints),false);
  assert.equal(c.supports('text-leader',c.CAPABILITIES.endpoints),true);
});

test('disconnect inherits the shared equipment appearance profile',()=>{
 for(const capability of ['lineWeight','linePattern','installationStatus','fill','hatch','independentColor','highlight','textFormatting']) assert.equal(c.supports('disconnect',capability),true,capability);
 assert.equal(c.supports('disconnect','endpoints'),false);
});
test('derived equipment can exclude unsupported capabilities',()=>{
 c.register('test-derived',[],{extends:'equipment-base',exclude:['hatch']});
 assert.equal(c.supports('test-derived','fill'),true);
 assert.equal(c.supports('test-derived','hatch'),false);
 assert.throws(()=>c.register('test-orphan',[],{extends:'missing'}),/Unknown parent/);
});

test('creation-only equipment defaults use shared professional values without mutating saved objects',()=>{
 const fresh=c.defaultsForNewEquipment('disconnect');
 assert.deepEqual(fresh,{boxOutlineColor:'#000000',lineWeightSource:'default',lineWeightMm:0.35,fillMode:'transparent',strokePattern:'solid'});
 assert.equal(c.defaultsForNewEquipment('plansymbol').lineWeightMm,0.35);
 assert.equal(c.defaultsForNewEquipment('plansymbol').lineWeightSource,'default');
 for(const type of ['room','planroom','planwall'])assert.equal(Object.hasOwn(c.defaultsForNewEquipment(type),'lineWeightMm'),false,type);
 assert.equal(Object.isFrozen(fresh),true);
 const other=c.defaultsForNewEquipment('transformer');
 assert.deepEqual(other,fresh);
 const saved={id:45,type:'disconnect',boxOutlineColor:'#345678',fillMode:'hatched',strokePattern:'dashed'};
 assert.deepEqual(saved,{id:45,type:'disconnect',boxOutlineColor:'#345678',fillMode:'hatched',strokePattern:'dashed'});
 assert.notStrictEqual(fresh,saved);
});

test('professional physical weights remain separate from legacy drawing units',()=>{
 assert.deepEqual(c.PROFESSIONAL_LINE_WEIGHTS_MM,[.13,.18,.25,.35,.5,.7,1,1.4,2]);
 for(const weight of Object.values(c.LINE_WEIGHT_ROLES_MM))assert.ok(c.PROFESSIONAL_LINE_WEIGHTS_MM.includes(weight));
 assert.equal(c.legacyLineWeightFor({lineStyle:'new',lineWeight:2}),3);
 assert.equal(c.legacyLineWeightFor({lineStyle:'existing'}),1.1);
 assert.equal(c.legacyLineWeightFor({lineStyle:'light'}),.65);
 assert.equal(c.legacyLineWeightFor({lineStyle:'custom',lineWeight:2.4}),2.4);
 assert.equal(c.legacyLineWeightFor({lineWeight:99}),8);
 assert.equal(c.legacyLineWeightFor({lineWeight:.1}),.4);
 assert.equal(c.legacyLineWeightFor({}),1);
});

test('nominal sheet weight conversion round trips across paper sizes',()=>{
 for(const width of [11,17,24,36,48])for(const mm of c.PROFESSIONAL_LINE_WEIGHTS_MM){
  assert.ok(Math.abs(c.nominalSheetWeightMm(c.nominalSheetWeightUnits(mm,width),width)-mm)<1e-10);
 }
 assert.equal(c.nominalSheetWeightUnits(.35,0),null);
 assert.equal(c.nominalSheetWeightMm(1,NaN),null);
});
test('uniform stroke compensation preserves sheet thickness without guessing anisotropic geometry',()=>{
 for(const scale of [.25,.5,1,2,4])assert.equal(c.uniformObjectStrokeUnits(2,scale,scale)*scale,2);
 assert.equal(c.uniformObjectStrokeUnits(2,1,2),null);
 assert.equal(c.uniformObjectStrokeUnits(2,0,0),null);
});

test('shared pattern resolver preserves existing pattern geometry',()=>{
 assert.equal(c.linePatternFor({strokePattern:'solid',dashed:true}),'');
 assert.equal(c.linePatternFor({dashed:true}),'6 4');
 assert.equal(c.linePatternFor({strokePattern:'dotted'}),'1 5');
 assert.equal(c.linePatternFor({strokePattern:'dashdot'}),'10 4 2 4');
 assert.equal(c.linePatternFor({strokePattern:'unknown'}),'');
});
test('physical weight resolves against current paper width',()=>{
 const item={lineWeightMm:.35};
 for(const width of [11,17,24,36])assert.ok(Math.abs(c.nominalSheetWeightMm(c.physicalLineWeightFor(item,width),width)-.35)<1e-10);
 assert.equal(c.physicalLineWeightFor({lineWeight:2},11),null);
 assert.equal(c.physicalLineWeightFor({lineWeightMm:-1},11),null);
});

test('professional symbol dimensions preserve physical size at different paper widths and percentages',()=>{
 for(const [role,mm] of Object.entries(c.SYMBOL_DIMENSIONS_MM)){
  for(const width of [11,17,18,24,36])for(const percent of [50,100,125,150]){
   const units=c.symbolPaperUnits(role,width)*percent/100;
   assert.ok(Math.abs(c.nominalSheetWeightMm(units,width)-mm*percent/100)<1e-10,role+' '+width+' '+percent);
  }
 }
});
