/* Cards use the separate authenticated API. No draft or future card is cached locally. */
let eventPopupEnabled=true;
let letterAccount=null,letterInbox=[],letterManaged=[],letterViewMode='',letterActive=null,letterDraft=null,letterBusy=false,letterPolling=false,letterDismissed=new Set();
const canOpenLetters=()=>letterAccount?.canManageLetters===true;
const letterRepeatNames={once:'Một lần',weekly:'Hằng tuần',monthly:'Hằng tháng',yearly:'Hằng năm'};
const letterOccasionNames={custom:'Tự viết',welcome:'Chào mừng',week:'Đầu tuần',month:'Đầu tháng',birthday:'Sinh nhật',holiday:'Ngày lễ tự chọn',newyear:'Tết dương lịch (1/1)',valentine:'Valentine (14/2)',women:'Quốc tế Phụ nữ (8/3)',oct20:'Phụ nữ Việt Nam (20/10)',christmas:'Giáng sinh (25/12)',care:'Ngày chăm sóc',special:'Ngày đặc biệt'};
const letterThemeNames={rose:'Hoa hồng',ocean:'Hải trình',gold:'Hoàng hôn'};
const letterDialog=()=>document.getElementById('letterDialog');
const letterContent=()=>document.getElementById('letterContent');
const letterLocal=ms=>new Date(ms+7*3600000).toISOString().slice(0,16);
const letterDateLabel=ms=>new Date(ms).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short',timeStyle:'short'});
const letterKey=l=>l.id+':'+l.occurrence;
function lettersAccountChanged(identity){
 if(letterAccount?.email!==identity?.email){resetEntryGreeting(identity);eventPopupEnabled=true;letterInbox=[];letterManaged=[];letterDraft=null;letterDismissed.clear();letterActive=null;if(letterDialog()?.open)letterDialog().close()}
 const wasOwner=canOpenLetters();letterAccount=identity;
 if((wasOwner!==canOpenLetters()||identity)&&typeof page!=='undefined'&&page==='settings')refreshVoyageAccountActions();
 updateLetterBadge();
 if(identity&&!canOpenLetters()){pollLetters();refreshGreetingPush();}
}
async function letterReq(endpoint,input){
 const res=await fetch('/api/letters/'+endpoint,{credentials:'same-origin',cache:'no-store',...(input?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)}:{})});
 if(res.status===401){location.replace('/login.html');throw Error('Phiên đăng nhập đã hết hạn.')}
 const payload=await res.json().catch(()=>({}));if(!res.ok)throw Error(payload.error||'Chưa kết nối được hộp thư.');return payload;
}
function updateLetterBadge(){
 const b=document.getElementById('letterInboxBtn'),badge=document.getElementById('letterBadge');if(!b||!badge)return;
 const unread=letterInbox.filter(l=>!l.read).length;b.hidden=canOpenLetters()||!letterInbox.length;
 badge.hidden=!unread;badge.textContent=unread>99?'99+':String(unread);
 b.setAttribute('aria-label','Hộp thư của em'+(unread?' · '+unread+' thiệp mới':''));
}
function letterModal(html,mode){
 letterViewMode=mode;letterContent().innerHTML=html;
 letterDialog().classList.toggle('letter-reader',['recipient','preview','view','entry','entry-preview','event-cover'].includes(mode));
 letterContent().scrollTop=0;
 letterContent().querySelector('.letter-scroll')?.scrollTo(0,0);
 if(!letterDialog().open)letterDialog().showModal();
}
function letterHeader(title,sub=''){
 return '<header class="letter-header"><div><h2 id="letterDialogTitle">'+esc(title)+'</h2>'+(sub?'<p>'+esc(sub)+'</p>':'')+'</div><button type="button" class="letter-close" aria-label="Đóng" data-letter-action="close">×</button></header>';
}
function letterButton(text,action,cls='letter-primary',id=''){
 return '<button type="button" class="'+cls+'" data-letter-action="'+action+'"'+(id?' data-letter-id="'+esc(id)+'"':'')+'>'+esc(text)+'</button>';
}
function letterCardMarkup(l,preview=false){
 const theme=Object.hasOwn(letterThemeNames,l.theme)?l.theme:'rose';
 const motion=!(matchMedia('(prefers-reduced-motion: reduce)').matches||voyagePrefs.motion===false);
 return '<article class="romantic-letter letter-theme-'+theme+'"><div class="letter-reader-top"><span>💌 '+(preview?'Xem trước':'Thiệp dành cho em')+'</span><button type="button" class="letter-close" aria-label="Đóng thiệp" data-letter-action="close" autofocus>×</button></div><div class="letter-scroll"><div class="letter-art"><img src="'+(motion?'letter-love.gif':'letter-still.png')+'" alt="" width="240" height="142"><span class="letter-heart heart-one" aria-hidden="true">♡</span><span class="letter-heart heart-two" aria-hidden="true">♡</span></div><div class="letter-paper"><p class="letter-to">Gửi Khuê Nhã</p><h2'+' id="letterDialogTitle"'+'>'+esc(l.title)+'</h2><div class="letter-message">'+esc(l.message)+'</div><div class="letter-signature"><span>Thương em,</span><strong>Quang Minh</strong></div><div class="letter-seal" aria-hidden="true">♥</div></div></div><div class="letter-card-footer">'+(preview?letterButton('Quay lại soạn thiệp','back-compose','letter-secondary'):letterButton(l.read?'Đóng thiệp':'Đã đọc · đóng thiệp',l.read?'close':'read')+(l.read?'':letterButton('Để sau','later','letter-secondary')))+'<small>'+ (preview?'Bản xem trước · chưa gửi':l.read?'Thiệp đã đọc':'Xác nhận Đã đọc để lưu trạng thái cho người gửi.')+'</small></div></article>';
}
function eventCoverMarkup(l){
 return '<article class="romantic-letter event-envelope"><div class="letter-reader-top"><span>💌 Thiệp sự kiện</span><button type="button" class="letter-close" aria-label="Đóng" data-letter-action="close" autofocus>×</button></div><div class="letter-scroll"><div class="event-cover-art"><img src="'+(voyagePrefs.motion===false||matchMedia('(prefers-reduced-motion: reduce)').matches?'letter-still.png':'letter-love.gif')+'" alt=""></div><div class="greeting-copy"><p class="letter-to">Gửi Khuê Nhã</p><h2 id="letterDialogTitle">Em có một món quà từ anh!</h2><p class="greeting-message">'+esc(l.title)+'</p><p class="greeting-signature">Quang Minh</p></div></div><div class="letter-card-footer">'+letterButton('Mở thiệp của anh','reveal-event')+letterButton('Để sau','later','letter-secondary')+'</div></article>';
}
function showRecipientLetter(l){letterActive=l;letterDismissed.add(letterKey(l));letterModal(l.read?letterCardMarkup(l):eventCoverMarkup(l),l.read?'recipient':'event-cover')}

function maybeShowLetter(){
 if(!letterAccount||canOpenLetters()||letterBusy||document.visibilityState==='hidden'||document.querySelector('dialog[open]')||document.getElementById('voyage-loader')?.hidden===false)return;
 if(advanceEntryGreeting())return;
 if(!eventPopupEnabled)return;
 const l=letterInbox.find(l=>!l.read&&!letterDismissed.has(letterKey(l)));if(l)showRecipientLetter(l);
}
let letterLastPoll=0;
async function pollLetters(manual=false){
 if(!letterAccount||canOpenLetters()||letterPolling||(!manual&&(document.visibilityState==='hidden'||Date.now()-letterLastPoll<30000)))return;
 const email=letterAccount.email;letterPolling=true;letterLastPoll=Date.now();
 try{const result=await letterReq('inbox');if(letterAccount?.email!==email)return;letterInbox=result.letters||[];eventPopupEnabled=result.eventPopup!==false;updateLetterBadge();if(!manual)maybeShowLetter()}
 catch(e){if(manual)toast(e.message);else maybeShowLetter()}
 finally{letterPolling=false}
}
function showLetterInbox(){
 if(!letterAccount||canOpenLetters())return;
 letterActive=null;letterModal(letterHeader('Hộp thư của em','Những lời nhắn từ Quang Minh')+'<div class="letter-list">'+(letterInbox.length?letterInbox.slice().reverse().map(l=>'<button class="letter-list-item recipient-list" type="button" data-letter-action="open" data-letter-id="'+esc(l.id)+'"><span class="letter-list-icon">💌</span><span><strong>'+esc(l.title)+'</strong><small>'+letterDateLabel(l.occurrence)+'</small></span><span class="letter-status '+(l.read?'read':'new')+'">'+(l.read?'Đã đọc':'Mới')+'</span></button>').join(''):'<p class="letter-empty">Chưa có thiệp nào.</p>')+'</div>','inbox');
}
async function showLetterManager(){
 if(!canOpenLetters())return;
 letterModal(letterHeader('Thiệp sự kiện','Chỉ Quang Minh có quyền soạn và hẹn gửi.')+'<p class="letter-empty">Đang tải…</p>','manage');
 try{const result=await letterReq('manage');if(!canOpenLetters()||letterViewMode!=='manage'||!letterDialog().open)return;letterManaged=result.letters||[];renderLetterManager()}
 catch(e){if(letterDialog().open&&letterViewMode==='manage')letterContent().innerHTML=letterHeader('Thiệp bí mật')+'<p class="letter-error">'+esc(e.message)+'</p>'+letterButton('Thử lại','manage')}
}
function renderLetterManager(){
 const pending=letterManaged.filter(l=>l.occurrence===null).length,unread=letterManaged.filter(l=>l.occurrence!==null&&!l.read).length;
 letterModal(letterHeader('Thiệp sự kiện','Hẹn gửi những bất ngờ dành riêng cho em.')+'<div class="letter-admin-bar"><div><strong>'+pending+'</strong><small>Đang hẹn</small></div><div><strong>'+unread+'</strong><small>Đến giờ · chưa đọc</small></div>'+letterButton('+ Soạn thiệp','new')+'</div><div class="letter-list">'+(letterManaged.length?letterManaged.map(l=>'<article class="letter-admin-item"><div class="letter-list-icon">💌</div><div class="letter-admin-summary"><strong>'+esc(l.title)+'</strong><small>'+letterDateLabel(l.dueAt)+(l.repeat!=='once'?' · '+letterRepeatNames[l.repeat]:'')+' · '+letterOccasionNames[l.occasion||'custom']+'</small>'+(l.nextAt&&l.occurrence!==null?'<small>Tiếp theo: '+letterDateLabel(l.nextAt)+'</small>':'')+'<span class="letter-status '+(l.occurrence===null?'pending':l.read?'read':'new')+'">'+(l.occurrence===null?'Đang hẹn':l.read?'Đã đọc':'Đến giờ · chưa đọc')+'</span></div><div class="letter-admin-actions">'+letterButton(l.editable?'Sửa':'Xem','edit','letter-secondary',l.id)+letterButton('Xóa','delete','letter-danger',l.id)+'</div></article>').join(''):'<p class="letter-empty">Chưa có thiệp. Soạn tấm thiệp đầu tiên cho em nhé.</p>')+'</div><p class="letter-hint">Thiệp hiện sau lời chúc đăng nhập nếu Popup 2 đang bật. Thông báo điện thoại tùy cài đặt và quyền của Nhã.</p>','manage');
}
function defaultLetter(){return {id:'',title:'',message:'',theme:'rose',repeat:'once',occasion:'custom',schedule:letterLocal(Date.now()+5*60000)}}
function captureLetterForm(){const f=document.getElementById('letterForm');if(!f)return;letterDraft={...letterDraft,...Object.fromEntries(new FormData(f))}}
function composeLetter(l=null){
 if(!canOpenLetters())return;
 if(l)letterDraft={...l,schedule:letterLocal(l.dueAt)};else if(!letterDraft)letterDraft=defaultLetter();
 const x=letterDraft;
 letterModal(letterHeader(x.id?'Chỉnh thiệp':'Soạn thiệp cho em','Hẹn giờ Việt Nam (UTC+7).')+'<form id="letterForm" class="letter-form"><div class="letter-preset"><label>Dịp gửi<select name="occasion">'+Object.entries(letterOccasionNames).map(([k,v])=>'<option value="'+k+'" '+(k===(x.occasion||'custom')?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+letterButton('Dùng lời chúc mẫu','preset','letter-secondary')+'</div><label>Tiêu đề<input name="title" maxlength="100" required placeholder="Gửi em một chút thương…" value="'+esc(x.title)+'"></label><label>Lời nhắn<textarea name="message" maxlength="2000" rows="5" required placeholder="Viết điều anh muốn em đọc…">'+esc(x.message)+'</textarea></label><div class="letter-form-row"><label>Mẫu thiệp<select name="theme">'+Object.entries(letterThemeNames).map(([k,v])=>'<option value="'+k+'" '+(k===x.theme?'selected':'')+'>'+v+'</option>').join('')+'</select></label><label>Lặp lại<select name="repeat">'+Object.entries(letterRepeatNames).map(([k,v])=>'<option value="'+k+'" '+(x.repeat===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label></div><label>Ngày và giờ mở thiệp<input type="datetime-local" name="schedule" required value="'+esc(x.schedule)+'"></label><p class="letter-hint">Lịch theo giờ Việt Nam. Tháng ngắn dùng ngày cuối tháng; lễ âm lịch cần chọn ngày cụ thể. Thiệp chào mừng chỉ gửi một lần.</p><div class="letter-compose-actions">'+letterButton('Xem trước','preview','letter-secondary')+'<button class="letter-primary" type="submit">Lưu lịch gửi</button>'+letterButton('Gửi ngay','send-now','letter-secondary')+'</div>'+letterButton('Quay lại danh sách','manage','letter-secondary')+'<p id="letterFormError" class="letter-error" role="alert"></p></form>','compose');
}
async function saveLetter(sendNow=false){
 const f=document.getElementById('letterForm');if(!canOpenLetters()||!f||!f.reportValidity()||letterBusy)return;
 captureLetterForm();if(sendNow&&!confirm(letterDraft.repeat==='once'?'Gửi thiệp cho Nhã ngay bây giờ?':'Gửi ngay và dùng hôm nay làm mốc lặp thay cho lịch đã chọn?'))return;
 if(!sendNow&&Date.parse(letterDraft.schedule+':00+07:00')<=Date.now()&&!confirm('Giờ này đã đến. Thiệp sẽ xuất hiện ngay khi em mở app. Tiếp tục?'))return;
 letterBusy=true;const controls=f.querySelectorAll('button');controls.forEach(b=>b.disabled=true);
 try{await letterReq('manage',{...letterDraft,action:letterDraft.id?'update':'create',sendNow});letterDraft=null;toast(sendNow?'Đã gửi thiệp':'Đã lưu lịch gửi');if(letterDialog().open)showLetterManager()}
 catch(e){const box=document.getElementById('letterFormError');if(box)box.textContent=e.message;else toast(e.message)}
 finally{letterBusy=false;controls.forEach(b=>b.disabled=false)}
}
async function readActiveLetter(){
 if(!letterActive||letterBusy||canOpenLetters())return;const l=letterActive;letterBusy=true;
 try{await letterReq('inbox',{action:'read',id:l.id,occurrence:l.occurrence});letterInbox=letterInbox.map(x=>letterKey(x)===letterKey(l)?{...x,read:true}:x);updateLetterBadge();if(letterActive&&letterKey(letterActive)===letterKey(l)&&letterDialog().open)letterDialog().close()}
 catch(e){toast(e.message)}finally{letterBusy=false;setTimeout(maybeShowLetter,350)}
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-letter-action]');if(!b)return;
 const action=b.dataset.letterAction,id=b.dataset.letterId;
 if(action==='close'||action==='later'){letterDialog().close();return}
 if(action==='reveal-event'){if(letterActive&&!canOpenLetters())letterModal(letterCardMarkup(letterActive),'recipient');return}
 if(action.startsWith('greeting-')){greetingAdminAction(action,id);return}
 if(action==='push-toggle'){toggleGreetingPush();return}
 if(action==='read'){readActiveLetter();return}
 if(action==='open'){const l=letterInbox.find(x=>x.id===id);if(l&&!canOpenLetters())showRecipientLetter(l);return}
 if(!canOpenLetters()||letterBusy)return;
 if(action==='preset'){applyLetterPreset();return}
 if(action==='manage'){letterDraft=null;showLetterManager()}
 if(action==='new'){letterDraft=defaultLetter();composeLetter()}
 if(action==='edit'){const l=letterManaged.find(x=>x.id===id);if(l){if(l.editable)composeLetter(l);else{letterDraft=null;letterModal(letterCardMarkup({...l,read:true},true).replace('back-compose','manage').replace('Quay lại soạn thiệp','Quay lại danh sách'),'view')}}}
 if(action==='delete'&&confirm('Xóa thiệp này khỏi hộp thư và lịch gửi?')){try{await letterReq('manage',{action:'delete',id});showLetterManager()}catch(err){toast(err.message)}}
 if(action==='preview'&&document.getElementById('letterForm')?.reportValidity()){captureLetterForm();letterModal(letterCardMarkup(letterDraft,true),'preview')}
 if(action==='back-compose')composeLetter();
 if(action==='send-now')saveLetter(true);
});
document.addEventListener('submit',e=>{if(e.target.id==='letterForm'){e.preventDefault();saveLetter()}});
document.addEventListener('DOMContentLoaded',()=>{
 document.getElementById('letterInboxBtn')?.addEventListener('click',async()=>{await pollLetters(true);showLetterInbox()});
 letterDialog()?.addEventListener('close',()=>{if(!letterDialog().open){letterViewMode='';letterActive=null;setTimeout(maybeShowLetter,350)}});
 document.getElementById('modal')?.addEventListener('close',()=>setTimeout(maybeShowLetter,350));
 setInterval(()=>{pollLetters();maybeShowLetter()},120000);
 setTimeout(maybeShowLetter,3500);
});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')pollLetters()});

// Presets are editable drafts; nothing is sent until the owner confirms.
function applyLetterPreset(){
 captureLetterForm();const x=letterDraft,k=x.occasion,clock=new Date(Date.now()+7*3600000);
 const at=new Date(clock);at.setUTCHours(8,0,0,0);
 const samples={
  welcome:['Chào mừng em lên thuyền','Hello Khuê Nhã! Chào mừng em đến với Our Grand Line, nơi lưu giữ những điều nhỏ bé của hai đứa. Anh mong mỗi lần em ghé đây đều có thêm một lý do để mỉm cười. ❤️','once','ocean'],
  week:['Tuần mới thật may mắn nha em!','Chúc Khuê Nhã của anh một tuần mới thật thuận lợi, nhiều năng lượng và nhiều niềm vui. Có mệt thì nghỉ một chút nha, anh luôn cổ vũ em. ❤️','weekly','ocean'],
  month:['Tháng mới bình an và may mắn','Chúc tháng mới của em dịu dàng, mọi việc suôn sẻ và những điều em mong đợi dần trở thành hiện thực. Thương em!','monthly','gold'],
  birthday:['Chúc mừng sinh nhật Khuê Nhã!','Chúc em tuổi mới thật khỏe mạnh, rạng rỡ và làm được những điều em yêu thích. Mong hôm nay em được yêu thương thật nhiều. ❤️','yearly','rose'],
  holiday:['Một ngày lễ thật vui nha em','Chúc em một ngày lễ ấm áp, bình yên và trọn vẹn. Anh gửi em một chút yêu thương từ con thuyền của hai đứa.','once','gold'],
  newyear:['Chúc mừng năm mới, em!','Chúc em một năm mới bình an, thật nhiều niềm vui và may mắn. Mong hải trình của hai đứa có thêm những kỷ niệm đẹp. ❤️','yearly','gold'],
  valentine:['Valentine ngọt ngào nhé em!','Chúc Khuê Nhã một ngày Valentine thật vui. Cảm ơn em vì những khoảnh khắc đẹp mà hai đứa đã chia sẻ. ❤️','yearly','rose'],
  women:['Chúc em ngày 8/3 thật rạng rỡ','Chúc em luôn vui vẻ, tự tin, khỏe mạnh và được làm những điều em yêu thích.','yearly','rose'],
  oct20:['Chúc Khuê Nhã ngày 20/10 thật vui','Chúc em hôm nay nhận được thật nhiều yêu thương và những điều khiến em mỉm cười.','yearly','rose'],
  christmas:['Giáng sinh an lành, em nhé!','Chúc em một mùa Giáng sinh ấm áp, bình an và đầy những niềm vui nhỏ xinh. 🎄','yearly','gold'],
  care:['Hôm nay hãy thương mình thêm một chút','Nếu hôm nay em mệt, hãy nghỉ ngơi khi cần và làm những điều khiến em dễ chịu. Nếu em muốn anh giúp gì, cứ nói anh nha. ❤️','once','rose'],
  special:['Một lời chúc dành riêng cho em','Chúc em hôm nay gặp thật nhiều điều tốt lành. Hy vọng lời nhắn nhỏ này khiến em mỉm cười.','once','rose']
 };
 if(!samples[k])return;
 if((x.title||x.message)&&!confirm('Thay tiêu đề và lời nhắn hiện tại bằng mẫu?'))return;
 let schedule=x.schedule;
 if(k==='week'){at.setUTCDate(at.getUTCDate()+(8-at.getUTCDay())%7);if(at<=clock)at.setUTCDate(at.getUTCDate()+7);schedule=at.toISOString().slice(0,16)}
 if(k==='month'){at.setUTCDate(1);if(at<=clock)at.setUTCMonth(at.getUTCMonth()+1);schedule=at.toISOString().slice(0,16)}
 if(k==='birthday'&&typeof d!=='undefined'&&/^\d{4}-\d{2}-\d{2}$/.test(d.profile?.birthday||'')){const [,m,day]=d.profile.birthday.split('-').map(Number);at.setUTCDate(1);at.setUTCMonth(m-1);at.setUTCDate(Math.min(day,new Date(Date.UTC(at.getUTCFullYear(),m,0)).getUTCDate()));if(at<=clock){at.setUTCFullYear(at.getUTCFullYear()+1);at.setUTCMonth(m-1,Math.min(day,new Date(Date.UTC(at.getUTCFullYear(),m,0)).getUTCDate()))}schedule=at.toISOString().slice(0,16)}
 const fixed={newyear:[0,1],valentine:[1,14],women:[2,8],oct20:[9,20],christmas:[11,25]}[k];
 if(fixed){at.setUTCMonth(fixed[0],fixed[1]);if(at<=clock)at.setUTCFullYear(at.getUTCFullYear()+1);schedule=at.toISOString().slice(0,16)}
 const [title,message,repeat,theme]=samples[k];letterDraft={...x,title,message,repeat,theme,schedule};composeLetter();
}
let greetingPushEnabled=false,greetingPushBusy=false;
function greetingPushSettings(){
 if(!letterAccount||canOpenLetters())return '';
 return '<div class="setting-row"><div><strong>Thông báo lời chúc trên điện thoại</strong><small>'+ (greetingPushEnabled?'Đang bật trên thiết bị này.':'Nhận thông báo khi có thiệp mới, kể cả khi đóng app. iPhone: thêm app vào màn hình chính trước.')+'</small></div>'+letterButton(greetingPushEnabled?'Tắt':'Bật','push-toggle','letter-secondary')+'</div>';
}
async function refreshGreetingPush(){
 try{const reg=await navigator.serviceWorker?.getRegistration(),sub=await reg?.pushManager?.getSubscription();greetingPushEnabled=!!(sub&&Notification.permission==='granted'&&(await letterReq('push',{action:'status',endpoint:sub.endpoint})).enabled)}catch{greetingPushEnabled=false}
 if(typeof page!=='undefined'&&page==='settings'&&voyageSettingsTab==='notices')render();
}
async function disableGreetingPush(){
 const reg=await navigator.serviceWorker?.getRegistration(),sub=await reg?.pushManager?.getSubscription();
 if(sub){try{await letterReq('push',{action:'disable',endpoint:sub.endpoint})}finally{await sub.unsubscribe()}}
 greetingPushEnabled=false;
}
async function toggleGreetingPush(){
 if(!letterAccount||canOpenLetters()||greetingPushBusy)return;
 greetingPushBusy=true;
 try{
  if(greetingPushEnabled){await disableGreetingPush();toast('Đã tắt thông báo lời chúc');return}
  if(!('Notification' in window)||!('PushManager' in window)||!navigator.serviceWorker)throw Error('Hãy mở app từ màn hình chính trên iPhone hoặc dùng trình duyệt hỗ trợ Web Push.');
  if(await Notification.requestPermission()!=='granted')throw Error('Chưa cấp quyền thông báo.');
  const c=await letterReq('push');if(!c.configured)throw Error('Người quản lý chưa bật dịch vụ thông báo.');
  await navigator.serviceWorker.register('/notice-sw.js');
  const reg=await navigator.serviceWorker.ready;
  let sub=await reg.pushManager.getSubscription();
  if(!sub){const bytes=Uint8Array.from(atob(c.publicKey.replace(/-/g,'+').replace(/_/g,'/')+'='),v=>v.charCodeAt(0));sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes})}
  try{await letterReq('push',{action:'enable',endpoint:sub.endpoint})}catch(err){await sub.unsubscribe();throw err}
  greetingPushEnabled=true;toast('Đã bật thông báo lời chúc');
 }catch(e){toast(e.message)}finally{greetingPushBusy=false;if(typeof page!=='undefined'&&page==='settings')render()}
}
