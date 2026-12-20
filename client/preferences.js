/* Device preferences are intentionally local; diary records remain in the private account store. */
const PREF_KEY='grandline-device-preferences-v1';
let devicePrefs={popup:true,native:false,cycle:true,events:true,medication:true,time:'09:00',lead:30};
try{devicePrefs={...devicePrefs,...JSON.parse(localStorage.getItem(PREF_KEY)||'{}')}}catch{}
let noticeSeen={};try{noticeSeen=JSON.parse(localStorage.getItem(PREF_KEY+'-seen')||'{}')}catch{}
function savePrefs(){try{localStorage.setItem(PREF_KEY,JSON.stringify(devicePrefs))}catch{}}
function togglePref(k){if(!['popup','cycle','events','medication'].includes(k))return;devicePrefs[k]=!devicePrefs[k];savePrefs();render();checkNotices()}
function prefSwitch(k,title,desc=''){return '<div class="setting-row"><div><strong>'+esc(title)+'</strong>'+(desc?'<small>'+esc(desc)+'</small>':'')+'</div><button class="setting-switch '+(devicePrefs[k]?'on':'')+'" role="switch" aria-checked="'+!!devicePrefs[k]+'" aria-label="'+esc(title)+'" data-act="togglePref:'+k+'"><span></span></button></div>'}
function notificationSettings(){
 const permission=typeof Notification!=='undefined'?Notification.permission:'unsupported';
 return '<div class="settings-layout"><section class="card">'+dashboardHeading('Thông báo')+prefSwitch('popup','Popup trong ứng dụng','Hiển thị khi có lời nhắc đến hạn.')+prefSwitch('cycle','Chu kỳ & chăm sóc')+prefSwitch('events','Lịch hẹn & ngày đặc biệt')+prefSwitch('medication','Lịch thuốc đã nhập')+
 '<div class="setting-row"><div><strong>Giờ nhắc mặc định</strong><small>Cho lịch không có giờ cụ thể</small></div><input class="setting-time" type="time" id="noticeTime" value="'+esc(devicePrefs.time)+'" aria-label="Giờ nhắc mặc định"></div>'+
 '<div class="setting-row"><div><strong>Nhắc trước lịch hẹn</strong></div><select id="noticeLead" aria-label="Nhắc trước lịch hẹn">'+[0,15,30,60].map(n=>'<option value="'+n+'" '+(devicePrefs.lead===n?'selected':'')+'>'+n+' phút</option>').join('')+'</select></div>'+
 '<div class="setting-row"><div><strong>Thông báo thiết bị</strong><small>'+(devicePrefs.native&&permission==='granted'?'Đã bật':permission==='denied'?'Đã bị chặn trong trình duyệt':'Chưa bật')+'</small></div>'+btn(devicePrefs.native&&permission==='granted'?'Tắt':'Bật','noticePermission','mini')+'</div><div class="setting-row"><div><strong>Kiểm tra thông báo</strong></div>'+btn('Thử ngay','noticeTest','mini')+'</div></section>'+
 '<section class="card">'+dashboardHeading('Lịch trên điện thoại')+'<div class="setting-row"><div><strong>Mốc nhắc chăm sóc</strong><small>Ngày '+careConfig().day+' mỗi tháng · trước '+careConfig().before+' ngày</small></div>'+btn('Sửa','reminderSettings','mini')+'</div>'+
 '<div class="setting-row"><div><strong>Thêm lịch & báo thức</strong><small>Nhập vào Lịch iPhone hoặc ứng dụng lịch tương thích.</small></div>'+btn('Thêm lịch','phoneCalendar','secondary')+'</div><p class="note">Popup và thông báo trang web hoạt động khi trang đang mở. Để nhận nhắc khi đóng app, nhập lịch vào điện thoại và bật thông báo Lịch.</p></section>'+
 '<section class="card">'+dashboardHeading('Riêng tư')+(!cloudState.enabled?'<div class="setting-row"><div><strong>Lưu nhật ký trên tài khoản</strong><small>Để dùng trên nhiều thiết bị</small></div>'+btn('Bật','cloudEnable','mini')+'</div>':'')+
 (cloudConflict?'<div class="setting-row"><div><strong>Cần chọn bản nhật ký</strong><small>Bản hiện tại vẫn được giữ.</small></div>'+btn('Xem bản đã lưu','cloudPull','mini')+'</div>':'')+
 '<details class="privacy-details"><summary>Sao lưu nhật ký</summary><div class="actions">'+btn('Tải bản sao','export','mini')+btn('Khôi phục','import','mini')+(localStorage.getItem('grandline-before-d1-pull')?btn('Bản dự phòng','cloudBackup','mini'):'')+'</div></details></section></div>';
}
function bindNotificationSettings(){const t=$('#noticeTime'),l=$('#noticeLead');if(t)t.onchange=()=>{if(/^\d{2}:\d{2}$/.test(t.value)){devicePrefs.time=t.value;savePrefs()}};if(l)l.onchange=()=>{devicePrefs.lead=Number(l.value);savePrefs()}}
function noticeDue(now=today(),clock=new Date().toTimeString().slice(0,5)){
 const out=[],at=(time,lead=0)=>{const [h,m]=time.split(':').map(Number),[a,b]=clock.split(':').map(Number);return a*60+b>=h*60+m-lead};
 if(devicePrefs.cycle&&careToday(now).active&&at(devicePrefs.time)){const c=careToday(now);out.push({id:'cycle-'+now,title:'Chăm sóc chu kỳ',text:c.next?careActions[c.next][1]:'Hỏi thăm em hôm nay',act:'go:cycle'});}
 if(devicePrefs.events)for(const e of allEvents().filter(e=>e.date===now&&!e.medicationId))if(at(e.time||devicePrefs.time,devicePrefs.lead))out.push({id:'event-'+e.id+'-'+now,title:e.title,text:e.time||'Hôm nay',act:'go:calendar'});
 if(devicePrefs.medication)for(const e of medicationCalendarEvents().filter(e=>e.date===now&&!d.medicationLogs.some(l=>l.medicationId===e.medicationId&&l.date===now)))if(at(e.time||devicePrefs.time))out.push({id:'med-'+e.id,title:'Lịch thuốc đã nhập',text:e.time||'Hôm nay',act:'medLog:'+e.medicationId});
 for(const x of healthFlags())out.push({id:'flag-'+x.kind+'-'+x.id,title:'Cảnh báo sức khỏe',text:'Có ghi nhận cần xem.',act:x.kind==='gut'?'openGut':'go:cycle'});
 return out;
}
async function nativeNotice(){
 if(!devicePrefs.native||typeof Notification==='undefined'||Notification.permission!=='granted')return;
 try{const reg=await navigator.serviceWorker?.getRegistration();if(reg?.active)await reg.showNotification('Our Grand Line',{body:'Bạn có lời nhắc mới.',tag:'grandline-reminder',icon:'/merry-icon.webp'});else new Notification('Our Grand Line',{body:'Bạn có lời nhắc mới.'})}catch{}
}
function noticePopup(items){const el=$('#noticePopup');if(!el||!items.length)return;el.innerHTML='<div class="notice-icon">'+char(3)+'</div><div class="flex1"><strong>'+esc(items[0].title)+'</strong><small>'+esc(items[0].text)+(items.length>1?' · +'+(items.length-1)+' lời nhắc':'')+'</small><div class="actions">'+btn('Xem','noticeOpen:'+encodeURIComponent(items[0].act),'mini')+btn('Để sau','noticeClose','mini')+'</div></div><button class="tiny-btn" data-act="noticeClose" aria-label="Đóng">×</button>';el.hidden=false}
function checkNotices(){if(storageReadFailed||(!devicePrefs.popup&&!devicePrefs.native))return;const due=noticeDue().filter(x=>!noticeSeen[x.id]);if(!due.length)return;if(devicePrefs.popup){if(document.hidden||$('#modal').open)return;noticePopup(due)}if(devicePrefs.native)nativeNotice();for(const x of due)noticeSeen[x.id]=today();for(const [k,v] of Object.entries(noticeSeen))if(v<add(today(),-35))delete noticeSeen[k];try{localStorage.setItem(PREF_KEY+'-seen',JSON.stringify(noticeSeen))}catch{}}
async function noticePermission(){if(devicePrefs.native){devicePrefs.native=false;savePrefs();render();return}if(typeof Notification==='undefined'){toast('Trình duyệt chưa hỗ trợ. Hãy thêm lịch vào điện thoại.');return}try{const result=await Notification.requestPermission();devicePrefs.native=result==='granted';savePrefs();if(devicePrefs.native&&navigator.serviceWorker)await navigator.serviceWorker.register('/notice-sw.js');render();toast(devicePrefs.native?'Đã bật thông báo':'Chưa cấp quyền thông báo')}catch{toast('Không bật được thông báo thiết bị. Dùng Lịch điện thoại.');render()}}
function noticeTest(){noticePopup([{title:'Thông báo thử',text:'Lời nhắc đã hoạt động.',act:'go:settings'}]);nativeNotice()}
function closeNotice(){const el=$('#noticePopup');if(el)el.hidden=true}
function openNotice(act){closeNotice();const action=decodeURIComponent(act);if(action.startsWith('go:'))go(action.split(':')[1]);else if(action==='openGut'){healthTab='gut';go('health')}else if(action.startsWith('medLog:'))medicationLog(action.split(':')[1])}
function phoneCalendar(){
 const stamp=new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z',lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Our Grand Line//VI','CALSCALE:GREGORIAN'],safe=s=>String(s||'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/[,;]/g,m=>'\\'+m);
 const addEvent=(id,date,time,title,alarms,repeat='')=>{lines.push('BEGIN:VEVENT','UID:'+safe(id)+'@ourgrandline','DTSTAMP:'+stamp,'DTSTART:'+date.replaceAll('-','')+'T'+time.replace(':','')+'00','SUMMARY:'+safe(title));if(repeat)lines.push(repeat);for(const trigger of alarms)lines.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+safe(title),'TRIGGER:'+trigger,'END:VALARM');lines.push('END:VEVENT')};
 if(devicePrefs.cycle){const w=careWindow(),dates=new Set();for(let date=w.from;date<=w.to;date=add(date,1))if(date>=today())dates.add(date);const c=careConfig(),next=monthlyAnchor(c.day,today(),1);for(let i=-c.before;i<=c.after;i++)dates.add(add(next,i));for(const date of [...dates].sort())addEvent('care-'+date,date,devicePrefs.time,'Lời nhắc chăm sóc',['PT0M'])}
 for(const e of allEvents().filter(e=>e.date>=today()&&e.date<=add(today(),365)&&((e.medicationId&&devicePrefs.medication)||(!e.medicationId&&devicePrefs.events))))addEvent(e.id,e.date,e.time||devicePrefs.time,e.medicationId?'Lịch thuốc đã nhập':e.title,[e.medicationId?'PT0M':devicePrefs.lead?'-PT'+devicePrefs.lead+'M':'PT0M']);
 lines.push('END:VCALENDAR');download('our-grand-line-lich-nhac.ics',lines.join('\r\n'),'text/calendar;charset=utf-8');
}
