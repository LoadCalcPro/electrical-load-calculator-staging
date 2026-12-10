/*
 * Shared drawing capability registration (staging).
 * This module is intentionally independent of the monolithic editor. It does
 * not create UI controls or mutate saved drawings.
 * UNIVERSAL COMPONENT-SELECTION STANDARD:
 * Select an outline or label directly on the drawing to edit that component.
 * Do not add redundant outline/label selector buttons to Properties.
 * Synchronize color, opacity, highlight and rotation with the active component.
 * Preserve independent component formatting and tight selection geometry.
 * Apply this rule to new tools and equipment; reuse existing selection handlers.
 * Verify canvas selection and property synchronization before production release.
 * PROFESSIONAL DRAWING STANDARD:
 * Use shared defaults, controls and geometry; keep electrical conductor colors separate.
 * Keep Room property spacing and Numbered Notes formatting as UI references.
 * Preserve vector fidelity, accurate snapping, rotation pivots and saved drawings.
 * Selection overlays and handles must never appear in print or PDF output.
 * Future last-used settings must be tool-specific, with an explicit reset to defaults.
 * Physical line weights require calibrated print/export conversion and legacy compatibility.
 * Test undo/redo, duplication, zoom, PDF output and regressions on staging before release.
 */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.LoadCalcDrawingCapabilities=api;
})(typeof window!=='undefined'?window:undefined,function(){
  'use strict';
  const CAPABILITIES=Object.freeze({
    componentSelection:'componentSelection',
    independentColor:'independentColor',
    opacity:'opacity',
    selectionOverlay:'selectionOverlay',
    highlight:'highlight',
    textFormatting:'textFormatting',
    textRotation:'textRotation',
    boxSizing:'boxSizing',
    fill:'fill',
    hatch:'hatch',
    endpoints:'endpoints',
    lineWeight:'lineWeight',
    linePattern:'linePattern',
    installationStatus:'installationStatus'
  });
  const PROFESSIONAL_DEFAULTS=Object.freeze({
    outlineColor:'#000000',textColor:'#000000',revisionOutlineColor:'#FF0000',
    highlightColor:'#FFFF00',fillMode:'transparent',linePattern:'solid',textRotation:0
  });
  // Physical drafting weights in millimetres; not legacy SVG drawing units.
  const PROFESSIONAL_LINE_WEIGHTS_MM=Object.freeze([0.13,0.18,0.25,0.35,0.50,0.70,1.00,1.40,2.00]);
  const LINE_WEIGHT_ROLES_MM=Object.freeze({detail:0.13,dimension:0.18,annotation:0.25,symbol:0.35,conductor:0.35,equipment:0.35,revision:0.50,emphasis:0.70});
  // Nominal paper dimensions, independent of architectural drawing scale.
  const SYMBOL_DIMENSIONS_MM=Object.freeze({standard:5,switch:6.5,receptacle:5,receptacleFace:8,receptacleRaceway:10,plugMoldHeight:3,floorBox:6.5,powerPole:6.5,ceilingLight:6,recessedLight:5,switchLetter:3.5,label:2.5});
  function symbolPaperUnits(role,paperWidthIn){
    return nominalSheetWeightUnits(SYMBOL_DIMENSIONS_MM[role]??SYMBOL_DIMENSIONS_MM.standard,paperWidthIn);
  }
  const LEGACY_LINE_WEIGHT=Object.freeze({min:0.4,max:8,default:1,light:0.65,existing:1.1,new:3});
  function normalizeLegacyLineWeight(value){
    return Math.max(LEGACY_LINE_WEIGHT.min,Math.min(LEGACY_LINE_WEIGHT.max,Number(value)||LEGACY_LINE_WEIGHT.default));
  }
  // The drawing viewBox is 1000 units wide. This is a nominal sheet conversion,
  // not a guarantee of printer scaling or transformed symbol stroke widths.
  function nominalSheetWeightUnits(mm,paperWidthIn){
    if(!Number.isFinite(mm)||mm<=0||!Number.isFinite(paperWidthIn)||paperWidthIn<=0)return null;
    return mm*1000/(paperWidthIn*25.4);
  }
  function nominalSheetWeightMm(units,paperWidthIn){
    if(!Number.isFinite(units)||units<=0||!Number.isFinite(paperWidthIn)||paperWidthIn<=0)return null;
    return units*paperWidthIn*25.4/1000;
  }
  // Uniform object scaling can be compensated in sheet coordinates. Anisotropic
  // transforms need geometry-aware rendering, not a single scalar correction.
  function uniformObjectStrokeUnits(sheetUnits,scaleX=1,scaleY=1){
    const x=Math.abs(scaleX),y=Math.abs(scaleY);
    if(!Number.isFinite(sheetUnits)||sheetUnits<=0||!Number.isFinite(x)||!Number.isFinite(y)||x<=0||y<=0||Math.abs(x-y)>1e-9)return null;
    return sheetUnits/x;
  }
  const LINE_PATTERNS=Object.freeze({solid:'',dashed:'6 4',dotted:'1 5',dashdot:'10 4 2 4'});
  function linePatternFor(item){
    const pattern=item.strokePattern||(item.dashed?'dashed':'solid');
    return Object.hasOwn(LINE_PATTERNS,pattern)?LINE_PATTERNS[pattern]:'';
  }
  function effectivePhysicalWeightMm(item){
    if(item.lineWeightSource==='default')return defaultPhysicalWeight(item.type==='plansymbol'?'symbol':'equipment');
    return item.type==='plansymbol'&&item.lineWeightSource!=='custom'&&(item.lineWeightMm==null||item.lineWeightMm===0.25)?defaultPhysicalWeight('symbol'):item.lineWeightMm;
  }
  function physicalLineWeightFor(item,paperWidthIn){
    const mm=effectivePhysicalWeightMm(item);
    return typeof mm==='number'?nominalSheetWeightUnits(mm,paperWidthIn):null;
  }
  function legacyLineWeightFor(item){
    const style=item.lineStyle||'normal';
    return style==='new'||style==='existing'||style==='light'?LEGACY_LINE_WEIGHT[style]:normalizeLegacyLineWeight(item.lineWeight);
  }
  const TOOL_DEFAULTS=Object.freeze({
    'numbered-note':Object.freeze({outlineColor:PROFESSIONAL_DEFAULTS.outlineColor,textColor:PROFESSIONAL_DEFAULTS.textColor}),
    'text-leader':Object.freeze({outlineColor:PROFESSIONAL_DEFAULTS.outlineColor,textColor:PROFESSIONAL_DEFAULTS.textColor}),
    'revision-cloud':Object.freeze({outlineColor:PROFESSIONAL_DEFAULTS.revisionOutlineColor}),
    'revision-rectangle':Object.freeze({outlineColor:PROFESSIONAL_DEFAULTS.revisionOutlineColor}),
    'equipment-base':Object.freeze({outlineColor:PROFESSIONAL_DEFAULTS.outlineColor})
  });
  function defaultsFor(type){return Object.freeze({...PROFESSIONAL_DEFAULTS,...(TOOL_DEFAULTS[type]||{})});}
  // Creation-only adapter. Never use this when loading, cloning, pasting or
  // rendering saved items: those objects own their existing appearance values.
  function defaultPhysicalWeight(role){
    return LINE_WEIGHT_ROLES_MM[role]??LINE_WEIGHT_ROLES_MM.equipment;
  }
  function defaultsForNewEquipment(type){
    const profile=resolve(type)||resolve('equipment-base');
    if(!profile||!profile.capabilities.includes(CAPABILITIES.independentColor))return Object.freeze({});
    const defaults=defaultsFor('equipment-base');
    return Object.freeze({
      boxOutlineColor:defaults.outlineColor,
      ...(!['room','planroom','planwall'].includes(type)&&profile.capabilities.includes(CAPABILITIES.lineWeight)?{lineWeightSource:'default'}:{}),
      ...(!['room','planroom','planwall'].includes(type)&&profile.capabilities.includes(CAPABILITIES.lineWeight)?{lineWeightMm:defaultPhysicalWeight(type==='plansymbol'?'symbol':'equipment')}:{}),
      ...(profile.capabilities.includes(CAPABILITIES.fill)?{fillMode:defaults.fillMode}:{}),
      ...(profile.capabilities.includes(CAPABILITIES.linePattern)?{strokePattern:defaults.linePattern}:{}),
    });
  }
  const known=new Set(Object.values(CAPABILITIES));
  const definitions=new Map();
  function validateList(list){
    if(!Array.isArray(list))throw new TypeError('capabilities must be an array');
    const result=[];
    for(const capability of list){
      if(!known.has(capability))throw new Error('Unknown drawing capability: '+capability);
      if(!result.includes(capability))result.push(capability);
    }
    return Object.freeze(result);
  }
  function register(type,capabilities,options={}){
    if(typeof type!=='string'||!type.trim())throw new TypeError('type is required');
    if(definitions.has(type)&&!options.replace)throw new Error('Already registered: '+type);
    const own=validateList(capabilities);
    const parent=options.extends===undefined?null:resolve(options.extends);
    if(options.extends!==undefined&&!parent)throw new Error('Unknown parent capability profile: '+options.extends);
    if(parent&&parent.type===type)throw new Error('Cannot inherit from self: '+type);
    const excluded=validateList(options.exclude||[]);
    const inherited=parent?parent.capabilities.filter(capability=>!excluded.includes(capability)):[];
    const record=Object.freeze({type,capabilities:validateList([...inherited,...own])});
    definitions.set(type,record);
    return record;
  }
  function resolve(type){
    return definitions.get(type)||null;
  }
  function supports(type,capability){
    if(!known.has(capability))return false;
    const record=resolve(type);
    return !!record&&record.capabilities.includes(capability);
  }
  function list(){return Array.from(definitions.values());}
  function forItem(item){return item&&resolve(item.kind==='numbered-note'?'numbered-note':item.kind==='note'||item.kind==='text-leader'||(!item.kind&&!item.type&&item.leader===true&&!item.originalOCR&&!item.ocrExtracted)?'text-leader':item.kind==='revision-shape'?(item.shape==='cloud'?'revision-cloud':'revision-rectangle'):item.type||item.kind)||null;}
  // Existing note editors are registered as adapters to their shared
  // implementation. No future equipment capability is enabled by default.
  register('numbered-note',[
    CAPABILITIES.componentSelection,CAPABILITIES.independentColor,
    CAPABILITIES.opacity,CAPABILITIES.selectionOverlay,
    CAPABILITIES.highlight,CAPABILITIES.textFormatting,
    CAPABILITIES.textRotation,CAPABILITIES.boxSizing,
    CAPABILITIES.fill,CAPABILITIES.hatch,CAPABILITIES.lineWeight
  ]);
  register('text-leader',[CAPABILITIES.endpoints],{extends:'numbered-note'});
  register('equipment-base',[CAPABILITIES.lineWeight,CAPABILITIES.linePattern,CAPABILITIES.installationStatus,CAPABILITIES.fill,CAPABILITIES.hatch,CAPABILITIES.independentColor,CAPABILITIES.highlight,CAPABILITIES.textFormatting]);
  register('disconnect',[CAPABILITIES.opacity],{extends:'equipment-base'});
  register('revision-shape-base',[CAPABILITIES.selectionOverlay,CAPABILITIES.textFormatting,CAPABILITIES.opacity,CAPABILITIES.independentColor,CAPABILITIES.highlight,CAPABILITIES.textRotation,CAPABILITIES.fill,CAPABILITIES.hatch,CAPABILITIES.lineWeight,CAPABILITIES.linePattern]);
  register('revision-rectangle',[],{extends:'revision-shape-base'});
  register('revision-cloud',[],{extends:'revision-shape-base'});
  return Object.freeze({CAPABILITIES,PROFESSIONAL_DEFAULTS,PROFESSIONAL_LINE_WEIGHTS_MM,LINE_WEIGHT_ROLES_MM,SYMBOL_DIMENSIONS_MM,symbolPaperUnits,LEGACY_LINE_WEIGHT,normalizeLegacyLineWeight,nominalSheetWeightUnits,nominalSheetWeightMm,uniformObjectStrokeUnits,LINE_PATTERNS,linePatternFor,effectivePhysicalWeightMm,physicalLineWeightFor,legacyLineWeightFor,defaultsFor,defaultPhysicalWeight,defaultsForNewEquipment,register,resolve,supports,list,forItem});
});
