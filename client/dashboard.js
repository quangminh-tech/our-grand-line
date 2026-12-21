/* Read-only dashboard views. The ledger, dates and plans remain the source of truth. */
function dashboardHeading(title, action = '') {
  return '<div class="section-head dash-heading"><h2>'+esc(title)+'</h2>'+action+'</div>';
}

const specialCategories = ['Kỷ niệm', 'Sinh nhật', 'Ngày đặc biệt'];
const monthLabel = date => 'T'+(date.getMonth()+1);
function annualDate(date, year) {
  const original = parse(date);
  const month = original.getMonth();
  const lastDay = new Date(year, month+1, 0).getDate();
  return dateKey(new Date(year, month, Math.min(original.getDate(), lastDay)));
}
function annualOccurrences(record, year = parse(today()).getFullYear()) {
  return [...new Set([-1,0,1].map(offset => annualDate(record.date, year+offset)).concat(record.date>today()?record.date:[]))]
    .filter(date => date>=record.date)
    .map(date => ({...record,date,id:record.id+'@'+date,sourceId:record.id,
      fixed:true}));
}
function profileMilestones() {
  return [
    ['birthday','Sinh nhật Khuê Nhã','🎂'],
    ['partnerBirthday','Sinh nhật Quang Minh','🎂'],
    ['anniversary','Kỷ niệm yêu nhau','💗']
  ].filter(([key]) => d.profile[key]).map(([key,title,icon]) =>
    ({id:key,title,date:d.profile[key],category:key==='anniversary'?'Kỷ niệm':'Sinh nhật',icon,repeat:'Hằng năm',profileDate:true,fixed:true}));
}
function specialSources() {
  return [...profileMilestones(), ...d.events.filter(e=>specialCategories.includes(e.category))];
}
function nextSpecialEvents() {
  return specialSources().flatMap(e=>e.repeat==='Hằng năm'?annualOccurrences(e):[e])
    .filter(e=>e.date>=today()).sort((a,b)=>a.date.localeCompare(b.date));
}
function specialIcon(event) {
  return event.icon || (event.category==='Sinh nhật'?'🎂':event.category==='Kỷ niệm'?'💗':'✨');
}
function specialDays(manage = false) {
  const upcoming = nextSpecialEvents();
  const start = d.profile.anniversary;
  const days = start&&start<=today()?diff(today(),start):null;
  const rows = upcoming.slice(0,manage?6:3);
  return '<section class="card special-card">'+dashboardHeading('Ngày của hai đứa',btn('+ Thêm','specialAdd','mini'))+
    '<div class="together-count"><div class="together-heart">♡</div><div><strong>'+
    (days===null?'Ngày bắt đầu yêu':days.toLocaleString('vi-VN')+' ngày')+'</strong>'+
    (days===null?btn('Thêm ngày','profileGroup:basic','mini'):'<small>'+fmt(start)+' đến hôm nay</small>')+'</div></div>'+
    (rows.length?'<div class="milestone-list">'+rows.map(e=>{
      const date=parse(e.date), wait=diff(e.date,today());
      return '<div class="milestone-row"><div class="milestone-date"><strong>'+date.getDate()+'</strong><small>T'+(date.getMonth()+1)+'</small></div><div class="flex1"><strong>'+specialIcon(e)+' '+esc(e.title)+'</strong><small>'+(wait===0?'Hôm nay': 'Còn '+wait+' ngày')+'</small></div></div>';
    }).join('')+'</div>':'')+
    (manage?'<div class="source-milestones">'+specialSources().map(e=>entry(e.title,fmt(e.date)+(e.repeat==='Hằng năm'?' · Hằng năm':''),specialIcon(e),e.profileDate?btn('Sửa','profileGroup:basic','mini'):editBtn('events',e.id)+delBtn('events',e.id))).join('')+'</div>':btn('Lịch kỷ niệm','go:calendar','secondary'))+'</section>';
}
function fundMonths(records=d.fund, now=today()) {
  const end=parse(now);
  const buckets=Array.from({length:6},(_,i)=>{
    const dt=new Date(end.getFullYear(),end.getMonth()-5+i,1);
    return {key:dateKey(dt).slice(0,7),label:monthLabel(dt),incoming:0,outgoing:0};
  });
  const lookup=new Map(buckets.map(b=>[b.key,b]));
  for(const x of records) {
    if(!x.date||x.date>now||fundIsPlanned(x,typeof d==='undefined'?{}:d)) continue;
    const b=lookup.get(x.date.slice(0,7)), amount=Number(x.amount);
    if(!b||!Number.isFinite(amount)||amount<=0)continue;
    if(x.type==='Đóng góp')b.incoming+=amount;
    else if(x.type==='Chi từ quỹ')b.outgoing+=amount;
  }
  return buckets;
}
function fundChart() {
  const buckets=fundMonths(), max=Math.max(1,...buckets.flatMap(b=>[b.incoming,b.outgoing]));
  const hasData=buckets.some(b=>b.incoming||b.outgoing);
  const total=buckets.reduce((a,b)=>({in:a.in+b.incoming,out:a.out+b.outgoing}),{in:0,out:0});
  return '<section class="card dash-chart">'+dashboardHeading('Thu chi 6 tháng')+
    '<div class="chart-totals"><div><span><i class="chart-dot deposit"></i>Đóng góp</span><strong>'+money(total.in)+'</strong></div><div><span><i class="chart-dot spending"></i>Chi tiêu</span><strong>'+money(total.out)+'</strong></div></div>'+
    '<div class="fund-bars" role="img" aria-label="'+esc(buckets.map(b=>b.label+': góp '+money(b.incoming)+', chi '+money(b.outgoing)).join('; '))+'">'+buckets.map(b=>'<div class="fund-bar-month"><div class="bar-pair"><span class="chart-bar deposit" style="--bar:'+b.incoming/max*100+'%" title="'+esc(b.label+' · Góp '+money(b.incoming))+'"></span><span class="chart-bar spending" style="--bar:'+b.outgoing/max*100+'%" title="'+esc(b.label+' · Chi '+money(b.outgoing))+'"></span></div><small>'+b.label+'</small></div>').join('')+'</div>'+
    (!hasData?'<small class="chart-empty">Chưa có giao dịch thực tế trong 6 tháng</small>':'')+'</section>';
}
function healthWeekCounts() {
  const start=add(today(),-6), occurrences=healthOccurrences(start,today());
  return Array.from({length:7},(_,i)=>{
    const date=add(start,i), list=occurrences.filter(x=>x.occDate===date);
    return {date,day:parse(date).getDate(),done:list.filter(x=>d.healthDone[x.id+'_'+date]).length,planned:list.length};
  });
}
function careDashboard() {
  const completed=tasksFor(today()).filter(taskDone).length;
  const total=tasksFor(today()).length;
  const percent=total?completed/total*100:0;
  const week=healthWeekCounts(), max=Math.max(1,...week.map(x=>x.planned));
  return '<section class="card dash-chart wellness-chart">'+dashboardHeading('Chăm sóc & sức khỏe',btn('Lịch tập','go:health','mini'))+
    '<div class="wellness-top"><div class="care-ring" style="--progress:'+percent+'%" role="img" aria-label="'+completed+' trên '+total+' việc chăm sóc đã hoàn thành"><div><strong>'+completed+'/'+total+'</strong><small>Việc hôm nay</small></div></div><div class="week-chart"><div class="week-bars" role="img" aria-label="'+esc(week.map(x=>fmt(x.date)+': '+x.done+'/'+x.planned+' lịch hoàn thành').join('; '))+'">'+week.map(x=>'<div title="'+esc(fmt(x.date)+' · '+x.done+'/'+x.planned)+'"><div class="week-track"><span style="--planned:'+x.planned/max*100+'%"><i style="height:'+(x.planned?x.done/x.planned*100:0)+'%"></i></span></div><small>'+x.day+'</small></div>').join('')+'</div><small class="chart-key"><i class="chart-dot deposit"></i>Hoàn thành <i class="chart-dot planned"></i>Lịch đã đặt</small></div></div>'+
    '<div class="rows compact-task-list">'+tasksHtml()+'</div>'+btn('+ Việc chăm sóc','add:tasks','mini')+'</section>';
}
function dashboardHome() {
  const name=d.profile.nickname||d.profile.name||'em yêu';
  const next=upcoming().filter(e=>!specialCategories.includes(e.category)).slice(0,3);
  return '<section class="hero merry-hero compact-hero"><div class="hero-copy"><h2>Chào '+esc(name)+'!</h2></div></section>'+
    compactCareAlert()+healthFlagCards('gut')+healthFlagCards('period')+'<div class="visual-dashboard">'+compactHealthCard()+specialDays()+fundSummary()+(d.fund.length?fundChart():'')+compactTasks()+
    '<section class="card dash-upcoming">'+dashboardHeading('Lịch sắp tới',btn('+ Thêm','add:events','mini'))+'<div class="rows">'+(next.length?eventHtml(next):'<p class="muted">Chưa có lịch</p>')+'</div></section></div>'+favoritesStrip();
}
