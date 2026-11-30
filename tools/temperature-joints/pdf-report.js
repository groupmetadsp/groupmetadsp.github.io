/* Local PDF report. No calls to external services. */
(function(root){
'use strict';
async function createCalculationPdf(model){
 const {PDFDocument,rgb}=root.PDFLib,doc=await PDFDocument.create();if(model.createdAt instanceof Date){doc.setCreationDate(model.createdAt);doc.setModificationDate(model.createdAt);}doc.registerFontkit(root.fontkit);const bytes=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));const regular=await doc.embedFont(bytes(root.PDF_REPORT_FONTS.regular),{subset:true}),bold=await doc.embedFont(bytes(root.PDF_REPORT_FONTS.bold),{subset:true});
 doc.setTitle(model.title);doc.setSubject('Расстояния между температурно-усадочными швами по СП 63, п.10.2.3');doc.setCreator('Калькулятор температурно-усадочных швов');
 const supported=new Set(regular.getCharacterSet()),clean=text=>String(text??'').replace(/Ⅰ/g,'I').replace(/Ⅶ/g,'VII').replace(/ᵢ/g,'_i').replace(/[₀₁₂₃₄₅₆₇₈₉]/g,c=>'_'+('₀₁₂₃₄₅₆₇₈₉'.indexOf(c))).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g,t=>'^('+[...t].map(c=>({'⁻':'-','⁺':'+'}[c]??String('⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)))).join('')+')').replace(/\u00a0/g,' ').split('').map(c=>supported.has(c.charCodeAt(0))||c==='\n'?c:'?').join('');
 const W=595.28,H=841.89,M=44,B=52,width=W-2*M;let page,y;
 function newPage(){page=doc.addPage([W,H]);y=H-44;}
 function ensure(h){if(y-h<B)newPage()}
 function lines(text,font,size,max){const result=[];for(const paragraph of clean(text).split('\n')){let line='';for(const word of paragraph.split(/\s+/).filter(Boolean)){if(font.widthOfTextAtSize(word,size)>max){if(line){result.push(line);line=''}let part='';for(const char of word){if(font.widthOfTextAtSize(part+char,size)>max&&part){result.push(part);part=''}part+=char}line=part;}else if(line&&font.widthOfTextAtSize(line+' '+word,size)>max){result.push(line);line=word}else line+=(line?' ':'')+word;}result.push(line);}return result;}
 function paint(line,x,baseline,font,size,math=false){if(!math){page.drawText(line,{x,y:baseline,font,size,color:rgb(.12,.12,.12)});return}const re=/\^\(([^)]+)\)|_([a-zA-Z0-9Δφ]+)/g;let at=0,m;while((m=re.exec(line))){const normal=line.slice(at,m.index);if(normal)page.drawText(normal,{x,y:baseline,font,size});x+=font.widthOfTextAtSize(normal,size);const script=m[1]??m[2],small=size*.72;page.drawText(script,{x,y:baseline+(m[1]?size*.42:-size*.20),font,size:small});x+=font.widthOfTextAtSize(script,small)+.6;at=re.lastIndex;}if(at<line.length)page.drawText(line.slice(at),{x,y:baseline,font,size});}
 function paragraph(text,{size=10.5,font=regular,gap=7,indent=0,math=false}={}){for(const line of lines(text,font,size,width-indent)){ensure(size*1.4);paint(line,M+indent,y-size,font,size,math);y-=size*1.4;}y-=gap;}
 function heading(text){ensure(42);y-=9;paragraph(text,{font:bold,size:12,gap:8})}
 function table(headers,rows,fractions=[.43,.20,.37]){const sizes=fractions.map(fraction=>width*fraction),size=9,lh=12;
 const draw=(cells,isHead)=>{const wrapped=cells.map((t,i)=>lines(t,isHead?bold:regular,size,sizes[i]-12));let offset=0,max=Math.max(...wrapped.map(a=>a.length));while(offset<max){const count=Math.min(20,max-offset),height=count*lh+12;if(y-height<B){newPage();if(!isHead)draw(headers,true)}if(isHead)page.drawRectangle({x:M,y:y-height,width,height,color:rgb(.94,.94,.92)});let x=M;for(let i=0;i<cells.length;i++){for(let j=0;j<count;j++){const line=wrapped[i][offset+j];if(line)paint(line,x+6,y-9-j*lh-2,isHead?bold:regular,size,true);}x+=sizes[i]}page.drawLine({start:{x:M,y:y-height},end:{x:W-M,y:y-height},thickness:.4,color:rgb(.75,.75,.72)});y-=height;offset+=count;}};
 draw(headers,true);for(const row of rows)draw(row,false);y-=12;}
 const formulaPositions=new Map();
 let stepNumber=0;
 function drawFormula(item,number){
  const key=item.label+'|'+item.formula;
  if(formulaPositions.has(key)){
   paragraph(item.label+' · см. шаг '+formulaPositions.get(key),{size:9,gap:4});
   return;
  }
  formulaPositions.set(key,number);
  paragraph(item.label,{size:9,gap:4});
  paragraph(item.formula,{math:true,indent:10,gap:5});
  for(const term of item.terms)paragraph(term,{math:true,indent:10,size:9.5,gap:2});
 }
 function stepTitle(step){
  const text=step.substitution;
  if(text.startsWith('L_табл'))return 'Принимаем базовое расстояние';
  if(text.startsWith('t₀w'))return 'Определяем температуры замыкания';
  if(text.startsWith('t_ew'))return 'Определяем температуры наружного воздуха';
  if(text.startsWith('θ₄'))return 'Определяем нагрев от солнечной радиации';
  if(text.startsWith('t_w'))return 'Определяем температуры конструкции';
  if(text.startsWith('Нормативные изменения'))return 'Определяем нормативные изменения температуры';
  if(text.startsWith('Δt_w'))return 'Определяем расчётные изменения температуры';
  if(text.startsWith('δ_Δt'))return 'Определяем температурный коэффициент';
  if(text.startsWith('δ_l'))return 'Учитываем геометрию колонны';
  if(text.startsWith('δ_φ'))return 'Учитываем влажность';
  if(text.startsWith('δ ='))return 'Подставляем составляющие и принимаем δ';
  if(text.startsWith('L ='))return 'Определяем предел по СП 63';
  if(text.startsWith('Дополнительное ограничение'))return 'Проверяем дополнительный предел по СП 381';
  return '';
 }
 function drawSteps(steps,{mainDelta=false,thermal=false}={}){
  const delta=mainDelta?steps.flatMap(step=>step.formulas).find(item=>item.label.includes('(10.1а)')):null;
  let introduced=false;
  if(thermal&&steps.some(step=>step.substitution.startsWith('Δt_w'))){
   const number=++stepNumber;
   heading(number+'. Определяем расчётные изменения температуры');
   const lead=steps.find(step=>step.substitution.startsWith('Нормативные изменения'));
   for(const item of lead?.formulas||[])drawFormula(item,number);
   paragraph('Δt_w и Δt_c получают из температур конструкции и замыкания с учётом γ_f. Ниже определяем эти величины и затем подставляем их.',{math:true,size:10,gap:5});
  }
  for(const step of steps){
   if(delta&&!introduced&&/^(?:δ_|Вариант)/.test(step.substitution)){
    const number=++stepNumber;
    heading(number+'. Определяем коэффициент увеличения расстояния δ');
    drawFormula(delta,number);
    introduced=true;
   }
   const title=stepTitle(step);
   const number=title?++stepNumber:stepNumber;
   if(title)heading(number+'. '+title);
   for(const item of step.formulas){
    if(delta&&introduced&&item.label===delta.label)continue;
    drawFormula(item,number);
   }
   paragraph(step.substitution,{math:true,indent:10,gap:5});
  }
 }
 function compactSteps(steps){
  const seen=new Set();
  return steps.filter(step=>{
   if(/^t_w = [^;]+; t_c = .+\(табл\. 13\.1\)$/.test(step.substitution)&&!step.substitution.includes('×')&&steps.some(other=>other!==step&&other.substitution.startsWith('t_w')&&other.substitution.includes('×')))return false;
   const key=step.substitution;
   if(seen.has(key))return false;
   seen.add(key);
   return true;
  });
 }
 newPage();
 paragraph(model.title,{font:bold,size:15,gap:5});
 paragraph('Расчёт расстояний между температурно-усадочными швами',{font:bold,size:12});
 paragraph(model.date,{size:9,gap:8});
 heading('Итог проверки');
 table(['Направление и длина','Предел, м','Результат'],model.axes.map(axis=>[axis.name+' · '+axis.length+' м',axis.limit,axis.status]));
 paragraph('СП 63.13330.2018, п. 10.2.3 и табл. 10.1а. Для проверки порога −40 °C в калькуляторе принята холодная пятидневка обеспеченностью 0,92.',{size:9,gap:5});
 heading('Исходные данные и условия');
 table(['Показатель','Значение','Источник'],model.inputs);
 for(const text of model.conditions)paragraph(text,{size:9,gap:4});
 if(model.thermalSteps?.length){
  heading('Определяем температурные воздействия');
  drawSteps(compactSteps(model.compactThermalSteps||model.thermalSteps),{thermal:true});
 }
 for(const axis of model.axes){
  heading('Проверяем направление '+axis.name);
  drawSteps(compactSteps(axis.compactSteps||axis.steps||[]),{mainDelta:axis.usesDelta});
  if(axis.signComparison?.length){
   heading('Сравниваем знаки θ₂ · направление '+axis.name);
   table(['Знак θ₂','t_w, °C','Δt_w расч., °C','δ','Предел, м'],axis.signComparison,[.28,.16,.23,.13,.20]);
   paragraph('Принимаем меньший предел: '+axis.limit+' м.',{font:bold,gap:5});
  }
  if(axis.errors.length){
   for(const error of axis.errors)paragraph(error,{size:9.5,gap:4});
  }else{
   paragraph('Длина блока и предельное расстояние: '+axis.comparison,{font:bold,gap:5});
   if(axis.exceeds){
    paragraph('N = ceil(L / L_пред), шаг = L / N, число швов = N − 1. N — число равных блоков, ceil — округление вверх.',{math:true,size:9,gap:4});
    paragraph(axis.blocks,{math:true});
   }
  }
  for(const warning of axis.warnings)paragraph(warning,{size:9,gap:4});
 }
 heading('Вывод');
 for(const text of model.conclusions)paragraph(text,{font:bold,gap:4});
 if(model.includeAppendix){
  newPage();
  heading('Приложение · подробный ход расчёта');
  paragraph(model.assumptions,{size:9});
  if(model.thermalSteps?.length){
   heading('Температурные подстановки');
   for(const step of model.thermalSteps)paragraph(step.substitution,{math:true,size:9.5,gap:4});
  }
  for(const axis of model.axes){
   heading('Направление '+axis.name);
   paragraph(axis.inputs,{size:9.5});
   for(const step of axis.steps||[])paragraph(step.substitution,{math:true,size:9.5,gap:4});
   if(axis.blocks)paragraph(axis.blocks,{math:true,size:9.5});
  }
 }
 if(model.basementNote)paragraph('Если проект предусматривает стены подвала, отдельно проверьте расстояния между их швами по СП 381.1325800.2018, п. 9.2.4. При необходимости согласуйте расположение швов стены и здания.',{size:9});
 paragraph('Инженерная проверка обязательна. '+ "Результаты расчёта во всех случаях подлежат проверке инженером-проектировщиком перед применением в проекте. Инженер-проектировщик проверяет исходные данные, применимость методики к конкретному объекту и результаты расчёта. Ответственность за принятые проектные решения несёт инженер-проектировщик.",{font:bold,size:9});
 const pages=doc.getPages();pages.forEach((p,i)=>p.drawText(String(i+1)+' / '+pages.length,{x:W/2-12,y:28,font:regular,size:9,color:rgb(.35,.35,.35)}));return doc.save();
}
root.createCalculationPdf=createCalculationPdf;if(typeof module!=='undefined')module.exports={createCalculationPdf};
})(typeof window!=='undefined'?window:globalThis);
