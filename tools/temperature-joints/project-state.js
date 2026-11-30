(function(root){
'use strict';
const SCHEMA='joints-project',VERSION=1;
function validate(data,spec,cities){
 if(!data||![SCHEMA,'meta-joints-project'].includes(data.schema)||data.version!==VERSION)throw Error('Это не поддерживаемый файл расчёта (версия 1).');
 if(typeof data.cityId!=='string'||!cities.some(c=>c.id===data.cityId))throw Error('Населённый пункт из файла отсутствует в этой версии базы.');
 if(!data.fields||typeof data.fields!=='object'||Array.isArray(data.fields))throw Error('В файле нет исходных данных.');
 const values=Object.create(null);
 for(const [id,rule]of Object.entries(spec)){
  const v=data.fields[id]===undefined&&['solarInterpolationSource','groundClosureSource'].includes(id)?'':data.fields[id];if(v===undefined)throw Error('В файле отсутствует параметр '+id+'.');
  if(rule.type==='checkbox'){if(typeof v!=='boolean')throw Error('Неверный переключатель '+id);}
  else{if(typeof v!=='string'||v.length>3000)throw Error('Неверное значение '+id);if(rule.type==='number'&&v!==''&&!Number.isFinite(Number(v)))throw Error('Нечисловое значение '+id);if(rule.options&&!rule.options.includes(v))throw Error('Неизвестный вариант '+id);}
  values[id]=v;
 }
 const overrides=data.overrides;if(!Array.isArray(overrides)||overrides.some(x=>!['tI','tVII','aI','aVII','phi','designTemp'].includes(x)))throw Error('Некорректные отметки ручного ввода.');
 const provenance={};for(const id of ['tmin','tmax']){const row=data.provenance?.[id]||{};if(typeof(row.source||'')!=='string'||(row.source||'').length>1000||!['','0','1','2'].includes(String(row.sheet??'')))throw Error('Некорректный источник карты');provenance[id]={source:row.source||'',sheet:String(row.sheet??'')};}
 const indoorSources={};for(const id of ['tiw','tic']){const source=data.indoorSources?.[id]??'';if(typeof source!=='string'||source.length>1500)throw Error('Некорректное основание температуры помещения');indoorSources[id]=source;}
 return {indoorSources,cityId:data.cityId,fields:values,overrides:[...new Set(overrides)],provenance,title:typeof data.title==='string'?data.title.slice(0,180):''};
}
const api={SCHEMA,VERSION,validate};if(typeof module!=='undefined')module.exports=api;root.ProjectState=api;
})(typeof globalThis!=='undefined'?globalThis:this);
