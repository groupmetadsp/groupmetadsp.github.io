'use strict';
const projectToolbar=document.createElement('div');projectToolbar.className='project-toolbar';projectToolbar.innerHTML='<label class="project-title">Название расчёта<input id="projectTitle" type="text" maxlength="180" placeholder="Например: корпус 1 · температурные блоки"></label><div class="project-actions"><button id="saveProject" type="button" class="secondary">Сохранить расчёт</button><button id="loadProject" type="button" class="secondary">Загрузить расчёт</button><button id="savePdf" type="button">Сохранить PDF</button></div><div class="report-detail-option"><label class="check"><input type="checkbox" id="includeReportAppendix" aria-describedby="includeReportAppendixHint">Добавить подробное приложение к PDF</label><button class="report-help-button" type="button" aria-label="Пояснение: Добавить подробное приложение к PDF" aria-describedby="includeReportAppendixHint" aria-expanded="false">?</button><span class="report-help-tip" id="includeReportAppendixHint" role="tooltip">В конце отчёта появится развёрнутый ход расчёта с дополнительными формулами и подстановками. Если проверяются оба знака θ₂, в приложении видно сравнение вариантов.</span></div><div class="report-detail-option"><label class="check"><input type="checkbox" id="includeBasementNote" aria-describedby="includeBasementNoteHint">Включить примечание по стенам подвала в PDF</label><button class="report-help-button" type="button" aria-label="Пояснение: Включить примечание по стенам подвала в PDF" aria-describedby="includeBasementNoteHint" aria-expanded="false">?</button><span class="report-help-tip" id="includeBasementNoteHint" role="tooltip">Добавляет справочное примечание по СП 381 для отдельной проверки стен подвалов. Пределы X и Y рассчитываются по СП 63.</span></div><p id="projectStatus" class="meta" role="status" aria-live="polite"></p>';document.querySelector('.heading').after(projectToolbar);
for(const option of projectToolbar.querySelectorAll('.report-detail-option')){
 const button=option.querySelector('.report-help-button');
 const hide=()=>{button.setAttribute('aria-expanded','false');option.classList.add('help-dismissed');};
 button.addEventListener('click',()=>{
  const open=button.getAttribute('aria-expanded')==='true';
  button.setAttribute('aria-expanded',String(!open));
  option.classList.toggle('help-dismissed',open);
 });
 option.addEventListener('keydown',event=>{if(event.key==='Escape')hide();});
 option.addEventListener('pointerleave',()=>option.classList.remove('help-dismissed'));
 option.addEventListener('focusout',event=>{if(!option.contains(event.relatedTarget))hide();});
}
const fileInput=document.createElement('input');fileInput.type='file';fileInput.accept='.json,application/json';fileInput.hidden=true;fileInput.id='projectFile';projectToolbar.append(fileInput);
const fileFields=()=>[...document.querySelectorAll('main input[id], main select[id]')].filter(el=>!['citySearch','projectTitle','projectFile','includeReportAppendix','includeBasementNote'].includes(el.id)&&el.type!=='file');
function stateSpec(){return Object.fromEntries(fileFields().map(el=>[el.id,{type:el.type,options:el.tagName==='SELECT'?[...el.options].map(o=>o.value):undefined}]))}
function projectSnapshot(){return {schema:ProjectState.SCHEMA,version:ProjectState.VERSION,createdAt:new Date().toISOString(),calculatorRevision:'2026-11-30',climateEdition:'СП 131.13330.2025',title:$('projectTitle').value.trim(),cityId:selectedCity.id,fields:Object.fromEntries(fileFields().map(el=>[el.id,el.type==='checkbox'?el.checked:el.value])),overrides:[...overrides],indoorSources:Object.fromEntries(['tiw','tic'].map(id=>[id,$(id).dataset.projectSource||''])),provenance:Object.fromEntries(['tmin','tmax'].map(id=>[id,{source:$(id).dataset.mapSource||'',sheet:$(id).dataset.mapSheetIndex||''}]))}}
function downloadLocalFile(bytes,type,name){const url=URL.createObjectURL(new Blob([bytes],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
const projectFileName=()=>($('projectTitle').value.trim()||'Расчёт температурных швов').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').slice(0,100);
function restoreProject(raw){const data=ProjectState.validate(raw,stateSpec(),CITIES);selectedCity=CITIES.find(c=>c.id===data.cityId);cityChosenForProject=true;
 for(const [id,value]of Object.entries(data.fields)){const el=$(id);if(el.type==='checkbox')el.checked=value;else el.value=value;}
 for(const id of ['tiw','tic']){delete $(id).dataset.projectSource;if(data.indoorSources[id])$(id).dataset.projectSource=data.indoorSources[id];}
 overrides=new Set(data.overrides);$('projectTitle').value=data.title;
 for(const id of ['tmin','tmax']){delete $(id).dataset.mapSource;delete $(id).dataset.mapSheetIndex;if(data.provenance[id].source)$(id).dataset.mapSource=data.provenance[id].source;if(data.provenance[id].sheet)$(id).dataset.mapSheetIndex=data.provenance[id].sheet;}
 syncSolarTables();for(const id of ['type','env'])$(id).dispatchEvent(new Event('change',{bubbles:true}));closeCitySearch();update();$('projectStatus').textContent='Расчёт загружен. Результат пересчитан этой версией калькулятора.';if(raw.fields.basement===true){
  const status=$('projectStatus');
  status.textContent='В старом файле было включено ограничение СП 381. Пределы X/Y пересчитаны по СП 63. Стены подвала проверяются отдельно. ';
  const link=document.createElement('button');
  link.type='button';link.className='under-value-button';link.textContent='Открыть справку по СП 381';
  link.addEventListener('click',()=>{basementDetails.open=true;basementDetails.querySelector('summary').focus();});
  status.append(link);
 }
 return data;
}
let savingLocalFile=false;
async function saveWithLocation({filename,type,extension,description,contents}){
 if(savingLocalFile)return;
 savingLocalFile=true;
 const buttons=[$('saveProject'),$('savePdf')];
 const status=$('projectStatus');
 buttons.forEach(button=>button.disabled=true);
 try {
  let handle;
  if(typeof window.showSaveFilePicker==='function'){
   try {
    handle=await window.showSaveFilePicker({startIn:'downloads',suggestedName:filename,types:[{description,accept:{[type]:[extension]}}]});
   } catch(error){
    if(!['SecurityError','NotSupportedError'].includes(error.name))throw error;
   }
  }
  if(!handle&&!window.confirm('Выбор папки через страницу недоступен. Продолжить загрузку по настройкам браузера?')) {
   status.textContent='Сохранение отменено.';
   return;
  }
  status.textContent='Подготавливаю файл…';
  const data=await contents();
  if(handle){
   const stream=await handle.createWritable();
   try {
    await stream.write(data);
    await stream.close();
   } catch(error){
    await stream.abort().catch(()=>{});
    throw error;
   }
   status.textContent='Файл сохранён · '+handle.name;
  }else{
   downloadLocalFile(data,type,filename);
   status.textContent='Файл передан в загрузки браузера.';
  }
 } catch(error){
  status.textContent=error.name==='AbortError'?'Сохранение отменено.':'Не удалось сохранить файл: '+error.message;
 } finally {
  savingLocalFile=false;
  buttons.forEach(button=>button.disabled=false);
 }
}
$('saveProject').addEventListener('click',()=>{
 const snapshot=projectSnapshot();
 const filename=fileTimestamp(new Date(snapshot.createdAt))+' — '+projectFileName()+'.json';
 return saveWithLocation({filename,type:'application/json',extension:'.json',description:'Файл расчёта',contents:()=>JSON.stringify(snapshot,null,2)});
});
$('loadProject').addEventListener('click',()=>{fileInput.value='';fileInput.click()});fileInput.addEventListener('change',async()=>{const file=fileInput.files[0];if(!file)return;try{if(file.size>1024*1024)throw Error('Файл слишком большой для расчёта.');restoreProject(JSON.parse((await file.text()).replace(/^\uFEFF/,'')))}catch(e){$('projectStatus').textContent='Расчёт не загружен: '+e.message}});
// Only currently required inputs are marked. A missing prerequisite does not make hidden downstream fields mandatory.
const pendingBox=document.createElement('section');pendingBox.id='pendingInputs';pendingBox.className='pending-inputs';document.querySelector('.layout').before(pendingBox);
const pendingAnchor=document.createElement('div');pendingAnchor.className='pending-anchor';pendingBox.before(pendingAnchor);pendingAnchor.append(pendingBox);
let pendingPinEnabled=true,pendingListExpanded=false,pendingIds=[],lastPendingId=null,pendingFrame=0;
function positionPendingPanel(){pendingFrame=0;pendingAnchor.hidden=pendingBox.hidden;if(pendingBox.hidden){pendingBox.classList.remove('is-docked');pendingAnchor.style.height='';pendingBox.style.left=pendingBox.style.width='';return}
 const rect=pendingAnchor.getBoundingClientRect(),dock=pendingPinEnabled&&rect.top<12;
 if(dock){if(!pendingBox.classList.contains('is-docked')){pendingAnchor.style.height=pendingBox.offsetHeight+'px';pendingBox.classList.add('is-docked')}
 pendingBox.style.left=rect.left+'px';pendingBox.style.width=rect.width+'px';
 }else{pendingBox.classList.remove('is-docked');pendingBox.style.left=pendingBox.style.width='';pendingAnchor.style.height='';}
 pendingBox.classList.toggle('list-expanded',pendingListExpanded);const list=pendingBox.querySelector('.pending-list');if(list)list.id='pendingFieldList';
 const toggle=pendingBox.querySelector('[data-pending-action="list"]');if(toggle){toggle.textContent=pendingListExpanded?'Свернуть ⌃':'Подробнее ⌄';toggle.setAttribute('aria-expanded',String(pendingListExpanded));}
 const pin=pendingBox.querySelector('[data-pending-action="pin"]');if(pin)pin.textContent=pendingPinEnabled?(dock?'Вернуть на место':'Отключить закрепление'):'Закрепить при прокрутке';
}
const schedulePendingPosition=()=>{if(!pendingFrame)pendingFrame=requestAnimationFrame(positionPendingPanel)};
window.addEventListener('scroll',schedulePendingPosition,{passive:true});window.addEventListener('resize',schedulePendingPosition);
pendingBox.addEventListener('click',e=>{const result=e.target.closest('[data-result-name]');if(result){const slot=$(result.dataset.resultName+'result'),details=slot.querySelector('.result-details');if(details)details.open=true;slot.scrollIntoView({behavior:'smooth',block:'center'});return;}const b=e.target.closest('[data-pending-action]');if(!b)return;switch(b.dataset.pendingAction){case 'list':pendingListExpanded=!pendingListExpanded;break;case 'pin':pendingPinEnabled=!pendingPinEnabled;break;case 'next':{let index=pendingIds.indexOf(lastPendingId);const id=pendingIds[(index+1)%pendingIds.length];if(id){lastPendingId=id;focusRequired(id)}break;}}positionPendingPanel();});
document.addEventListener('focusin',e=>{if(pendingIds.includes(e.target.id))lastPendingId=e.target.id});

function requiredInputIds(){const p=read(),axes=['X','Y'].map(axis),ids=['designTemp','Xlength','Ylength'];if(p.temperatureSourceManual)ids.push('designTempReason');if(Joints.TYPES[p.type]?.[2])ids.push('Xbracing','Ybracing');if(axes.some(a=>a.useDelta)){
 ids.push('domain','phi');for(const [i,a]of axes.entries())if(a.useDelta)ids.push(['X','Y'][i]+'l',['X','Y'][i]+'h');
 if(p.domain==='ground')ids.push('groundHeating');
 if(p.temperatureMode==='manual')ids.push('tw','tc',...(p.domain==='ground'?[]:['temperatureSource']));else{ids.push('exposure');if(p.exposure){if(p.env===0)ids.push('tiw','tic');if(p.env!==0||p.exposure==='outside')ids.push('tmin','tmax','aI','aVII');if(p.exposure==='outside'){ids.push('theta1','rho','k','solar');if(p.solarManualRequired)ids.push('solarManualSource');}}}
 ids.push(...(p.closureManual?['t0w','t0c']:['tI','tVII']));if((p.domain==='ground'?p.groundHeating==='heated':p.env===0))ids.push('epsilon');}
 return [...new Set(ids)];}
function focusRequired(id){let target=$(id);if(/^[XY]bracing$/.test(id))target=target.closest('.bracing-picker').querySelector('[data-bracing]');for(let parent=target.parentElement;parent;parent=parent.parentElement)if(parent.tagName==='DETAILS')parent.open=true;
 if(['rho','k','solar'].includes(id)){const b=document.querySelector('[data-open-table="'+id+'"]');b.scrollIntoView({behavior:'smooth',block:'center'});b.focus();return}
 target.scrollIntoView({behavior:'smooth',block:'center'});target.focus({preventScroll:true});}
function markPendingInputs(){for(const el of document.querySelectorAll('.needs-value'))el.classList.remove('needs-value');for(const el of document.querySelectorAll('[data-required-message]'))el.remove();for(const el of fileFields()){el.removeAttribute('aria-invalid');if((el.getAttribute('aria-describedby')||'').startsWith('need-'))el.removeAttribute('aria-describedby');}
 const ids=requiredInputIds().filter(id=>$(id)&&$(id).value.trim()==='');const emptyFields=fileFields().filter(el=>!['checkbox','radio','file','hidden'].includes(el.type)&&!el.disabled&&el.value.trim()===''&&el.closest('label')&&!el.closest('[hidden]')&&![...function*(node){for(;node;node=node.parentElement)yield node;}(el)].some(node=>getComputedStyle(node).display==='none'));const markedIds=[...new Set([...ids,...emptyFields.map(el=>el.id)])];for(const id of markedIds){const el=$(id),wrap=el.closest('.guided-field')||el.closest('label');wrap.classList.add('needs-value');const note=document.createElement('small');note.dataset.requiredMessage=id;note.className='required-message';note.textContent=ids.includes(id)?'Нужно задать':'Не задано';el.closest('label').append(note);el.setAttribute('aria-describedby',note.id='need-'+id);}
 if($('designTemp').value!==''&&num('designTemp')< -40)$('designTemp').setAttribute('aria-invalid','true');
 pendingIds=ids;pendingBox.hidden=false;
 const count=ids.length,word=count%100>=11&&count%100<=14?'полей':count%10===1?'поле':count%10>=2&&count%10<=4?'поля':'полей';
 const results=window.lastCalculation?.results||[];
 const summaries=results.map((r,i)=>{const blocked=r.errors.length>0,warning=r.warnings.length>0||r.exceeds,status=blocked||r.exceeds?'error':warning?'warning':'success',description=blocked?'Расчёт заблокирован: нужны данные или не выполнены условия метода':r.warnings.length?'Применимость не подтверждена':r.exceeds?'Длина превышает предел: требуется разделение или специальный расчёт':(window.lastCalculation.axes[i].useDelta?'Длина в пределах расстояния с коэффициентом δ':'Длина в пределах таблицы 10.1а');return '<span class="combined-result result-'+status+'" title="'+esc(description)+'" aria-label="'+esc(['X','Y'][i]+': '+(blocked?'расстояние не определено':fmt(r.limit)+' м')+'. '+description)+'">'+['X','Y'][i]+': '+(blocked?'нужны данные':fmt(r.limit)+' м')+(blocked?' !':r.exceeds?' · превышен':warning?' ⚠':' ✓')+'</span>';}).join('');
 const messages=[...new Set(results.flatMap(r=>[...r.errors,...r.warnings]))];
 pendingBox.innerHTML='<div class="pending-bar"><div class="combined-heading"><strong role="status" aria-live="polite">'+(count?'Осталось заполнить '+count+' '+word:'Результаты расчёта')+'</strong><div class="combined-results">'+summaries+'</div></div><div class="pending-controls">'+(count?'<button type="button" data-pending-action="next">Следующее поле ↓</button>':'')+'<button type="button" class="pending-list-toggle" data-pending-action="list" aria-controls="pendingFieldList" aria-expanded="false">Подробнее ⌄</button><button type="button" data-pending-action="pin">Вернуть на место</button></div></div><div class="pending-list" id="pendingFieldList">'+(count?'<p class="pending-description">Янтарным отмечены необходимые исходные данные.</p>':'')+ids.map(id=>'<button type="button" class="pending-link" data-focus-input="'+id+'">'+esc(id==='Xbracing'?'Расположение связей · X':id==='Ybracing'?'Расположение связей · Y':FIELD_GUIDE[id]?.[0]||$(id).closest('label')?.firstChild?.textContent?.trim()||id)+'</button>').join('')+(messages.length?'<ul class="combined-messages">'+messages.map(m=>'<li>'+esc(m)+'</li>').join('')+'</ul>':'')+results.map((r,i)=>'<div class="combined-detail"><b>Направление '+['X','Y'][i]+'</b><p>'+(r.errors.length?'Расстояние не определено':fmt(r.limit)+' м · '+r.count+' блока(ов) по '+fmt(r.spacing)+' м · '+(r.warnings.length?'применимость не подтверждена':r.exceeds?'требуется разделение или специальный расчёт':'длина укладывается в ограничение'))+'</p><button type="button" class="pending-link" data-result-name="'+['X','Y'][i]+'">Подстановки и результат →</button></div>').join('')+'</div>';

 pendingBox.querySelectorAll('[data-focus-input]').forEach(b=>b.addEventListener('click',()=>{lastPendingId=b.dataset.focusInput;focusRequired(lastPendingId)}));
 positionPendingPanel();
 for(const id of requiredInputIds()){const el=$(id);if(el?.value.trim()!==''&&el.type==='number'&&(!Number.isFinite(Number(el.value))||el.min!==''&&Number(el.value)<Number(el.min)||el.max!==''&&Number(el.value)>Number(el.max))){el.setAttribute('aria-invalid','true');}}
}
window.addEventListener('joints-updated',markPendingInputs);markPendingInputs();
function fileTimestamp(date){
 const parts=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Novosibirsk',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(date);
 const stamp=Object.fromEntries(parts.map(({type,value})=>[type,value]));
 return `${stamp.year}-${stamp.month}-${stamp.day}_${stamp.hour}${stamp.minute}${stamp.second}`;
}
function reportFormulaSteps(trace,p){
 const plain=html=>html.replace(/<sub>(.*?)<\/sub>/g,'_$1').replace(/<sup>(.*?)<\/sup>/g,'^($1)').replace(/<[^>]+>/g,'');
 const registry=normativeFormulas.map(([ref,formula,terms])=>[ref,ref==='10.1г'?'δ_l = l / (9h)':plain(formula),terms.map(([symbol,description])=>plain(symbol)+' — '+description)]);
 const definitions={
  '13.1':['Δt_w = t_w − t_0c','Δt_w — нормативное изменение температуры в тёплый период, °C','t_w — средняя по сечению температура в тёплый период, °C','t_0c — начальная температура замыкания в холодный период, °C'],
  '13.2':['Δt_c = t_c − t_0w','Δt_c — нормативное изменение температуры в холодный период, °C','t_c — средняя по сечению температура в холодный период, °C','t_0w — начальная температура замыкания в тёплый период, °C'],
  '13.3':['t_ec = t_min + 0,5 A_I','t_ec — средняя суточная температура наружного воздуха в холодный период, °C','t_min — температура по карте 4 приложения Е, °C','A_I — средняя суточная амплитуда наиболее холодного месяца по СП 131, °C'],
  '13.4':['t_ew = t_max − 0,5 A_VII','t_ew — средняя суточная температура наружного воздуха в тёплый период, °C','t_max — температура по карте 5 приложения Е, °C','A_VII — средняя суточная амплитуда наиболее тёплого месяца по СП 131, °C'],
  '13.8':['γ_f = 1,1','γ_f — коэффициент надёжности по нагрузке для температурных климатических воздействий. Расчётное изменение равно нормативному, умноженному на γ_f.']
 };
 return trace.map(line=>{
  const references=[...line.matchAll(/\((?:п\.\s*)?((?:10|13)\.\d+[а-д]?)(?:\s*[,);])/g)].map(match=>match[1]);
  for(const ref of ['13.2','13.4','13.10','13.8'])if(line.includes(', '+ref+')')||line.includes('; γ_f')&&ref==='13.8')references.push(ref);
  const formulas=registry.filter(([ref])=>references.includes(ref)).map(([ref,formula,terms])=>({label:'Формула ('+ref+') · СП '+(ref.startsWith('10.')?'63':'20'),formula,terms}));
  for(const ref of new Set(references)){if(!definitions[ref])continue;const [formula,...terms]=definitions[ref];formulas.push({label:'СП 20 · '+(ref==='13.8'?'п. ':'формула ')+ref,formula,terms});}
  if(line.includes('табл. 13.1')&&/^t_w/.test(line)){
   const protectedElement=p.exposure==='inside';
   const formula=protectedElement?(p.env===0?'t_w = t_iw, t_c = t_ic':'t_w = t_ew, t_c = t_ec'):p.env===0?'t_w = t_iw + 0,6(t_ew − t_iw) ± θ_2 + θ_4; t_c = t_ic + 0,6(t_ec − t_ic) − 0,5θ_2':'t_w = t_ew + θ_1 + θ_4; t_c = t_ec − 0,5θ_1';
   const terms=['t_w, t_c — средние по сечению температуры конструкции в тёплый и холодный периоды, °C'];
   if(formula.includes('t_iw'))terms.push('t_iw, t_ic — температуры внутреннего воздуха по проекту, °C');
   if(formula.includes('t_ew'))terms.push('t_ew, t_ec — средние суточные температуры наружного воздуха из предыдущего шага, °C');
   if(formula.includes('θ_1')||formula.includes('θ_2'))terms.push((formula.includes('θ_1')?'θ_1':'θ_2')+' — приращение от суточных колебаний по табл. 13.2, °C');
   if(formula.includes('θ_4'))terms.push('θ_4 — приращение от солнечного нагрева по формуле (13.7), °C');
   formulas.push({label:'Температуры конструкции · таблица 13.1 СП 20',formula,terms});
  }
  if(line.startsWith('L = min('))formulas.push({label:'Ограничение расстояния · СП 63, п. 10.2.3',formula:'L = min(L_табл × δ, L_пред)',terms:['L_табл — исходное расстояние из таблицы 10.1а, м','δ — коэффициент увеличения из предыдущих шагов','L_пред — предельное расстояние для выбранного типа конструкций и теплового режима по п. 10.2.3, м']});
  return {formulas,substitution:readableFormula(line)};
 });
}
function splitReportTrace(trace){
 const common=line=>/^(?:t[₀_]|θ₄|Нормативные изменения|Δt_w)/.test(line);
 return {thermal:trace.filter(common),axis:trace.filter(line=>!common(line))};
}
function calculationReportModel(createdAt=new Date()){const {p,axes,results}=window.lastCalculation;const inputs=calculationInputRows(p,axes);
 const selectedText=id=>$(id).selectedOptions?.[0]?.textContent||$(id).value;
 if(axes.some(a=>a.useDelta)){inputs.push(['Метод определения температур',p.domain==='ground'?'Ручной ввод нормативных температур конструкции':selectedText('temperatureMode'),p.domain==='ground'?'Для конструкций в грунте':'Выбор пользователя'],['Часть сооружения',selectedText('domain'),'По проекту']);if(p.temperatureMode==='auto')inputs.push(['Защита от солнечной радиации',selectedText('exposure'),'По проекту']);if(p.temperatureMode==='manual')inputs.push(['Источник tw / tc',p.temperatureSource||'Ввод пользователя · источник не указан','Ручной ввод']);if(p.domain==='ground')inputs.push(['Тепловой режим',selectedText('groundHeating'),'По проекту']);}

 const closureSources=p.closureManual
  ? ['Начальные температуры замыкания. Источник: '+closureOrigin(p)+'. t₀w — тёплый период, '+exactNumber(p.t0w)+' °C, t₀c — холодный период, '+exactNumber(p.t0c)+' °C.']
  : [['tVII','tⅦ','июль'],['tI','tⅠ','январь']].map(([id,symbol,month])=>{
   const origin=overrides.has(id)?'введено пользователем':'СП 131.13330.2025, табл. 7.1, '+selectedCity.name+' · '+selectedCity.region;
   return symbol+' — среднемесячная температура воздуха за '+month+': '+exactNumber(p[id])+' °C ('+origin+').';
  });
 const traces=results.map(r=>splitReportTrace(r.trace));
 const compactTraces=results.map(r=>splitReportTrace(r.governingTrace||r.trace));
 const thermalSteps=reportFormulaSteps([...new Set(traces.flatMap(trace=>trace.thermal))],p);
 const compactThermalSteps=reportFormulaSteps([...new Set(compactTraces.flatMap(trace=>trace.thermal))],p);
 if(axes.some(a=>a.useDelta))for(const steps of [thermalSteps,compactThermalSteps])steps.unshift(...closureSources.map(substitution=>({formulas:[],substitution})));
 const incomplete=results.some(r=>r.errors.length||r.warnings.length);
 return {title:$('projectTitle').value.trim()||'Расчёт температурных блоков',createdAt,date:new Intl.DateTimeFormat('ru-RU',{timeZone:'Asia/Novosibirsk',dateStyle:'long',timeStyle:'medium'}).format(createdAt)+' (Новосибирск)',incomplete,inputs,basementNote:$('includeBasementNote').checked,thermalSteps,compactThermalSteps,includeAppendix:$("includeReportAppendix").checked,
 assumptions:'Методика: СП 63.13330.2018 с изменениями 1, 2, п.10.2.3, таблица 10.1а, формулы (10.1а)–(10.1д). Температурные воздействия: СП 20.13330.2016 с изменениями 1–6, раздел 13. Климатические данные: СП 131.13330.2025. '+calculationRules(p,axes),
 conditions:['Температура для проверки: '+exactNumber(p.designTemp)+' °C; требуется не ниже −40 °C.',"Окончательное расположение постоянных и временных швов назначают с учётом конструктивных особенностей и последовательности работ по п. 10.2.3 СП 63.",'При δ нужны каркасная схема, отсутствие мостовых кранов и связи в рассматриваемом направлении с соблюдением примечания к таблице 10.1а.'],
 axes:results.map((r,i)=>{const a=axes[i],name=['X','Y'][i];return {name,length:exactNumber(a.length),limit:r.errors.length?'—':fmt(r.limit),status:r.errors.length?'Расчёт заблокирован':r.warnings.length?'Применимость не подтверждена':r.exceeds?'Предел превышен':a.useDelta?'Длина в пределах с δ':'Длина в пределах таблицы 10.1а',inputs:'Длина L'+name+' = '+exactNumber(a.length)+' м. '+(a.useDelta?'Применяется δ; l = '+exactNumber(a.l)+' м, h = '+exactNumber(a.h)+' м.':'Применяется табличный предел без δ.'),steps:reportFormulaSteps(traces[i].axis,p),compactSteps:reportFormulaSteps(compactTraces[i].axis,p),signComparison:r.signVariants?.map(v=>[(v.sign===1?'+':'−')+'θ₂'+(v.sign===r.governingSign?' · принят':''),fmt(v.tw),fmt(v.dw),fmt(v.delta),fmt(v.limit)]),usesDelta:a.useDelta,exceeds:r.exceeds,comparison:r.errors.length?'':r.exceeds&&fmt(a.length)===fmt(r.limit)?fmt(a.length)+' м · предел '+fmt(r.limit)+' м превышен до округления':fmt(a.length)+(r.exceeds?' > ':' ≤ ')+fmt(r.limit)+' м',errors:r.errors,warnings:r.warnings,blocks:r.errors.length?'':'N = ceil('+blockOperands(a.length,r.limit)+') = '+r.count+'; шаг = '+exactNumber(a.length)+' / '+r.count+' = '+fmt(r.spacing)+' м; внутренних швов: '+r.joints+'.',conclusion:r.errors.length?'':r.warnings.length?'Справочное расстояние '+fmt(r.limit)+' м; применимость не подтверждена.':'Предельное расстояние без специального расчёта: '+fmt(r.limit)+' м. '+(r.exceeds?'Вся длина не укладывается в предел: требуется разделение или специальный расчёт.':(a.useDelta?'Расстояние соответствует пределу с коэффициентом δ.':'Длина в пределах таблицы 10.1а.'))}}),
 conclusions:results.map((r,i)=>['X','Y'][i]+': '+(r.errors.length?'расстояние не определено.':r.warnings.length?'применимость не подтверждена; значение '+fmt(r.limit)+' м справочное.':'принятое предельное расстояние '+fmt(r.limit)+' м; равномерное деление: '+r.count+' блока(ов) по '+fmt(r.spacing)+' м.'))};
}
$('savePdf').addEventListener('click',()=>{
 const model=calculationReportModel();
 const filename=fileTimestamp(model.createdAt)+' — '+projectFileName()+'.pdf';
 return saveWithLocation({filename,type:'application/pdf',extension:'.pdf',description:'Отчёт PDF',contents:()=>createCalculationPdf(model)});
});
window.JointsProject={snapshot:projectSnapshot,restore:restoreProject,report:calculationReportModel,required:requiredInputIds};

// The print button uses exactly the same PDF as Save PDF, never the calculator page.
$('print').addEventListener('click',async()=>{
 const button=$('print'),reportWindow=window.open('','_blank');
 if(!reportWindow){$('projectStatus').textContent='Браузер заблокировал окно отчёта. Разрешите его открытие или сохраните PDF отдельной кнопкой.';return}
 reportWindow.document.write('<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Печать отчёта</title><style>html,body{margin:0;height:100%;font:14px Segoe UI,sans-serif;background:#f3f0e8;color:#343b38}body{display:flex;flex-direction:column}header{display:flex;align-items:center;gap:16px;padding:10px 16px;border-bottom:1px solid #d9d5cb}button{padding:8px 16px;border:1px solid #bcb7ab;border-radius:6px;background:white;color:#343b38;cursor:pointer}p{margin:0;flex:1}iframe{width:100%;flex:1;border:0;background:white}@media print{header{display:none}}</style></head><body><header><p id="reportPrintStatus">Формируется PDF-отчёт…</p><button id="printPdfAgain" disabled>Выбрать принтер</button></header></body></html>');reportWindow.document.close();reportWindow.opener=null;
 button.disabled=true;button.textContent='Формирую отчёт…';
 try{
  const model=calculationReportModel(),bytes=await createCalculationPdf(model);if(reportWindow.closed)return;
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));reportWindow.document.title=model.title+' · PDF-отчёт';
  const frame=reportWindow.document.createElement('iframe');frame.title='PDF-отчёт с исходными данными и ходом расчёта';
  const status=reportWindow.document.getElementById('reportPrintStatus'),again=reportWindow.document.getElementById('printPdfAgain');
  const printPdf=()=>{try{frame.contentWindow.focus();frame.contentWindow.print();status.textContent='PDF-отчёт. Выберите принтер в окне печати.'}catch(e){status.textContent='PDF открыт. Используйте кнопку печати в панели просмотра PDF.'}};
  again.addEventListener('click',printPdf);frame.addEventListener('load',()=>{again.disabled=false;status.textContent='PDF-отчёт готов.';printPdf()},{once:true});frame.src=url;reportWindow.document.body.append(frame);
  const cleanup=setInterval(()=>{if(reportWindow.closed){clearInterval(cleanup);URL.revokeObjectURL(url)}},2000);
  $('projectStatus').textContent='Открыт PDF-отчёт и вызвано окно выбора принтера.';
 }catch(e){if(!reportWindow.closed)reportWindow.document.getElementById('reportPrintStatus').textContent='Не удалось сформировать PDF: '+e.message;$('projectStatus').textContent='Ошибка формирования отчёта: '+e.message}
 finally{button.disabled=false;button.textContent='Печать отчёта'}
});

// Compact cards retain their full explanations beside the inputs.
function compactResultCards(){for(const name of ['X','Y']){const card=$(name+'result').querySelector('.result');if(!card||card.querySelector('.result-details'))continue;const details=document.createElement('details');details.className='result-details';const summary=document.createElement('summary');summary.textContent='Причины и подробности';details.append(summary);for(const node of [...card.children])if(!node.matches('h3,.big,.status,.result-action'))details.append(node);card.append(details);}}
window.addEventListener('joints-updated',compactResultCards);compactResultCards();
