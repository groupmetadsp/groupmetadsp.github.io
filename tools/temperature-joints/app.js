'use strict';
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),fmt=x=>Number.isFinite(x)?new Intl.NumberFormat('ru-RU',{maximumFractionDigits:3}).format(x):'—';
const num=id=>$(id).value.trim()===''?NaN:Number($(id).value),bool=id=>$(id).checked;
let selectedCity=CITIES.find(c=>c.name==='Новосибирск'),overrides=new Set();
$('type').innerHTML=Joints.TYPES.map((t,i)=>`<option value="${i}">${esc(t[0])}</option>`).join('');$('type').value='5';
$('axes').innerHTML=['X','Y'].map((a,i)=>`<div class="axis"><h3>Направление ${a}</h3><label>Длина здания L${a}, м<input id="${a}length" type="number" step="any" min="0" value="${i?21:60}"></label><label>Расположение связей<select id="${a}bracing"><option value="">Задайте расположение связей</option><option value="none">Связей нет</option><option value="middle">Связи расположены в середине температурного блока</option><option value="other">Вне середины блока</option></select></label><label class="check"><input id="${a}useDelta" type="checkbox">Применить коэффициент δ</label><div id="${a}deltaFields" hidden><div class="fields"><label>l — длина колонны между точками закрепления, м<input id="${a}l" type="number" step="any" min="0" placeholder="Например: 3,6"></label><label>h — высота сечения колонны в направлении ${a}, м<input id="${a}h" type="number" step="any" min="0" placeholder="Например: ${i?'0,4':'0,3'}"></label></div><label class="check"><input id="${a}crane" type="checkbox">Есть мостовые краны</label><p class="meta">СП 63, п. 10.2.3, формула (10.1г). Для направления ${a} задайте высоту сечения колонны именно в этом направлении.</p></div></div>`).join('');
// Keep each direction's inputs and result together.
const layout=document.querySelector('.layout'),inputs=document.querySelector('.inputs'),workspace=document.querySelector('.workspace');
const axesCard=$('axes').closest('article'),planCard=$('plan').closest('article'),oldResults=$('results').closest('article'),materials=$('trace').closest('article'),thermalCard=$('temperatureMode').closest('article');
const reference=document.createElement('section');reference.className='reference-materials';layout.after(reference);
const disclosure=(title,node)=>{const d=document.createElement('details');d.className='card disclosure';const summary=document.createElement('summary');summary.textContent=title;d.append(summary,node);reference.append(d);return d};
workspace.prepend(axesCard);axesCard.classList.add('direction-card');axesCard.querySelector('h2').textContent='Направления и результаты';
for(const [i,a]of ['X','Y'].entries()){const slot=document.createElement('div');slot.id=a+'result';slot.setAttribute('aria-live','polite');$('axes').children[i].append(slot)}
oldResults.remove();disclosure('Схема расположения швов',planCard);disclosure('Ход расчёта, проверки и нормативные основания',materials);
const climateDetails=$('climateRaw').closest('details');climateDetails.classList.add('card','disclosure');reference.append(climateDetails);
const thermalDetails=disclosure('Параметры температурных воздействий для δ · СП 20',thermalCard);thermalDetails.id='thermalDetails';
reference.prepend(thermalDetails);reference.append(planCard.closest('details'),climateDetails);
const deltaClimate=document.createElement('div');deltaClimate.append($('deltaClimateHeading'),$('deltaClimateFields'));thermalCard.querySelector('h2').after(deltaClimate);
const basementDetails=document.createElement('details');
basementDetails.className='additional-settings';
basementDetails.innerHTML='<summary>Швы стен подвала и подпорных стен · СП 381</summary><p>Пределы для стен проверяют отдельно от длины температурного блока здания.</p><p><b>Стены подвала, п. 9.2.4.</b> Без попеременного воздействия положительных и отрицательных температур предел без расчёта составляет 60 м для монолитных и 120 м для сборных и сборно-монолитных конструкций. При таком воздействии применяется отсылка к п. 6.3.11.</p><p><b>Постоянные массивные и уголковые подпорные стены на открытом воздухе, п. 6.3.11.</b> Предел без расчёта составляет 10–30 м в зависимости от материала и схемы.</p><button type="button" class="under-value-button" id="openBasementLimits">Посмотреть пределы по материалам ↗</button>';
inputs.append(basementDetails);
$('openBasementLimits').addEventListener('click',event=>{
 const body=dialogFrame('Швы стен подвала и подпорных стен','СП 381.1325800.2018 · пп. 9.2.4 и 6.3.11',event.currentTarget);
 body.innerHTML='<p>Значения п. 6.3.11 для постоянных массивных и уголковых подпорных стен на открытом воздухе. Пункт 9.2.4 отсылает к ним для стен подвала при попеременном воздействии положительных и отрицательных температур.</p><div class="dialog-table-scroll"><table class="picker-table"><thead><tr><th scope="col">Материал и конструкция</th><th scope="col">Предел, м</th></tr></thead><tbody><tr><th scope="row">Монолитные бутобетонные и бетонные без армирования</th><td>10</td></tr><tr><th scope="row">Каменные без армирования</th><td>15</td></tr><tr><th scope="row">Монолитные бетонные с конструктивным армированием</th><td>20</td></tr><tr><th scope="row">Монолитные и сборно-монолитные железобетонные</th><td>25</td></tr><tr><th scope="row">Сборные железобетонные</th><td>30</td></tr></tbody></table></div><p>Пример. Предел по СП 63 для блока здания — 50 м. Предел по СП 381 для монолитной ЖБ стены подвала с попеременным воздействием температур — 25 м. Если швы должны совпадать, их положение согласуют в проекте.</p><p><a href="sources/pdf/sp381.pdf#page=104" target="_blank" rel="noopener">Открыть СП 381 · п. 9.2.4 ↗</a></p>';
 const footer=parameterDialog.querySelector('.dialog-footer');
 footer.innerHTML='<button type="button" class="secondary">Закрыть</button>';
 footer.querySelector('button').addEventListener('click',closeParameterDialog);
 parameterDialog.showModal();
});

$('temperaturePurpose').remove();$('temperatureSourceNote').classList.add('source-note');
let deltaWasEnabled=false;
let cityChosenForProject=false;
$('type').addEventListener('change',()=>{$('defaultSystemNote').hidden=true;});
const coldFiveRule='Для порога −40 °C принята холодная пятидневка 0,92. Пункт 10.2.3 СП 63 не устанавливает её обеспеченность.';
const solarInterpolationRule='Линейная интерполяция Smax по широте — инженерное допущение калькулятора.';
function calculationRules(p,axes){
 const rules=[coldFiveRule];
 if(axes.some(axis=>axis.useDelta)){
  if(p.temperatureMode==='auto'&&p.exposure==='outside'&&interpolationSource.value)rules.push(solarInterpolationRule);
  rules.push('Для неодинаковых колонн и пилонов выбор расчётных l и h по каждому направлению обосновывают в проекте.');
 }
 return rules.join(' ');
}
function closureOrigin(p){return p.domain==='ground'&&groundClosureSource.value?groundClosureSource.value:'Введено вручную по данным строительства';}
const FIELD_GUIDE={
 tI:['Средняя температура января, tⅠ, °C','Из СП · заполнено автоматически','СП 131, табл. 7.1. Многолетняя средняя месячная температура января. Используется в формулах температур замыкания (13.9), (13.10) СП 20. Не является холодной пятидневкой.'],
 tVII:['Средняя температура июля, tⅦ, °C','Из СП · заполнено автоматически','СП 131, табл. 7.1. Средняя месячная температура июля; используется для температур замыкания по СП 20, п. 13.6.'],
 aI:['Суточная амплитуда холодного месяца, AⅠ, °C','Из СП · заполнено автоматически','СП 131, табл. 5.1. Средняя суточная амплитуда наиболее холодного месяца. Входит в t_ec = t_min + 0,5 AⅠ по (13.3) СП 20.'],
 aVII:['Суточная амплитуда тёплого месяца, AⅦ, °C','Из СП · заполнено автоматически','СП 131, табл. 6.1. Входит в t_ew = t_max − 0,5 AⅦ по (13.4) СП 20.'],
 phi:['Влажность наиболее тёплого месяца, φ, %','Из СП · заполнено автоматически','СП 131, табл. 6.1: средняя месячная относительная влажность наиболее тёплого месяца, не влажность в 15 часов. Входит в δφ = min(1; 0,4 + 0,01φ), СП 63, (10.1д).'],
 tiw:['Температура воздуха в помещении летом, tᵢw, °C','Введите по проекту','Температура внутреннего воздуха в тёплое время года по заданию на проектирование с учётом технологических решений. СП 20, обозначения к табл. 13.1. Универсального значения 20 °C этот пункт не задаёт.'],
 tic:['Температура воздуха в помещении зимой, tᵢc, °C','Введите по проекту','Температура внутреннего воздуха в холодное время года по заданию на проектирование с учётом технологических решений. СП 20, табл. 13.1.'],
 tmin:['Минимальная температура по карте 4 СП 20, tmin, °C','Введите по СП для площадки','Нормативное значение по карте 4 приложения Е СП 20, п. 13.4. Найдите площадку на карте. Допустимо уточнение по данным Росгидромета в установленном порядке. Абсолютный минимум СП 131 не заменяет эту величину.'],
 tmax:['Максимальная температура по карте 5 СП 20, tmax, °C','Введите по СП для площадки','Нормативное значение по карте 5 приложения Е СП 20, п. 13.4. Не подставляйте абсолютный максимум СП 131.'],
 theta1:['Толщина бетонного / ЖБ элемента','Выберите по проекту','СП 20, табл. 13.2. По выбранной строке берутся θ₁ и θ₂. Диапазоны приведены буквально; для неохваченной границы, включая ровно 40 см, нужно обоснование либо ручные температуры.'],
 rho:['Поглощение солнечной радиации поверхностью, ρ','Из СП · проверьте материал','0,7 — для бетона по табл. 13.3 СП 20. Для другой наружной поверхности выберите соответствующее значение из таблицы.'],
 solar:['Солнечная радиация, Smax, Вт·ч/м²','Введите по СП для площадки','Максимальная часовая сумма в июле: табл. 13.4 для горизонтальной или 13.5 для вертикальной поверхности СП 20. Зависит от широты и ориентации.'],
 k:['Коэффициент конструкции, k','Введите по таблице СП','СП 20, табл. 13.6: бетон/ЖБ — 0,6 (до 15 см), 0,4 (от 15 до 39 см), 0,3 (свыше 40 см). Не выбирается по городу.'],
 sign:['Знак при θ₂ для отапливаемой конструкции','Выберите для рассматриваемого случая','Табл. 13.1 СП 20 содержит ±θ₂. Выбор относится к рассматриваемой конструкции и воздействию; калькулятор показывает выбранный знак в подстановке.'],
 tw:['Нормативная температура конструкции летом, tw, °C','Введите из отдельного расчёта','Средняя по сечению температура для тёплого времени года. СП 20, пп. 13.2–13.4. Вводите нормативное значение до применения γf: коэффициент 1,1 калькулятор применит один раз.'],
 tc:['Нормативная температура конструкции зимой, tc, °C','Введите из отдельного расчёта','Средняя по сечению температура холодного времени года, до γf. Для грунта, многослойных конструкций и специального климата требуется соответствующее определение температуры по СП 20.'],
 temperatureSource:['Источник нормативных температур tw / tc','Укажите документ или расчёт','Нужно для проверки исходных данных: документ, пункт, расчёт и условия определения температур. Это запись происхождения, а не нормативный коэффициент.'],
 t0w:['Температура замыкания в тёплое время, t₀w, °C','Введите по данным строительства','Начальная температура при замыкании конструкции в законченную систему. СП 20, п. 13.6, примечание 1: допускается уточнение по календарному сроку замыкания и порядку работ. Не температура эксплуатации.'],
 t0c:['Температура замыкания в холодное время, t₀c, °C','Введите по данным строительства','СП 20, п. 13.6. При отсутствии уточняющих данных используется формула (13.10); ручное значение должно соответствовать условиям замыкания.'],
 epsilon:['Удлинение горизонтальных элементов от вертикальных нагрузок, ε','Из СП · выберите материал','СП 63, п. 10.2.3: допускается ε=1×10⁻⁴ для железобетонных элементов, 3×10⁻⁴ для стальных. Применяется только в (10.1б); это не коэффициент температурного расширения.'],
 domain:['Где находится конструкция?','Выберите по проекту','Надземная и подземная части имеют разные исходные температуры по СП 20, пп. 13.4, 13.6. Температуры воздуха не заменяют температуры грунта.'],
 exposure:['Защищена ли конструкция от солнечной радиации?','Выберите по проекту','СП 20, табл. 13.1: защищённые (в том числе внутренние) и незащищённые (в том числе наружные ограждающие) конструкции. Открытый воздух сам по себе не означает ни наличие, ни отсутствие защиты; учитывается фактическое расположение.'],
 temperatureMode:['Как определить температуры конструкции?','Выберите способ','Автоматическая ветвь реализует табл. 13.1 для надземных однослойных конструкций на стадии эксплуатации. Для других условий задайте нормативные tw/tc по соответствующему расчёту СП 20.'],
 groundHeating:['Тепловой режим здания / сооружения в грунте','Выберите по проекту','Для выбора (10.1б) или (10.1в) СП 63 нужен тепловой режим. Первая колонка табл. 10.1а объединяет отапливаемые конструкции и грунт, но не задаёт единого теплового режима.']
};
for(const [id,[title,badge,help]] of Object.entries(FIELD_GUIDE)){
 const el=$(id),label=el.closest('label');label.classList.add('guide-main');if(label.firstChild?.nodeType===3)label.firstChild.textContent=title;
 for(const old of label.querySelectorAll('small:not([data-mark])'))old.remove();
 const tag=document.createElement('small');tag.className='field-origin';tag.dataset.originFor=id;tag.textContent=badge;label.append(tag);
 const d=document.createElement('details');d.className='field-help';d.dataset.helpFor=id;const sm=document.createElement('summary');sm.textContent='Что это и откуда взять?';const p=document.createElement('p');p.textContent=help;d.append(sm,p);const wrap=document.createElement('div');wrap.className='guided-field';label.before(wrap);wrap.append(label,d);if(el.dataset.climate){const restore=document.createElement('button');restore.type='button';restore.className='restore-field';restore.textContent='Восстановить из СП';restore.dataset.restoreFor=id;restore.addEventListener('click',()=>{el.value=selectedCity[id]??'';overrides.delete(id);update()});d.append(restore)}
}
const climateEditor=document.createElement('details');climateEditor.className='climate-editor';const cs=document.createElement('summary');cs.textContent='Проверить или изменить климатические данные';climateEditor.append(cs,$('deltaClimateFields'));deltaClimate.append(climateEditor);const climateSummary=document.createElement('p');climateSummary.id='climateSummary';climateSummary.className='auto-summary';climateEditor.before(climateSummary);
const closureSummary=document.createElement('div');closureSummary.id='closureSummary';closureSummary.className='auto-summary';$('closureManual').closest('label').before(closureSummary);$('closureManual').closest('label').lastChild.textContent='Уточнить температуры замыкания по данным строительства';
const taskStatus=document.createElement('div');taskStatus.id='thermalTaskStatus';taskStatus.className='thermal-task-status';thermalCard.querySelector('h2').after(taskStatus);
const step=(text,before)=>{const h=document.createElement('h3');h.className='step-title';h.textContent=text;before.before(h)};
step('1. Условия и способ определения температур',$('temperatureMode').closest('.guided-field'));
step('2. Исходные данные конструкции',$('autoTemperature'));
step('3. Начальные температуры замыкания',closureSummary);
const groundClosureSource=document.createElement('input');
groundClosureSource.type='hidden';groundClosureSource.id='groundClosureSource';$('closureFields').append(groundClosureSource);
for(const id of ['t0w','t0c'])$(id).addEventListener('input',()=>{groundClosureSource.value='';});
const helpLinks=document.createElement('p');helpLinks.className='meta';helpLinks.innerHTML='<a href="sources/pdf/sp20.pdf#page=41" target="_blank" rel="noopener">Открыть СП 20: раздел 13 и карты в приложении Е ↗</a>';thermalCard.querySelector('h2').after(helpLinks);
function updateGuidance(p,axes,rs){
 const active=axes.some(a=>a.useDelta);if(active&&!deltaWasEnabled)thermalDetails.open=true;deltaWasEnabled=active;
 const heated=p.domain==='ground'?p.groundHeating==='heated':p.env===0;
 $('tiw').closest('.fields').hidden=p.env!==0;
 $('exposure').closest('label').hidden=p.domain==='ground';
 $('climateSummary').textContent='Из СП · '+selectedCity.name+': январь '+fmt(p.tI)+' °C; июль '+fmt(p.tVII)+' °C; влажность '+fmt(p.phi)+' %.';
 const signed=value=>value>0?'+'+fmt(value):fmt(value);
 const month=(id,label,value)=>'<b>'+label+' '+signed(value)+' °C</b>'+(overrides.has(id)?' <small class="closure-source">· введено вручную</small>':'');
 const operand=value=>value<0?'('+fmt(value)+')':fmt(value);
 closureSummary.innerHTML=p.closureManual
  ? '<b>Начальные температуры замыкания</b><p>Источник: '+esc(closureOrigin(p))+'</p>'+(p.domain==='ground'?'<p>Для конструкции в грунте заполните оба поля. <button type="button" class="formula-reference" data-ground-temperatures>СП 20, п. 13.6 и приложение Г ↗</button></p>':'')+'<p>Тёплый период, t₀w: <b>'+signed(p.t0w)+' °C</b><br>Холодный период, t₀c: <b>'+signed(p.t0c)+' °C</b></p>'
  : p.domain==='ground'
   ? '<b>Нужны температуры замыкания по данным грунта и строительства.</b>'
   : '<b>Начальные температуры замыкания · СП 20, п. 13.6</b><p>'+esc(selectedCity.name)+' · среднемесячные температуры воздуха, СП 131.13330.2025, табл. 7.1<br>'+month('tVII','Июль',p.tVII)+' · '+month('tI','Январь',p.tI)+'</p><button type="button" class="under-value-button" data-closure-table>Посмотреть строку таблицы ↗</button><p>Тёплый период, t₀w = 0,8 × '+operand(p.tVII)+' + 0,2 × '+operand(p.tI)+' = <b>'+signed(.8*p.tVII+.2*p.tI)+' °C</b><br>Холодный период, t₀c = 0,2 × '+operand(p.tVII)+' + 0,8 × '+operand(p.tI)+' = <b>'+signed(.2*p.tVII+.8*p.tI)+' °C</b></p>';

 for(const [id]of Object.entries(FIELD_GUIDE)){
 const el=$(id),label=el.closest('label'),help=document.querySelector('[data-help-for="'+id+'"]');help.hidden=label.hidden;
 if(!el.dataset.climate)document.querySelector('[data-origin-for="'+id+'"]').textContent=el.dataset.projectSource||el.dataset.mapSource||el.dataset.tableSource||FIELD_GUIDE[id][1];
 if(el.dataset.climate){const badge=document.querySelector('[data-origin-for="'+id+'"]');document.querySelector('[data-restore-for="'+id+'"]').hidden=!overrides.has(id);badge.textContent=el.value===''?'Нет данных · введите по обоснованному источнику':overrides.has(id)?'Изменено вручную':'Из СП · заполнено автоматически';}
 }
 const errors=[...new Set(rs.filter((r,i)=>axes[i].useDelta).flatMap(r=>r.errors))];
 taskStatus.textContent=errors.length?'Для расчёта заполните или уточните: '+errors.join('; ')+'.':'Данные для δ заполнены. Все подстановки приведены в ходе расчёта ниже.';
 for(const [i,name]of ['X','Y'].entries())if(axes[i].useDelta&&rs[i].errors.length){const b=document.createElement('button');b.type='button';b.className='secondary fill-temperature';b.textContent='Заполнить температурные данные ↓';b.addEventListener('click',()=>{thermalDetails.open=true;thermalDetails.scrollIntoView({behavior:'smooth',block:'start'});});$(name+'result').querySelector('.result').append(b);}
}
const exactNumber=value=>Number.isFinite(value)?String(value).replace('.',','):'—';
function shownNumber(value){
 const rounded=Number(value.toFixed(3));
 return value!==0&&rounded===0?exactNumber(value):fmt(value);
}
function blockOperands(length,limit){
 const l=Number(length.toFixed(3)),max=Number(limit.toFixed(3));
 const needsExact=max<=0||Math.ceil(l/max)!==Math.ceil(length/limit);
 return (needsExact?exactNumber(length):fmt(length))+' / '+(needsExact?exactNumber(limit):fmt(limit));
}
function readableFormula(text){
 const refs=[];const protectedText=text.replace(/\((?:п\.\s*)?(?:10|13)\.\d+[^)]*\)|табл\.\s*(?:10|13)\.\d+/g,m=>{refs.push(m);return 'REFMARK'+(refs.length-1)+'END'});
 return protectedText.replace(/-?\d+\.\d+/g,n=>shownNumber(Number(n))).replace(/REFMARK(\d+)END/g,(_,i)=>refs[Number(i)]);
}
function calculationInputRows(p,axes){
 const use=axes.some(a=>a.useDelta),heated=p.domain==='ground'?p.groundHeating==='heated':p.env===0;
 const fields=['designTemp',...(use?['phi',...(!p.closureManual?['tI','tVII']:['t0w','t0c']),...(heated?['epsilon']:[]),...(p.temperatureMode==='manual'?['tw','tc']:[(p.env===0?['tiw','tic']:[]),...(p.env!==0||p.exposure==='outside'?['aI','aVII','tmin','tmax']:[]),...(p.exposure==='outside'?['theta1','rho','solar','k',...(p.env===0?['sign']:[])]:[])].flat())]:[])];
 const rows=[['Город',selectedCity.name+' · '+selectedCity.region,'СП 131, п. 4.1 · проверьте репрезентативность для площадки'],['Конструктивная система',Joints.TYPES[p.type]?.[0]||'—','Таблица 10.1а СП 63'],['Условия эксплуатации',$('env').selectedOptions[0].textContent,'Выбор пользователя'],...fields.filter((id,i,a)=>a.indexOf(id)===i&&(!$(id).closest('label').hidden)).map(id=>[FIELD_GUIDE[id]?.[0]||'Температура для порога −40 °C',$(id).tagName==='SELECT'?$(id).selectedOptions[0].textContent:exactNumber(p[id]),(['t0w','t0c'].includes(id)&&p.domain==='ground'&&groundClosureSource.value)?groundClosureSource.value:$(id).dataset.projectSource?$(id).dataset.projectSource:$(id).dataset.mapSource?$(id).dataset.mapSource:$(id).dataset.tableSource?$(id).dataset.tableSource:$(id).dataset.climate?(overrides.has(id)?'Изменено вручную':id==='designTemp'?'СП 131, табл. 5.1 · пятидневка 0,92':id==='tI'||id==='tVII'?'СП 131, табл. 7.1':id==='aI'?'СП 131, табл. 5.1':'СП 131, табл. 6.1'):FIELD_GUIDE[id]?.[1]||'Проектные данные'])];
 axes.forEach((a,i)=>{const n=['X','Y'][i];rows.push(['Длина здания L'+n+', м',exactNumber(a.length),'По проекту'],['Связи в направлении '+n,$(n+'bracing').selectedOptions[0].textContent,'По проекту'],['Коэффициент δ · '+n,a.useDelta?'Включён':'Не применяется','Выбор пользователя']);if(a.useDelta)rows.push(['l · '+n+', м',exactNumber(a.l),'Между закреплениями · по проекту'],['h · '+n+', м',exactNumber(a.h),'Высота сечения в направлении '+n+' · по проекту'],['Мостовые краны · '+n,a.crane?'Есть':'Нет','По проекту'])});
 return rows;
}
function inputSheet(p,axes){
 const rows=calculationInputRows(p,axes);
 return '<h3>1. Исходные данные и источники</h3><table class="calculation-inputs"><thead><tr><th>Показатель</th><th>Значение</th><th>Источник</th></tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table><h3>2. Условия применимости</h3><p>Температура для порога −40 °C: '+exactNumber(p.designTemp)+' °C — '+(Number.isFinite(p.designTemp)&&p.designTemp>=-40?'числовое условие выполнено':'условие не выполнено / нет данных')+'. '+"Окончательное расположение постоянных и временных швов назначают с учётом конструктивных особенностей и последовательности работ по п. 10.2.3 СП 63."+' Для δ проверяются каркасная схема, отсутствие мостовых кранов и связи в рассматриваемом направлении с соблюдением примечания к табл. 10.1а. Результаты проверок показаны у каждого направления.</p>';
}


const tablePicker=(id,title,options)=>{const el=$(id),wrap=el.closest('.guided-field'),label=document.createElement('label');label.textContent=title;const sel=document.createElement('select');sel.id=id+'TablePick';sel.innerHTML=options;label.append(sel);wrap.prepend(label);return sel};
const rhoPick=tablePicker('rho','Материал поверхности · таблица 13.3',SOLAR_TABLES.materials.map(([name,value],i)=>'<option value="'+i+'">'+esc(name)+' · '+value+'</option>').join('')+'<option value="manual">Ввести вручную по обоснованным данным</option>');rhoPick.value='3';
const kPick=tablePicker('k','Конструкция · таблица 13.6','<option value="">Выберите конструкцию</option>'+SOLAR_TABLES.k.map(([name,value],i)=>'<option value="'+i+'">'+esc(name)+' · '+value+'</option>').join('')+'<option value="manual">Ввести вручную</option>');
const solarPick=tablePicker('solar','Поверхность · таблицы 13.4 / 13.5','<option value="">Выберите поверхность</option><option value="horizontal">Горизонтальная</option><option value="south">Вертикальная · южная</option><option value="eastwest">Вертикальная · восточная / западная</option><option value="north">Вертикальная · северная</option><option value="manual">Другие условия · ввести по обоснованию</option>');
const latitudeLabel=document.createElement('label');latitudeLabel.textContent='Графа таблицы · географическая широта, ° с. ш.';const latitudePick=document.createElement('select');latitudePick.id='solarLatitude';latitudePick.innerHTML='<option value="">Выберите точную табличную широту</option>'+SOLAR_TABLES.latitudes.map((v,i)=>'<option value="'+i+'">'+v+'° с. ш.</option>').join('');latitudeLabel.append(latitudePick);solarPick.closest('label').after(latitudeLabel);
const solarNote=document.createElement('p');solarNote.className='meta';solarNote.textContent='Широту площадки берут из её координат. Для промежуточной широты или иной ориентации нужен обоснованный ручной ввод; ближайшая графа автоматически не выбирается.';latitudeLabel.after(solarNote);
const interpolationSource=document.createElement('input');
interpolationSource.type='hidden';interpolationSource.id='solarInterpolationSource';$('solarInputs').append(interpolationSource);
const sourceLabel=document.createElement('label');sourceLabel.textContent='Источник ручных значений ρ / k / Smax';const sourceInput=document.createElement('input');sourceInput.id='solarManualSource';sourceInput.placeholder='Документ, пункт, расчёт или обоснование';sourceLabel.append(sourceInput);solarNote.after(sourceLabel);sourceLabel.hidden=true;
function requiresManualSolarSource(){return rhoPick.value==='manual'||kPick.value==='manual'||(solarPick.value==='manual'&&!interpolationSource.value);}
function syncSolarTables(){
 const set=(id,val,source)=>{$(id).value=val;$(id).readOnly=true;$(id).dataset.tableSource=source};
 if(rhoPick.value!=='manual'){const [name,value]=SOLAR_TABLES.materials[Number(rhoPick.value)];set('rho',value,'СП 20, табл. 13.3 · '+name)}else{$('rho').readOnly=false;$('rho').dataset.tableSource='Ручной ввод · '+sourceInput.value.trim()}
 if(kPick.value!==''&&kPick.value!=='manual'){const [name,value]=SOLAR_TABLES.k[Number(kPick.value)];set('k',value,'СП 20, табл. 13.6 · '+name)}else if(kPick.value==='')set('k','','Не выбрана строка табл. 13.6');else{$('k').readOnly=false;$('k').dataset.tableSource='Ручной ввод · '+sourceInput.value.trim()}
 latitudeLabel.hidden=solarPick.value==='manual';sourceLabel.hidden=!requiresManualSolarSource();
 if(solarPick.value==='manual'){$('solar').readOnly=false;$('solar').dataset.tableSource=interpolationSource.value||'Ручной ввод · '+sourceInput.value.trim()}else if(solarPick.value&&latitudePick.value!==''){const i=Number(latitudePick.value),array=solarPick.value==='horizontal'?SOLAR_TABLES.horizontal:SOLAR_TABLES.vertical[solarPick.value];set('solar',array[i],'СП 20, табл. '+(solarPick.value==='horizontal'?'13.4':'13.5')+' · '+SOLAR_TABLES.latitudes[i]+'° с. ш. · '+solarPick.selectedOptions[0].textContent)}else set('solar','','Выберите поверхность и графу широты');
 for(const id of ['rho','k','solar']){const tag=document.querySelector('[data-origin-for="'+id+'"]');tag.textContent=$(id).dataset.tableSource;}
}
for(const sel of [rhoPick,kPick,solarPick,latitudePick])sel.addEventListener('change',()=>{if(sel===kPick&&kPick.value!==''&&kPick.value!=='manual')$('theta1').value=[8,8,6,2][Number(kPick.value)];syncSolarTables();update()});
sourceInput.addEventListener('input',()=>{syncSolarTables();update()});
$('theta1').addEventListener('change',()=>{if(kPick.value!=='manual'){kPick.value=({'8':'1','6':'2','2':'3'})[$('theta1').value]??'';syncSolarTables();update()}});
const tableDetails=document.createElement('details');tableDetails.className='solar-reference';const sm=document.createElement('summary');sm.textContent='Показать исходные таблицы 13.3–13.6 СП 20';tableDetails.append(sm);const td=document.createElement('div');td.className='solar-table-scroll';const makeTable=(headers,rows)=>'<table class="climate-reference"><thead><tr>'+headers.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';td.innerHTML='<h3>Таблица 13.3 · поглощение ρ</h3>'+makeTable(['Материал','ρ'],SOLAR_TABLES.materials)+'<h3>Таблицы 13.4 / 13.5 · Smax, Вт·ч/м²</h3>'+makeTable(['Широта, ° с. ш.','Горизонтальная','Вертикальная южная','Вертикальная восточная / западная','Вертикальная северная'],SOLAR_TABLES.latitudes.map((v,i)=>[v,SOLAR_TABLES.horizontal[i],SOLAR_TABLES.vertical.south[i],SOLAR_TABLES.vertical.eastwest[i],SOLAR_TABLES.vertical.north[i]]))+'<h3>Таблица 13.6 · k</h3>'+makeTable(['Конструкция','k'],SOLAR_TABLES.k);tableDetails.append(td);$('solarInputs').append(tableDetails);
$('sign').innerHTML='<option value="auto">Проверить оба знака · принять меньшее расстояние</option><option value="1">Только плюс · заданный случай</option><option value="-1">Только минус · заданный случай</option>';FIELD_GUIDE.sign[2]='Табл. 13.1 СП 20 задаёт ±θ₂. В автоматическом режиме рассчитываются оба варианта и принимается меньшее предельное расстояние; это правило выбора результата калькулятора. Обе подстановки и определяющий знак отражаются в ходе расчёта.';document.querySelector('[data-help-for="sign"] p').textContent=FIELD_GUIDE.sign[2];
syncSolarTables();

// Shared accessible dialog: drafts do not change the calculation until Apply.
const parameterDialog=document.createElement('dialog');parameterDialog.className='parameter-dialog';parameterDialog.setAttribute('aria-labelledby','parameterDialogTitle');document.body.append(parameterDialog);
let dialogReturnFocus=null;
const closeParameterDialog=()=>{parameterDialog.close();dialogReturnFocus?.focus({preventScroll:true})};
parameterDialog.addEventListener('close',()=>dialogReturnFocus?.focus({preventScroll:true}));
function dialogFrame(title,subtitle,trigger){dialogReturnFocus=trigger;parameterDialog.innerHTML='<header class="dialog-heading"><div><h2 id="parameterDialogTitle">'+esc(title)+'</h2><p>'+esc(subtitle)+'</p></div><button type="button" class="dialog-close" aria-label="Закрыть окно">×</button></header><div class="dialog-body"></div><footer class="dialog-footer"></footer>';parameterDialog.querySelector('.dialog-close').addEventListener('click',closeParameterDialog);return parameterDialog.querySelector('.dialog-body')}
function showFieldHelp(id,trigger){if($('domain').value==='ground'&&['tw','tc','t0w','t0c','temperatureSource'].includes(id)){openGroundTemperatures(id,trigger);return;}const body=dialogFrame(FIELD_GUIDE[id]?.[0]||'Пояснение к параметру','Назначение и источник исходного значения',trigger);const original=document.querySelector('[data-help-for="'+id+'"]');for(const node of original.children)if(node.tagName!=='SUMMARY')body.append(node.cloneNode(true));if(id==='groundHeating')appendGroundHeatingFormulas(body);parameterDialog.querySelector('.dialog-footer').innerHTML='<button type="button" class="secondary">Понятно</button>';parameterDialog.querySelector('.dialog-footer button').addEventListener('click',closeParameterDialog);parameterDialog.showModal()}
function openDistanceTable(trigger){
 const type=Number($('type').value),environment=Number($('env').value);
 const headings=[...$('env').options].map(option=>option.textContent);
 const base=Joints.TYPES[type]?.[1][environment];
 const body=dialogFrame('Таблица 10.1а · расстояния между швами','СП 63.13330.2018, п. 10.2.3',trigger);
 const columns=headings.map((label,i)=>'<th scope="col" class="'+(i===environment?'distance-current':'')+'">'+esc(label)+'</th>').join('');
 const rows=Joints.TYPES.map(([label,values],i)=>{
  const cells=values.map((value,j)=>{
   const current=i===type&&j===environment;
   return '<td class="'+(current?'distance-base':j===environment?'distance-current':'')+'">'+(current?'<b>'+value+'</b>':value)+'</td>';
  }).join('');
  return '<tr class="'+(i===type?'distance-current':'')+'"><th scope="row">'+esc(label)+'</th>'+cells+'</tr>';
 }).join('');
 body.innerHTML='<p class="auto-summary"><b>Базовое расстояние по таблице · '+fmt(base)+' м</b></p><div class="dialog-table-scroll" tabindex="0" role="region" aria-label="Таблица расстояний, м"><table class="picker-table distance-table"><caption>Наибольшие расстояния между температурно-усадочными швами, м</caption><thead><tr><th scope="col">Здания и конструкции</th>'+columns+'</tr></thead><tbody>'+rows+'</tbody></table></div><p class="meta">Примечание к таблице. Для железобетонных каркасных зданий значения установлены при отсутствии связей или их расположении в середине температурного блока.</p><p class="meta">Условие применения без расчёта по п. 10.2.3: расчётная температура наружного воздуха −40 °C и выше. В таблице показаны исходные значения до применения δ.</p>';
 const footer=parameterDialog.querySelector('.dialog-footer');
 footer.innerHTML='<button type="button" class="secondary">Закрыть</button>';
 footer.querySelector('button').addEventListener('click',closeParameterDialog);
 parameterDialog.showModal();
}
$('axes').addEventListener('click',event=>{
 const trigger=event.target.closest('[data-open-distance-table]');
 if(trigger)openDistanceTable(trigger);
});
function openTablePicker(id,trigger){
 const real=id==='rho'?rhoPick:id==='k'?kPick:solarPick;
 const body=dialogFrame(id==='rho'?'Поглощение солнечной радиации · ρ':id==='k'?'Коэффициент конструкции · k':'Солнечная радиация · Smax',id==='rho'?'СП 20 · таблица 13.3':id==='k'?'СП 20 · таблица 13.6':'СП 20 · таблицы 13.4 и 13.5 · максимальная часовая сумма в июле',trigger);
 const cityLatitude=id==='solar'?CITY_COORDINATES[selectedCity.id]?.latitude:undefined;
 const nearbyLatitudes=id==='solar'?solarLatitudeNeighbours(cityLatitude,SOLAR_TABLES.latitudes):[];
 if(id==='solar'){const hint=document.createElement('div');hint.className='latitude-hint';hint.innerHTML='<b>'+esc(selectedCity.name)+' · '+(Number.isFinite(cityLatitude)?fmt(cityLatitude)+'° с. ш.':'широта не определена')+'</b><p>'+(Number.isFinite(cityLatitude)?'Справочная широта центра города, не площадки строительства. '+(nearbyLatitudes.length?'Выделены '+nearbyLatitudes.map(i=>SOLAR_TABLES.latitudes[i]+'°').join(' и ')+' — для сопоставления с координатой.':'Широта вне диапазона таблиц 38–68°; экстраполяция не выполняется.'):'В локальном справочнике нет однозначного совпадения названия и региона. Уточните координаты площадки по проекту.')+'</p><p>Широта города используется по вашему выбору. Уточните координаты площадки.</p><small>Источник координат: <a href="https://github.com/hflabs/city" target="_blank" rel="noopener">hflabs/city · DaData</a>, CC BY-SA 4.0. Не данные СП.</small>';body.append(hint);}
 const controls=document.createElement('div');controls.className='dialog-controls';body.append(controls);
 const addSelect=(label,id,original)=>{const l=document.createElement('label');l.textContent=label;const select=document.createElement('select');select.id=id;select.innerHTML=original.innerHTML;select.value=original.value;l.append(select);controls.append(l);return select};
 const pick=addSelect(id==='rho'?'Материал наружной поверхности':id==='k'?'Материал и толщина конструкции':'Поверхность и ориентация','dialogChoice',real);
 let lat;if(id==='solar')lat=addSelect('Графа таблицы · широта, ° с. ш.','dialogLatitude',latitudePick);
 let mode,siteLatitude,cityButton,latitudeSource='';
 if(lat){
  const options=document.createElement('select');
  options.innerHTML='<option value="table">Точное значение из таблицы</option><option value="interpolate">Интерполяция по широте</option>';
  mode=addSelect('Способ определения Smax','dialogSolarMode',options);
  const label=document.createElement('label');
  label.textContent='Широта площадки, ° с. ш.';
  siteLatitude=document.createElement('input');
  siteLatitude.type='number';
  siteLatitude.step='any';
  label.append(siteLatitude);
  controls.append(label);
  cityButton=document.createElement('button');
  cityButton.type='button';
  cityButton.className='secondary';
  cityButton.textContent='Взять широту центра города';
  controls.append(cityButton);
  cityButton.addEventListener('click',()=>{
   siteLatitude.value=cityLatitude;
   latitudeSource='центр города '+selectedCity.name+' (hflabs/city · DaData)';
   refresh();
  });
  siteLatitude.addEventListener('input',()=>{latitudeSource='широта площадки, введённая пользователем';refresh();});
  mode.addEventListener('change',refresh);
 }
 const interpolation=()=> {
  if(mode?.value!=='interpolate'||!pick.value||pick.value==='manual'||!siteLatitude.value)return null;
  const latitude=Number(siteLatitude.value),nodes=SOLAR_TABLES.latitudes;
  const neighbours=solarLatitudeNeighbours(latitude,nodes);
  if(!neighbours.length)return null;
  const [i,j=i]=neighbours;
  const values=pick.value==='horizontal'?SOLAR_TABLES.horizontal:SOLAR_TABLES.vertical[pick.value];
  const lower=values[i],upper=values[j];
  const value=i===j?lower:lower+(upper-lower)*(latitude-nodes[i])/(nodes[j]-nodes[i]);
  const formula=i===j?exactNumber(value):lower+' + ('+upper+' − '+lower+') × ('+exactNumber(latitude)+' − '+nodes[i]+') / ('+nodes[j]+' − '+nodes[i]+') ≈ '+fmt(value);
  const source='Линейная интерполяция · инженерное допущение. СП 20, табл. '+(pick.value==='horizontal'?'13.4':'13.5')+' · '+pick.selectedOptions[0].textContent+' · '+latitudeSource+' · '+exactNumber(latitude)+'° с. ш. · Smax = '+formula+' Вт·ч/м²';
  return {i,j,value,source};
 };
 const manualLabel=document.createElement('label');manualLabel.textContent='Ручное значение '+(id==='solar'?'Smax, Вт·ч/м²':id);const manual=document.createElement('input');manual.type='number';manual.step='any';manual.id='dialogManualValue';manual.value=$(id).value;manualLabel.append(manual);controls.append(manualLabel);
 const reasonLabel=document.createElement('label');reasonLabel.textContent='Источник и обоснование ручного значения';const reason=document.createElement('input');reason.id='dialogManualSource';reason.value=sourceInput.value;reasonLabel.append(reason);controls.append(reasonLabel);
 const info=document.createElement('p');info.className='dialog-note';info.textContent=id==='solar'?'Выберите точную графу широты и нужную ориентацию. Промежуточные широты и другие ориентации автоматически не заменяются ближайшими; используйте обоснованный ручной ввод.':id==='k'?'Выбор строки также задаёт θ₁ и θ₂ по таблице 13.2. Для неохваченной границы толщины требуется отдельное обоснование.':'Выбирается материал наружной поверхности, воспринимающей солнечную радиацию, включая покрытие или окраску.';body.append(info);
 const tableBox=document.createElement('div');tableBox.className='dialog-table-scroll';body.append(tableBox);
 const preview=document.createElement('p');preview.className='dialog-selection';preview.setAttribute('aria-live','polite');body.append(preview);
 const footer=parameterDialog.querySelector('.dialog-footer');footer.innerHTML='<button type="button" class="secondary" id="dialogCancel">Отмена</button><button type="button" id="dialogApply">Применить</button>';footer.querySelector('#dialogCancel').addEventListener('click',closeParameterDialog);const apply=footer.querySelector('#dialogApply');
 const pickedValue=()=>pick.value==='manual'?Number(manual.value):id==='rho'?SOLAR_TABLES.materials[Number(pick.value)]?.[1]:id==='k'?SOLAR_TABLES.k[Number(pick.value)]?.[1]:pick.value&&lat.value!==''?(pick.value==='horizontal'?SOLAR_TABLES.horizontal:SOLAR_TABLES.vertical[pick.value])[Number(lat.value)]:NaN;
 function refresh(){const isManual=pick.value==='manual';manualLabel.hidden=reasonLabel.hidden=!isManual;const interpolating=mode?.value==='interpolate'&&!isManual;const estimate=interpolation();if(lat){lat.closest('label').hidden=isManual||interpolating;siteLatitude.closest('label').hidden=!interpolating;cityButton.hidden=!interpolating||!Number.isFinite(cityLatitude);if(interpolating)info.textContent='Линейная интерполяция — инженерное допущение. Укажите широту от 38° до 68° и ориентацию.';else info.textContent='Выберите табличную широту и ориентацию.';}
  const val=interpolating?(estimate?.value??NaN):pickedValue(),valid=Number.isFinite(val)&&(id==='rho'?val>=0&&val<=1:val>=0)&&(pick.value!==''||id==='rho')&&(!isManual||(manual.value.trim()!==''&&reason.value.trim()!==''));apply.disabled=!valid;apply.textContent=valid?'Применить '+fmt(val)+(id==='solar'?' Вт·ч/м²':''):'Выберите значение';preview.textContent=valid?'Будет принято: '+fmt(val)+(id==='solar'?' Вт·ч/м²':'')+(isManual?' · ручной ввод с указанием источника':' · из выбранной строки и графы СП'):'Заполните выбор'+(isManual?' и укажите источник ручного значения':'');
  if(interpolating&&estimate)preview.textContent=estimate.i===estimate.j?'Точная табличная широта · '+fmt(estimate.value)+' Вт·ч/м²':estimate.source;
  if(isManual){tableBox.innerHTML='';return}
  if(id!=='solar'){const rows=id==='rho'?SOLAR_TABLES.materials:SOLAR_TABLES.k;tableBox.innerHTML='<table class="picker-table"><thead><tr><th scope="col">'+(id==='rho'?'Материал наружной поверхности':'Конструкции зданий')+'</th><th scope="col">'+id+'</th></tr></thead><tbody>'+rows.map(([name,value],i)=>'<tr'+(pick.value===String(i)?' class="selected-row"':'')+'><th scope="row"><button type="button" data-row="'+i+'">'+esc(name)+'</button></th><td><button type="button" data-row="'+i+'" aria-label="'+esc(name)+' · '+value+'">'+fmt(value)+'</button></td></tr>').join('')+'</tbody></table>';tableBox.querySelectorAll('[data-row]').forEach(b=>b.addEventListener('click',()=>{pick.value=b.dataset.row;refresh()}));}
  else{const headings=[['horizontal','Горизонтальная · табл. 13.4'],['south','Вертикальная южная · табл. 13.5'],['eastwest','Вертикальная восточная / западная'],['north','Вертикальная северная']];tableBox.innerHTML='<table class="picker-table solar-picker-table"><caption>Smax, Вт·ч/м² · строки и графы СП показаны с перестановкой осей для удобства выбора</caption><thead><tr><th scope="col">Широта, ° с. ш.</th>'+headings.map(([key,label])=>'<th scope="col"'+(pick.value===key?' class="selected-column"':'')+'>'+label+'</th>').join('')+'</tr></thead><tbody>'+SOLAR_TABLES.latitudes.map((latitude,i)=>'<tr data-latitude-row="'+i+'" class="'+(lat.value===String(i)?'selected-row ':'')+((interpolating?(estimate&&[estimate.i,estimate.j].includes(i)):nearbyLatitudes.includes(i))?'latitude-neighbour':'')+'"><th scope="row">'+latitude+'°'+(nearbyLatitudes.includes(i)?'<small>'+ (interpolating?'Узел интерполяции':'Рядом с широтой города') +'</small>':'')+'</th>'+headings.map(([key])=>{const v=(key==='horizontal'?SOLAR_TABLES.horizontal:SOLAR_TABLES.vertical[key])[i];return '<td'+(pick.value===key&&lat.value===String(i)?' class="selected-cell"':'')+'><button type="button" data-lat="'+i+'" data-surface="'+key+'" aria-label="'+latitude+' градусов, '+headings.find(h=>h[0]===key)[1]+', '+v+'">'+v+'</button></td>'}).join('')+'</tr>').join('')+'</tbody></table>';tableBox.querySelectorAll('[data-lat]').forEach(b=>b.addEventListener('click',()=>{pick.value=b.dataset.surface;if(mode.value==='table')lat.value=b.dataset.lat;refresh()}));}
 }
 for(const el of [pick,lat,manual,reason].filter(Boolean))el.addEventListener(el.tagName==='SELECT'?'change':'input',refresh);
 apply.addEventListener('click',()=>{if(apply.disabled)return;const estimate=interpolation();if(id==='solar')interpolationSource.value='';real.value=pick.value;if(lat)latitudePick.value=lat.value;if(estimate){latitudePick.value=String(estimate.i);if(estimate.i!==estimate.j){real.value='manual';$(id).value=String(estimate.value);interpolationSource.value=estimate.source;}}if(pick.value==='manual'){$(id).value=manual.value;sourceInput.value=reason.value.trim()}if(id==='k'&&pick.value!=='manual')$('theta1').value=[8,8,6,2][Number(pick.value)];syncSolarTables();update();closeParameterDialog()});refresh();parameterDialog.showModal();if(id==='solar'&&nearbyLatitudes.length){const row=tableBox.querySelector('[data-latitude-row="'+nearbyLatitudes[0]+'"]');if(row)tableBox.scrollTop=Math.max(0,row.offsetTop-tableBox.querySelector('thead').offsetHeight-25);}
}
for(const [id,real]of [['rho',rhoPick],['k',kPick],['solar',solarPick]]){
 real.closest('label').classList.add('legacy-table-choice');if(id==='solar'){latitudeLabel.classList.add('legacy-table-choice');solarNote.classList.add('legacy-table-choice')}
 const button=document.createElement('button');button.type='button';button.className='under-value-button';button.dataset.openTable=id;button.textContent='Выбрать по таблице СП';$(id).closest('label').after(button);button.addEventListener('click',()=>openTablePicker(id,button));
}
for(const [id]of Object.entries(FIELD_GUIDE)){const old=document.querySelector('[data-help-for="'+id+'"]');const button=document.createElement('button');button.type='button';button.className='under-value-button explanation-button';button.textContent='Что вводить и где взять';button.dataset.openHelp=id;old.before(button);const restore=old.querySelector('.restore-field');if(restore)button.after(restore);old.classList.add('legacy-field-help');button.addEventListener('click',()=>showFieldHelp(id,button));}


for(const [id,table,rowIndex]of [['tI','7.1',0],['tVII','7.1',6],['aI','5.1',6],['aVII','6.1',5],['phi','6.1',6]]){
 const button=document.createElement('button');button.type='button';button.className='under-value-button';button.textContent='Проверить по таблице СП 131';button.dataset.openClimate=id;$(id).closest('label').after(button);
 button.addEventListener('click',()=>{const body=dialogFrame(FIELD_GUIDE[id][0],'СП 131.13330.2025 · таблица '+table+' · '+selectedCity.name,button);body.innerHTML=renderClimateTables(selectedCity);const groups=[...body.querySelectorAll('.climate-section')];for(const group of groups){group.hidden=!group.querySelector('summary').textContent.includes(table);group.open=!group.hidden;if(group.open){const row=group.querySelectorAll('tbody tr')[rowIndex];row?.classList.add('selected-row');}}const footer=parameterDialog.querySelector('.dialog-footer');footer.innerHTML='<button type="button" class="secondary">Закрыть</button>'+(overrides.has(id)?'<button type="button" class="restore-dialog">Восстановить из СП</button>':'');footer.querySelector('.secondary').addEventListener('click',closeParameterDialog);footer.querySelector('.restore-dialog')?.addEventListener('click',()=>{$(id).value=selectedCity[id]??'';overrides.delete(id);update();closeParameterDialog()});parameterDialog.showModal()});
}

function openNormMap(id,trigger){
 const isMin=id==='tmin',number=isMin?4:5,items=isMin?MAP_ASSETS.min:MAP_ASSETS.max;
 const body=dialogFrame('Карта '+number+' СП 20 · '+(isMin?'минимальная':'максимальная')+' температура','Приложение Е · нормативная температура наружного воздуха, °C',trigger);parameterDialog.classList.add('map-dialog');
 const controls=document.createElement('div');controls.className='map-tools';controls.innerHTML='<label>Лист карты<select id="mapSheet">'+items.map(([name],i)=>'<option value="'+i+'">'+esc(name)+'</option>').join('')+'</select></label><div class="map-zoom"><button type="button" id="mapZoomOut" class="secondary" aria-label="Уменьшить карту">−</button><output id="mapZoomValue">100%</output><button type="button" id="mapZoomIn" class="secondary" aria-label="Увеличить карту">+</button><button type="button" id="mapFit" class="secondary">По ширине</button></div>';body.append(controls);
 const note=document.createElement('p');note.className='dialog-note';note.textContent='Колесо — масштаб · Перетаскивание — перемещение. Температуру определите по изотермам и введите снизу.';body.append(note);
 const viewer=document.createElement('div');viewer.className='norm-map-viewer';viewer.tabIndex=0;viewer.setAttribute('aria-label','Карта с увеличением и прокруткой');const img=document.createElement('img');img.className='norm-map-image';img.alt='Карта '+number+' СП20: нормативные значения '+(isMin?'минимальной':'максимальной')+' температуры воздуха';img.draggable=false;viewer.append(img);body.append(viewer);
 const mapStatus=document.createElement('p');
 mapStatus.className='meta';
 mapStatus.setAttribute('role','status');
 mapStatus.hidden=true;
 viewer.before(mapStatus);
 img.addEventListener('load',()=>{mapStatus.hidden=true;});
 img.addEventListener('error',()=>{mapStatus.textContent='Не удалось загрузить карту. Откройте исходный PDF по ссылке под картой.';mapStatus.hidden=false;});
  const credit=document.createElement('p');credit.className='map-credit';body.append(credit);
 const inputLabel=document.createElement('label');inputLabel.textContent='Определённое вами значение '+id+', °C';const draft=document.createElement('input');draft.type='number';draft.step='any';draft.id='mapTemperatureValue';draft.value=$(id).value;inputLabel.append(draft);body.append(inputLabel);
 const info=document.createElement('p');info.className='meta';info.textContent='Значение вводится вручную по карте для места строительства. Кнопка «Применить» запишет его вместе с номером карты и листа в исходные данные расчёта.';body.append(info);
 const footer=parameterDialog.querySelector('.dialog-footer');footer.innerHTML='<button type="button" class="secondary" id="mapCancel">Отмена</button><button type="button" id="mapApply">Применить значение</button>';footer.prepend(inputLabel);footer.querySelector('#mapCancel').addEventListener('click',closeParameterDialog);const apply=footer.querySelector('#mapApply');
 const sheet=controls.querySelector('#mapSheet');let scale=100;
 const setZoom=value=>{scale=Math.max(100,Math.min(1200,Math.round(value/50)*50));img.style.width=scale+'%';controls.querySelector('#mapZoomValue').textContent=scale+'%'};
 viewer.addEventListener('wheel',event=>{
  if(event.ctrlKey||event.deltaY===0)return;
  event.preventDefault();
  if(!img.naturalWidth||pan)return;
  const before=img.getBoundingClientRect();
  const x=(event.clientX-before.left)/before.width;
  const y=(event.clientY-before.top)/before.height;
  const step=Math.max(50,scale*.15);
  setZoom(scale+(event.deltaY<0?step:-step));
  const after=img.getBoundingClientRect();
  viewer.scrollLeft+=after.left+x*after.width-event.clientX;
  viewer.scrollTop+=after.top+y*after.height-event.clientY;
 },{passive:false});
 const loadSheet=()=>{const [name,path,page]=items[Number(sheet.value)];mapStatus.textContent='Загружается карта…';mapStatus.hidden=false;img.src=path;if(img.complete&&img.naturalWidth)mapStatus.hidden=true;setZoom(100);viewer.scrollLeft=viewer.scrollTop=0;credit.innerHTML='Оригинальное изображение из '+esc(MAP_ASSETS.edition)+' · '+esc(name)+'. <a href="sources/pdf/sp20-maps-source.pdf#page='+page+'" target="_blank" rel="noopener">Исходный PDF · страница '+page+' ↗</a>';};
 sheet.value=$(id).dataset.mapSheetIndex||'0';sheet.addEventListener('change',()=>{loadSheet();draft.value='';check()});controls.querySelector('#mapZoomIn').addEventListener('click',()=>setZoom(scale*2));controls.querySelector('#mapZoomOut').addEventListener('click',()=>setZoom(scale/2));controls.querySelector('#mapFit').addEventListener('click',()=>{setZoom(100);viewer.scrollLeft=viewer.scrollTop=0});
 let pan=null;
 const stopPan=()=>{pan=null;viewer.classList.remove('is-panning')};
 viewer.addEventListener('dragstart',e=>e.preventDefault());
 viewer.addEventListener('pointerdown',e=>{if((e.pointerType==='mouse'&&e.button!==0)||(viewer.scrollWidth<=viewer.clientWidth&&viewer.scrollHeight<=viewer.clientHeight))return;e.preventDefault();pan={x:e.clientX,y:e.clientY,left:viewer.scrollLeft,top:viewer.scrollTop};viewer.classList.add('is-panning');try{viewer.setPointerCapture(e.pointerId)}catch{}});
 const movePan=e=>{if(!pan)return;e.preventDefault();viewer.scrollLeft=pan.left+pan.x-e.clientX;viewer.scrollTop=pan.top+pan.y-e.clientY};
 viewer.addEventListener('pointermove',movePan,{passive:false});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])viewer.addEventListener(name,stopPan);
 window.addEventListener('blur',stopPan,{once:true});parameterDialog.addEventListener('close',()=>{window.removeEventListener('blur',stopPan);stopPan()},{once:true});

 const check=()=>{apply.disabled=draft.value.trim()===''||!Number.isFinite(Number(draft.value));apply.textContent=apply.disabled?'Введите значение с карты':'Применить '+fmt(Number(draft.value))+' °C'};draft.addEventListener('input',check);
 apply.addEventListener('click',()=>{if(apply.disabled)return;$(id).value=draft.value;$(id).dataset.mapSheetIndex=sheet.value;$(id).dataset.mapSource='СП 20, приложение Е · '+items[Number(sheet.value)][0]+' · ручное определение по карте';update();closeParameterDialog()});check();loadSheet();parameterDialog.showModal();
}
parameterDialog.addEventListener('close',()=>parameterDialog.classList.remove('map-dialog'));
for(const id of ['tmin','tmax']){const button=document.createElement('button');button.type='button';button.className='under-value-button';button.dataset.openMap=id;button.textContent='Открыть карту '+(id==='tmin'?4:5)+' СП 20';$(id).closest('label').after(button);button.addEventListener('click',()=>openNormMap(id,button));}


const bracingPanels={};
for(const name of ['X','Y']){
 const select=$(name+'bracing'),label=select.closest('label'),wrap=document.createElement('div');wrap.className='guided-field bracing-picker';label.before(wrap);wrap.append(label);label.classList.add('bracing-backing');select.tabIndex=-1;select.setAttribute('aria-hidden','true');
 const title=document.createElement('div');title.className='bracing-title';title.id=name+'bracingTitle';title.textContent='Расположение связей · '+name;wrap.prepend(title);
 const group=document.createElement('div');group.className='bracing-options';group.setAttribute('role','group');group.setAttribute('aria-labelledby',title.id);
 for(const [value,text,diagram]of [['none','Связей нет','│────────│'],['middle','Связи в середине температурного блока','│────◆────│'],['other','Связи вне середины блока','│─◆───────│']]){const b=document.createElement('button');b.type='button';b.dataset.bracing=value;b.innerHTML='<span class="bracing-indicator" aria-hidden="true">○</span><span>'+text+'</span><span class="bracing-diagram" aria-hidden="true">'+diagram+'</span>';b.addEventListener('click',()=>{select.value=value;select.dispatchEvent(new Event('input',{bubbles:true}));});group.append(b);}
 const note=document.createElement('span');note.className='bracing-prompt';note.textContent='Выберите один вариант';title.after(note);wrap.append(group);bracingPanels[name]={wrap,group,note};
}
const methodPanels={};
for(const name of ['X','Y']){
 const backing=$(name+'useDelta'),label=backing.closest('label');label.classList.add('method-backing');
 const panel=document.createElement('section');panel.className='method-panel';panel.setAttribute('aria-label','Метод определения расстояния · '+name);
 panel.innerHTML='<h4>Метод определения расстояния</h4><div class="method-buttons" role="group" aria-label="Метод · '+name+'"><button type="button" data-method="table" aria-pressed="true">По таблице СП</button><button type="button" data-method="delta" aria-pressed="false">С коэффициентом δ</button></div><p class="method-description"></p><p class="method-eligibility" role="status"></p><details class="method-help"><summary>Расположение связей: условия СП и что значит «в середине» ⌄</summary><p>Таблица 10.1а СП 63 установлена для ЖБ каркасных зданий при отсутствии связей или их расположении в середине температурного блока. Увеличение через δ по п.10.2.3 допускается без мостовых кранов при наличии связей (диафрагм жёсткости) в рассматриваемом направлении. Условия проверяются отдельно по X и Y.</p><p><b>Что значит «в середине»?</b> СП 63 не устанавливает численного допуска смещения от середины температурного блока и допустимого расстояния между несколькими связевыми блоками для выполнения этого примечания. Для смещённых или разнесённых связей применимость табличного метода требует обоснования; одной симметрии расположения недостаточно.</p><p>Инженерный смысл центрального расположения — возможность температурных перемещений по обе стороны от связевого блока. Это пояснение работы схемы, а не численный критерий СП.</p><p><b>Проверяйте каждый температурный блок отдельно в направлении '+name+'.</b> Выбор этого варианта подтверждает принятую пользователем схему. Калькулятор не проверяет координаты, жёсткость связей и фактическое стеснение температурных деформаций.</p></details>';
 label.after(panel);panel.insertAdjacentHTML('afterend','<button type="button" class="under-value-button distance-table-trigger" data-open-distance-table>Посмотреть таблицу 10.1а ↗</button>');const craneLabel=$(name+'crane').closest('label');panel.append(craneLabel);
 panel.querySelectorAll('[data-method]').forEach(button=>button.addEventListener('click',()=>{if(button.disabled)return;backing.checked=button.dataset.method==='delta';backing.dispatchEvent(new Event('input',{bubbles:true}))}));
 methodPanels[name]={panel,craneLabel};
}
function syncMethodPanels(p){
 const frame=!!Joints.TYPES[p.type]?.[2];for(const name of ['X','Y']){const {wrap,group,note}=bracingPanels[name];wrap.hidden=!frame;note.hidden=$(name+'bracing').value!=='';for(const button of group.querySelectorAll('[data-bracing]')){const chosen=button.dataset.bracing===$(name+'bracing').value;button.setAttribute('aria-pressed',String(chosen));button.querySelector('.bracing-indicator').textContent=chosen?'●':'○';}const {panel,craneLabel}=methodPanels[name];panel.hidden=!frame;const enabled=bool(name+'useDelta'),bracing=$(name+'bracing').value,crane=bool(name+'crane'),delta=panel.querySelector('[data-method="delta"]');
 delta.disabled=bracing!=='middle'||crane;panel.querySelector('[data-method="table"]').setAttribute('aria-pressed',String(!enabled));delta.setAttribute('aria-pressed',String(enabled));
 panel.querySelector('.method-description').textContent=enabled?'Возможное увеличение расстояния с учётом температур, влажности и геометрии колонн.':'Без увеличения табличного расстояния.';
 panel.querySelector('.method-eligibility').textContent=bracing===''?'Укажите расположение связей для проверки таблицы 10.1а.':bracing==='none'?'δ недоступен: п.10.2.3 требует наличия связей в рассматриваемом направлении. Можно применять таблицу 10.1а при остальных условиях.':bracing==='other'?'Связи вне середины блока: условие примечания к таблице 10.1а не выполнено. Нужен специальный расчёт.':crane?'δ недоступен при мостовых кранах (п.10.2.3).':'Связи в середине блока: δ доступен при отсутствии мостовых кранов и выполнении остальных условий.';
 craneLabel.hidden=!(enabled||crane);
 }
}

const normalizeCity=s=>s.toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/[^а-яa-z0-9]+/g,' ').trim();
function findCities(query){const words=normalizeCity(query).split(/\s+/).filter(Boolean);return CITIES.filter(c=>{const text=normalizeCity(c.name+' '+c.region);return words.every(word=>text.includes(word))}).sort((a,b)=>{const q=normalizeCity(query);const rank=c=>normalizeCity(c.name)===q?-100:normalizeCity(c.name).startsWith(q)?-90:-words.filter(word=>normalizeCity(c.name).includes(word)).length;return rank(a)-rank(b)})}
let cityEditing=false,cityMatches=[],cityActive=-1,suppressCityFocus=false;
const cityCaption=()=>selectedCity.name+' · '+selectedCity.region;
function highlightCity(text,query){
 const words=normalizeCity(query).split(/\s+/).filter(Boolean),lower=text.toLocaleLowerCase('ru').replace(/ё/g,'е'),mask=Array(text.length).fill(false);
 for(const word of words){let from=0,index;while((index=lower.indexOf(word,from))!==-1){for(let i=index;i<index+word.length;i++)mask[i]=true;from=index+word.length}}
 let html='',start=0;for(let i=1;i<=text.length;i++)if(i===text.length||mask[i]!==mask[start]){const part=esc(text.slice(start,i));html+=mask[start]?'<mark>'+part+'</mark>':part;start=i}return html;
}
function closeCitySearch(){$('cityPicker').classList.remove('is-searching');$('citySearchHint').innerHTML=(cityChosenForProject?'Выбран: ':'Стартовый город: ')+'<strong>'+esc(selectedCity.name)+'</strong> · данные СП 131'+(cityChosenForProject?'':'<br>Проверьте город для площадки.');cityEditing=false;cityActive=-1;$('citySearch').value=cityCaption();$('citySearch').title=cityCaption();$('citySearch').setAttribute('aria-expanded','false');$('citySearch').removeAttribute('aria-activedescendant');$('citySuggestions').hidden=true}
function fillCities(query=$('citySearch').value){
 $('cityPicker').classList.add('is-searching');
 const q=query.trim(),list=findCities(q);
 if(!q)list.sort((a,b)=>(b.id===selectedCity.id)-(a.id===selectedCity.id)||a.name.localeCompare(b.name,'ru')||a.region.localeCompare(b.region,'ru'));
 cityMatches=list;cityActive=-1;
 $('citySearch').removeAttribute('aria-activedescendant');$('citySearch').setAttribute('aria-expanded','true');
 const panel=$('citySuggestions');panel.hidden=false;
 panel.innerHTML=(list.length?cityMatches.map((c,i)=>`<button type="button" role="option" id="city-option-${i}" aria-selected="${c.id===selectedCity.id}" class="city-suggestion ${!q&&c.id===selectedCity.id?'city-pinned':''}" data-city-id="${esc(c.id)}"><strong>${highlightCity(c.name,q)}</strong><span>${highlightCity(c.region,q)}</span>${c.id===selectedCity.id?'<small>✓ Выбран</small>':''}</button>`).join(''):'<p class="meta" role="presentation">Ничего не найдено. Попробуйте часть названия города или региона.</p>')+`<p class="city-search-count" role="status">${q?'Найдено: '+list.length:'551 населённый пункт'}</p>`;
 panel.scrollTop=0;
}
function beginCitySearch(){if(!cityEditing){cityEditing=true;fillCities('')}$('citySearch').select()}
function chooseCity(city){
 if(!city)return;
 const changed=city.id!==selectedCity.id;
 const siteTemperatures=['tw','tc','t0w','t0c'];
 const hadMapData=changed&&['tmin','tmax','solar'].some(id=>$(id).value!=='');
 const hadSiteData=hadMapData||(changed&&siteTemperatures.some(id=>$(id).value!==''));
 if(changed){
  for(const id of siteTemperatures)$(id).value='';
  $('temperatureSource').value='';
  groundClosureSource.value='';
  interpolationSource.value='';
  for(const id of ['tmin','tmax']){
   const field=$(id);
   field.value='';
   delete field.dataset.mapSource;
   delete field.dataset.mapSheetIndex;
  }
  solarPick.value=latitudePick.value='';
  if(hadMapData)sourceInput.value='';
  syncSolarTables();
 }
 if(hadSiteData&&$('projectStatus'))$('projectStatus').textContent='Населённый пункт изменён. Для новой площадки заново задайте нужные температуры конструкции и замыкания, значения по картам СП 20 и Smax.';
 selectedCity=city;cityChosenForProject=true;applyCity();closeCitySearch();suppressCityFocus=true;$('citySearch').focus({preventScroll:true});suppressCityFocus=false}
function applyCity(){overrides.clear();$("designTempReason").value="";if($("criterion").value==="manual")$("criterion").value="coldFive";for(const k of ['tI','tVII','aI','aVII','phi'])$(k).value=selectedCity[k]??'';applyCriterion();update()}
function applyCriterion(){const key=$('criterion').value;if(key!=='manual'){$('designTemp').value=selectedCity[key]??'';overrides.delete('designTemp')}else{overrides.add('designTemp')}}
function read(){const p={};for(const id of ['type','env','tI','tVII','aI','aVII','phi','designTemp','tiw','tic','tw','tc','tmin','tmax','theta1','rho','solar','k','sign','t0w','t0c','epsilon'])p[id]=num(id);for(const id of ['sequenceConfirmed','closureManual'])p[id]=bool(id);for(const id of ['temperatureMode','exposure','domain','groundHeating'])p[id]=$(id).value;if(p.domain==='ground'){p.temperatureMode='manual';p.closureManual=true;}p.temperatureSource=$('temperatureSource').value.trim();p.temperatureSourceManual=$('criterion').value==='manual';p.designTempReason=$('designTempReason').value.trim();p.signAuto=$('sign').value==='auto';if(p.signAuto)p.sign=1;p.solarManualRequired=requiresManualSolarSource();p.solarManualSource=sourceInput.value.trim();return p}
function axis(a){return {length:num(a+'length'),bracing:$(a+'bracing').value,useDelta:bool(a+'useDelta'),l:num(a+'l'),h:num(a+'h'),crane:bool(a+'crane')}}

function renderClimateTables(city){
 const cold=[['Температура наиболее холодных суток · обеспеченность 0,98','°C'],['Температура наиболее холодных суток · обеспеченность 0,92','°C'],['Температура наиболее холодной пятидневки · обеспеченность 0,98','°C'],['Температура наиболее холодной пятидневки · обеспеченность 0,92','°C','Проверка условия ≥ −40 °C'],['Температура воздуха · обеспеченность 0,94','°C'],['Абсолютная минимальная температура воздуха','°C'],['Средняя суточная амплитуда температуры наиболее холодного месяца','°C','Температурные воздействия по СП 20, при включённом δ'],...['0','8','10'].flatMap(t=>[[('Продолжительность периода со средней суточной температурой ≤ '+t+' °C'),'сут'],[('Средняя температура периода со средней суточной температурой ≤ '+t+' °C'),'°C']]),['Средняя месячная относительная влажность наиболее холодного месяца','%'],['Средняя месячная относительная влажность в 15 ч наиболее холодного месяца','%'],['Количество осадков за ноябрь — март','мм'],['Преобладающее направление ветра за декабрь — февраль',''],['Максимальная из средних скоростей ветра по румбам за январь','м/с'],['Средняя скорость ветра за период со средней суточной температурой ≤ 8 °C','м/с']];
 const warm=[['Барометрическое давление','гПа'],['Температура воздуха · обеспеченность 0,95','°C'],['Температура воздуха · обеспеченность 0,98','°C'],['Средняя максимальная температура наиболее тёплого месяца','°C'],['Абсолютная максимальная температура воздуха','°C'],['Средняя суточная амплитуда температуры наиболее тёплого месяца','°C','Температурные воздействия по СП 20, при включённом δ'],['Средняя месячная относительная влажность наиболее тёплого месяца','%','Коэффициент δφ, при включённом δ'],['Средняя месячная относительная влажность в 15 ч наиболее тёплого месяца','%'],['Количество осадков за апрель — октябрь','мм'],['Суточный максимум осадков','мм'],['Преобладающее направление ветра за июнь — август',''],['Минимальная из средних скоростей ветра по румбам за июль','м/с']];
 const months=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь','Средняя годовая'].map((m,i)=>[m,'°C',i===0||i===6?'Температуры замыкания по СП 20, при включённом δ':'']);
 return '<p><b>'+esc(city.name)+' · '+esc(city.region)+'</b></p><p class="meta">Исходные значения из СП 131.13330.2025. Ручные изменения показаны в полях ввода и подстановках расчёта.</p>'+[['5.1','Холодный период','cold',cold],['6.1','Тёплый период','warm',warm],['7.1','Среднемесячные температуры','months',months]].map(([num,title,key,columns])=>{
 const row=city.source[key];
 const body=!row?'<p class="missing">Строка для выбранного города отсутствует в локальной базе.</p>':row.length!==columns.length+1?'<p class="missing">Структура строки требует проверки по исходному СП.</p>':'<table class="climate-reference"><thead><tr><th scope="col">Показатель</th><th scope="col">Значение</th></tr></thead><tbody>'+columns.map(([name,unit,use],i)=>'<tr'+(use?' class="climate-used"':'')+'><th scope="row">'+esc(name)+(use?'<small>В калькуляторе: '+esc(use)+'</small>':'')+'</th><td>'+esc(row[i+1]??'Нет данных')+(unit?' '+esc(unit):'')+'</td></tr>').join('')+'</tbody></table>';
 return '<details class="climate-section"><summary>'+title+' · таблица '+num+'</summary><a class="climate-source-link" href="sources/pdf/sp131.pdf#search='+encodeURIComponent('Таблица '+num)+'" target="_blank" rel="noopener">Открыть СП · найти таблицу '+num+' ↗</a>'+body+'</details>';
 }).join('');
}

function displayMarks(){for(const k of ['tI','tVII','aI','aVII','phi','designTemp']){const el=document.querySelector(`[data-mark="${k}"]`),missing=$(k).value==='';el.className=missing?'missing':overrides.has(k)?'manual':'';el.textContent=missing?'Нет данных · требуется ручной ввод':overrides.has(k)?'Вручную · переопределено пользователем':`Авто · СП 131, табл. ${['tI','tVII'].includes(k)?'7.1':k==='aVII'||k==='phi'?'6.1':'5.1'}`}}
function update(){
 const manualTemperatureSource=$('criterion').value==='manual';
 $('designTempReasonField').hidden=!manualTemperatureSource;
 const missingTemperatureReason=manualTemperatureSource&&!$('designTempReason').value.trim();
 $('temperatureSourceNote').textContent=manualTemperatureSource?(missingTemperatureReason?'Укажите источник или обоснование проектного значения.':'Источник по проекту: '+$('designTempReason').value.trim()):'Источник: СП 131.13330.2025, табл. 5.1 — температура наиболее холодной пятидневки обеспеченностью 0,92.';
 $('resetClimate').hidden=overrides.size===0;
 const p=read(),isFrame=!!Joints.TYPES[p.type]?.[2],deltaAvailable=isFrame;
 for(const name of ['X','Y']){
  const toggle=$(name+'useDelta');
  if(!deltaAvailable)toggle.checked=false;
  toggle.closest('label').hidden=!deltaAvailable;
  $(name+'bracing').closest('label').hidden=!isFrame;
 }
 syncMethodPanels(p);
 const axes=['X','Y'].map(axis),rs=axes.map(a=>Joints.calculate(p,a)),usesDelta=axes.some(a=>a.useDelta);
 $('temperatureMode').closest('article').hidden=!usesDelta;$('thermalDetails').hidden=!usesDelta;$('deltaClimateHeading').hidden=!usesDelta;$('deltaClimateFields').hidden=!usesDelta;
 for(const id of ['tI','tVII','aI','aVII','phi'])$(id).closest('label').hidden=!usesDelta;
 $('systemMethodNote').textContent=!isFrame?'Для выбранной системы применяется таблица 10.1а. Коэффициент δ предназначен только для каркасных зданий и здесь не применяется.':'Расчёт по таблице 10.1а. Коэффициент δ можно дополнительно включить отдельно по X и Y; его параметры появятся после включения.';
 const inGround=p.domain==='ground';
 $('temperatureMode').closest('label').hidden=inGround;
 $('closureManual').closest('label').hidden=inGround;
 $('autoTemperature').hidden=p.temperatureMode!=='auto';$('manualTemperature').hidden=p.temperatureMode!=='manual';$('mapInputs').hidden=p.env===0&&p.exposure==='inside';$('solarInputs').hidden=p.exposure!=='outside';$('epsilon').closest('label').hidden=p.domain==='ground'?p.groundHeating!=='heated':p.env!==0;$('groundHeatingField').hidden=p.domain!=='ground';$('closureFields').hidden=!p.closureManual;
 ['X','Y'].forEach(a=>$(a+'deltaFields').hidden=!bool(a+'useDelta'));displayMarks();
 rs.forEach((r,i)=>{const a=axes[i],name=['X','Y'][i],err=r.errors.length,warn=r.warnings.length||r.exceeds;$(['X','Y'][i]+'result').innerHTML=`<div class="result ${err?'error':r.exceeds?'exceeded':warn?'warn':''}"><h3>${err?'Расстояние не определено':'Предельное расстояние'}</h3><div class="big">${err?'—':fmt(r.limit)+' <small style="display:inline;font-size:18px">м</small>'}</div><p>${err?"Требуется исправить данные или выполнить специальный расчёт":r.warnings.length?"Справочное расстояние · применимость метода не подтверждена":"Без специального расчёта · СП 63, п. 10.2.3"}</p><p class="status">${err?'Расчёт заблокирован':r.warnings.length?'Применимость не подтверждена':r.exceeds?'! Длина блока превышает предел':(a.useDelta?'Расстояние соответствует пределу с коэффициентом δ':'Длина в пределах таблицы 10.1а')}</p>${!err&&r.exceeds?'<p class="result-action">Разделите блок или выполните специальный расчёт.</p>':''}${err?'':`<p>L${name} = ${fmt(a.length)} м · <button type="button" class="under-value-button distance-table-inline" data-open-distance-table>По таблице · ${r.base} м ↗</button>${a.useDelta?' · δ = '+fmt(r.delta):''}</p><p>${r.count} блок${r.count===1?'':r.count<5?'а':'ов'} по ${fmt(r.spacing)} м · внутренних швов: ${r.joints}</p>`}${[...r.errors,...r.warnings].length?'<ul>'+[...r.errors,...r.warnings].map(x=>`<li>${esc(x)}</li>`).join('')+'</ul>':''}</div>`});
 $('trace').innerHTML=rs.map((r,i)=>`<div class="trace-axis"><h3>Расчёт в направлении ${['X','Y'][i]}</h3><p class="meta">Табличный предел → температуры и изменения → коэффициенты δ → ограничение расстояния → блоки. Числа в вычислениях не округляются; отображение сокращено.</p>${r.trace.map((t,j)=>`<button type="button" class="formula formula-check" data-formula-axis="${i}" data-formula-index="${j}">${esc(readableFormula(t))}</button>`).join('')}<p>${r.errors.length?'Выдача предельного расстояния заблокирована.':`N = ceil(${blockOperands(axes[i].length,r.limit)}) = ${r.count}; шаг = ${exactNumber(axes[i].length)} / ${r.count} = ${fmt(r.spacing)} м; число швов = N − 1 = ${r.joints}.`}</p></div>`).join('')+`<h3>Происхождение исходных данных</h3><p>Город: ${esc(selectedCity.name)}, ${esc(selectedCity.region)}. ${[...overrides].length?'Переопределено вручную: '+esc([...overrides].join(', '))+'.':'Климатические поля из встроенной базы.'} Расчётная температура: ${fmt(p.designTemp)} °C; источник: ${esc($('criterion').selectedOptions[0].textContent)}. ${p.designTemp!==undefined&&$('criterion').value==='manual'?'Обоснование: '+esc($('designTempReason').value||'не указано')+'.':''}</p><p>Температуры помещений, параметры солнечной радиации и геометрия — проектные значения пользователя. ${p.temperatureMode==='manual'?'Источник t_w / t_c: '+esc($('temperatureSource').value||'не указан')+'.':''}</p>`;
 $('checks').innerHTML=[['Температура наружного воздуха',Number.isFinite(p.designTemp)&&p.designTemp>=-40?'Числовое условие ≥ −40 °C выполнено':'Не выполнено / не задано'],['Источник температуры для порога −40 °C',p.temperatureSourceManual?(p.designTempReason||'Укажите источник пятидневки 0,92'):'СП 131, табл. 5.1 · пятидневка 0,92'],['Назначение швов',"Окончательное расположение постоянных и временных швов назначают с учётом конструктивных особенностей и последовательности работ по п. 10.2.3 СП 63."],...rs.map((r,i)=>['Направление '+['X','Y'][i],r.errors.length?r.errors.join('; '):r.warnings.length?r.warnings.join('; '):'Условия метода выполнены; '+(r.exceeds?'для всей длины нужен расчёт или швы':'длина допустима')]),['Особые случаи','Осадки фундаментов, сейсмика, агрессивность среды, усадка, стадия возведения и расположение временных швов требуют проверки в проекте.']].map(([title,v])=>`<div class="check-row"><b>${esc(title)}</b><br>${esc(v)}</div>`).join('');
 $('trace').insertAdjacentHTML('afterbegin',inputSheet(p,axes));
 $('resultRules').textContent=calculationRules(p,axes);
 updateGuidance(p,axes,rs);
 window.platformToolUsage?.automaticResult([p,axes], rs.every(result => !result.errors.length));
 $('climateRaw').innerHTML=renderClimateTables(selectedCity);
 drawPlan(axes,rs);window.lastCalculation={p,axes,results:rs};window.dispatchEvent(new Event('joints-updated'));
}
function drawPlan(a,r){const el=$('plan');if(r.some(x=>x.errors.length)||a.some(x=>!Number.isFinite(x.length)||x.length<=0)){el.innerHTML='<text x="40" y="70">Исправьте исходные данные для построения схемы.</text>';$('planNote').textContent='Схема не построена.';return}let lines='';const nx=r[0].count,ny=r[1].count,max=80;for(let i=1;i<Math.min(nx,max);i++){const x=90+520*i/nx;lines+=`<line x1="${x}" x2="${x}" y1="65" y2="305" stroke="#0f766e" stroke-width="2" stroke-dasharray="7 5"/>`}for(let i=1;i<Math.min(ny,max);i++){const y=65+240*i/ny;lines+=`<line x1="90" x2="610" y1="${y}" y2="${y}" stroke="#0f766e" stroke-width="2" stroke-dasharray="7 5"/>`}el.innerHTML=`<defs><pattern id="grid" width="26" height="24" patternUnits="userSpaceOnUse"><path d="M 26 0 L 0 0 0 24" fill="none" stroke="#dce3ed" stroke-width="0.7"/></pattern></defs><rect x="90" y="65" width="520" height="240" rx="2" fill="#f4f7fb" stroke="#1a2b6d" stroke-width="3"/><rect x="90" y="65" width="520" height="240" fill="url(#grid)"/>${lines}<path d="M90 325 V345 H610 V325 M65 65 H45 V305 H65" fill="none" stroke="#657399"/><text x="350" y="370" text-anchor="middle">X · ${fmt(a[0].length)} м · ${nx} блока(ов)</text><text x="24" y="185" text-anchor="middle" transform="rotate(-90 24 185)">Y · ${fmt(a[1].length)} м</text><text x="350" y="40" text-anchor="middle">Блок ${fmt(r[0].spacing)} × ${fmt(r[1].spacing)} м</text>`;$('planNote').textContent=`Внутренних линий швов: X — ${r[0].joints}, Y — ${r[1].joints}. Всего блоков: ${nx*ny}.${nx>max||ny>max?' На схеме показаны только первые 79 швов каждого направления.':''} ${r.some(x=>x.warnings.length)?'Схема предварительная: применимость метода не подтверждена.':''}`}
document.addEventListener('input',e=>{if(e.target.id==='solar'&&interpolationSource.value){interpolationSource.value='';syncSolarTables();}if(['tmin','tmax'].includes(e.target.id)){delete e.target.dataset.mapSource;delete e.target.dataset.mapSheetIndex;}if(e.target.id==='citySearch'){cityEditing=true;fillCities();return}if(e.target.dataset.climate){overrides.add(e.target.dataset.climate);if(e.target.id==='designTemp'){$('criterion').value='manual';}}update()});
$('criterion').addEventListener('change',()=>{applyCriterion();update()});$('resetClimate').addEventListener('click',applyCity);document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===b));for(const id of ['trace','checks','norms'])$(id).hidden=id!==b.dataset.tab}));
$('citySuggestions').addEventListener('click',e=>{const b=e.target.closest('[data-city-id]');if(b)chooseCity(CITIES.find(c=>c.id===b.dataset.cityId))});
$('citySearch').addEventListener('focus',()=>{if(!suppressCityFocus)beginCitySearch()});
$('citySearchButton').addEventListener('click',()=>{if(cityEditing){closeCitySearch();return}$('citySearch').focus();beginCitySearch()});
$('citySearch').addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.preventDefault();closeCitySearch();return}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  e.preventDefault();if(!cityEditing){cityEditing=true;fillCities('')}
  if(!cityMatches.length)return;
  cityActive=cityActive<0?(e.key==='ArrowDown'?0:cityMatches.length-1):(cityActive+(e.key==='ArrowDown'?1:-1)+cityMatches.length)%cityMatches.length;
  $('citySearch').setAttribute('aria-activedescendant','city-option-'+cityActive);
  $('citySuggestions').querySelectorAll('[role="option"]').forEach((el,i)=>el.classList.toggle('keyboard-active',i===cityActive));
  $('city-option-'+cityActive).scrollIntoView({block:'nearest'});
 }
 if(e.key==='Enter'&&cityEditing){e.preventDefault();const city=cityMatches[cityActive<0?0:cityActive];if(city)chooseCity(city)}
});
$('cityPicker').addEventListener('focusout',e=>{if(!$('cityPicker').contains(e.relatedTarget))closeCitySearch()});
document.addEventListener('pointerdown',e=>{if(cityEditing&&!$('cityPicker').contains(e.target))closeCitySearch()});
$('normCityCount').textContent=CITIES.length;applyCity();closeCitySearch();

// Match the separate up/down controls used by the lintels calculator.
function addValueStepper(input,lifetime){
 const wrap=document.createElement('div');wrap.className='value-stepper';
 const label=input.closest('label').firstChild.textContent.trim();
 input.before(wrap);wrap.append(input);
 const controls=document.createElement('div');controls.className='value-stepper-controls';
 const step=({aI:.1,aVII:.1,rho:.05,k:.1,Xl:.1,Yl:.1,Xh:.05,Yh:.05})[input.id]??1;
 const change=direction=>{
  if(input.readOnly)return;
  if(input.disabled||input.readOnly)return;
  const current=input.value===''?0:Number(input.value);
  const min=input.min===''?-Infinity:Number(input.min),max=input.max===''?Infinity:Number(input.max);
  input.value=String(Number(Math.min(max,Math.max(min,(Number.isFinite(current)?current:0)+direction*step)).toFixed(8)));
  input.dispatchEvent(new Event('input',{bubbles:true}));
  input.dispatchEvent(new Event('change',{bubbles:true}));
 };
 for(const [direction,symbol,verb]of [[1,'▲','Увеличить'],[-1,'▼','Уменьшить']]){
  const button=document.createElement('button');button.type='button';button.textContent=symbol;
  button.setAttribute('aria-label',`${verb}: ${label}`);button.title=`${verb} на ${step}`;
  let delay,repeat,held=false;
  const stop=()=>{clearTimeout(delay);clearInterval(repeat)};
  button.addEventListener('pointerdown',e=>{if(e.button!==0)return;stop();held=true;button.setPointerCapture(e.pointerId);change(direction);delay=setTimeout(()=>{repeat=setInterval(()=>change(direction),90)},350)});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,stop);
  window.addEventListener('blur',stop,lifetime);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()},lifetime);
  button.addEventListener('click',e=>{if(held&&e.detail!==0){held=false;return}held=false;change(direction)});
  controls.append(button);
 }
 input.addEventListener('keydown',e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();change(e.key==='ArrowUp'?1:-1)}});
 wrap.append(controls);
}
document.querySelectorAll('input[type="number"]').forEach(input=>addValueStepper(input));

// Wrap long selected names while retaining the native accessible picker.
for(const id of ['type','env']){const select=$(id),wrap=document.createElement('div'),text=document.createElement('span');wrap.className='wrapped-select';text.setAttribute('aria-hidden','true');select.before(wrap);wrap.append(select,text);const sync=()=>{text.textContent=select.selectedOptions[0]?.textContent||'';select.title=text.textContent};select.addEventListener('change',sync);sync()}
const systemHelpButton=$('systemHelpButton');
function closeSystemHelp(){systemHelpButton.setAttribute('aria-expanded','false');$('systemMethodNote').hidden=true}
systemHelpButton.addEventListener('click',()=>{const open=systemHelpButton.getAttribute('aria-expanded')!=='true';systemHelpButton.setAttribute('aria-expanded',String(open));$('systemMethodNote').hidden=!open});
document.addEventListener('pointerdown',e=>{if(!$('systemHelpGroup').contains(e.target))closeSystemHelp()});
$('systemHelpGroup').addEventListener('focusout',e=>{if(!$('systemHelpGroup').contains(e.relatedTarget))closeSystemHelp()});
$('systemHelpGroup').addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('systemMethodNote').hidden){e.preventDefault();closeSystemHelp();systemHelpButton.focus()}});

// Include expanded reference material in the printed calculation, then restore the screen.
let printDisclosures=[];
window.addEventListener('beforeprint',()=>{printDisclosures=[...document.querySelectorAll('details')].map(el=>[el,el.open]);for(const [el]of printDisclosures)el.open=true});
window.addEventListener('afterprint',()=>{for(const [el,open]of printDisclosures)el.open=open;printDisclosures=[]});
// Indoor temperatures are project decisions; the handbook displays ranges without selecting a value.
function indoorRange(range){return range[1]===null?'не ниже '+range[0]:range.join('–');}
function openIndoorTemperature(id,trigger){
 const season=id==='tiw'?'warm':'cold',seasonName=season==='warm'?'Тёплый':'Холодный';
 const body=dialogFrame('Температура в помещении · '+(season==='warm'?'летом':'зимой'),'СП 20, таблица 13.1 · проектное значение с учётом технологических решений',trigger);
 body.innerHTML='<p class="auto-summary">Справочник показывает температуру <b>воздуха</b> в обслуживаемой зоне. Оптимальный и допустимый диапазоны — разные показатели. Принятое число задаётся по проекту ОВ/ОВиК; середина и границы диапазона автоматически не выбираются.</p><div class="dialog-controls"><label>Назначение помещения<select id="indoorGroup"><option value="">Выберите назначение</option><option value="home">Жилое здание / общежитие · обычные помещения</option><option value="public">Общественное / административно-бытовое</option><option value="other">Производственное, медицинское или другое специальное</option></select></label><label>Период года<input value="'+seasonName+' · '+(season==='warm'?'tᵢw':'tᵢc')+'" readonly></label></div><p id="indoorClimate" class="meta"></p><div id="indoorTable" class="dialog-table-scroll"></div><p id="indoorSelection" class="dialog-selection" aria-live="polite">Выбор строки справочника необязателен.</p><div class="dialog-controls"><label>Принятая проектная температура, °C<input id="indoorValue" type="number" step="any" placeholder="Введите значение по проекту"></label><label>Основание принятой температуры (необязательно)<input id="indoorReason" type="text" maxlength="700" placeholder="Раздел ОВ, лист / задание / технологический режим"></label></div><p id="indoorRangeCheck" class="meta" aria-live="polite"></p><p class="meta">Летний режим зависит от кондиционирования и тепловыделений. Для участков с разными режимами одна температура не назначается без обоснования.</p><p class="meta"><a href="'+INDOOR_TEMPERATURES.url+'" target="_blank" rel="noopener">СанПиН 1.2.3685-21 · таблицы 5.27 и 5.28 ↗</a> · <a href="https://base.garant.ru/400536193/" target="_blank" rel="noopener">СП 60 · раздел 5 ↗</a></p>';
 const group=$('indoorGroup'),value=$('indoorValue'),reason=$('indoorReason'),table=$('indoorTable'),selection=$('indoorSelection'),check=$('indoorRangeCheck');value.value=$(id).value;
 const stepperLifetime=new AbortController();
 parameterDialog.addEventListener('close',()=>stepperLifetime.abort(),{once:true});
 addValueStepper(value,{signal:stepperLifetime.signal});
 let selected=null;
 const footer=parameterDialog.querySelector('.dialog-footer');footer.innerHTML='<button type="button" class="secondary" id="indoorCancel">Отмена</button><button type="button" id="indoorApply" disabled>Применить проектную температуру</button>';const apply=$('indoorApply');$('indoorCancel').addEventListener('click',closeParameterDialog);
 function validate(){const v=value.value.trim()===''?NaN:Number(value.value);apply.disabled=!Number.isFinite(v);check.classList.remove('manual');check.textContent=apply.disabled?'Введите проектную температуру.':'';if(!apply.disabled&&selected){const [min,max]=selected[5];check.textContent=v<min||max!==null&&v>max?'Значение вне допустимого диапазона выбранной строки. Проверьте назначение помещения и проектное основание; справочник не подтверждает санитарное соответствие.':'Значение находится в допустимом диапазоне. Это не заменяет принятие температуры по проекту.';check.classList.toggle('manual',v<min||max!==null&&v>max);}}
 function render(){selected=null;selection.textContent=group.value==='other'?'Введите температуру по заданию на проектирование. Основание можно указать ниже.':'Строку можно выбрать для сравнения с диапазоном.';const rows=INDOOR_TEMPERATURES.rows.filter(r=>r[0]===group.value&&r[3]===season);
 const cold=Number(selectedCity.coldFive);$('indoorClimate').textContent=season==='cold'&&group.value==='home'?'Из базы города '+selectedCity.name+': пятидневка 0,92 '+fmt(cold)+' °C. '+(Number.isFinite(cold)&&cold<=-31?'Для жилой комнаты обратите внимание на строку ≤ −31 °C.':'Проверьте применимость климатической строки к площадке.'):'Период выбран по полю калькулятора; для другого сезона откройте соседнее поле.';
 table.innerHTML=rows.length?'<table class="picker-table"><thead><tr><th>Помещение · '+seasonName.toLowerCase()+' период</th><th>Оптимальная, °C</th><th>Допустимая, °C</th><th>Таблица</th></tr></thead><tbody>'+rows.map(r=>'<tr'+(season==='cold'&&group.value==='home'&&Number.isFinite(cold)&&cold<=-31&&r[1]==='room-cold'?' class="latitude-neighbour"':'')+'><th><button type="button" data-indoor-row="'+r[1]+'">'+esc(r[2])+'</button></th><td>'+indoorRange(r[4])+'</td><td>'+indoorRange(r[5])+'</td><td>'+r[6]+'</td></tr>').join('')+'</tbody></table>':group.value==='other'?'<p>Используйте проектный температурный режим и профильные нормы. Для производственных рабочих мест — СанПиН, таблицы 5.1–5.2 с учётом категории работ; для медицинских помещений — таблица 5.30 и профильные требования. Диапазон автоматически не назначается.</p>':'<p>Выберите назначение помещения.</p>';
 table.querySelectorAll('[data-indoor-row]').forEach(b=>b.addEventListener('click',()=>{selected=rows.find(r=>r[1]===b.dataset.indoorRow);table.querySelectorAll('tr').forEach(tr=>tr.classList.remove('selected-row'));b.closest('tr').classList.add('selected-row');selection.textContent=selected[2]+' · '+seasonName.toLowerCase()+' период · СанПиН, табл. '+selected[6]+'. Введите принятое по проекту число.';validate();}));validate();}
 group.addEventListener('change',render);value.addEventListener('input',validate);reason.addEventListener('input',validate);
 apply.addEventListener('click',()=>{if(apply.disabled)return;$(id).value=value.value;$(id).dataset.projectSource=(reason.value.trim()?'По проекту: '+reason.value.trim():'Ввод пользователя · основание не указано')+(selected?'; справочно СанПиН 1.2.3685-21, табл. '+selected[6]+', '+selected[2]+', '+seasonName.toLowerCase()+' период; оптимальная '+indoorRange(selected[4])+' °C, допустимая '+indoorRange(selected[5])+' °C':group.value==='other'?'; специальный температурный режим':'');update();closeParameterDialog();});render();parameterDialog.showModal();
}
for(const id of ['tiw','tic']){const b=document.createElement('button');b.type='button';b.className='under-value-button';b.dataset.openIndoor=id;b.textContent='Подсказать по назначению помещения';$(id).closest('.guided-field').querySelector('label').after(b);b.addEventListener('click',()=>openIndoorTemperature(id,b));$(id).addEventListener('input',()=>{delete $(id).dataset.projectSource;},true);}

$('guideDistanceTable').addEventListener('click',event=>openDistanceTable(event.currentTarget));
$('guideTrace').addEventListener('click',event=>{
 event.preventDefault();
 const trace=$('trace'),tab=document.querySelector('[data-tab="trace"]');
 trace.closest('details').open=true;
 tab.click();
 tab.focus({preventScroll:true});
 tab.closest('details').scrollIntoView({block:'start'});
});

closureSummary.addEventListener('click',event=>{
 const ground=event.target.closest('[data-ground-temperatures]');
 if(ground){openGroundTemperatures('t0w',ground);return;}
 const trigger=event.target.closest('[data-closure-table]');
 if(!trigger)return;
 const body=dialogFrame('Среднемесячные температуры воздуха','СП 131.13330.2025 · таблица 7.1 · '+selectedCity.name,trigger);
 body.innerHTML=renderClimateTables(selectedCity);
 for(const section of body.querySelectorAll('.climate-section')){
  section.hidden=!section.querySelector('summary').textContent.includes('7.1');
  section.open=!section.hidden;
  if(section.open){
   const rows=section.querySelectorAll('tbody tr');
   for(const index of [0,6])rows[index]?.classList.add('selected-row');
  }
 }
 const footer=parameterDialog.querySelector('.dialog-footer');
 footer.innerHTML='<button type="button" class="secondary">Закрыть</button>';
 footer.querySelector('button').addEventListener('click',closeParameterDialog);
 parameterDialog.showModal();
});

function linkFormulaReferences(){
 const walker=document.createTreeWalker(document.querySelector('main'),NodeFilter.SHOW_TEXT);
 const candidates=[];
 const reference=/формул(?:а|е|ы)\s*\((?:10|13)\.\d+[а-е]?\)|(?:СП\s*(?:20|63),\s*)?п\.\s*(?:13\.[568]|10\.2\.3)/gi;
 while(walker.nextNode()){
  const node=walker.currentNode;
  if(!node.parentElement.closest('button,a,select,textarea,summary,script,style,footer')&&node.textContent.match(reference))candidates.push(node);
 }
 for(const node of candidates){
  const fragment=document.createDocumentFragment();
  let previous=0;
  for(const match of node.textContent.matchAll(reference)){
   fragment.append(node.textContent.slice(previous,match.index));
   const button=document.createElement('button');
   button.type='button';
   button.className='formula-reference';
   button.dataset.formulaReference=match[0];
   button.textContent=match[0]+' ↗';
   fragment.append(button);
   previous=match.index+match[0].length;
  }
  fragment.append(node.textContent.slice(previous));
  node.replaceWith(fragment);
 }
 for(const paragraph of closureSummary.querySelectorAll('p')){
  if(!paragraph.textContent.includes('×')||paragraph.querySelector('button'))continue;
  for(const node of [...paragraph.childNodes]){
   if(node.nodeType!==Node.TEXT_NODE||!node.textContent.includes('×'))continue;
   const button=document.createElement('button');
   button.type='button';
   button.className='formula-reference';
   button.dataset.formulaReference='СП 20, п. 13.6';
   button.dataset.formulaExpression=node.textContent+(node.nextSibling?.textContent||'');
   button.textContent=node.textContent;
   node.replaceWith(button);
  }
 }
}
window.addEventListener('joints-updated',linkFormulaReferences);
linkFormulaReferences();
function appendGroundHeatingFormulas(body){
 const intro=body.querySelector('p');
 if(intro)intro.textContent='Выберите тепловой режим по проекту. Он определяет формулу температурного коэффициента δ.';
 const calculation=window.lastCalculation;
 const selected=calculation?.p.groundHeating;
 for(const [number,caption,mode] of [['10.1б','Отапливаемое здание','heated'],['10.1в','Неотапливаемое здание или сооружение','unheated']]){
  const [,formula,definitions]=normativeFormulas.find(entry=>entry[0]===number);
  const details=document.createElement('details');
  details.className='formula-verification';
  details.innerHTML='<summary>'+caption+' · формула ('+number+') СП 63</summary><p class="formula normative-expression">'+formula+'</p><dl>'+definitions.map(([symbol,description])=>'<dt>'+symbol+'</dt><dd>'+description+'</dd>').join('')+'</dl>';
  const line=selected===mode?calculation.results.flatMap(result=>result.trace).find(text=>text.includes('('+number+')')):null;
  const note=document.createElement('p');
  note.className=line?'formula':'meta';
  note.textContent=line?'Подстановка из расчёта · '+readableFormula(line):selected===mode?'Для подстановки заполните исходные данные расчёта с δ.':'Подстановка появится при выборе этого режима и заполнении исходных данных.';
  details.append(note);
  body.append(details);
 }
}
const normativeFormulas=[
 ['10.1а','δ = δ<sub>Δt</sub> · δ<sub>l</sub> · δ<sub>φ</sub> ≥ 1',[['δ','коэффициент увеличения табличного расстояния'],['δ<sub>Δt</sub>','температурный коэффициент'],['δ<sub>l</sub>','коэффициент геометрии колонны'],['δ<sub>φ</sub>','коэффициент влажности']]],
 ['10.1б','δ<sub>Δt</sub> = 50 / (Δt<sub>w</sub> + ε · 10<sup>5</sup>)',[['δ<sub>Δt</sub>','температурный коэффициент для отапливаемых зданий'],['Δt<sub>w</sub>','расчётное изменение температуры в тёплое время года, °C'],['ε','относительное удлинение горизонтальных элементов от вертикальных нагрузок']]],
 ['10.1в','δ<sub>Δt</sub> = 60 / |Δt<sub>c</sub>|',[['δ<sub>Δt</sub>','температурный коэффициент для неотапливаемых зданий и сооружений'],['Δt<sub>c</sub>','расчётное изменение температуры в холодное время года, °C']]],
 ['10.1г','δ<sub>l</sub> = <span class="formula-fraction"><span>l</span><span>9h</span></span>',[['δ<sub>l</sub>','коэффициент, учитывающий геометрию колонны'],['l','длина колонны между точками закрепления, м'],['h','высота сечения колонны в рассматриваемом направлении, м']]],
 ['10.1д','δ<sub>φ</sub> = 0,4 + 0,01φ<sub>ext</sub> ≤ 1',[['δ<sub>φ</sub>','коэффициент влажности'],['φ<sub>ext</sub>','влажность наружного воздуха в наиболее жаркий месяц года по СП 131, %']]],
 ['13.7','θ<sub>4</sub> = 0,05ρ S<sub>max</sub> k',[['θ<sub>4</sub>','приращение средней температуры сечения от солнечной радиации, °C'],['ρ','коэффициент поглощения по табл. 13.3'],['S<sub>max</sub>','максимальная суммарная солнечная радиация по табл. 13.4 или 13.5, Вт·ч/м²'],['k','коэффициент по табл. 13.6']]],
 ['13.9','t<sub>0w</sub> = 0,8t<sub>VII</sub> + 0,2t<sub>I</sub>',[['t<sub>0w</sub>','начальная температура замыкания в тёплое время года, °C'],['t<sub>VII</sub>','среднемесячная температура июля для надземной части. Для подземной части — tmax(h), °C'],['t<sub>I</sub>','среднемесячная температура января для надземной части. Для подземной части — tmin(h), °C']]],
 ['13.10','t<sub>0c</sub> = 0,2t<sub>VII</sub> + 0,8t<sub>I</sub>',[['t<sub>0c</sub>','начальная температура замыкания в холодное время года, °C'],['t<sub>VII</sub>','среднемесячная температура июля для надземной части. Для подземной части — tmax(h), °C'],['t<sub>I</sub>','среднемесячная температура января для надземной части. Для подземной части — tmin(h), °C']]]
];
document.querySelector('main').addEventListener('click',event=>{
 const trigger=event.target.closest('[data-formula-reference],[data-formula-index]');
 if(!trigger)return;
 const position=trigger.dataset.formulaIndex;
 const axisIndex=position!==undefined?Number(trigger.dataset.formulaAxis):[...$('axes').children].indexOf(trigger.closest('.axis'));
 const reference=trigger.dataset.formulaReference||'Подстановка из хода расчёта';
 const current=window.lastCalculation;
 let expression=trigger.dataset.formulaExpression||(position!==undefined?current?.results[axisIndex]?.trace[Number(position)]:null);
 if(reference.includes('10.1г')&&axisIndex>=0){
  const axis=current.axes[axisIndex];
  expression=axis.l>0&&axis.h>0?'δₗ = '+fmt(axis.l)+' / (9 × '+fmt(axis.h)+') ≈ '+fmt(axis.l/(9*axis.h)):null;
 }
 const basis=reference+' '+(expression||'');
 let formulas=normativeFormulas.filter(([number])=>basis.includes('('+number+')')||basis.includes('('+number+',')||basis.includes(', '+number+')'));
 if(reference.includes('13.6')&&current?.p.domain==='ground'){
  expression='Для подземной части СП 20, п. 13.6 задаёт tⅦ = tmax(h) и tⅠ = tmin(h). h — глубина заложения. tmax(h) и tmin(h) — максимальная и минимальная температуры грунта на этой глубине. Введено по данным грунта и строительства: t₀w = '+fmt(current.p.t0w)+' °C, t₀c = '+fmt(current.p.t0c)+' °C.';
 }
 if(reference.includes('13.8')&&position===undefined){
  formulas=[['13.8','γ<sub>f</sub> = 1,1',[['γ<sub>f</sub>','коэффициент надёжности по нагрузке для температурных климатических воздействий']]]];
  expression=current?.results.flatMap(result=>result.trace).find(line=>line.includes('γ_f=1,1'))||null;
 }
 if(reference.includes('13.6'))formulas=normativeFormulas.filter(([number])=>number==='13.9'||number==='13.10');
 const body=dialogFrame('Проверка формулы',reference,trigger);
 for(const [number,formula,definitions]of formulas){
  const section=document.createElement('section');
  section.className='formula-verification';
  section.innerHTML='<h3>Формула ('+number+') · СП '+(number.startsWith('10.')?'63':'20')+'</h3><p class="formula normative-expression">'+formula+'</p><dl>'+definitions.map(([symbol,description])=>'<dt>'+symbol+'</dt><dd>'+description+'</dd>').join('')+'</dl>';
  body.append(section);
 }
 if(expression||formulas.length){
  const title=document.createElement('h3');
  title.textContent=expression?'Подстановка из расчёта':'Подстановка';
  const line=document.createElement('p');
  line.className='formula';
  line.textContent=expression?readableFormula(expression):'Заполните исходные данные для числовой подстановки.';
  body.append(title,line);
 }
 const is20=/СП 20|(?:13\.[1-9])/.test(reference+' '+(expression||''));
 const is63=/СП 63|10\.[12]/.test(reference+' '+(expression||''));
 for(const [show,id,label] of [[is20,'sp20','Раздел 13 СП 20'],[is63,'sp63','Пункт 10.2.3 СП 63']]){
  if(!show)continue;
  const original=document.querySelector('a[href*="/'+id+'.pdf"]');
  if(!original)continue;
  const link=original.cloneNode(false);
  link.removeAttribute('id');link.removeAttribute('aria-label');link.textContent=label+' ↗';
  const row=document.createElement('p');row.append(link);body.append(row);
 }
 if(!expression&&!is20&&!is63)body.textContent='Подстановка появится в ходе расчёта после заполнения исходных данных.';
 const footer=parameterDialog.querySelector('.dialog-footer');
 footer.innerHTML='<button type="button" class="secondary">Закрыть</button>';
 footer.querySelector('button').addEventListener('click',closeParameterDialog);
 parameterDialog.showModal();
});

const GROUND_TEMPERATURES=[["Алтайский край",18.1,-4.8,14.9,-1.3,10.8,2.5],["Амурская обл.",16.5,-8,13.3,-4.6,9.3,0],["Архангельская обл.",14.7,-2.6,13,-0.9,9.3,1],["Астраханская обл.",26.6,0.6,23,3.9,15.9,7.6],["Белгородская обл.",17.8,0.8,14.6,3.2,12,5.4],["Брянская обл.",16.5,1.2,14.3,2.8,11.1,4.8],["Владимирская обл.",16,1,13.9,2.1,11.4,3.7],["Волгоградская обл.",24,0.2,21.5,1.8,18.4,4.4],["Вологодская обл.",14,0.9,12.4,1.7,9.5,3.2],["Воронежская обл.",16.8,1.1,13.9,3.1,11.1,5.3],["Еврейская а.о.",18.9,-3.1,15.5,0,11,1.9],["Забайкальский край",14.7,-14.3,10.7,-8.3,6.6,-2.3],["Ивановская обл.",14.7,1,13.1,2.2,9.9,3.9],["Иркутская обл.",17,-8.4,14.9,-4.1,10.8,-1],["Кабардино-Балкарская Респ.",21,2.9,18.1,5.8,14.9,9.1],["Калининградская обл.",16.3,2.9,13.9,4.4,11.1,6.3],["Калужская обл.",15.5,0.7,13.9,1.9,11.8,3.3],["Камчатский край",14.1,-0.8,14.5,0.5,16.7,1.3],["Карачаево-Черкесская Респ.",15.4,0,13.5,3.4,11.2,5.8],["Кемеровская обл.",14.9,-2,12.2,0.2,8.8,2.4],["Кировская обл.",15.5,0.7,13.8,1.9,9.2,3.9],["Костромская обл.",15.3,0.9,13.2,2,10.4,3.6],["Краснодарский край",22.9,3.5,20.7,6.4,18.4,9.1],["Красноярский край",17.1,-6.6,13.8,-1.5,9.7,0.2],["Курганская обл.",17.7,-2.5,14.7,-0.1,11.2,2.3],["Курская обл.",17.4,0.7,14.9,2.4,11.5,4.8],["Ленинградская обл.",15.5,0.6,13.8,1.6,11.4,3],["Липецкая обл.",17.3,0.7,15.3,1.9,12.3,4.1],["Магаданская обл.",9.6,-14.6,6.8,-3.8,2.6,-0.8],["Московская обл.",15.4,0.6,13.3,1.8,11.2,3.8],["Мурманская обл.",12.6,-2.5,10.5,0.2,7.6,1],["Ненецкий а.о.",10.5,-3.9,8.6,-0.6,5.5,0.1],["Нижегородская обл.",16.7,0.1,14.9,1.6,12.2,3.9],["Новгородская обл.",14.6,1.1,12.6,2.3,10.5,3.7],["Новосибирская обл.",15.1,-2.3,12.4,0.3,8,2.7],["Омская обл.",15,-2.2,12.7,0.4,9.2,2.3],["Оренбургская обл.",20.2,-1.5,17.6,1.3,13.5,3.9],["Орловская обл.",16.6,0.9,14.4,2.6,11.2,4.8],["Пензенская обл.",16.2,0.6,13.6,2.4,11.4,4.1],["Пермский край",15.7,0.1,13.7,1.3,10.5,2.4],["Приморский край",19.3,-2.8,15.9,0.1,12,2.9],["Псковская обл.",17.1,0.8,14.7,2.4,11.6,4],["Респ. Адыгея (Адыгея)",21.9,4.5,20,6.7,17.2,10.2],["Респ. Алтай",15.2,-8.9,12.3,-7.7,9.8,-3.5],["Респ. Башкортостан",15.4,0,13,1.7,9.9,3.6],["Респ. Бурятия",16.9,-14.2,13.3,-10.3,9.2,-0.1],["Респ. Дагестан",25.2,3.5,22.1,6.1,18.6,8.7],["Респ. Калмыкия",23.6,0.7,20.4,4.1,16.2,8.3],["Респ. Карелия",17.1,0,14.5,1,10.7,2.5],["Респ. Коми",14.6,-2.3,12.3,-0.2,10.7,0.1],["Респ. Марий Эл",15.7,0.5,13.1,2.1,10.4,3.7],["Респ. Саха (Якутия)",15,-18.9,11.5,-16.2,6.8,-12.6],["Респ. Северная Осетия - Алания",23.8,2.8,21.1,5.4,16,11.2],["Респ. Татарстан",15.7,0.2,13,1.7,9.5,3.9],["Респ. Тыва",14.5,-10.9,10.9,-5.9,7.3,-1.8],["Респ. Хакасия",14.3,-6.6,11.1,-2.6,8,0.8],["Ростовская обл.",22.8,0.9,18.6,3.6,15.8,6],["Рязанская обл.",17.5,0.8,15.9,1.9,13,3.7],["Самарская обл.",18.3,-1.2,15,1.1,11.9,3.3],["Саратовская обл.",20.1,-1.2,17.3,1,13.1,3.9],["Сахалинская обл.",14.5,-1.1,12.2,0.4,9.3,3],["Свердловская обл.",16.8,-2.2,13.9,0.2,10.6,1.6],["Смоленская обл.",15.3,1.4,13.1,2.8,10.9,4.5],["Ставропольский край",23.8,3,20.7,4.8,17.1,8.2],["Таймырский (Долгано-Ненецкий) м.р.",2.4,-22.6,-0.4,-4.7,-1.6,-3.1],["Тамбовская обл.",17.4,1.1,15.4,2.5,12.3,4.5],["Тверская обл.",18,0.9,15.7,1.9,12.3,3.4],["Томская обл.",16.5,-1.5,13.5,0.6,10,2.3],["Тульская обл.",15.9,0.8,13.5,2.5,11.2,4.2],["Тюменская обл.",15.2,-0.9,13.1,0.4,9,2.5],["Удмуртская Респ.",16,0.4,13.4,1.5,9.8,3.5],["Ульяновская обл.",15.3,0.8,12.9,2.4,10,4.6],["Хабаровский край",18.9,-10.4,15.5,-6.4,11.8,-1.6],["Ханты-Мансийский а.о.",16,-1.8,12.9,0.1,9.3,1.5],["Челябинская обл.",15.2,-1.4,12.5,0.6,9.6,2.9],["Чеченская Респ.",23.2,3.2,20,6.3,16.8,10.1],["Чувашская Респ.",15.6,0.1,13,1.9,9.4,3.9],["Чукотский а.о.",10,-14,7.4,-12.2,4.7,-10],["Эвенкийский м.р.",12.8,-7.6,10.3,-2.9,6.3,-1.2],["Ямало-Ненецкий а.о.",12.5,-3.2,10.2,-1.5,6.8,1.3],["Ярославская обл.",15.2,1,13.2,2.2,10.4,3.8]];

function openGroundTemperatures(field,trigger){
 const body=dialogFrame('Температуры конструкции в грунте','СП 20, пп. 13.4 и 13.6 · таблица Г.1',trigger);
 body.innerHTML='<div class="tabs"><button type="button" data-ground-tab="operation">Температуры конструкции</button><button type="button" data-ground-tab="closure">Температуры замыкания</button></div><div data-ground-panel="operation"><p>Введите средние по сечению температуры конструкции в тёплый и холодный периоды из отдельного расчёта. При наличии укажите документ или лист расчёта. Вносите нормативные температуры до применения γf.</p><p class="formula">t<sub>ec</sub> = t<sub>min</sub>(h) (13.5)<br>t<sub>ew</sub> = t<sub>max</sub>(h) (13.6)</p><p>t<sub>ec</sub>, t<sub>ew</sub> — исходные температуры для холодного и тёплого периодов по п. 13.4. Условия определения температур конструкции t<sub>w</sub>, t<sub>c</sub> приведены в таблице 13.1 СП 20.</p><div class="dialog-controls"><label>Тёплый период, t<sub>w</sub>, °C<input id="groundTw" type="number" step="any"></label><label>Холодный период, t<sub>c</sub>, °C<input id="groundTc" type="number" step="any"></label><label>Источник расчёта (необязательно)<input id="groundSource" maxlength="700" placeholder="Документ, расчёт, лист"></label></div></div><div data-ground-panel="closure"><p>Начальные температуры соответствуют моменту замыкания конструкции. Пункт 13.6 допускает уточнение по срокам и порядку строительства.</p><p class="formula">t<sub>0w</sub> = 0,8t<sub>VII</sub> + 0,2t<sub>I</sub> (13.9)<br>t<sub>0c</sub> = 0,2t<sub>VII</sub> + 0,8t<sub>I</sub> (13.10)</p><p>t<sub>0w</sub>, t<sub>0c</sub> — температуры замыкания для тёплого и холодного периодов. Для подземной части t<sub>VII</sub> = t<sub>max</sub>(h), t<sub>I</sub> = t<sub>min</sub>(h).</p></div><p>h — глубина заложения. t<sub>min</sub>(h), t<sub>max</sub>(h) — средние минимальная и максимальная температуры грунта на этой глубине. Если таблица не подходит для площадки, используйте данные Росгидромета.</p><details class="field-help"><summary>Открыть приложение Г · таблица Г.1</summary><div class="dialog-controls"><label>Субъект РФ<select id="groundRegion"></select></label><label>Глубина заложения h, м<input id="groundDepth" type="number" step="any" placeholder="Например: 1,2"></label></div><div id="groundTable" class="dialog-table-scroll"></div><p id="groundPreview" class="formula"></p></details><p><a href="sources/pdf/sp20.pdf#page=41" target="_blank" rel="noopener">Открыть раздел 13 СП 20 ↗</a></p>';
 const region=$('groundRegion'),depth=$('groundDepth'),preview=$('groundPreview');
 const depths=[0.8,1.6,3.2];
 region.innerHTML='<option value="">Выберите строку для площадки</option>'+GROUND_TEMPERATURES.map(([name],i)=>'<option value="'+i+'">'+esc(name)+'</option>').join('');
 for(const [id,key]of [['groundTw','tw'],['groundTc','tc'],['groundSource','temperatureSource']])$(id).value=$(key).value;
 let tab=field.startsWith('t0')?'closure':'operation',result;
 const footer=parameterDialog.querySelector('.dialog-footer');
 footer.innerHTML='<button type="button" class="secondary">Отмена</button><button type="button" id="groundApply">Применить</button>';
 footer.querySelector('.secondary').addEventListener('click',closeParameterDialog);
 const apply=$('groundApply');
 function refresh(){
  for(const node of body.querySelectorAll('[data-ground-panel]'))node.hidden=node.dataset.groundPanel!==tab;
  for(const button of body.querySelectorAll('[data-ground-tab]')){button.classList.toggle('active',button.dataset.groundTab===tab);button.setAttribute('aria-pressed',String(button.dataset.groundTab===tab));}
  const h=Number(depth.value),row=region.value===''?null:GROUND_TEMPERATURES[Number(region.value)];
  const j=depths.findIndex(value=>value>=h);
  const i=j>=0&&depths[j]!==h?j-1:j;
  result=null;
  preview.textContent='Выберите субъект РФ и глубину 0,8–3,2 м для подстановки. Для других глубин используйте данные Росгидромета.';
  if(row&&depth.value&&i>=0){
   const weight=i===j?0:(h-depths[i])/(depths[j]-depths[i]);
   const interpolate=offset=>row[1+2*i+offset]+(row[1+2*j+offset]-row[1+2*i+offset])*weight;
   const max=interpolate(0),min=interpolate(1);
   const warm=.8*max+.2*min,cold=.2*max+.8*min;
   const show=value=>fmt(value);
   const source='СП 20, табл. Г.1 · '+row[0]+' · h = '+exactNumber(h)+' м'+(i===j?'':' · интерполяция между '+fmt(depths[i])+' и '+fmt(depths[j])+' м');
   const soil=offset=>i===j?show(row[1+2*i+offset]):show(row[1+2*i+offset])+' + ('+show(row[1+2*j+offset])+' − '+show(row[1+2*i+offset])+') × ('+show(h)+' − '+show(depths[i])+') / ('+show(depths[j])+' − '+show(depths[i])+') ≈ '+show(interpolate(offset));
   preview.textContent='tmax(h) = '+soil(0)+' °C. tmin(h) = '+soil(1)+' °C.'+(tab==='closure'?' t₀w = 0,8 × ('+show(max)+') + 0,2 × ('+show(min)+') ≈ '+show(warm)+' °C. t₀c = 0,2 × ('+show(max)+') + 0,8 × ('+show(min)+') ≈ '+show(cold)+' °C.':'');
   result={warm,cold,source:source+' · tmax(h) = '+fmt(max)+' °C · tmin(h) = '+fmt(min)+' °C'};
  }
  $('groundTable').innerHTML='<table class="picker-table"><caption>Средняя многолетняя температура почвы, °C · максимум и минимум</caption><thead><tr><th>Субъект РФ</th>'+depths.map(v=>'<th>'+fmt(v)+' м · max / min</th>').join('')+'</tr></thead><tbody>'+GROUND_TEMPERATURES.map(([name,...values],index)=>'<tr'+(row===GROUND_TEMPERATURES[index]?' class="selected-row"':'')+'><th scope="row">'+esc(name)+'</th>'+depths.map((_,k)=>'<td'+(row===GROUND_TEMPERATURES[index]&&result&&(k===i||k===j)?' class="selected-cell"':'')+'>'+fmt(values[k*2])+' / '+fmt(values[k*2+1])+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  apply.disabled=tab==='closure'?!result:!['groundTw','groundTc'].every(id=>$(id).value!==''&&Number.isFinite(Number($(id).value)));
  apply.textContent=tab==='closure'?'Применить температуры замыкания':'Применить температуры конструкции';
 }
 for(const button of body.querySelectorAll('[data-ground-tab]'))button.addEventListener('click',()=>{tab=button.dataset.groundTab;refresh();});
 body.addEventListener('input',refresh);
 body.addEventListener('change',refresh);
 apply.addEventListener('click',()=>{
  if(apply.disabled)return;
  if(tab==='closure'){
   $('t0w').value=String(result.warm);
   $('t0c').value=String(result.cold);
   groundClosureSource.value=result.source;
  }else{
   $('tw').value=$('groundTw').value;
   $('tc').value=$('groundTc').value;
   $('temperatureSource').value=$('groundSource').value.trim();
  }
  update();
  closeParameterDialog();
 });
 refresh();
 parameterDialog.showModal();
}

// Let the browser scroll normally instead of stepping a focused number field.
document.addEventListener('wheel',event=>{
 const field=event.target.closest('input[type="number"]');
 if(field&&field===document.activeElement&&!field.readOnly)field.blur();
},{capture:true,passive:true});
