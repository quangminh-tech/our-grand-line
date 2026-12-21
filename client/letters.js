/* Cards use the separate authenticated API. No draft or future card is cached locally. */
let letterAccount=null,letterInbox=[],letterManaged=[],letterViewMode='',letterActive=null,letterDraft=null,letterBusy=false,letterPolling=false,letterDismissed=new Set();
const canOpenLetters=()=>letterAccount?.canManageLetters===true;
const letterThemeNames={rose:'Hoa hồng',ocean:'Hải trình',gold:'Hoàng hôn'};
const letterDialog=()=>document.getElementById('letterDialog');
const letterContent=()=>document.getElementById('letterContent');
const letterLocal=ms=>new Date(ms+7*3600000).toISOString().slice(0,16);
const letterDateLabel=ms=>new Date(ms).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short',timeStyle:'short'});
const letterKey=l=>l.id+':'+l.occurrence;
function lettersAccountChanged(identity){
 if(letterAccount?.email!==identity?.email){letterInbox=[];letterManaged=[];letterDraft=null;letterDismissed.clear();letterActive=null;if(letterDialog()?.open)letterDialog().close()}
 const wasOwner=canOpenLetters();letterAccount=identity;
 if(wasOwner!==canOpenLetters()&&typeof page!=='undefined'&&page==='settings')render();
 updateLetterBadge();
 if(identity&&!canOpenLetters())pollLetters();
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
 return '<article class="romantic-letter letter-theme-'+theme+'"><div class="letter-art"><img src="'+(motion?'letter-love.gif':'letter-still.png')+'" alt="" width="240" height="142"><span class="letter-heart heart-one" aria-hidden="true">♡</span><span class="letter-heart heart-two" aria-hidden="true">♡</span></div><div class="letter-paper"><p class="letter-to">Gửi Khuê Nhã</p><h2'+(preview?'':' id="letterDialogTitle"')+'>'+esc(l.title)+'</h2><div class="letter-message">'+esc(l.message)+'</div><div class="letter-signature"><span>Thương em,</span><strong>Minh Quang</strong></div><div class="letter-seal" aria-hidden="true">♥</div></div><div class="letter-card-footer">'+(preview?letterButton('Quay lại soạn thiệp','back-compose','letter-secondary'):letterButton(l.read?'Đóng thiệp':'Đã đọc · đóng thiệp',l.read?'close':'read')+(l.read?'':letterButton('Để sau','later','letter-secondary')))+'<small>'+ (preview?'Bản xem trước · chưa gửi':l.read?'Thiệp đã đọc':'Xác nhận Đã đọc để lưu trạng thái cho người gửi.')+'</small></div></article>';
}
function showRecipientLetter(l){letterActive=l;letterDismissed.add(letterKey(l));letterModal(letterCardMarkup(l),'recipient')}
function maybeShowLetter(){
 if(!letterAccount||canOpenLetters()||document.visibilityState==='hidden'||document.querySelector('dialog[open]')||document.getElementById('voyage-loader')?.hidden===false)return;
 const l=letterInbox.find(l=>!l.read&&!letterDismissed.has(letterKey(l)));if(l)showRecipientLetter(l);
}
async function pollLetters(manual=false){
 if(!letterAccount||canOpenLetters()||letterPolling||(!manual&&document.visibilityState==='hidden'))return;
 const email=letterAccount.email;letterPolling=true;
 try{const result=await letterReq('inbox');if(letterAccount?.email!==email)return;letterInbox=result.letters||[];updateLetterBadge();if(!manual)maybeShowLetter()}
 catch(e){if(manual)toast(e.message)}
 finally{letterPolling=false}
}
function showLetterInbox(){
 if(!letterAccount||canOpenLetters())return;
 letterActive=null;letterModal(letterHeader('Hộp thư của em','Những lời nhắn từ Minh Quang')+'<div class="letter-list">'+(letterInbox.length?letterInbox.slice().reverse().map(l=>'<button class="letter-list-item recipient-list" type="button" data-letter-action="open" data-letter-id="'+esc(l.id)+'"><span class="letter-list-icon">💌</span><span><strong>'+esc(l.title)+'</strong><small>'+letterDateLabel(l.occurrence)+'</small></span><span class="letter-status '+(l.read?'read':'new')+'">'+(l.read?'Đã đọc':'Mới')+'</span></button>').join(''):'<p class="letter-empty">Chưa có thiệp nào.</p>')+'</div>','inbox');
}
async function showLetterManager(){
 if(!canOpenLetters())return;
 letterModal(letterHeader('Thiệp bí mật','Chỉ Minh Quang có quyền soạn và hẹn gửi.')+'<p class="letter-empty">Đang tải…</p>','manage');
 try{const result=await letterReq('manage');if(!canOpenLetters()||letterViewMode!=='manage'||!letterDialog().open)return;letterManaged=result.letters||[];renderLetterManager()}
 catch(e){if(letterDialog().open&&letterViewMode==='manage')letterContent().innerHTML=letterHeader('Thiệp bí mật')+'<p class="letter-error">'+esc(e.message)+'</p>'+letterButton('Thử lại','manage')}
}
function renderLetterManager(){
 const pending=letterManaged.filter(l=>l.occurrence===null).length,unread=letterManaged.filter(l=>l.occurrence!==null&&!l.read).length;
 letterModal(letterHeader('Thiệp bí mật','Viết những điều muốn gửi bất ngờ cho em.')+'<div class="letter-admin-bar"><div><strong>'+pending+'</strong><small>Đang hẹn</small></div><div><strong>'+unread+'</strong><small>Đến giờ · chưa đọc</small></div>'+letterButton('+ Soạn thiệp','new')+'</div><div class="letter-list">'+(letterManaged.length?letterManaged.map(l=>'<article class="letter-admin-item"><div class="letter-list-icon">💌</div><div class="letter-admin-summary"><strong>'+esc(l.title)+'</strong><small>'+letterDateLabel(l.dueAt)+(l.repeat==='monthly'?' · Hằng tháng':'')+'</small>'+(l.nextAt&&l.occurrence!==null?'<small>Tiếp theo: '+letterDateLabel(l.nextAt)+'</small>':'')+'<span class="letter-status '+(l.occurrence===null?'pending':l.read?'read':'new')+'">'+(l.occurrence===null?'Đang hẹn':l.read?'Đã đọc':'Đến giờ · chưa đọc')+'</span></div><div class="letter-admin-actions">'+letterButton(l.editable?'Sửa':'Xem','edit','letter-secondary',l.id)+letterButton('Xóa','delete','letter-danger',l.id)+'</div></article>').join(''):'<p class="letter-empty">Chưa có thiệp. Soạn tấm thiệp đầu tiên cho em nhé.</p>')+'</div><p class="letter-hint">Thiệp xuất hiện khi Nhã mở app hoặc đang sử dụng app đến giờ hẹn. Không gửi email hay thông báo khi app đóng.</p>','manage');
}
function defaultLetter(){return {id:'',title:'',message:'',theme:'rose',repeat:'once',schedule:letterLocal(Date.now()+5*60000)}}
function captureLetterForm(){const f=document.getElementById('letterForm');if(!f)return;letterDraft={...letterDraft,...Object.fromEntries(new FormData(f))}}
function composeLetter(l=null){
 if(!canOpenLetters())return;
 if(l)letterDraft={...l,schedule:letterLocal(l.dueAt)};else if(!letterDraft)letterDraft=defaultLetter();
 const x=letterDraft;
 letterModal(letterHeader(x.id?'Chỉnh thiệp':'Soạn thiệp cho em','Hẹn giờ Việt Nam (UTC+7).')+'<form id="letterForm" class="letter-form"><label>Tiêu đề<input name="title" maxlength="100" required placeholder="Gửi em một chút thương…" value="'+esc(x.title)+'"></label><label>Lời nhắn<textarea name="message" maxlength="2000" rows="5" required placeholder="Viết điều anh muốn em đọc…">'+esc(x.message)+'</textarea></label><div class="letter-form-row"><label>Mẫu thiệp<select name="theme">'+Object.entries(letterThemeNames).map(([k,v])=>'<option value="'+k+'" '+(k===x.theme?'selected':'')+'>'+v+'</option>').join('')+'</select></label><label>Lặp lại<select name="repeat"><option value="once" '+(x.repeat==='once'?'selected':'')+'>Một lần</option><option value="monthly" '+(x.repeat==='monthly'?'selected':'')+'>Hằng tháng</option></select></label></div><label>Ngày và giờ mở thiệp<input type="datetime-local" name="schedule" required value="'+esc(x.schedule)+'"></label><p class="letter-hint">Lặp hằng tháng theo ngày đã chọn, tháng ngắn sẽ dùng ngày cuối tháng.</p><div class="letter-compose-actions">'+letterButton('Xem trước','preview','letter-secondary')+'<button class="letter-primary" type="submit">Lưu lịch gửi</button>'+letterButton('Gửi ngay','send-now','letter-secondary')+'</div>'+letterButton('Quay lại danh sách','manage','letter-secondary')+'<p id="letterFormError" class="letter-error" role="alert"></p></form>','compose');
}
async function saveLetter(sendNow=false){
 const f=document.getElementById('letterForm');if(!canOpenLetters()||!f||!f.reportValidity()||letterBusy)return;
 captureLetterForm();if(sendNow&&!confirm('Gửi thiệp cho Nhã ngay bây giờ?'))return;
 if(!sendNow&&Date.parse(letterDraft.schedule+':00+07:00')<=Date.now()&&!confirm('Giờ này đã đến. Thiệp sẽ xuất hiện ngay khi em mở app. Tiếp tục?'))return;
 letterBusy=true;const controls=f.querySelectorAll('button');controls.forEach(b=>b.disabled=true);
 try{await letterReq('manage',{...letterDraft,action:letterDraft.id?'update':'create',sendNow});letterDraft=null;toast(sendNow?'Đã gửi thiệp':'Đã lưu lịch gửi');if(letterDialog().open)showLetterManager()}
 catch(e){const box=document.getElementById('letterFormError');if(box)box.textContent=e.message;else toast(e.message)}
 finally{letterBusy=false;controls.forEach(b=>b.disabled=false)}
}
async function readActiveLetter(){
 if(!letterActive||letterBusy||canOpenLetters())return;const l=letterActive;letterBusy=true;
 try{await letterReq('inbox',{action:'read',id:l.id,occurrence:l.occurrence});letterInbox=letterInbox.map(x=>letterKey(x)===letterKey(l)?{...x,read:true}:x);updateLetterBadge();letterDialog().close();setTimeout(maybeShowLetter,350)}
 catch(e){toast(e.message)}finally{letterBusy=false}
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-letter-action]');if(!b)return;
 const action=b.dataset.letterAction,id=b.dataset.letterId;
 if(action==='close'||action==='later'){letterDialog().close();return}
 if(action==='read'){readActiveLetter();return}
 if(action==='open'){const l=letterInbox.find(x=>x.id===id);if(l&&!canOpenLetters())showRecipientLetter(l);return}
 if(!canOpenLetters()||letterBusy)return;
 if(action==='manage'){letterDraft=null;showLetterManager()}
 if(action==='new'){letterDraft=defaultLetter();composeLetter()}
 if(action==='edit'){const l=letterManaged.find(x=>x.id===id);if(l){if(l.editable)composeLetter(l);else{letterDraft=null;letterModal(letterHeader('Xem thiệp đã đến giờ')+letterCardMarkup({...l,read:true},true).replace('back-compose','manage').replace('Quay lại soạn thiệp','Quay lại danh sách'),'view')}}}
 if(action==='delete'&&confirm('Xóa thiệp này khỏi hộp thư và lịch gửi?')){try{await letterReq('manage',{action:'delete',id});showLetterManager()}catch(err){toast(err.message)}}
 if(action==='preview'&&document.getElementById('letterForm')?.reportValidity()){captureLetterForm();letterModal(letterHeader('Xem trước')+letterCardMarkup(letterDraft,true),'preview')}
 if(action==='back-compose')composeLetter();
 if(action==='send-now')saveLetter(true);
});
document.addEventListener('submit',e=>{if(e.target.id==='letterForm'){e.preventDefault();saveLetter()}});
document.addEventListener('DOMContentLoaded',()=>{
 document.getElementById('letterInboxBtn')?.addEventListener('click',async()=>{await pollLetters(true);showLetterInbox()});
 letterDialog()?.addEventListener('close',()=>{letterViewMode='';letterActive=null});
 setInterval(()=>pollLetters(),60000);
 setTimeout(maybeShowLetter,3500);
});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')pollLetters()});
