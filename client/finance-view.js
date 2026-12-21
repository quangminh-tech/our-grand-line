/* The fund is a ledger; goal totals are computed from the same records. */
let goalCategory='all',fundFilter='all';
function fundView(){
 const s=ledgerSummary(d),p=pigState(),total=actualFundRows(d,today()).filter(x=>x.type==='Đóng góp').reduce((a,x)=>a+Number(x.amount),0),spent=total-s.balance,goal=Number(d.fundSettings.goal)||0,percent=goal?Math.min(100,s.balance/goal*100):0;
 const rows=actualFundRows(d,today()).slice().sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
 return '<div class="fund-layout"><section class="card fund-hero"><div class="fund-pig-scene"><div class="pig-stage-wrap '+(pigFeedFlash?'pig-fed':'')+'"><div class="pig-scale" style="--pig-scale:'+p.scale.toFixed(3)+'">'+pigSprite(p,'pig-image')+'</div>'+(pigFeedFlash?'<span class="pig-coin">🪙</span>':'')+'</div></div><div class="fund-main"><small>Số dư thực tế của heo</small><div class="fund-big">'+money(s.balance)+'</div><div class="fund-total-line"><span>↑ Góp <b>'+money(total)+'</b></span><span>↓ Rút <b>'+money(spent)+'</b></span></div><p class="note">Có thể rút hôm nay: <b>'+money(Math.min(Math.max(0,s.balance),withdrawalAvailable(d,'',today())+d.wishlist.reduce((n,w)=>n+withdrawalAvailable(d,w.id,today()),0)))+'</b></p><p class="note">Cam kết chưa góp: <b>'+money(plannedFundTotal(d))+'</b></p><div class="actions">'+btn('+ Nuôi heo','add:fund')+btn('Rút heo','fundSpend','secondary')+'</div>'+(goal?'<div class="fund-goal-line"><div><strong>'+esc(d.fundSettings.title)+'</strong><small>'+money(goal)+'</small></div><div class="progress-track"><div style="width:'+percent+'%"></div></div></div>':'')+'</div><div class="fund-side"><div class="fund-side-title"><strong>Đóng góp</strong>'+btn('Sửa mục tiêu','fundSettings','mini')+'</div>'+[['Quang Minh',fundDeposit('Minh Quang')],['Khuê Nhã',fundDeposit('Khuê Nhã')],['Cả hai',fundDeposit('Cả hai')]].map(([name,value])=>'<div><span>'+name+'</span><b>'+money(value)+'</b></div>').join('')+'<div class="fund-side-title"><span>Đã dành cho mục tiêu</span><b>'+money(s.reserved)+'</b></div><div><span>Còn phân bổ</span><b>'+money(s.unallocated)+'</b></div></div></section>'+contributionPanel()+withdrawalPanel()+
 '<section class="card fund-ledger">'+dashboardHeading('Sổ quỹ',d.fund.length?btn('Tải CSV','fundCSV','mini'):'')+(rows.length?'<div class="rows">'+rows.map(o=>'<div class="entry"><div class="entry-icon '+(o.type==='Chi từ quỹ'?'pink':'mint')+'">'+(o.type==='Chi từ quỹ'?'🛍️':'🪙')+'</div><div class="flex1"><strong>'+esc(o.person==='Minh Quang'?'Quang Minh':o.person)+' · '+esc(o.type==='Chi từ quỹ'?'Rút heo':o.type)+'</strong><small>'+fmt(o.date)+(o.plannedDate?' · Hẹn góp '+fmt(o.plannedDate):'')+(o.goalId?' · '+esc(goalTitle(o.goalId)):'')+(o.note?' · '+esc(o.note):'')+'</small></div><strong class="'+(o.type==='Chi từ quỹ'?'out-money':'in-money')+'">'+(o.type==='Chi từ quỹ'?'−':'+')+money(Number(o.amount))+'</strong>'+(o.type==='Chi từ quỹ'?'<span class="tag">'+(o.withdrawalId?'Đã duyệt':'Lịch sử')+'</span>':editBtn('fund',o.id)+delBtn('fund',o.id))+'</div>').join('')+'</div>':'<div class="compact-empty">Chưa có giao dịch. '+btn('Góp khoản đầu tiên','add:fund','mini')+'</div>')+'</section>'+
 fundChart()+(d.wishlist.length?'<section class="card fund-goals">'+dashboardHeading('Phân bổ mục tiêu',btn('Quản lý','go:wishlist','mini'))+d.wishlist.map(w=>'<div class="setting-row"><div><strong>'+esc(w.title)+'</strong><small>'+money(s.net[w.id]||0)+' đã dành</small></div>'+btn('Phân bổ','allocate:'+esc(w.id),'mini')+btn('Rút','goalSpend:'+esc(w.id),'mini')+'</div>').join('')+'</section>':'')+'</div>';
}
function contributionLabel(row){
 return row.date<today()?'Quá ngày hẹn':row.date===today()?'Đến ngày góp':'Chờ góp';
}
function contributionRow(row){
 return '<article class="contribution-row"><div class="withdrawal-top"><strong>'+money(row.amount)+'</strong><span class="withdrawal-status pending">'+contributionLabel(row)+'</span></div><small>'+esc(row.person==='Minh Quang'?'Quang Minh':row.person)+' · '+fmt(row.date)+' · '+esc(goalTitle(row.goalId))+'</small>'+(row.note?'<p>'+esc(row.note)+'</p>':'')+'<div class="actions">'+btn('Đã góp tiền','fundConfirm:'+esc(row.id))+editBtn('fund',row.id)+delBtn('fund',row.id)+'</div></article>';
}
function contributionPanel(){
 const plans=plannedFundRows(d).slice().sort((a,b)=>a.date.localeCompare(b.date));
 return '<section class="card fund-promises">'+dashboardHeading('Cam kết đóng góp','<span class="tag">'+money(plannedFundTotal(d))+'</span>')+'<p class="note">Chỉ khi xác nhận đã góp thì tiền mới vào heo. Đến ngày hẹn, app nhắc nhưng không tự ghi nhận.</p>'+(plans.length?'<div class="rows">'+plans.map(contributionRow).join('')+'</div>':'<p class="muted">Chưa có cam kết góp tiền.</p>')+'</section>';
}
function contributionReminders(){
 return plannedFundRows(d).filter(r=>r.date<=today()).map(r=>({icon:'🐷',title:r.date===today()?'Đến ngày góp heo':'Cam kết góp heo quá ngày hẹn',text:(r.person==='Minh Quang'?'Quang Minh':r.person)+' · '+money(r.amount)+' · '+fmt(r.date),act:'fundConfirm:'+r.id}));
}
function confirmContribution(id){
 const row=d.fund.find(r=>r.id===id);
 if(!row||!fundIsPlanned(row,d))return;
 modal('Xác nhận đã góp tiền','<div class="consent-note"><strong>'+money(row.amount)+'</strong><p>'+esc(row.person==='Minh Quang'?'Quang Minh':row.person)+' · '+esc(goalTitle(row.goalId))+'</p><small>Ngày cam kết: '+fmt(row.date)+'</small></div>'+field('date','Ngày thực tế đã góp','date',today(),true)+'<p class="note">Chỉ xác nhận khi đã bỏ tiền vào heo thật. Khoản cam kết sẽ chuyển thành một giao dịch, không tạo thêm bản ghi.</p>',x=>{
  const current=d.fund.find(r=>r.id===id);
  if(!current||!fundIsPlanned(current,d)){toast('Khoản này đã được xử lý.');return false}
  if(!validDate(x.date)||x.date>today()){toast('Ngày góp thực tế không được ở tương lai.');return false}
  const next={...current,fundStatus:'confirmed',plannedDate:current.date,date:x.date};
  const fund=d.fund.map(r=>r.id===id?next:r);
  if(!validateRelated({...d,fund}))return false;
  d.fund=fund;pigFeedFlash=true;return '🐷 Đã xác nhận góp '+money(current.amount)+' ♡';
 });
}
function cleanGoalsView(){
 const s=ledgerSummary(d),cats=[...new Set(d.wishlist.map(w=>w.category||'Khác'))],filtered=d.wishlist.filter(w=>goalCategory==='all'||(w.category||'Khác')===goalCategory);
 return '<section class="card goal-list"><div class="goal-toolbar"><h2 class="crew-goal-title">'+char(8)+'Mục tiêu</h2>'+btn('+ Thêm mục tiêu','goalEdit')+'</div>'+(cats.length?'<div class="goal-filters tab-list">'+[['all','Tất cả'],...cats.map(c=>[c,c])].map(([k,label])=>btn(esc(label),'goalCategory:'+esc(k),goalCategory===k?'active':'')).join('')+'</div>':'')+(filtered.length?'<div class="linked-cards">'+filtered.map(w=>goalCard(w,s)).join('')+'</div>':'<div class="compact-empty">Chưa có mục tiêu'+(goalCategory==='all'?'.':' trong nhóm này.')+'</div>')+'</section>';
}

const withdrawalLabels={pending:'Chờ Nhã duyệt',approved:'Đã rút',rejected:'Nhã từ chối',cancelled:'Đã hủy'};
const withdrawalActor=()=>signedIn?.canManageLetters?'Quang Minh':'Khuê Nhã';
function withdrawalReminders(){
 if(typeof signedIn==='undefined'||!signedIn)return [];
 const rows=d.fundWithdrawals||[],pending=rows.filter(r=>r.status==='pending'),out=[];
 if(pending.length)out.push({icon:'🐷',title:'Yêu cầu rút heo chờ duyệt',text:pending.length+(signedIn.canManageLetters?' yêu cầu đang chờ Nhã quyết định':' yêu cầu cần Nhã xem'),act:'go:fund'});
 const decisions=rows.filter(r=>r.decidedAt&&new Date(r.decidedAt).toLocaleDateString('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'})===today());
 for(const r of decisions)out.push({icon:'🐷',title:'Heo đất · '+withdrawalLabels[r.status],text:money(r.amount)+' · '+r.decidedBy,act:'go:fund'});
 return out;
}
function withdrawalPanel(){
 const rows=[...(d.fundWithdrawals||[])].reverse(),pending=rows.filter(r=>r.status==='pending').length;
 const canApprove=!!signedIn&&!signedIn.canManageLetters;
 return '<section class="card fund-withdrawals" id="fundWithdrawals">'+dashboardHeading('Yêu cầu rút heo',pending?'<span class="tag">'+pending+' chờ duyệt</span>':'')+
 '<p class="note">Cả hai đều thấy yêu cầu và kết quả. Chỉ Khuê Nhã được duyệt. Tiền chưa bị trừ khi đang chờ.</p>'+
 (rows.length?'<div class="rows">'+rows.map(r=>'<article class="withdrawal-row"><div class="withdrawal-top"><strong>'+money(r.amount)+'</strong><span class="withdrawal-status '+esc(r.status)+'">'+esc(withdrawalLabels[r.status]||r.status)+'</span></div><small>'+esc(r.requestedBy)+' · '+esc(r.goalId?goalTitle(r.goalId):'Quỹ chưa phân bổ')+' · '+esc(new Date(r.requestedAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}))+'</small><p>'+esc(r.note)+'</p>'+(r.decidedBy?'<small>'+esc(r.decidedBy)+' · '+esc(new Date(r.decidedAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}))+(r.reason?' · '+esc(r.reason):'')+'</small>':'')+
 (r.status==='pending'?'<div class="actions">'+(canApprove?btn('Duyệt rút','withdrawDecision:approve:'+esc(r.id))+btn('Từ chối','withdrawDecision:reject:'+esc(r.id),'secondary'):'')+(r.requestedBy===withdrawalActor()?btn('Hủy yêu cầu','withdrawDecision:cancel:'+esc(r.id),'secondary'):'')+'</div>':'')+'</article>').join('')+'</div>':'<p class="muted">Chưa có yêu cầu rút tiền.</p>')+'</section>';
}
function withdrawalEditor(goalId=''){
 const day=today(),sources=[{id:'',title:'Quỹ chưa phân bổ'},...d.wishlist];
 if(!goalId&&!withdrawalAvailable(d,'',day))goalId=d.wishlist.find(w=>withdrawalAvailable(d,w.id,day)>0)?.id||'';
 const requestId=crypto.randomUUID();
 const select='<label>Nguồn tiền<select name="goalId">'+sources.map(w=>'<option value="'+esc(w.id)+'" '+(w.id===goalId?'selected':'')+'>'+esc(w.title)+' · '+money(withdrawalAvailable(d,w.id,day))+' có thể rút</option>').join('')+'</select></label>';
 modal('🐷 Đề nghị rút heo',select+field('amount','Số tiền muốn rút (VND)','number','',true)+field('note','Lý do / mục đích rút','textarea','',true)+'<p class="note">Sau khi gửi, Khuê Nhã cần đồng ý thì số dư mới giảm. Khoản góp ngày tương lai chưa được tính vào tiền có thể rút.</p><p id="withdrawError" role="status" class="note"></p>',x=>{
  const amount=Number(x.amount);
  if(!Number.isSafeInteger(amount)||amount<=0||!x.note.trim()){toast('Nhập số tiền và lý do hợp lệ.');return false}
  if(amount>withdrawalAvailable(d,x.goalId,today())){toast('Nguồn tiền thực tế không đủ.');return false}
  sendWithdrawal({action:'create',id:requestId,goalId:x.goalId,amount,note:x.note.trim()});return false;
 });
 const f=$('#modalForm');f.querySelector('button[type=submit]').textContent='Gửi yêu cầu';
}
function withdrawalDecision(action,id){
 const r=(d.fundWithdrawals||[]).find(x=>x.id===id);if(!r||r.status!=='pending')return;
 if(action==='cancel'){if(!confirm('Hủy yêu cầu rút tiền này?'))return;sendWithdrawal({action,id});return}
 if(!signedIn||signedIn.canManageLetters)return;
 modal(action==='approve'?'Duyệt rút heo':'Từ chối rút heo','<div class="consent-note"><strong>'+money(r.amount)+'</strong><p>'+esc(r.goalId?goalTitle(r.goalId):'Quỹ chưa phân bổ')+'</p><p>'+esc(r.note)+'</p></div>'+field('reason','Lời nhắn (tùy chọn)','textarea')+'<p class="note">'+(action==='approve'?'Xác nhận sẽ trừ tiền khỏi heo đất và ghi sổ giao dịch.':'Không trừ số dư.')+'</p><p id="withdrawError" class="note" role="status"></p>',x=>{sendWithdrawal({action,id,reason:x.reason});return false});
 $('#modalForm').querySelector('button[type=submit]').textContent=action==='approve'?'Đồng ý rút':'Từ chối';
}
let withdrawalBusy=false;
async function sendWithdrawal(payload){
 if(withdrawalBusy)return;
 const report=message=>{const error=$('#withdrawError');if(error)error.textContent=message;toast(message)};
 if(!cloudStarted||!cloudReady||cloudBusy||cloudConflict||cloudState.dirty){report('Chờ các thay đổi lưu vào D1 rồi thử lại.');if(cloudState.dirty)cloudFlush();return}
 withdrawalBusy=true;cloudBusy=true;
 const base=structuredClone(d),revision=cloudState.revision,button=$('#modalForm button[type=submit]');
 if(button)button.disabled=true;
 let refresh=false;
 try{
  const response=await fetch('/api/withdrawals',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,revision})});
  const result=await response.json();
  if(!response.ok){if(response.status===409)refresh=true;throw Error(result.error||'Không thể xử lý yêu cầu.')}
  const remote=readDiaryData(result.data,defaults()),dirty=cloudState.dirty;
  const next=dirty?readDiaryData(cloudMerge(base,d,remote),defaults()):remote;
  if(relationErrors(next).length)throw Error('Có thay đổi trùng nhau. Hãy tải lại để kiểm tra yêu cầu đã xử lý.');
  localStorage.setItem(key,JSON.stringify(next));d=next;
  cloudState.revision=result.revision;cloudState.dirty=dirty;cloudRememberBase(remote,result.revision);persistCloud();cloudLastCheck=Date.now();cloudStatus(dirty?'Có thay đổi chờ lưu':'Đã đồng bộ CSDL riêng tư');
  if($('#modal').open)$('#modal').close();
  render();toast(({create:'Đã gửi yêu cầu cho Khuê Nhã',approve:'Đã duyệt và ghi khoản rút',reject:'Đã từ chối, không trừ tiền',cancel:'Đã hủy yêu cầu'})[payload.action]);
 }catch(err){report(err.message);if(refresh&&$('#modal').open)$('#modal').close()}
 finally{withdrawalBusy=false;cloudBusy=false;if(button)button.disabled=false;if(refresh){cloudRetryAfter=0;await cloudInitialize(true)}else if(cloudState.dirty)cloudQueue()}
}
