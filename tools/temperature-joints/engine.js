/* Pure calculation functions, shared by UI and boundary tests. */
(function(root){
'use strict';
const TYPES=[
 ['Бетонные сборные',[40,35,30],false,'precast'],
 ['Бетонные монолитные с конструктивным армированием',[30,25,20],false,'mono'],
 ['Бетонные монолитные без конструктивного армирования',[20,25,10],false,'mono'],
 ['ЖБ сборные каркасные одноэтажные',[72,60,48],true,'precast'],
 ['ЖБ сборные каркасные многоэтажные',[60,50,40],true,'precast'],
 ['ЖБ монолитные и сборно-монолитные каркасные',[50,40,30],true,'mono'],
 ['ЖБ монолитные и сборно-монолитные стеновые',[40,30,25],false,'mono']
];
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const isHeated=p=>p.domain==='ground'?p.groundHeating==='heated':p.env===0;
function thermal(p){
 const errors=[],trace=[];
 if(!['above','ground'].includes(p.domain))errors.push('Укажите расположение конструкции: надземная или в грунте');
 if(!['auto','manual'].includes(p.temperatureMode))errors.push('Не выбран способ определения температур');
 if(p.temperatureMode==='auto'&&!['inside','outside'].includes(p.exposure))errors.push('Не выбрано воздействие солнечной радиации');
 if(p.temperatureMode==='auto'&&p.exposure==='outside'&&p.solarManualRequired&&!String(p.solarManualSource||'').trim())errors.push('Укажите источник ручных значений ρ / k / Smax');
 if(p.temperatureMode==='manual'&&p.domain!=='ground'&&!String(p.temperatureSource||'').trim())errors.push('Укажите источник нормативных температур t_w и t_c');
 if(p.domain==='ground'&&(p.temperatureMode!=='manual'||!p.closureManual))errors.push('Для конструкций в грунте задайте температуры эксплуатации и замыкания по данным грунта (СП 20, 13.4, 13.6)');
 if(errors.length)return {errors,trace,dw:NaN,dc:NaN};
 if(p.temperatureMode==='auto'&&p.env===0){if(!finite(p.tiw))errors.push('Введите температуру воздуха в помещении летом, tᵢw');if(!finite(p.tic))errors.push('Введите температуру воздуха в помещении зимой, tᵢc');}
 if(!p.closureManual)for(const k of ['tI','tVII'])if(!finite(p[k]))errors.push('Не задана температура '+k);
 let t0w=p.t0w,t0c=p.t0c;
 if(!p.closureManual){t0w=.8*p.tVII+.2*p.tI;t0c=.2*p.tVII+.8*p.tI;trace.push(`t₀w = 0,8 × ${p.tVII} + 0,2 × ${p.tI} = ${t0w}; t₀c = 0,2 × ${p.tVII} + 0,8 × ${p.tI} = ${t0c} °C (13.9, 13.10)`)}
 let tw=p.tw,tc=p.tc;
 if(p.temperatureMode==='auto'){
  if(p.exposure==='inside'&&p.env===0){tw=p.tiw;tc=p.tic;trace.push(`t_w = t_iw = ${tw}; t_c = t_ic = ${tc} °C (табл. 13.1, защищённые внутренние конструкции)`)}
  else{
   for(const k of ['tmin','tmax','aI','aVII'])if(!finite(p[k]))errors.push('Не задано '+k+' (СП 20, п. 13.4)');
   if(p.aI<0||p.aVII<0)errors.push('Суточная амплитуда не может быть отрицательной');
   if(p.tmin>p.tmax)errors.push('t_min не может превышать t_max');
   const tew=p.tmax-.5*p.aVII,tec=p.tmin+.5*p.aI;
   trace.push(`t_ew = ${p.tmax} − 0,5 × ${p.aVII} = ${tew}; t_ec = ${p.tmin} + 0,5 × ${p.aI} = ${tec} °C (13.3, 13.4)`);
   if(p.exposure==='inside'){tw=tew;tc=tec}
   else{
    if(![2,6,8].includes(p.theta1))errors.push('Не выбрана толщина по табл. 13.2');
    for(const k of ['rho','solar','k'])if(!finite(p[k])||p[k]<0)errors.push('Не задан параметр солнечной радиации '+k);
    if(p.env===0&&![1,-1].includes(p.sign))errors.push('Не выбран знак θ₂');
    if(p.rho>1)errors.push('ρ должно быть от 0 до 1');
    const theta2=p.theta1===8?6:p.theta1===6?4:2,theta4=.05*p.rho*p.solar*p.k;
    trace.push(`θ₄ = 0,05 × ${p.rho} × ${p.solar} × ${p.k} = ${theta4} °C (13.7); θ₁=${p.theta1}, θ₂=${theta2} °C (табл. 13.2)`);
    if(p.env===0){tw=p.tiw+.6*(tew-p.tiw)+p.sign*theta2+theta4;tc=p.tic+.6*(tec-p.tic)-.5*theta2;trace.push(`t_w = ${p.tiw} + 0,6 × (${tew} − ${p.tiw}) + (${p.sign}) × ${theta2} + ${theta4} = ${tw}; t_c = ${p.tic} + 0,6 × (${tec} − ${p.tic}) − 0,5 × ${theta2} = ${tc} °C (табл. 13.1)`)}
    else{tw=tew+p.theta1+theta4;tc=tec-.5*p.theta1;trace.push(`t_w = ${tew} + ${p.theta1} + ${theta4} = ${tw}; t_c = ${tec} − 0,5 × ${p.theta1} = ${tc} °C (табл. 13.1)`)}
   }
   trace.push(`t_w = ${tw}; t_c = ${tc} °C (табл. 13.1)`);
  }
 }
 for(const [k,v]of Object.entries({tw,tc,t0w,t0c}))if(!finite(v))errors.push('Не задано '+k);
 if(errors.length)return {errors:[...new Set(errors.filter(e=>p.temperatureMode==='manual'||!e.startsWith('Не задано tw')&&!e.startsWith('Не задано tc')||errors.every(x=>x.startsWith('Не задано tw')||x.startsWith('Не задано tc'))))],trace:[],dw:NaN,dc:NaN};
 const dw=1.1*(tw-t0c),dc=1.1*(tc-t0w);
 if(!finite(dw)||!finite(dc))errors.push('Температурные изменения не определены');
 if(isHeated(p)&&dw<0)errors.push('Для (10.1б) ожидается Δt_w ≥ 0. Проверьте температуры эксплуатации и замыкания');
 if(!isHeated(p)&&dc>=0)errors.push('Для (10.1в) ожидается охлаждение Δt_c < 0. Проверьте температуры эксплуатации и замыкания');
 trace.push(`Нормативные изменения: Δt_w,n = ${tw} − ${t0c} = ${tw-t0c} °C; Δt_c,n = ${tc} − ${t0w} = ${tc-t0w} °C (13.1), (13.2) СП 20`);
 trace.push(`Δt_w = 1,1 × (${tw} − ${t0c}) = ${dw} °C; Δt_c = 1,1 × (${tc} − ${t0w}) = ${dc} °C (13.1, 13.2; γ_f=1,1 по 13.8)`);
 return {errors,trace,dw,dc,tw,tc,t0w,t0c};
}
function calculate(p,a){
 if(a.useDelta&&p.signAuto&&p.env===0&&p.exposure==='outside'&&p.temperatureMode==='auto'){
  const plus=calculate({...p,signAuto:false,sign:1},a),minus=calculate({...p,signAuto:false,sign:-1},a);
  if(plus.errors.length||minus.errors.length)return {errors:[...new Set([...plus.errors,...minus.errors])],warnings:[...new Set([...plus.warnings,...minus.warnings])],trace:[...plus.trace,...minus.trace],base:plus.base,limit:null};
  const chosen=plus.limit<=minus.limit?plus:minus;const governingSign=plus.limit<=minus.limit?1:-1;
  return {...chosen,governingSign,governingTrace:chosen.trace,signVariants:[{sign:1,limit:plus.limit,delta:plus.delta,tw:plus.thermal.tw,dw:plus.thermal.dw},{sign:-1,limit:minus.limit,delta:minus.delta,tw:minus.thermal.tw,dw:minus.thermal.dw}],trace:['Вариант +θ₂',...plus.trace,'Вариант −θ₂',...minus.trace,`Табл.13.1: проверены оба знака θ₂. Плюс: L=${plus.limit} м, δ=${plus.delta}; минус: L=${minus.limit} м, δ=${minus.delta}. Принят знак ${governingSign===1?'+':'−'} по меньшему расстоянию; при равенстве — плюс.`,'Далее для разделения на блоки принят определяющий вариант.']};
 }

 const type=TYPES[p.type],errors=[],warnings=[],trace=[];
 if(!type||![0,1,2].includes(p.env))return {errors:['Не выбрана система или среда'],warnings,trace};
 if(p.domain==='ground'&&p.env!==0)errors.push('Для конструкций в грунте выбирайте первую колонку таблицы 10.1а');
 if(!finite(a.length)||a.length<=0)errors.push('Длина здания должна быть положительной');
 if(!finite(p.designTemp))errors.push('Не задана расчётная температура наружного воздуха');
 else if(p.designTemp< -40)errors.push('Ниже −40 °C: табличный метод без расчёта неприменим');
 if(p.temperatureSourceManual&&!String(p.designTempReason||'').trim())errors.push('Укажите источник температуры холодной пятидневки обеспеченностью 0,92');
 if(type[2]&&!['none','middle','other'].includes(a.bracing))errors.push('Не выбрано расположение связей');
 if(type[2]&&a.bracing==='other')errors.push('Связи вне середины блока: условие примечания к табл. 10.1а не выполнено');

 const base=type[1][p.env];let delta=1,raw=null,cap=null,limit=base,thermalResult=null;
 trace.push(`L_табл = ${base} м (табл. 10.1а, ${type[0]})`);
 if(a.useDelta){
  const heated=isHeated(p);
  if(p.domain==='ground'&&!['heated','unheated'].includes(p.groundHeating))errors.push('Для конструкции в грунте укажите тепловой режим здания или сооружения для выбора формулы δ');
  if(!type[2])errors.push('δ допускается только для каркасных зданий');
   if(a.crane)errors.push('При мостовых кранах δ неприменим');
  if(a.bracing!=='middle')errors.push('Для δ нужны связи в рассматриваемом направлении и соблюдение примечания к таблице');
  if(!finite(a.l)||a.l<=0||!finite(a.h)||a.h<=0)errors.push('l и h должны быть положительными, в метрах');
  if(!finite(p.phi)||p.phi<0||p.phi>100)errors.push('Влажность должна быть от 0 до 100 %');
  if(heated&&(!finite(p.epsilon)||p.epsilon<0))errors.push('Некорректное относительное удлинение ε');
  thermalResult=thermal(p);errors.push(...thermalResult.errors);trace.push(...thermalResult.trace);
  const den=heated?thermalResult.dw+p.epsilon*1e5:Math.abs(thermalResult.dc);
  if(!thermalResult.errors.length&&(!finite(den)||den<=0))errors.push('Знаменатель температурного коэффициента должен быть больше нуля');
  if(!errors.length){
   const dt=(heated?50:60)/den,dl=a.l/(9*a.h),df=Math.min(1,.4+.01*p.phi);
   raw=dt*dl*df;delta=Math.max(1,raw);cap=type[3]==='precast'?(heated?150:120):(heated?90:72);limit=Math.min(base*delta,cap);
   trace.push(`δ_Δt = ${heated?'50 / (Δt_w + ε × 10⁵)':'60 / |Δt_c|'} = ${heated?'50 / ('+thermalResult.dw+' + '+p.epsilon+' × 10⁵)':'60 / |'+thermalResult.dc+'|'} = ${dt} (${heated?'10.1б':'10.1в'})`, `δ_l = ${a.l} / (9 × ${a.h}) = ${dl} (10.1г)`,`δ_φ = min(1; 0,4 + 0,01 × ${p.phi}) = ${df} (10.1д)`,`δ = max(1; ${dt} × ${dl} × ${df}) = ${delta} (10.1а)`,`L = min(${base} × ${delta}; ${cap}) = ${limit} м (п. 10.2.3)`);
  }
 }
 if(errors.length)return {errors:[...new Set(errors)],warnings,trace,base,limit:null};
 if(!finite(limit)||limit<=0||!finite(delta))return {errors:['Расстояние или коэффициент выходит за пределы числовой точности. Проверьте данные'],warnings,trace,base,limit:null};
 const count=Math.ceil(a.length/limit),spacing=a.length/count;
 if(!Number.isSafeInteger(count)||count<1||!finite(spacing))return {errors:['Число блоков выходит за пределы точности. Проверьте длину здания'],warnings,trace,base,limit:null};
 return {errors,warnings,trace,base,delta,raw,cap,limit,count,spacing,joints:count-1,exceeds:a.length>limit,ok:!warnings.length&&a.length<=limit,thermal:thermalResult};
}
const api={TYPES,thermal,calculate};if(typeof module!=='undefined')module.exports=api;root.Joints=api;
})(typeof globalThis!=='undefined'?globalThis:this);
