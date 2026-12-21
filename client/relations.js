/* Domain invariants shared by the browser and the D1 API. No mutable balance field. */
const relationLists=['wishlist','fund','fundAllocations','healthCases','medications','medicationLogs','healthPlans','healthLogs','gutLogs','periodLogs'];
const diaryLists=['events','tasks','periods','notes','journal','wishlist','fund','discomfort','tastes','mealLogs','healthPlans','healthLogs','gutLogs','periodLogs','favoriteItems','fundAllocations','healthCases','medications','medicationLogs'];
// V28: old future-dated contributions are promises, not cash. A fixed release
// cutoff prevents an unconfirmed legacy entry from becoming cash just by waiting.
const fundReleaseDay='2026-12-21';
const fundToday=()=>new Date(Date.now()+7*3600000).toISOString().slice(0,10);
function fundLegacyDay(data){
 const stamp=Date.parse(data?.lastUpdatedAt);
 const day=Number.isFinite(stamp)?new Date(stamp+7*3600000).toISOString().slice(0,10):fundReleaseDay;
 return day<fundReleaseDay?day:fundReleaseDay;
}
function fundIsPlanned(row,data){
 return row.type==='Đóng góp'&&(row.fundStatus==='planned'||(row.fundStatus===undefined&&row.date>fundLegacyDay(data)));
}
function normalizeFundRows(data){
 return (data.fund||[]).map(row=>row.type==='Đóng góp'&&row.fundStatus===undefined?{...row,fundStatus:fundIsPlanned(row,data)?'planned':'confirmed'}:row);
}
function actualFundRows(data,day=fundToday()){
 return (data.fund||[]).filter(r=>!fundIsPlanned(r,data)&&r.date<=day);
}
function plannedFundRows(data,goalId){
 return (data.fund||[]).filter(r=>fundIsPlanned(r,data)&&(goalId===undefined||r.goalId===goalId));
}
function plannedFundTotal(data,goalId){return plannedFundRows(data,goalId).reduce((n,r)=>n+Number(r.amount),0)}
function ledgerSummary(data,{includePlans=false,day=fundToday()}={}){
 const net=Object.fromEntries((data.wishlist||[]).map(w=>[w.id,0]));
 let balance=0,reserved=0;const unfundedAllocations=[];
 for(const row of includePlans?(data.fund||[]):actualFundRows(data,day)){
  const amount=Number(row.amount)*(row.type==='Chi từ quỹ'?-1:1);
  balance+=amount;
  if(row.goalId&&Object.hasOwn(net,row.goalId)){net[row.goalId]+=amount;reserved+=amount}
 }
 // Older builds allowed allocating promised cash. Keep such records intact,
 // but show them as pending instead of pretending the money is already saved.
 for(const a of data.fundAllocations||[])if(Object.hasOwn(net,a.goalId)){
  const amount=Number(a.amount);
  if(!includePlans&&(a.date>day||amount>balance-reserved)){unfundedAllocations.push(a.id);continue}
  net[a.goalId]+=amount;reserved+=amount;
 }
 return {balance,net,reserved,unallocated:balance-reserved,unfundedAllocations};
}
// Existing legacy shortfalls remain readable, but an edit cannot worsen them.
function fundActualShortfalls(data){
 const l=ledgerSummary(data),out={balance:Math.min(0,l.balance)};
 for(const [id,value] of Object.entries(l.net))out['goal:'+id]=Math.min(0,value);
 return out;
}
function worsensActualFund(previous,next){
 const old=fundActualShortfalls(previous||{}),updated=fundActualShortfalls(next);
 return Object.entries(updated).some(([key,value])=>value<(old[key]||0));
}
function relationErrors(data){
  const errors=[];
  for(const name of diaryLists){
    const rows=data[name]||[];
    if(!Array.isArray(rows)){errors.push('Danh sách không hợp lệ: '+name);continue}
    const seen=new Set();
    for(const row of rows){
      if(!row||typeof row.id!=='string'||!row.id||row.id.length>128||seen.has(row.id))errors.push('ID thiếu/trùng: '+name);
      else seen.add(row.id);
    }
  }
  const goals=new Set((data.wishlist||[]).map(w=>w.id)),cases=new Set((data.healthCases||[]).map(c=>c.id)),meds=new Map((data.medications||[]).map(m=>[m.id,m]));
  for(const w of data.wishlist||[])if(!Number.isSafeInteger(Number(w.targetVnd||0))||Number(w.targetVnd||0)<0)errors.push('Ngân sách mục tiêu không hợp lệ');
  for(const f of data.fund||[]){
    if(!Number.isSafeInteger(Number(f.amount))||Number(f.amount)<=0||!['Đóng góp','Chi từ quỹ'].includes(f.type))errors.push('Giao dịch không hợp lệ');
    if(f.type==='Đóng góp'&&f.fundStatus!==undefined&&!['planned','confirmed'].includes(f.fundStatus))errors.push('Trạng thái góp không hợp lệ');
    if(f.type==='Đóng góp'&&f.fundStatus==='confirmed'&&f.date>fundToday())errors.push('Ngày góp thực tế không được ở tương lai');
    if(f.goalId&&!goals.has(f.goalId))errors.push('Giao dịch tham chiếu mục tiêu không tồn tại');
  }
  for(const a of data.fundAllocations||[])if(!goals.has(a.goalId)||!Number.isSafeInteger(Number(a.amount))||Number(a.amount)<=0)errors.push('Phân bổ quỹ không hợp lệ');
  const ledger=ledgerSummary(data,{includePlans:true});
  if(!Number.isSafeInteger(ledger.balance)||!Number.isSafeInteger(ledger.reserved)||ledger.balance<0||ledger.unallocated<0||Object.values(ledger.net).some(n=>!Number.isSafeInteger(n)||n<0))errors.push('Số dư tổng hoặc số dư mục tiêu không đủ');
  if(data.healthProfile?.caseId&&!cases.has(data.healthProfile.caseId))errors.push('Hồ sơ dạ dày mất liên kết');
  for(const m of data.medications||[])if(!cases.has(m.caseId)||!String(m.title||'').trim()||!String(m.instructions||'').trim())errors.push('Thuốc thiếu hồ sơ hoặc hướng dẫn đã kê');
  for(const l of data.medicationLogs||[])if(!meds.has(l.medicationId)||!['Đã dùng theo đơn','Chưa dùng','Không chắc'].includes(l.status))errors.push('Nhật ký thuốc không hợp lệ');
  for(const kind of ['healthPlans','healthLogs','gutLogs','periodLogs'])for(const r of data[kind]||[]){
    if(r.caseId&&!cases.has(r.caseId))errors.push('Bản ghi sức khỏe mất liên kết hồ sơ');
    if(r.medicationId&&(!meds.has(r.medicationId)||meds.get(r.medicationId).caseId!==r.caseId))errors.push('Thuốc và hồ sơ sức khỏe không khớp');
  }
  return [...new Set(errors)];
}
function canDeleteRelated(data,kind,id){
  if(kind==='wishlist'&&[...(data.fund||[]),...(data.fundAllocations||[])].some(r=>r.goalId===id))return 'Mục tiêu đang có giao dịch. Hãy giữ mục tiêu hoặc bỏ liên kết giao dịch trước.';
  if(kind==='healthCases'&&data.healthProfile?.caseId===id)return 'Hồ sơ đang liên kết hồ sơ dạ dày.';
  if(kind==='healthCases'&&['medications','healthPlans','healthLogs','gutLogs','periodLogs'].some(k=>(data[k]||[]).some(r=>r.caseId===id)))return 'Hồ sơ đang có thuốc hoặc nhật ký liên quan. Không thể xóa.';
  if(kind==='medications'&&['medicationLogs','gutLogs','periodLogs','healthLogs'].some(k=>(data[k]||[]).some(r=>r.medicationId===id)))return 'Thuốc đang có nhật ký sử dụng. Hãy giữ lại lịch sử.';
  if(kind==='fund'||kind==='fundAllocations'){
    const next={...data,[kind]:data[kind].filter(x=>x.id!==id)};
    if(relationErrors(next).some(e=>e.includes('Số dư')))return 'Không thể xóa vì số dư tổng hoặc quỹ mục tiêu sẽ âm.';
  }
  return '';
}

// Optional V14 templates, stored in snapshot metadata (no SQL migration).
function validCareTemplates(value){
 if(value===undefined)return true;
 if(value===null||typeof value!=='object'||Array.isArray(value))return false;
 const phases=['pre','period','pending','recover','normal','estimate'];
 const standard=['ask','supplies','meal','heat','rest','follow','plan','water','recovery','check'];
 return Object.entries(value).every(([phase,rows])=>phases.includes(phase)&&Array.isArray(rows)&&rows.length<=15&&new Set(rows.map(r=>r?.id)).size===rows.length&&rows.every(r=>r&&typeof r.id==='string'&&(standard.includes(r.id)||/^custom-[a-z0-9]{1,40}$/.test(r.id))&&typeof r.text==='string'&&r.text.trim().length>0&&r.text.length<=160));
}

// Withdrawals are approved against the latest ledger, not a client-provided balance.
// Future-dated contributions must not be counted as cash available to withdraw.
function withdrawalAvailable(data,goalId,day){
 const all=ledgerSummary(data,{includePlans:true,day}),real=ledgerSummary(data,{day});
 if(goalId&&!(data.wishlist||[]).some(r=>r.id===goalId))return 0;
 return Math.max(0,Math.min(all.balance,real.balance,goalId?(all.net[goalId]||0):all.unallocated,goalId?(real.net[goalId]||0):real.unallocated));
}
