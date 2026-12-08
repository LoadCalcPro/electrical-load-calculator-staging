/* Shared LoadCalcPro X editable file contract. */
(function(root){
 'use strict';
 const types=Object.freeze({panel:'Panel Schedule',plan:'Plan View',one:'Line Diagram',ladder:'Ladder Diagram',suite:'Complete Drawing Suite'});
 function assertType(type){if(!Object.prototype.hasOwnProperty.call(types,type))throw new Error('Unsupported LoadCalcPro X file type');}
 function encode(type,data){assertType(type);return JSON.stringify({format:'LoadCalcProX',version:1,fileType:type,data});}
 function decode(text,expected){
  assertType(expected);
  const file=JSON.parse(text);
  if(!file||file.format!=='LoadCalcProX'||file.version!==1)throw new Error('Unsupported LoadCalcPro X file format or version.');
  assertType(file.fileType);
  if(file.fileType!==expected)throw new Error('This file contains '+types[file.fileType]+'. Open it in '+types[file.fileType]+', not '+types[expected]+'.');
  if(!file.data||typeof file.data!=='object'||Array.isArray(file.data))throw new Error('Invalid LoadCalcPro X file data.');
  return file.data;
 }
 function filename(name){return (String(name||'Untitled').replace(/\.lcpx$/i,'').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').trim().replace(/[. ]+$/g,'')||'Untitled')+'.lcpx';}
 const pickerTypes=type=>{assertType(type);return [{description:'LoadCalcPro X — '+types[type],accept:{'application/x-loadcalcpro-project':['.lcpx']}}];};
 async function pickOpen(type){
  if(typeof root.showOpenFilePicker!=='function')return null;
  try{const [handle]=await root.showOpenFilePicker({types:pickerTypes(type),multiple:false,excludeAcceptAllOption:true});return handle||null;}
  catch(e){if(['SecurityError','NotAllowedError','TypeError'].includes(e.name))return null;throw e;}
 }
 async function pickSave(type,name){
  if(typeof root.showSaveFilePicker!=='function')return null;
  try{return await root.showSaveFilePicker({types:pickerTypes(type),suggestedName:filename(name),excludeAcceptAllOption:true});}
  catch(e){if(['SecurityError','NotAllowedError','TypeError'].includes(e.name))return null;throw e;}
 }
 const api=Object.freeze({types,encode,decode,filename,pickerTypes,pickOpen,pickSave});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.LCPXFile=api;
})(typeof globalThis!=='undefined'?globalThis:this);
