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
 const api=Object.freeze({types,encode,decode,filename});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.LCPXFile=api;
})(typeof globalThis!=='undefined'?globalThis:this);
