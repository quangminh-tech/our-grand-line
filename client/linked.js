/* Views and edit actions for relationships. A goal is a wishlist row, not a duplicated balance. */
function relSelect(name,label,rows,value='',optional=true){
 return '<label>'+esc(label)+'<select name="'+name+'" '+(optional?'':'required')+'><option value="">'+(optional?'Chưa liên kết':'Chọn bản ghi')+'</option>'+rows.map(r=>'<option value="'+esc(r.id)+'" '+(r.id===value?'selected':'')+'>'+esc(r.title)+'</option>').join('')+'</select></label>';
}
function goalCalendarEvents(){return d.wishlist.filter(w=>w.date&&!w.done).map(w=>({id:'goal-'+w.id,goalId:w.id,title:w.title,date:w.date,category:'Mục tiêu',icon:'🎯',fixed:true}))}
function medicationCalendarEvents(){const dates=Array.from({length:7},(_,i)=>add(today(),i));return d.medications.filter(m=>m.scheduleTime&&m.start&&m.end).flatMap(m=>dates.filter(date=>date>=m.start&&date<=m.end).map(date=>({id:'med-'+m.id+'-'+date,medicationId:m.id,title:m.title,date,time:m.scheduleTime,category:'Lịch thuốc đã nhập',icon:'📝',fixed:true})))}
function goalTitle(id){return d.wishlist.find(w=>w.id===id)?.title||'Quỹ chưa phân bổ'}
function caseTitle(id){return d.healthCases.find(c=>c.id===id)?.title||'Chưa liên kết hồ sơ'}
function medTitle(id){return d.medications.find(m=>m.id===id)?.title||'Chưa liên kết thuốc'}
function validateRelated(next){const errors=relationErrors(next);if(worsensActualFund(d,next))errors.push('Không thể làm âm số dư thực tế hoặc mục tiêu.');if(errors.length){toast(errors[0]);return false}return true}
function goalEditor(id,template=false){
 const old=id?d.wishlist.find(w=>w.id===id):{};if(!old)return;
 modal(id?'Sửa mục tiêu':'Điều muốn làm',field('title','Tên mục tiêu','text',old.title||(template?'Học thạc sĩ cho em':''),true)+field('category','Nhóm','select',old.category||(template?'Học tập':'Ước mơ'),false,['Học tập','Hẹn hò','Quà tặng','Du lịch','Ăn uống','Mua sắm','Ước mơ','Khác'])+field('targetVnd','Ngân sách dự kiến (VND, tùy chọn)','number',old.targetVnd??'')+field('date','Ngày dự kiến','date',old.date||'')+field('note','Ghi chú / kế hoạch','textarea',old.note||''),x=>{
   const next={...old,...x,id:id||uid(),targetVnd:Number(x.targetVnd||0),done:old.done||false};
   if(!x.title.trim()||!Number.isSafeInteger(next.targetVnd)||next.targetVnd<0){toast('Kiểm tra tên và ngân sách.');return false}
   d.wishlist=id?d.wishlist.map(w=>w.id===id?next:w):[...d.wishlist,next];return true;
 });
}
function goalProgress(w,summary=ledgerSummary(d)){
 const saved=summary.net[w.id]||0,target=Number(w.targetVnd||0),left=Math.max(0,target-saved),pct=target?Math.min(100,saved/target*100):0;
 const months=w.date&&w.date>=today()?Math.max(1,Math.ceil(diff(w.date,today())/30)):0;
 const planned=plannedFundTotal(d,w.id),projected=target?Math.min(100,Math.max(0,(saved+planned)/target*100)):0;
 return {saved,target,left,pct,planned,projected,months,monthly:months&&target?Math.ceil(left/months):0};
}
function goalCard(w,summary){
 const p=goalProgress(w,summary);
 const transactions=actualFundRows(d,today()).filter(f=>f.goalId===w.id).length,allocations=d.fundAllocations.filter(a=>a.goalId===w.id).length;
 return '<article class="linked-goal"><div class="linked-title"><div class="goal-icon">'+(w.category==='Học tập'?'🎓':'💝')+'</div><div class="flex1"><h3>'+esc(w.title)+'</h3><small>'+esc(w.category||'Ước mơ')+(w.date?' · '+fmt(w.date):'')+'</small></div><label class="goal-complete"><input type="checkbox" data-wish="'+esc(w.id)+'" '+(w.done?'checked':'')+'> Xong</label></div><div class="goal-amount"><strong>'+money(p.saved)+'</strong><span>'+(p.target?' / '+money(p.target):' · Chưa đặt ngân sách')+'</span></div>'+
 (p.target?'<div class="progress-track goal-dual-progress"><div class="goal-projected" style="width:'+p.projected+'%"></div><div class="goal-actual" style="width:'+Math.max(0,p.pct)+'%"></div></div><div class="goal-meta"><span>Thực tế '+Math.round(p.pct)+'%'+(p.planned?' · Dự kiến '+Math.round(p.projected)+'%':'')+'</span><span>Còn '+money(p.left)+'</span></div>':'')+
 (p.planned?'<div class="goal-promise-line">Cam kết chưa góp <strong>'+money(p.planned)+'</strong></div>':'')+
 (p.monthly?'<div class="goal-plan"><b>'+money(p.monthly)+'/tháng</b><small>Chia đều phần còn thiếu thực tế trong '+p.months+' tháng (ước tính)</small></div>':'')+
 (w.note?'<p class="note">'+esc(w.note)+'</p>':'')+
 '<div class="goal-meta"><span>'+transactions+' giao dịch · '+allocations+' phân bổ</span>'+btn('Chi tiết','goalDetail:'+esc(w.id),'mini')+'</div><div class="actions">'+btn('+ Góp','goalDeposit:'+esc(w.id))+btn('Phân bổ','allocate:'+esc(w.id),'secondary')+btn('Rút heo','goalSpend:'+esc(w.id),'mini')+btn('Sửa','goalEdit:'+esc(w.id),'mini')+delBtn('wishlist',w.id)+'</div></article>';
}
function goalsView(){return cleanGoalsView()}
function goalFundPanel(){
 const s=ledgerSummary(d);
 return '<section class="card full">'+dashboardHeading('Quỹ theo mục tiêu',btn('Quản lý mục tiêu','go:wishlist','mini'))+'<div class="linked-metrics"><div><small>Đã phân bổ</small><strong>'+money(s.reserved)+'</strong></div><div><small>Chưa phân bổ</small><strong>'+money(s.unallocated)+'</strong></div></div><div class="linked-cards">'+d.wishlist.map(w=>goalCard(w,s)).join('')+'</div></section>';
}
function allocationEdit(goalId,id){
 const goal=d.wishlist.find(w=>w.id===goalId),old=id?d.fundAllocations.find(r=>r.id===id&&r.goalId===goalId):null;if(!goal||(id&&!old))return;
 const ledger=ledgerSummary(d),available=Math.max(0,ledger.unallocated+(old&&!ledger.unfundedAllocations.includes(old.id)?Number(old.amount):0));
 modal((id?'Sửa phân bổ vào ':'Phân bổ vào ')+goal.title,'<div class="consent-note">Số tiền có thể phân bổ: <b>'+money(available)+'</b>. Đây là chuyển nội bộ, không tăng hay giảm số dư heo.</div>'+field('amount','Số tiền dành cho mục tiêu','number',old?.amount??'',true)+field('date','Ngày','date',old?.date||today(),true),x=>{
  const amount=Number(x.amount),row={...old,id:id||uid(),goalId,date:x.date,amount};
  if(!validDate(x.date)||x.date>today()||!Number.isSafeInteger(amount)||amount<=0||amount>available){toast('Chọn ngày thực tế và số tiền đã góp còn phân bổ được.');return false}
  if(id&&!d.fundAllocations.some(r=>r.id===id))return false;
  const next=id?d.fundAllocations.map(r=>r.id===id?row:r):[...d.fundAllocations,row];
  if(!validateRelated({...d,fundAllocations:next}))return false;
  d.fundAllocations=next;return id?'Đã sửa phân bổ':'Đã dành tiền cho mục tiêu ♡';
 });
}
function goalDetail(id){
 const w=d.wishlist.find(x=>x.id===id);if(!w)return;
 const p=goalProgress(w), rows=actualFundRows(d,today()).filter(f=>f.goalId===id),plans=plannedFundRows(d,id),alloc=d.fundAllocations.filter(a=>a.goalId===id);
 $('#modalTitle').textContent=w.title;
 const form=$('#modalForm');form.className='fields';form.onsubmit=e=>e.preventDefault();
 form.innerHTML='<div class="linked-metrics"><div><small>Thực tế đã dành</small><strong>'+money(p.saved)+'</strong></div><div><small>Còn thiếu</small><strong>'+money(p.left)+'</strong></div></div>'+
 '<h3>Giao dịch liên quan</h3>'+rows.map(r=>entry(r.type+' · '+money(r.amount),fmt(r.date)+(r.plannedDate?' · Hẹn '+fmt(r.plannedDate):'')+' · '+(r.person==='Minh Quang'?'Quang Minh':r.person),'🪙',(r.type==='Chi từ quỹ'?'':editBtn('fund',r.id)+delBtn('fund',r.id)))).join('')+
 '<h3>Cam kết chưa góp · '+money(p.planned)+'</h3>'+(plans.length?plans.map(contributionRow).join(''):'<p class="muted">Chưa có cam kết.</p>')+'<h3>Phân bổ từ heo</h3>'+alloc.map(r=>entry(money(r.amount)+(ledgerSummary(d).unfundedAllocations.includes(r.id)?' · Chờ đủ tiền':''),fmt(r.date),'💗',btn('Sửa','allocate:'+esc(id)+':'+esc(r.id),'mini')+delBtn('fundAllocations',r.id))).join('')+
 (!rows.length&&!alloc.length&&!plans.length?'<p class="muted">Chưa có giao dịch liên quan.</p>':'')+btn('Đóng','close','secondary');$('#modal').showModal();
}
function healthCaseEditor(id){
 const old=id?d.healthCases.find(x=>x.id===id):{};if(!old)return;
 modal('Hồ sơ theo dõi',field('title','Tên hồ sơ (vd: Hô hấp, đau đầu, tiêu hóa)','text',old.title||'',true)+field('diagnosis','Chẩn đoán đã xác nhận (nếu có)','textarea',old.diagnosis||'')+field('clinician','Bác sĩ / cơ sở khám','text',old.clinician||'')+field('note','Lưu ý theo hướng dẫn chuyên môn','textarea',old.note||''),x=>{
  if(!x.title.trim())return false;const row={...old,...x,id:id||uid()};
  d.healthCases=id?d.healthCases.map(r=>r.id===id?row:r):[...d.healthCases,row];if(id&&d.healthProfile.caseId===id){d.healthProfile.diagnosis=x.diagnosis;d.healthProfile.clinician=x.clinician}return true;
 });
}
function medicationEdit(caseId,id){
 const old=id?d.medications.find(x=>x.id===id):{};if(!old)return;
 if(!d.healthCases.length){toast('Tạo hồ sơ sức khỏe trước khi lưu thuốc.');healthCaseEditor();return}
 modal('Thuốc theo đơn',relSelect('caseId','Hồ sơ liên quan',d.healthCases,old.caseId||caseId,false)+field('title','Tên thuốc đúng trên đơn','text',old.title||'',true)+field('instructions','Liều / cách dùng chép đúng đơn bác sĩ','textarea',old.instructions||'',true)+field('start','Ngày bắt đầu (nếu đã kê)','date',old.start||'')+field('end','Ngày kết thúc (nếu đã kê)','date',old.end||'')+field('scheduleTime','Giờ nhắc hằng ngày (chỉ nhập nếu đúng lịch đã kê)','time',old.scheduleTime||'')+field('note','Lưu ý từ bác sĩ / dược sĩ','textarea',old.note||''),x=>{
  if(x.scheduleTime&&(!x.start||!x.end)){toast('Muốn tạo lịch nhắc, hãy nhập thời gian bắt đầu và kết thúc đúng đơn.');return false}if(x.start&&x.end&&x.start>x.end){toast('Ngày kết thúc trước ngày bắt đầu');return false}
  const row={...old,...x,id:id||uid()},next=id?d.medications.map(r=>r.id===id?row:r):[...d.medications,row];
  if(!validateRelated({...d,medications:next}))return false;d.medications=next;return true;
 });
}
function medicationLog(id,logId){
 const m=d.medications.find(x=>x.id===id),old=logId?d.medicationLogs.find(x=>x.id===logId&&x.medicationId===id):null;if(!m||(logId&&!old))return;
 modal((logId?'Sửa ghi nhận ':'Ghi nhận ')+m.title,field('date','Ngày','date',old?.date||today(),true)+field('time','Giờ','time',old?.time??new Date().toTimeString().slice(0,5))+field('status','Trạng thái tự ghi nhận','select',old?.status||'Đã dùng theo đơn',false,['Đã dùng theo đơn','Chưa dùng','Không chắc'])+field('note','Ghi chú / cảm nhận','textarea',old?.note||''),x=>{
  if(!validDate(x.date)||x.date>today()){toast('Chọn ngày thực tế');return false}
  if(logId&&!d.medicationLogs.some(r=>r.id===logId))return false;
  const row={...old,...x,id:logId||uid(),medicationId:id},next=logId?d.medicationLogs.map(r=>r.id===logId?row:r):[...d.medicationLogs,row];
  if(!validateRelated({...d,medicationLogs:next}))return false;d.medicationLogs=next;return true;
 });
}
function linkedHealthPanel(){
 const summary=d.healthCases.map(c=>{
   const meds=d.medications.filter(m=>m.caseId===c.id),logs=['gutLogs','periodLogs','healthLogs'].flatMap(k=>d[k].filter(r=>r.caseId===c.id)),plans=d.healthPlans.filter(r=>r.caseId===c.id);
   return '<article class="linked-goal"><div class="linked-title"><div class="goal-icon">🩺</div><div class="flex1"><h3>'+esc(c.title)+'</h3><small>'+esc(c.diagnosis||'Hồ sơ tự theo dõi')+'</small></div>'+btn('Sửa','caseEdit:'+esc(c.id),'mini')+delBtn('healthCases',c.id)+'</div><div class="case-counts"><span>'+meds.length+' thuốc</span><span>'+logs.length+' check-in</span><span>'+plans.length+' lịch khám / sức khỏe</span></div>'+
   meds.map(m=>{const history=d.medicationLogs.filter(l=>l.medicationId===m.id).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time));return '<div class="medicine-row"><strong>'+esc(m.title)+'</strong><p>'+esc(m.instructions)+'</p>'+(m.scheduleTime?'<small>Giờ theo đơn '+esc(m.scheduleTime)+' · '+fmt(m.start)+' – '+fmt(m.end)+'</small>':'')+'<small>'+(history.length?'Gần nhất: '+fmt(history[0].date)+' · '+esc(history[0].status):'Chưa ghi nhận sử dụng')+'</small><div class="actions">'+btn('Ghi nhận','medLog:'+esc(m.id),'mini')+btn('Lịch sử','medHistory:'+esc(m.id),'mini')+btn('Sửa','medEdit:'+esc(c.id)+':'+esc(m.id),'mini')+delBtn('medications',m.id)+'</div></div>'}).join('')+
   '<div class="actions">'+btn('+ Thuốc theo đơn','medEdit:'+esc(c.id),'secondary')+btn('+ Lịch khám','caseAppointment:'+esc(c.id),'secondary')+btn('+ Check-in','caseCheckin:'+esc(c.id),'mini')+'</div></article>';
 }).join('');
 return '<section class="card section-gap">'+dashboardHeading('Hồ sơ sức khỏe',btn('+ Hồ sơ','caseEdit','mini'))+'<div class="linked-cards">'+(summary||'<div class="well-empty">Chưa có hồ sơ sức khỏe.</div>')+'</div></section>';
}
function medicationHistory(id){
 const m=d.medications.find(x=>x.id===id);if(!m)return;
 const form=$('#modalForm');$('#modalTitle').textContent=m.title+' · Nhật ký';form.className='fields';form.onsubmit=e=>e.preventDefault();
 form.innerHTML=(d.medicationLogs.filter(r=>r.medicationId===id).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)).map(r=>entry(r.status,fmt(r.date)+(r.time?' · '+r.time:'')+(r.note?' · '+r.note:''),'📝',btn('Sửa','medLog:'+esc(id)+':'+esc(r.id),'mini')+delBtn('medicationLogs',r.id))).join('')||'<p>Chưa có bản ghi.</p>')+btn('Đóng','close','secondary');$('#modal').showModal();
}
function relationDiagnostics(){
 const errors=relationErrors(d),total=diaryLists.reduce((n,k)=>n+(d[k]?.length||0),0);
 return '<section class="card full">'+dashboardHeading('Kiểm tra dữ liệu')+'<div class="linked-metrics"><div><small>Bản ghi</small><strong>'+total+'</strong></div><div><small>Liên kết lỗi</small><strong>'+errors.length+'</strong></div><div><small>Mục tiêu</small><strong>'+d.wishlist.length+'</strong></div></div>'+(errors.length?errors.map(e=>'<p class="diagnostic-error">'+esc(e)+'</p>').join(''):'<p class="consent-note">✓ Không phát hiện liên kết mất đích hoặc số dư không hợp lệ.</p>')+'</section>';
}
