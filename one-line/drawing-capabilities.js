/*
 * Shared drawing capability registration (staging).
 * This module is intentionally independent of the monolithic editor. It does
 * not create UI controls or mutate saved drawings.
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
    endpoints:'endpoints'
  });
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
    const record=Object.freeze({type,capabilities:validateList(capabilities)});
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
  function forItem(item){return item&&resolve(item.kind==='numbered-note'?'numbered-note':item.kind==='note'||item.kind==='text-leader'?'text-leader':item.type||item.kind)||null;}
  // Existing note editors are registered as adapters to their shared
  // implementation. No future equipment capability is enabled by default.
  register('numbered-note',[
    CAPABILITIES.componentSelection,CAPABILITIES.independentColor,
    CAPABILITIES.opacity,CAPABILITIES.selectionOverlay,
    CAPABILITIES.highlight,CAPABILITIES.textFormatting,
    CAPABILITIES.textRotation,CAPABILITIES.boxSizing,
    CAPABILITIES.fill,CAPABILITIES.hatch
  ]);
  register('text-leader',[
    CAPABILITIES.componentSelection,CAPABILITIES.independentColor,
    CAPABILITIES.opacity,CAPABILITIES.selectionOverlay,
    CAPABILITIES.highlight,CAPABILITIES.textFormatting,
    CAPABILITIES.textRotation,CAPABILITIES.boxSizing,
    CAPABILITIES.fill,CAPABILITIES.hatch,CAPABILITIES.endpoints
  ]);
  return Object.freeze({CAPABILITIES,register,resolve,supports,list,forItem});
});
