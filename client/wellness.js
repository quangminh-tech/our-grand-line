/* Private health diary: observations only, no diagnostic score or medication prescription. */
const gutSymptoms=['Đau vùng bụng trên','Nóng rát / ợ chua','Đầy bụng','Buồn nôn','Nôn','No sớm','Chán ăn','Khác'];
const periodSymptoms=['Đau bụng dưới','Đau lưng','Mệt mỏi','Đau đầu','Buồn nôn','Đầy bụng','Thay đổi cảm xúc','Khác'];
const urgentGutFlags=['Đau bụng dữ dội đột ngột','Nôn ra máu / giống bã cà phê','Phân đen như hắc ín','Ngất / khó thở'];
const urgentPeriodFlags=['Đau vùng chậu dữ dội / khác thường','Ra máu nhiều kèm choáng / ngất'];
const painOptions=['Chưa ghi',...Array.from({length:11},(_,i)=>String(i))];
const gutLink='https://www.nhs.uk/symptoms/stomach-ache/';
const periodLink='https://www.nhs.uk/symptoms/period-pain/';
const gastritisLink='https://www.niddk.nih.gov/health-information/digestive-diseases/gastritis-gastropathy/symptoms-causes';
const healthLogsSorted=(list)=>[...list].sort((a,b)=>(b.date+' '+(b.time||'')).localeCompare(a.date+' '+(a.time||'')));
function symptomChecks(name,options,values=[]){
  return '<fieldset class="symptoms-field"><legend>'+(name==='flags'?'Dấu hiệu cần lưu ý ngay':'Triệu chứng')+'</legend><div class="symptom-options">'+options.map(v=>'<label class="symptom-chip '+(name==='flags'?'flag-chip':'')+'"><input type="checkbox" name="'+name+'" value="'+esc(v)+'" '+(Array.isArray(values)&&values.includes(v)?'checked':'')+'><span>'+esc(v)+'</span></label>').join('')+'</div></fieldset>';
}
function healthSafety(kind, urgent=false) {
  return '<div class="health-safety '+(urgent?'safety-urgent':'')+'" role="'+(urgent?'alert':'note')+'"><strong>'+ (urgent?'⚠️ Cần được đánh giá y tế ngay':'⚠️ Khi nào cần hỗ trợ y tế?')+'</strong><p>'+
  (kind==='gut'?'Đau dữ dội đột ngột, nôn ra máu hoặc phân đen như hắc ín, ngất hay khó thở: đến cấp cứu ngay. Đau tái diễn hoặc kéo dài: nên đặt lịch khám.':'Đau dữ dội hoặc khác thường: cần khám sớm; ra máu nhiều kèm choáng hoặc ngất: đi cấp cứu ngay. Nếu kỳ kinh ngày càng đau, nhiều hoặc thất thường, nên đi khám.')+
  '</p><a href="'+(kind==='gut'?gutLink:periodLink)+'" target="_blank" rel="noopener noreferrer">Nguồn: NHS</a></div>';
}
function symptomEdit(kind,id,selectedCase='',defaultDate=today()){
  const list=kind==='gut'?'gutLogs':'periodLogs',old=id?d[list].find(x=>x.id===id):{};
  if(!old)return;
  const f=(k,label,type='text',value='',required=false,options=[])=>field(k,label,type,old[k]??value,required,options);
  const time=new Date().toTimeString().slice(0,5);
  const defaultCase=selectedCase||old.caseId||(kind==='gut'?'case-gut':'case-period');const caseRows=d.healthCases.some(c=>c.id===defaultCase)?d.healthCases:[...d.healthCases,{id:defaultCase,title:kind==='gut'?'Dạ dày':'Chu kỳ kinh nguyệt'}];const html=relSelect('caseId','Hồ sơ theo dõi',caseRows,defaultCase,false)+'<div class="consent-note">Chỉ ghi điều Khuê Nhã đồng ý chia sẻ.</div>'+
    '<div class="well-form-pair">'+f('date','Ngày','date',defaultDate,true)+f('time','Giờ','time',time)+'</div>'+
    '<div class="well-form-pair">'+f('pain','Mức đau tự chấm (0–10)','select','Chưa ghi',false,painOptions)+
    (kind==='gut'?f('relation','Thời điểm so với bữa ăn','select','Chưa rõ',false,['Chưa rõ','Khi đói','Trong bữa','Sau bữa','Ban đêm','Không liên quan rõ']):f('flow','Lượng máu tự cảm nhận','select','Chưa ghi',false,['Chưa ghi','Không ra máu','Ít','Vừa','Nhiều','Khác thường']))+'</div>'+
    symptomChecks('symptoms',kind==='gut'?gutSymptoms:periodSymptoms,old.symptoms)+
    symptomChecks('flags',kind==='gut'?urgentGutFlags:urgentPeriodFlags,old.flags)+healthSafety(kind,Array.isArray(old.flags)&&old.flags.length>0)+
    '<details class="well-detail-fields" '+([old.meal,old.duration,old.medicine,old.support,old.note,old.impact].some(v=>v&&v!=='Chưa ghi')?'open':'')+'><summary>Thêm chi tiết ăn uống / chăm sóc (tùy chọn)</summary><div>'+
    (kind==='gut'?f('meal','Đã ăn / uống gì trước đó?','textarea')+f('duration','Triệu chứng kéo dài bao lâu?','text')+f('medicine','Thuốc đã dùng theo hướng dẫn (nếu có)','textarea'):f('impact','Ảnh hưởng sinh hoạt','select','Chưa ghi',false,['Chưa ghi','Không ảnh hưởng','Hơi ảnh hưởng','Phải nghỉ / gián đoạn sinh hoạt']))+
    f('support','Hỗ trợ cần thiết','textarea')+f('note','Ghi chú','textarea')+relSelect('medicationId','Thuốc liên quan (đã được kê)',d.medications.filter(m=>m.caseId===defaultCase),old.medicationId||'')+'</div></details>';

  modal(kind==='gut'?'Nhật ký tiêu hóa':'Check-in kỳ kinh',html,(x,form)=>{
    if(!validDate(x.date)||x.date>today()){toast('Chọn ngày thực tế, không ở tương lai');return false}
    x.symptoms=[...form.querySelectorAll('[name=symptoms]:checked')].map(el=>el.value);
    x.flags=[...form.querySelectorAll('[name=flags]:checked')].map(el=>el.value);
    if(x.pain==='Chưa ghi'&&!x.symptoms.length&&!x.flags.length&&!['meal','duration','medicine','support','note'].some(k=>x[k]?.trim())&&(!x.flow||x.flow==='Chưa ghi')&&(!x.impact||x.impact==='Chưa ghi')){toast('Chọn mức đau hoặc ghi ít nhất một cảm nhận');return false}
    if(x.flags.length){
      // The clear warning remains visible after saving and in the notification list.
      x.acknowledged=false;
    }else x.acknowledged=true;
    if(x.medicationId&&!d.medications.some(m=>m.id===x.medicationId&&m.caseId===x.caseId)){toast('Chọn thuốc thuộc đúng hồ sơ');return false}if(!d.healthCases.some(c=>c.id===x.caseId)){const selected=caseRows.find(c=>c.id===x.caseId);if(!selected){toast('Chọn hồ sơ hợp lệ');return false}d.healthCases.push({...selected,diagnosis:'',note:''})}const record={...old,...x,id:id||uid()};
    if(id)d[list]=d[list].map(r=>r.id===id?record:r);
    else d[list].push(record);
    return x.flags.length?'⚠️ Đã lưu dấu hiệu cần hỗ trợ y tế.':'Đã lưu ghi nhận';
  });
  const form=$('#modalForm');
  const caseInput=form.querySelector('[name=caseId]'),medicineInput=form.querySelector('[name=medicationId]');if(caseInput&&medicineInput)caseInput.onchange=()=>{medicineInput.innerHTML='<option value="">Chưa liên kết</option>'+d.medications.filter(m=>m.caseId===caseInput.value).map(m=>'<option value="'+esc(m.id)+'">'+esc(m.title)+'</option>').join('')};
  form.querySelectorAll('[name=flags]').forEach(el=>el.addEventListener('change',()=>{
    const current=form.querySelector('.health-safety');
    current.outerHTML=healthSafety(kind,!!form.querySelector('[name=flags]:checked'));
  }));
}
function healthProfileEdit(){
  const p=d.healthProfile;
  modal('Hồ sơ sức khỏe',field('diagnosis','Chẩn đoán đã được bác sĩ xác nhận (nếu có)','textarea',p.diagnosis)+
    field('triggers','Món / tình huống em nhận thấy khó chịu','textarea',p.triggers)+
    field('medication','Thuốc & cách dùng đúng đơn đã được kê','textarea',p.medication)+
    field('allergies','Dị ứng thuốc / lưu ý đã được xác nhận','textarea',p.allergies)+
    field('clinician','Cơ sở khám / bác sĩ (tùy chọn)','text',p.clinician)+
    field('followup','Ngày tái khám (nếu đã hẹn)','date',p.followup)+
    field('instructions','Hướng dẫn riêng từ bác sĩ','textarea',p.instructions),
    data=>{if(data.followup&&!validDate(data.followup)){toast('Ngày không hợp lệ');return false}const id=p.caseId||'case-gut';const row=d.healthCases.find(c=>c.id===id);if(row){row.diagnosis=data.diagnosis;row.clinician=data.clinician}else d.healthCases.push({id,title:'Dạ dày',diagnosis:data.diagnosis,clinician:data.clinician,note:''});d.healthProfile={...p,...data,caseId:id};return true});
}
function healthFlags(){
  return [['gut',d.gutLogs],['period',d.periodLogs]].flatMap(([kind,list])=>list.filter(x=>Array.isArray(x.flags)&&x.flags.length&&!x.acknowledged).map(x=>({kind,...x})));
}
function dismissHealthFlag(kind,id){
  const list=kind==='gut'?d.gutLogs:d.periodLogs;
  const record=list.find(x=>x.id===id);
  if(record){record.acknowledged=true;changed('Đã xác nhận đã xem cảnh báo.')}
}
function healthFlagCards(kind){
  return healthFlags().filter(x=>x.kind===kind).map(x=>'<div class="health-safety safety-urgent" role="alert"><strong>⚠️ '+fmt(x.date)+' · '+esc(x.flags.join(' · '))+'</strong><p>'+(kind==='gut'?'Nếu dấu hiệu đang xảy ra, hãy đến cấp cứu ngay.':'Nếu triệu chứng nghiêm trọng đang xảy ra, hãy tìm hỗ trợ y tế ngay.')+'</p>'+btn('Đã xem cảnh báo','healthFlag:'+kind+':'+esc(x.id),'secondary')+'</div>').join('');
}
function sevenDaySymptoms(list,now=today()){
  return Array.from({length:7},(_,i)=>{
    const date=add(now,i-6),records=list.filter(x=>x.date===date);
    const readings=records.filter(x=>x.pain!==undefined&&x.pain!==''&&x.pain!=='Chưa ghi').map(x=>Number(x.pain)).filter(n=>Number.isFinite(n)&&n>=0&&n<=10);
    return {date,count:records.length,pain:readings.length?Math.max(...readings):null};
  });
}
function symptomChart(list,title){
  const points=sevenDaySymptoms(list);
  return '<div class="symptom-chart"><h3>'+esc(title)+'</h3><div class="symptom-bars" role="img" aria-label="'+esc(points.map(x=>fmt(x.date)+': '+(x.pain===null?'chưa ghi':x.pain+'/10')).join('; '))+'">'+points.map(x=>'<div class="symptom-col"><strong>'+(x.pain===null?'—':x.pain)+'</strong><div class="symptom-track"><span style="height:'+(x.pain===null?0:x.pain*10)+'%" class="'+(x.pain===null?'no-reading':'')+'"></span></div><small>'+parse(x.date).getDate()+'/'+(parse(x.date).getMonth()+1)+'</small></div>').join('')+'</div><small class="muted">Mức đau cao nhất đã ghi trong ngày · — chưa ghi</small></div>';
}
function symptomHistory(kind){
  const list=kind==='gut'?'gutLogs':'periodLogs',records=healthLogsSorted(d[list]);
  return '<div class="rows wellness-history">'+(records.length?records.map(x=>'<article class="well-log"><div class="well-log-top"><div><strong>'+fmt(x.date)+(x.time?' · '+esc(x.time):'')+'</strong><small>'+esc([x.caseId?caseTitle(x.caseId):'',x.relation,x.flow,x.impact].filter(v=>v&&!v.startsWith('Chưa')).join(' · '))+'</small></div><span class="pain-pill">'+(x.pain!==undefined&&x.pain!==''&&x.pain!=='Chưa ghi'?esc(x.pain)+'/10':'—')+'</span>'+btn('Sửa','symptomEdit:'+kind+':'+esc(x.id),'mini')+delBtn(list,x.id)+'</div><div class="well-tags">'+(Array.isArray(x.symptoms)?x.symptoms.map(s=>'<span>'+esc(s)+'</span>').join(''):'')+'</div>'+[['Món đã dùng',x.meal],['Kéo dài',x.duration],['Thuốc liên kết',x.medicationId?medTitle(x.medicationId):''],['Thuốc đã dùng',x.medicine],['Em muốn',x.support],['Ghi chú',x.note],['Dấu hiệu cần chú ý',Array.isArray(x.flags)?x.flags.join(', '):'']].filter(([k,v])=>v).map(([k,v])=>'<p><b>'+k+':</b> '+esc(v)+'</p>').join('')+'</article>').join(''):'<div class="well-empty">Chưa có bản ghi.</div>')+'</div>';
}
function healthSummaryDownload(){
  const p=d.healthProfile,from=add(today(),-29);
  const rows=['TÓM TẮT NHẬT KÝ SỨC KHỎE — '+d.profile.name, 'Từ '+fmt(from)+' đến '+fmt(today()),'Chỉ là thông tin tự ghi nhận, không phải chẩn đoán.',''];
  for(const [k,label] of [['diagnosis','Chẩn đoán đã xác nhận'],['triggers','Yếu tố em tự ghi nhận'],['medication','Thuốc theo đơn'],['allergies','Dị ứng'],['clinician','Cơ sở khám'],['followup','Tái khám'],['instructions','Hướng dẫn']])if(p[k])rows.push(label+': '+p[k]);
  for(const [kind,list] of [['DẠ DÀY',d.gutLogs],['KỲ KINH',d.periodLogs]]){
    rows.push('',kind);
    for(const x of healthLogsSorted(list).filter(x=>x.date>=from&&x.date<=today())){
      rows.push([fmt(x.date),x.time, 'Mức đau: '+(x.pain||'Chưa ghi'),...(x.symptoms||[]),x.flow,x.relation,x.meal,x.duration,x.medicine,x.impact,x.support,x.note,...(x.flags||[])].filter(Boolean).join(' | '));
    }
  }
  rows.push('','SỨC KHỎE',...healthLogsSorted(d.healthLogs).filter(x=>x.date>=from&&x.date<=today()).map(x=>[fmt(x.date),x.time,x.caseId?caseTitle(x.caseId):'',...reportedSymptoms(x),x.pain&&x.pain!=='Chưa ghi'?'Đau '+x.pain+'/10':'',x.temperature?x.temperature+'°C':'',x.sleep!==undefined&&x.sleep!==''?'Ngủ '+x.sleep+' giờ':'',x.note].filter(Boolean).join(' | ')));
  rows.push('','LỊCH KỲ KINH',...d.periods.filter(x=>x.start>=from&&x.start<=today()).map(x=>fmt(x.start)+' – '+(x.end?fmt(x.end):'Chưa ghi kết thúc')+' | '+(x.symptoms||'')));
  download('nhat-ky-suc-khoe-30-ngay.txt',rows.join('\n'),'text/plain;charset=utf-8');
}
const gutCareTasks=[['ask','Hỏi em đang cần gì'],['record','Ghi lại món ăn và cảm nhận nếu em muốn'],['plan','Kiểm tra lịch khám / đơn thuốc đã được hướng dẫn']];
function gutCareChecklist(){
 const state=d.gutCare[today()]||{};
 return '<section class="card">'+dashboardHeading('Chăm sóc hôm nay')+'<div class="gut-checklist">'+gutCareTasks.map(([id,text])=>'<label class="task"><input type="checkbox" data-gut-care="'+id+'" '+(state[id]?'checked':'')+'><span>'+esc(text)+'</span></label>').join('')+'</div></section>';
}
function gutView(){
  const p=d.healthProfile,latest=healthLogsSorted(d.gutLogs)[0],todayEntries=d.gutLogs.filter(x=>x.date===today()), days=new Set(d.gutLogs.filter(x=>x.date>=add(today(),-6)&&x.date<=today()).map(x=>x.date)).size;
  return '<div class="wellness-hero"><div>'+char(10)+'<div><h2>Tiêu hóa</h2><small>Nhật ký triệu chứng & chăm sóc</small></div></div><div class="actions">'+btn('+ Check-in','symptomEdit:gut')+btn('Lịch & Gym','healthTab:plans','secondary')+'</div></div>'+
    healthFlagCards('gut')+'<div class="wellness-layout"><section class="card">'+dashboardHeading('7 ngày gần đây')+'<div class="well-metrics"><div><strong>'+todayEntries.length+'</strong><small>Check-in hôm nay</small></div><div><strong>'+days+'/7</strong><small>Ngày có ghi nhận</small></div><div><strong>'+esc(latest&&latest.pain!=='Chưa ghi'?latest.pain||'—':'—')+'</strong><small>Đau gần nhất /10</small></div></div>'+symptomChart(d.gutLogs,'Mức đau theo ngày')+'</section>'+
    '<section class="card">'+dashboardHeading('Hồ sơ & lịch khám',btn('Sửa','healthProfile','mini'))+'<div class="visit-profile">'+[['Chẩn đoán',p.diagnosis],['Món / yếu tố cần lưu ý',p.triggers],['Thuốc theo đơn',p.medication],['Dị ứng thuốc',p.allergies],['Bác sĩ / cơ sở khám',p.clinician],['Tái khám',p.followup?fmt(p.followup):''],['Hướng dẫn bác sĩ',p.instructions]].filter(([k,v])=>v).map(([k,v])=>'<div><small>'+k+'</small><strong>'+esc(v)+'</strong></div>').join('')+(Object.values(p).some(Boolean)?'':'<p class="muted">Thêm thông tin em đã chia sẻ.</p>')+'</div><div class="actions">'+btn('+ Lịch khám','gutAppointment','secondary')+btn('Tải tóm tắt 30 ngày','healthSummary','secondary')+'</div><div class="medicine-note">Không tự chọn hoặc đổi thuốc giảm đau; một số thuốc kháng viêm như ibuprofen có thể ảnh hưởng niêm mạc dạ dày. Hỏi bác sĩ/dược sĩ. <a href="'+gastritisLink+'" target="_blank" rel="noopener noreferrer">NIDDK</a></div></section>'+
    '<section class="card wellness-wide">'+dashboardHeading('Nhật ký tiêu hóa',btn('+ Ghi nhận','symptomEdit:gut','mini'))+symptomHistory('gut')+'</section>'+gutCareChecklist()+healthSafety('gut')+'</div>';
}
function cycleEstimate(periods=d.periods,settings=d.cycle,now=today()){
  const dates=[...new Set(periods.map(p=>p.start).filter(x=>validDate(x)&&x<=now))].sort();
  if(!dates.length)return {dates,intervals:[],source:'none'};
  const intervals=dates.slice(-7).slice(1).map((date,i)=>diff(date,dates.slice(-7)[i])).filter(n=>n>0&&n<=365);
  const sorted=[...intervals].sort((a,b)=>a-b),mid=Math.floor(sorted.length/2);
  const median=sorted.length?(sorted.length%2?sorted[mid]:Math.round((sorted[mid-1]+sorted[mid])/2)):Number(settings.length);
  const last=periods.find(p=>p.start===dates.at(-1)),next=add(last.start,median);
  return {dates,intervals,last,next,days:diff(next,now),length:median,source:intervals.length?'history':'settings',earliest:intervals.length>=2?add(last.start,Math.min(...intervals)):null,latest:intervals.length>=2?add(last.start,Math.max(...intervals)):null};
}
function cycleInsights(){
 const estimate=cycleEstimate(),records=[...d.periods].sort((a,b)=>b.start.localeCompare(a.start)),recent=estimate.intervals.slice(-6),max=Math.max(1,...recent);
 return '<div class="cycle-history-grid"><section class="card">'+dashboardHeading('Lịch sử chu kỳ',btn('Cài đặt','cycleSettings','mini'))+
 (records.length?'<div class="cycle-facts"><div><small>Bắt đầu gần nhất</small><strong>'+fmt(estimate.last.start)+'</strong></div><div><small>Dự kiến tiếp theo</small><strong>'+fmt(estimate.next)+'</strong></div><div><small>Độ dài ước tính</small><strong>'+estimate.length+' ngày</strong></div></div>'+records.map(p=>entry(fmt(p.start)+' – '+(p.end?fmt(p.end):'chưa kết thúc'),p.symptoms||'','🌸',editBtn('periods',p.id)+delBtn('periods',p.id))).join('')+'<p class="note">Ước tính từ lịch sử tự ghi nhận, không dùng để chẩn đoán hoặc tránh thai.</p>':'<p class="muted">Chưa ghi kỳ thực tế.</p>')+
 (recent.length?'<div class="cycle-length-bars">'+recent.map(n=>'<div><span style="width:'+n/max*100+'%"></span><b>'+n+' ngày</b></div>').join('')+'</div>':'')+'</section>'+
 '<section class="card">'+dashboardHeading('Triệu chứng')+healthFlagCards('period')+(d.periodLogs.length?(sevenDaySymptoms(d.periodLogs).some(x=>x.pain!==null)?symptomChart(d.periodLogs,'Mức đau 7 ngày'):'')+symptomHistory('period'):'<p class="muted">Chưa có ghi nhận.</p>')+'</section></div>';
}
