/* Care plan is a calendar of actions, not a diagnosis. Confirmation never follows from estimates. */
let careSelected='';
const careActions={
 ask:['💬','Hỏi em hôm nay cần gì'],
 supplies:['🩹','Chuẩn bị đồ dùng em chọn'],
 meal:['🍲','Chuẩn bị món em muốn, kiểm tra món cần tránh'],
 heat:['🌡️','Chuẩn bị túi chườm ấm bọc khăn nếu em muốn'],
 rest:['🛋️','Giúp em có thời gian nghỉ ngơi'],
 follow:['🤍','Hỏi thăm lại, tôn trọng nếu em muốn yên tĩnh'],
 plan:['🗓️','Hỏi em có muốn đổi lịch hẹn hoặc lịch tập'],
 water:['🥤','Để sẵn nước / đồ uống em thích'],
 recovery:['🌿','Hỏi xem em đã dễ chịu hơn chưa'],
 check:['📝','Hỏi em còn ra máu không, cập nhật khi em xác nhận']
};
const careTaskIds={
 pre:['ask','supplies','meal','plan'],
 period:['ask','meal','heat','rest','water','follow'],
 pending:['ask','check','meal','rest','follow'],
 recover:['ask','recovery','meal','plan'],
 normal:['ask','follow'],
 estimate:['ask','check','supplies','meal','rest','follow']
};
function careRows(phase,data=d){
 const base=(careTaskIds[phase]||[]).map(id=>({id,text:careActions[id][1],icon:careActions[id][0]}));
 const custom=data.careTemplates?.[phase];
 return Array.isArray(custom)?custom.filter(x=>x&&validCareId(x.id)&&typeof x.text==='string'&&x.text.trim()).map(x=>({id:x.id,text:x.text,icon:careActions[x.id]?.[0]||'⚓'})):base;
}
function validCareId(id){return typeof id==='string'&&(/^(custom-[a-z0-9]{1,40})$/.test(id)||Object.hasOwn(careActions,id))}
function careTitle(id,phase,data=d){return careRows(phase,data).find(x=>x.id===id)?.text||careActions[id]?.[1]||'Việc chăm sóc'}
function careConfig(data=d){
 const r=data.reminder||{},clamp=(v,f,min,max)=>Number.isInteger(Number(v))&&v!==null&&v!==''?Math.max(min,Math.min(max,Number(v))):f;
 // Upgrade only the original default pairing. Retain custom preferences.
 const legacy=!r.careVersion;
 return {day:clamp(r.day,15,1,28),before:legacy?Math.max(5,clamp(r.before,5,0,10)):clamp(r.before,5,0,10),after:legacy?Math.max(8,clamp(r.after,8,2,16)):clamp(r.after,8,2,16),recovery:clamp(r.recovery,2,0,5),duration:clamp(data.cycle?.duration,5,2,14)};
}
function monthlyAnchor(day,now,offset=0){const n=parse(now);return dateKey(new Date(n.getFullYear(),n.getMonth()+offset,day))}
function careWindow(now=today(),data=d){
 const c=careConfig(data),records=(data.periods||[]).filter(p=>validDate(p.start)&&p.start<=now).slice().sort((a,b)=>b.start.localeCompare(a.start)),last=records[0];
 if(last){
  const realEnd=last.end&&validDate(last.end)&&last.end>=last.start?last.end:'';
  const confirmed=last.confirmedThrough&&validDate(last.confirmedThrough)&&last.confirmedThrough>=last.start&&last.confirmedThrough<=now?last.confirmedThrough:last.start;
  const estimatedEnd=add(last.start,c.duration-1);
  // An unfinished older record is not proof of continuing bleeding.
  const nominalEnd=realEnd||[estimatedEnd,add(confirmed,c.recovery),add(last.start,c.after)].sort().at(-1);
  const recentUnconfirmed=!realEnd&&diff(now,confirmed)<=21;
  const end=realEnd?add(realEnd,c.recovery):[nominalEnd,add(confirmed,2),recentUnconfirmed?add(now,1):nominalEnd].sort().at(-1);
  if(now>=add(last.start,-c.before)&&now<=end)return {start:last.start,from:add(last.start,-c.before),to:end,period:last,realEnd,confirmed,estimatedEnd,source:'actual',c};
 }
 const estimate=cycleEstimate(data.periods||[],data.cycle||{length:28,duration:5},now);
 const prediction=estimate.next&&estimate.next>=add(now,-c.after)&&estimate.next<=add(now,45)?estimate.next:null;
 const anchors=[-1,0,1,2].map(n=>monthlyAnchor(c.day,now,n));
 const start=prediction||anchors.find(k=>now>=add(k,-c.before)&&now<=add(k,c.after))||anchors.find(k=>k>=now);
 return {start,from:add(start,-c.before),to:add(start,Math.max(c.after,c.duration-1+c.recovery)),period:null,realEnd:'',confirmed:'',estimatedEnd:add(start,c.duration-1),source:prediction?'prediction':'monthly',c,unclosed:last&&!last.end?last:null};
}
function carePhase(w,date){
 if(date<w.from||date>w.to)return 'normal';
 if(date<w.start)return 'pre';
 if(w.realEnd&&date>w.realEnd)return 'recover';
 if(w.period&&date<=w.confirmed)return 'period';
 if(w.period&&date<=w.estimatedEnd)return 'pending';
 if(w.period)return 'pending';
 return 'estimate';
}
const carePhaseLabel={pre:'Trước kỳ',period:'Trong kỳ đã xác nhận',pending:'Chờ xác nhận tình trạng',recover:'Sau kỳ · hồi phục',estimate:'Khoảng dự kiến',normal:'Ngoài đợt chăm sóc'};
function careDaily(w,date,data=d){
 const phase=carePhase(w,date),state=data.periodCare?.[date]||{},rows=careRows(phase,data),ids=rows.map(x=>x.id);
 const done=ids.filter(id=>state[id]===true).length;
 return {phase,state,rows,ids,done,total:ids.length,next:ids.find(id=>state[id]!==true)};
}
function careToday(now=today(),data=d){
 const w=careWindow(now,data),daily=careDaily(w,now,data);return {...daily,window:w,active:now>=w.from&&now<=w.to};
}
function careFavoriteFoods(){
 const items=(d.tastes||[]).filter(x=>x.type==='Món ăn'&&['Thích','Rất thích'].includes(x.rating)).map(x=>x.name).filter(Boolean);
 return [...new Set(items)].slice(0,3);
}
function careDateLabel(date){const t=parse(date);return t.getDate()+'/'+(t.getMonth()+1)}
function careStatusText(w,date){
 const ph=carePhase(w,date);
 if(ph==='period')return 'Ngày '+(diff(date,w.start)+1)+' · đã xác nhận';
 if(ph==='pending')return 'Đã ghi ngày bắt đầu · chưa xác nhận hôm nay';
 if(ph==='recover')return 'Ngày '+diff(date,w.realEnd)+' sau khi xác nhận hết kỳ';
 if(ph==='pre')return 'Còn '+diff(w.start,date)+' ngày đến '+(w.source==='actual'?'ngày bắt đầu đã ghi':'mốc dự kiến');
 if(ph==='estimate')return 'Chưa xác nhận kỳ thực tế';
 return date<w.from?'Bắt đầu chăm sóc '+fmt(w.from):'Ngoài đợt chăm sóc';
}
function careAlert(){
 const now=today(),w=careWindow(now),day=careSelected&&validDate(careSelected)&&careSelected>=w.from&&careSelected<=w.to?careSelected:now,dayData=careDaily(w,day),current=careDaily(w,now),m=activeDiscomfort(),active=now>=w.from&&now<=w.to;
 const timeline=[];for(let date=w.from<add(now,-35)?add(now,-35):w.from;date<=w.to&&timeline.length<80;date=add(date,1)){
  const x=careDaily(w,date),ph=x.phase;
  timeline.push('<button class="care-day '+ph+(date===day?' selected':'')+(date===now?' today':'')+'" data-act="careDay:'+date+'" aria-label="'+esc(fmt(date)+' '+carePhaseLabel[ph]+(date<=now?' '+x.done+'/'+x.total:'') )+'" '+(date===day?'aria-pressed="true"':'aria-pressed="false"')+'><small>'+careDateLabel(date)+'</small><strong>'+(date===now?'HN':ph==='pre'?'−'+diff(w.start,date):ph==='recover'?'+'+diff(date,w.realEnd):diff(date,w.start)+1)+'</strong><span>'+(date<=now?x.done+'/'+x.total:'·')+'</span></button>');
 }
 const open=w.period&&!w.realEnd?w.period:w.unclosed;
 const planButtons=open?btn('Còn kỳ hôm nay','confirmPeriod:'+esc(open.id),'secondary')+btn('Đã hết kỳ','endPeriod:'+esc(open.id),'primary')+(w.unclosed?btn('+ Kỳ mới','add:periods','secondary'):''):btn('+ Ghi ngày bắt đầu','add:periods','primary');
 const actualLength=w.period&&w.realEnd?diff(w.realEnd,w.start)+1:w.period?diff(w.confirmed,w.start)+1:0;
 const longer=actualLength>7;
 const stale=w.unclosed?'<div class="care-warning">Kỳ bắt đầu '+fmt(w.unclosed.start)+' chưa có ngày kết thúc. Hỏi em trước khi cập nhật.</div>':'';
 const warning=longer?'<div class="care-warning" role="alert">Kỳ đã ghi kéo dài hơn 7 ngày. Nên hỗ trợ em đặt lịch khám. <a href="https://www.nhs.uk/symptoms/irregular-periods/" target="_blank" rel="noopener noreferrer">NHS</a></div>':'';
 const tasks=dayData.rows.map(({id,icon,text:label})=>{return '<label class="care-action '+(dayData.state[id]===true?'completed':'')+'"><input type="checkbox" data-period-task="'+id+'" data-care-date="'+day+'" '+(dayData.state[id]===true?'checked':'')+(day>now?' disabled':'')+'><span class="care-action-icon">'+icon+'</span><span>'+esc(label)+'</span></label>'}).join('');
 const extra=(dayData.state.extra||[]).filter(x=>x&&typeof x.text==='string');
 const custom=careRequestRows(extra,day,now);
 const foods=careFavoriteFoods(),reported=(d.periodLogs||[]).filter(x=>x.date===day).slice().reverse()[0];
 const support=reported?.support||((day===now&&m)?m.note:'');
 return '<section class="cycle-care card"><div class="care-heading"><div>'+char(3)+'<div><h2>Chăm sóc chu kỳ</h2><p>'+esc(careStatusText(w,now))+'</p></div></div><div class="actions">'+planButtons+(m?btn('Đã đỡ','resolveDiscomfort','secondary'):btn('😣 Khó chịu','discomfort','discomfort-btn'))+'</div></div>'+
 '<div class="care-range"><div><strong>'+fmt(w.from)+' – '+fmt(w.to)+'</strong><small>'+(w.source==='actual'?'Theo ngày đã ghi / xác nhận':w.source==='prediction'?'Dự kiến theo lịch sử, chưa xác nhận':'Mốc nhắc ngày '+w.c.day+' hằng tháng, chưa xác nhận')+'</small></div><span class="care-phase '+current.phase+'">'+carePhaseLabel[current.phase]+'</span></div>'+
 '<div class="care-timeline" aria-label="Lịch chăm sóc theo ngày">'+timeline.join('')+'</div><div class="care-legend"><span>🟡 Trước kỳ</span><span>🔴 Đã ghi / xác nhận</span><span>🟣 Dự kiến / chờ xác nhận</span><span>🟢 Sau kỳ</span></div>'+stale+warning+
 '<div class="care-day-header"><div><h3>'+(day===now?'Hôm nay':fmt(day))+' · '+carePhaseLabel[dayData.phase]+'</h3><small>'+esc(careStatusText(w,day))+'</small></div>'+'<div class="actions"><button type="button" class="mini" data-care-edit="'+dayData.phase+'">Tùy chỉnh</button>'+btn('Hôm nay','careDay:'+now,'mini')+'</div>'+'</div>'+
 '<div class="care-progress"><strong>'+dayData.done+'/'+dayData.total+' việc gợi ý</strong><div class="progress-track"><div style="width:'+Math.round(dayData.done/Math.max(1,dayData.total)*100)+'%"></div></div></div>'+
 '<div class="care-actions-grid">'+(tasks||'<p class="muted">Chưa có việc gợi ý. Chọn Tùy chỉnh để thêm.</p>')+'</div>'+
 '<div class="care-bottom-grid"><section class="care-panel"><div class="care-panel-heading"><h3>Việc em cần</h3>'+btn('+ Thêm','careRequest:'+day,'mini')+'</div>'+(support?'<div class="care-support"><strong>Em chia sẻ</strong><p>'+esc(support)+'</p></div>':'')+(custom||'<p class="muted">Chưa có việc riêng đã thêm.</p>')+(foods.length?'<div class="care-favorites"><small>Món đã lưu là thích</small><p>'+esc(foods.join(' · '))+'</p></div>':'')+btn('Xem món & món cần tránh','go:nutrition','mini')+'</section>'+
 '<section class="care-panel"><div class="care-panel-heading"><h3>Đã chăm sóc thế nào?</h3>'+(day<=now?btn(dayData.state.note||dayData.state.response?'Sửa':'Ghi lại','careNote:'+day,'mini')+((dayData.state.note||dayData.state.response)?btn('Xóa ghi chú','careNoteClear:'+day,'mini'):''):'')+'</div>'+(dayData.state.note?'<p>'+esc(dayData.state.note)+'</p>':'<p class="muted">Chưa ghi nhận việc đã làm.</p>')+(dayData.state.response?'<small>Phản hồi: '+esc(dayData.state.response)+'</small>':'')+(day<=now?btn('Ghi triệu chứng','careSymptoms:'+day,'mini'):'')+'</section></div>'+
 '<p class="care-medical-note">Đau dữ dội, khác thường hoặc ảnh hưởng sinh hoạt: hỗ trợ em đi khám. <a href="https://www.nhs.uk/symptoms/period-pain/" target="_blank" rel="noopener noreferrer">Hướng dẫn NHS</a></p></section>';
}
function changeCareTask(date,id,checked){if(!validDate(date)||date>today()||!validCareId(id))return;const phase=carePhase(careWindow(today()),date);const row=careRows(phase).find(x=>x.id===id);if(!row)return;const state=d.periodCare[date]||{};state.labels={...(state.labels||{}),[id]:(state[id]===true&&state.labels?.[id])||row.text};state[id]=!!checked;d.periodCare[date]=state;changed('Đã lưu việc chăm sóc')}
function changeCareCustom(date,id,checked){if(!validDate(date)||date>today())return;const row=d.periodCare[date]?.extra?.find(x=>x.id===id);if(row){row.done=!!checked;changed('Đã lưu việc chăm sóc')}}
function careRequestRows(rows,date,now=today()){
 return rows.map(x=>'<div class="care-custom"><label class="care-action '+(x.done?'completed':'')+'"><input type="checkbox" data-care-custom="'+esc(x.id)+'" data-care-date="'+esc(date)+'" '+(x.done?'checked':'')+(date>now?' disabled':'')+'><span>'+esc(x.text)+'</span></label><div class="care-custom-actions"><button type="button" class="mini" data-act="careRequest:'+esc(date)+':'+esc(x.id)+'" aria-label="Sửa việc em cần">Sửa</button><button type="button" class="mini care-remove" data-act="careRemove:'+esc(date)+':'+esc(x.id)+'" aria-label="Xóa việc em cần">×</button></div></div>').join('');
}
function careRequest(date,id){
 if(!validDate(date))return;
 const original=id?d.periodCare[date]?.extra?.find(x=>x.id===id):null;
 if(id&&!original){toast('Không tìm thấy việc cần sửa.');return}
 modal((id?'Sửa việc em cần':'Thêm việc em cần')+' · '+fmt(date),field('text','Em cần / việc anh sẽ làm','textarea',original?.text||'',true),x=>{
  const text=String(x.text||'').trim();if(!text){toast('Nhập nội dung việc cần làm.');return false}
  const st=d.periodCare[date]||{};
  if(id){
   const row=st.extra?.find(x=>x.id===id);
   if(!row){toast('Việc này không còn tồn tại.');return false}
   row.text=text;
  }else st.extra=[...(st.extra||[]),{id:uid(),text,done:false}];
  d.periodCare[date]=st;
  return id?'Đã sửa việc chăm sóc':'Đã thêm việc chăm sóc';
 });
}
function removeCareRequest(date,id){const st=d.periodCare[date];if(st&&Array.isArray(st.extra)&&confirm('Bỏ việc này?')){st.extra=st.extra.filter(x=>x.id!==id);changed()}}
function careNote(date){if(!validDate(date)||date>today())return;const st=d.periodCare[date]||{};modal('Chăm sóc · '+fmt(date),field('note','Anh đã hỗ trợ những gì?','textarea',st.note||'')+field('response','Em thấy thế nào sau đó? (nếu em chia sẻ)','textarea',st.response||''),x=>{d.periodCare[date]={...st,...x};return 'Đã lưu nhật ký chăm sóc'})}
function clearCareNote(date){const st=d.periodCare[date];if(!st||(!st.note&&!st.response)||!confirm('Xóa ghi chú và phản hồi ngày này? Các việc chăm sóc vẫn được giữ.'))return;delete st.note;delete st.response;changed('Đã xóa ghi chú chăm sóc')}
function confirmPeriod(id){const p=d.periods.find(x=>x.id===id);if(!p||p.end||p.start>today())return;if(p.confirmedThrough===today()){toast('Đã xác nhận hôm nay');return}if(confirm('Chỉ xác nhận nếu Khuê Nhã cho biết hôm nay vẫn còn kỳ kinh.')){p.confirmedThrough=today();changed('Đã xác nhận tình trạng hôm nay')}}
function endPeriod(id){const p=d.periods.find(x=>x.id===id);if(!p||p.end)return;modal('Xác nhận hết kỳ',field('end','Ngày cuối cùng còn ra máu','date',today(),true)+'<p class="note">Chỉ lưu khi em xác nhận.</p>',x=>{if(!validDate(x.end)||x.end<p.start||x.end>today()||(p.confirmedThrough&&x.end<p.confirmedThrough)){toast('Ngày kết thúc phải phù hợp với ngày đã xác nhận');return false}p.end=x.end;return 'Đã chuyển sang chăm sóc sau kỳ'})}
function compactCareAlert(){
 const c=careToday(),w=c.window,dt=parse(w.start),m=activeDiscomfort();
 return '<section class="cycle-event cycle-compact '+(m?'event-urgent':c.active?'event-active':'')+'"><div class="cycle-event-head"><div class="cycle-date"><span>T'+(dt.getMonth()+1)+'</span><strong>'+dt.getDate()+'</strong></div><div class="flex1"><h2>🌸 Chăm sóc chu kỳ</h2><p>'+esc(careStatusText(w,today()))+'</p><small>'+fmt(w.from)+' – '+fmt(w.to)+(m?' · '+esc(m.mood||'Khó chịu'):'')+'</small></div><div class="cycle-compact-actions">'+(m?btn('Đã đỡ','resolveDiscomfort','secondary'):btn('😣 Khó chịu','discomfort','discomfort-btn'))+btn('Chăm sóc · '+c.done+'/'+c.total,'go:cycle','secondary')+'</div></div>'+(c.active&&c.next?'<div class="care-home-next"><span>Việc tiếp theo: '+esc(careTitle(c.next,c.phase))+'</span>'+btn('Đã làm','careQuick:'+c.next,'mini')+'</div>':'')+'</section>';
}

function careHistory(){
 const rows=Object.entries(d.periodCare||{}).filter(([day,x])=>validDate(day)&&day<=today()&&x&&(Object.keys(x).some(k=>validCareId(k)&&x[k]===true)||x.extra?.length||x.note||x.response)).sort(([a],[b])=>b.localeCompare(a));
 if(!rows.length)return '';
 return '<details class="card section-gap cycle-history-details"><summary>Nhật ký việc đã chăm sóc ('+rows.length+' ngày)</summary>'+rows.map(([date,state])=>'<article class="care-history-row"><div class="care-panel-heading"><strong>'+fmt(date)+'</strong>'+btn('Sửa ghi chú','careNote:'+date,'mini')+((state.note||state.response)?btn('Xóa ghi chú','careNoteClear:'+date,'mini'):'')+'</div><div class="well-tags">'+Object.keys(state).filter(id=>validCareId(id)&&state[id]===true).map(id=>'<span>✓ '+esc(state.labels?.[id]||careActions[id]?.[1]||'Việc chăm sóc')+'</span>').join('')+'</div>'+careRequestRows(state.extra||[],date)+(state.note?'<p>'+esc(state.note)+'</p>':'')+(state.response?'<small>Phản hồi: '+esc(state.response)+'</small>':'')+'</article>').join('')+'</details>';
}
