/* Group navigation; routes remain stable for existing links and records. */
const navGroups=[
 {label:'Tổng quan',icon:0,tabs:[['home','Tổng quan']]},
 {label:'Sức khỏe',icon:3,tabs:[['health','Theo dõi'],['cycle','Chu kỳ'],['nutrition','Ăn uống'],['care','Chăm sóc']]},
 {label:'Hai đứa',icon:1,tabs:[['calendar','Lịch & kỷ niệm'],['journal','Nhật ký'],['profile','Hồ sơ'],['favorites','Sở thích']]},
 {label:'Kế hoạch & quỹ',icon:8,tabs:[['wishlist','Mục tiêu'],['fund','Heo đất']]},
 {label:'Cài đặt',icon:9,tabs:[['settings','Dữ liệu']]}
];
function currentGroup(){return navGroups.find(g=>g.tabs.some(([p])=>p===page))||navGroups[0]}
function groupTabs(){const g=currentGroup();return g.tabs.length>1?'<nav class="group-tabs" aria-label="Mục trong '+esc(g.label)+'">'+g.tabs.map(([p,label])=>'<button data-go="'+p+'" class="'+(p===page?'active':'')+'" '+(p===page?'aria-current="page"':'')+'>'+esc(label)+'</button>').join('')+'</nav>':''}
const commonSymptoms=['Sốt / ớn lạnh','Ho','Sổ mũi / nghẹt mũi','Đau họng','Đau đầu','Đau cơ / khớp','Đau bụng','Buồn nôn','Mệt mỏi','Chóng mặt','Khác'];
function generalCheckin(caseId='',id){
 const old=id?d.healthLogs.find(x=>x.id===id):{};if(!old)return;
 const f=(k,l,t='text',v='',req=false,opt=[])=>field(k,l,t,old[k]??v,req,opt);
 const existing=old.symptomTags||[];
 modal('Ghi nhận sức khỏe','<p class="note">Ghi triệu chứng thực tế khi Khuê Nhã đồng ý; không phải chẩn đoán.</p>'+
 relSelect('caseId','Hồ sơ liên quan',d.healthCases,old.caseId||caseId,true)+
 '<div class="well-form-pair">'+f('date','Ngày','date',today(),true)+f('time','Giờ','time',new Date().toTimeString().slice(0,5))+'</div>'+
 symptomChecks('symptomTags',commonSymptoms,existing)+
 '<div class="well-form-pair">'+f('pain','Mức đau tự chấm (0–10)','select','Chưa ghi',false,painOptions)+'<label>Nhiệt độ đo được (°C, tùy chọn)<input type="number" name="temperature" step="0.1" min="25" max="50" value="'+esc(old.temperature??'')+'"></label></div>'+
 f('symptoms','Mô tả thêm / vị trí đau','textarea')+
 '<details class="well-detail-fields"><summary>Thuốc, thời gian và ghi chú</summary><div>'+f('duration','Kéo dài bao lâu?')+
 relSelect('medicationId','Thuốc theo đơn liên quan',d.medications.filter(m=>m.caseId===(old.caseId||caseId)),old.medicationId||'',true)+
 f('support','Hỗ trợ cần thiết','textarea')+f('note','Ghi chú','textarea')+'</div></details>',(x,form)=>{
 if(!validDate(x.date)||x.date>today()){toast('Chọn ngày thực tế');return false}
 if(x.temperature!==''&&(!Number.isFinite(Number(x.temperature))||Number(x.temperature)<25||Number(x.temperature)>50)){toast('Kiểm tra lại nhiệt độ đã đo');return false}
 x.symptomTags=[...form.querySelectorAll('[name=symptomTags]:checked')].map(el=>el.value);
 if(!x.symptomTags.length&&!x.symptoms.trim()&&x.pain==='Chưa ghi'&&!x.temperature&&!x.note.trim()&&!x.support.trim()){toast('Ghi ít nhất một triệu chứng hoặc cảm nhận');return false}
 const row={...old,...x,id:id||uid(),recordType:'symptom'},next=id?d.healthLogs.map(r=>r.id===id?row:r):[...d.healthLogs,row];
 if(!validateRelated({...d,healthLogs:next}))return false;
 d.healthLogs=next;return 'Đã lưu ghi nhận';
 });
 const form=$('#modalForm'),c=form.elements.caseId,m=form.elements.medicationId;
 c.onchange=()=>{m.innerHTML='<option value="">Chưa liên kết</option>'+d.medications.filter(x=>x.caseId===c.value).map(x=>'<option value="'+esc(x.id)+'">'+esc(x.title)+'</option>').join('')};
}
function allHealthRecords(){
 return healthLogsSorted([ ...d.healthLogs.map(x=>({...x,source:'healthLogs'})),...d.gutLogs.map(x=>({...x,source:'gutLogs'})),...d.periodLogs.map(x=>({...x,source:'periodLogs'})) ]);
}
function reportedSymptoms(x){return [...(x.symptomTags||[]),...(Array.isArray(x.symptoms)?x.symptoms:[x.symptoms])].filter(Boolean)}
function reportTitle(x){return x.caseId?caseTitle(x.caseId):x.source==='gutLogs'?'Tiêu hóa':x.source==='periodLogs'?'Chu kỳ':x.recordType==='symptom'?'Triệu chứng':'Sinh hoạt'}
function reportEdit(x){return x.source==='gutLogs'?'symptomEdit:gut:'+x.id:x.source==='periodLogs'?'symptomEdit:period:'+x.id:x.recordType==='symptom'?'generalEdit:'+x.id:'healthEdit:log:'+x.id}
let reportFilter='all';
function healthRecordRow(x){
 const symptoms=reportedSymptoms(x);
 const details=[x.pain!==undefined&&x.pain!==''&&x.pain!=='Chưa ghi'?'Đau '+x.pain+'/10':'',x.temperature?x.temperature+'°C':'',x.sleep!==undefined&&x.sleep!==''?'Ngủ '+x.sleep+'h':'',x.activity!==undefined&&x.activity!==''?'Vận động '+x.activity+' phút':'',x.water!==undefined&&x.water!==''?'Nước '+x.water+' ml':'',x.energy&&x.energy!=='Chưa ghi'?x.energy:'',x.medicationId?medTitle(x.medicationId):''].filter(Boolean);
 return '<article class="health-report"><div class="health-report-top"><div class="flex1"><strong>'+esc(reportTitle(x))+'</strong><small>'+fmt(x.date)+(x.time?' · '+esc(x.time):'')+'</small></div>'+btn('Sửa',reportEdit(x),'mini')+delBtn(x.source,x.id)+'</div>'+
 (symptoms.length?'<div class="well-tags">'+symptoms.map(v=>'<span>'+esc(v)+'</span>').join('')+'</div>':'')+
 (details.length?'<p>'+esc(details.join(' · '))+'</p>':'')+
 ([x.duration,x.support,x.note].filter(Boolean).length?'<p class="muted">'+esc([x.duration,x.support,x.note].filter(Boolean).join(' · '))+'</p>':'')+'</article>';
}
function healthOverview(){
 const records=allHealthRecords(),todayRecords=records.filter(x=>x.date===today()),next=upcoming().filter(x=>x.medicationId||x.category==='Sức khỏe'||x.id.startsWith('health-')).slice(0,4);
 return '<div class="health-overview-grid"><section class="card">'+dashboardHeading('Ghi nhận hôm nay',btn('+ Triệu chứng','generalCheckin'))+'<div class="health-number">'+todayRecords.length+'</div><div class="actions">'+btn('Sinh hoạt','healthEdit:log','mini')+btn('Chu kỳ','go:cycle','mini')+btn('Tiêu hóa','openGut','mini')+'</div>'+(todayRecords.length?todayRecords.slice(0,3).map(healthRecordRow).join(''):'<p class="muted">Chưa có ghi nhận.</p>')+'</section>'+
 '<section class="card">'+dashboardHeading('Hồ sơ & thuốc',btn('Quản lý','healthTab:cases','mini'))+'<div class="health-metrics"><div><strong>'+d.healthCases.length+'</strong><small>Hồ sơ</small></div><div><strong>'+d.medications.length+'</strong><small>Thuốc theo đơn</small></div></div>'+(d.profile.allergies?'<p class="note">Dị ứng / lưu ý: '+esc(d.profile.allergies)+'</p>':'')+'</section>'+
 '<section class="card">'+dashboardHeading('Lịch sức khỏe',btn('Xem lịch','healthTab:plans','mini'))+(next.length?eventHtml(next):'<p class="muted">Chưa có lịch sắp tới.</p>')+'</section>'+
 '<section class="card">'+dashboardHeading('Gần đây',btn('Nhật ký','healthTab:logs','mini'))+(records.length?records.slice(0,3).map(healthRecordRow).join(''):'<p class="muted">Chưa có dữ liệu.</p>')+'</section></div>';
}
function health(){
 const tabs=[['overview','Tổng quan'],['cases','Hồ sơ & thuốc'],['logs','Nhật ký'],['plans','Lịch & Gym']];
 const active=healthTab==='gut'?'cases':healthTab==='manage'?'plans':healthTab;
 const nav='<div class="health-tabs tab-list" aria-label="Theo dõi sức khỏe">'+tabs.map(([k,label])=>btn(label,'healthTab:'+k,active===k?'active':'')).join('')+'</div>';
 if(healthTab==='gut')return nav+'<div class="actions">'+btn('‹ Hồ sơ','healthTab:cases','mini')+'</div>'+gutView();
 if(healthTab==='cases')return nav+linkedHealthPanel()+'<section class="card section-gap">'+dashboardHeading('Theo dõi chuyên mục',btn('Tiêu hóa','openGut','mini'))+'<p class="muted">Nhật ký tiêu hóa và lịch khám đã có.</p></section>';
 if(healthTab==='logs'){
 const records=allHealthRecords().filter(x=>reportFilter==='all'||x.source===reportFilter);
 return nav+'<section class="card">'+dashboardHeading('Nhật ký sức khỏe',btn('+ Triệu chứng','generalCheckin'))+'<div class="actions">'+btn('Ghi sinh hoạt','healthEdit:log','mini')+btn('Tải tóm tắt','healthSummary','mini')+'</div><div class="tab-list report-filters">'+[['all','Tất cả'],['healthLogs','Sức khỏe'],['gutLogs','Tiêu hóa'],['periodLogs','Chu kỳ']].map(([k,l])=>btn(l,'reportFilter:'+k,reportFilter===k?'active':'')).join('')+'</div>'+(records.length?records.map(healthRecordRow).join(''):'<p class="muted">Chưa có bản ghi.</p>')+'</section>';
 }
 if(healthTab==='plans'||healthTab==='manage')return nav+healthSchedule();
 return nav+healthFlagCards('gut')+healthFlagCards('period')+healthOverview();
}
function compactHealthCard(){
 const records=allHealthRecords(),last=records[0],count=records.filter(x=>x.date===today()).length,flags=healthFlags();
 return '<section class="card health-quick '+(flags.length?'attention-card':'')+'">'+dashboardHeading('Sức khỏe',btn('Chi tiết','go:health','mini'))+
 '<div class="health-card-status"><span class="health-status-dot '+(flags.length?'urgent':'')+'"></span><strong>'+ (flags.length?'Có cảnh báo cần xem':count?count+' ghi nhận hôm nay':'Chưa ghi nhận hôm nay')+'</strong></div>'+
 (last?'<small class="muted">'+esc(reportTitle(last))+' · '+fmt(last.date)+(reportedSymptoms(last).length?' · '+esc(reportedSymptoms(last).slice(0,2).join(', ')):'')+'</small>':'')+
 '<div class="actions">'+btn('+ Ghi nhận','generalCheckin')+'</div></section>';
}
function compactTasks(){
 const done=d.tasks.filter(t=>t.daily?t.done===today():t.done).length,total=d.tasks.length;
 return '<section class="card dashboard-tasks">'+dashboardHeading('Chăm sóc hôm nay',btn('Xem tất cả','go:care','mini'))+'<div class="task-progress"><strong>'+done+'/'+total+'</strong><div><span style="width:'+(total?done/total*100:0)+'%"></span></div></div>'+
 (total?d.tasks.slice(0,3).map(t=>'<label class="task"><input type="checkbox" data-task="'+esc(t.id)+'" '+((t.daily?t.done===today():!!t.done)?'checked':'')+'><span>'+esc(t.text)+'</span></label>').join(''):'<p class="task-empty">Chưa có việc chăm sóc hôm nay.</p>'+btn('+ Thêm việc','add:tasks','mini'))+'</section>';
}
