/* Entry greeting: a separate queue item, not an event letter or read receipt. */
let entryGreetingStatus='idle',entryGreeting=null,entryGreetingGeneration=0;
let greetingAdmin=null,greetingAdminGroup='morning',greetingAdminBusy=false;
const greetingGroups={morning:'Buổi sáng',noon:'Buổi trưa / chiều',evening:'Buổi tối',week:'Đầu tuần',month:'Đầu tháng'};
const greetingEmojis={morning:'☀️',noon:'🌤️',evening:'🌙',week:'🍀',month:'🌻'};
function resetEntryGreeting(identity){
 entryGreetingGeneration++;
 entryGreetingStatus=identity&&!identity.canManageLetters?'idle':'done';
 entryGreeting=null;
 greetingAdmin=null;
}
async function greetingRequest(path,input){
 const aborter=new AbortController(),timer=setTimeout(()=>aborter.abort(),8000);
 try{
  const res=await fetch('/api/greetings/'+path,{credentials:'same-origin',cache:'no-store',signal:aborter.signal,...(input?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)}:{})});
  if(res.status===401){location.replace('/login.html');throw Error('Phiên đăng nhập hết hạn.')}
  const body=await res.json().catch(()=>({}));if(!res.ok)throw Error(body.error||'Chưa kết nối được lời chúc.');return body;
 }finally{clearTimeout(timer)}
}
function greetingMarkup(g,preview=false){
 const group=Object.hasOwn(greetingGroups,g.group)?g.group:'morning';
 const key=group==='evening'?'night':group==='month'?'gold':'sea';
 return '<article class="romantic-letter login-greeting greeting-'+key+'"><div class="letter-reader-top"><span>'+greetingEmojis[group]+' '+(preview?'Xem trước lời chúc':greetingGroups[group])+'</span><button type="button" class="letter-close" aria-label="Đóng lời chúc" data-letter-action="'+(preview?'greeting-back':'close')+'" autofocus>×</button></div><div class="letter-scroll"><div class="greeting-landscape"><div class="greeting-sun" aria-hidden="true">'+greetingEmojis[group]+'</div></div><div class="greeting-copy"><p class="greeting-date">'+esc(g.date?new Date(g.date+'T12:00:00+07:00').toLocaleDateString('vi-VN',{weekday:'long',day:'numeric',month:'long',timeZone:'Asia/Ho_Chi_Minh'}):greetingGroups[group])+'</p><h2 id="letterDialogTitle">'+esc(g.title)+'</h2><p class="greeting-message">'+esc(g.message)+'</p><p class="greeting-signature">Thương em,<br><strong>Quang Minh</strong></p></div></div><div class="letter-card-footer">'+letterButton(preview?'Quay lại chỉnh sửa':'Bắt đầu hải trình',preview?'greeting-back':'close')+'</div></article>';
}
// Called only when the loader and other dialogs are out of the way.
// Returns true while entry greeting has precedence over event cards.
function advanceEntryGreeting(){
 if(entryGreetingStatus==='done')return false;
 if(entryGreetingStatus==='ready'){
  const data=entryGreeting;entryGreeting=null;entryGreetingStatus='done';
  letterModal(greetingMarkup(data),'entry');return true;
 }
 if(entryGreetingStatus==='loading')return true;
 entryGreetingStatus='loading';
 const gen=entryGreetingGeneration;
 greetingRequest('entry',{action:'claim'}).then(result=>{
  if(gen!==entryGreetingGeneration)return;
  entryGreeting=result.greeting||null;entryGreetingStatus=entryGreeting?'ready':'done';
 }).catch(()=>{if(gen===entryGreetingGeneration)entryGreetingStatus='done'}).finally(()=>{if(gen===entryGreetingGeneration)maybeShowLetter()});
 return true;
}
async function showGreetingManager(){
 if(!canOpenLetters())return;
 greetingAdmin=null;greetingAdminGroup='morning';
 letterModal(letterHeader('Lời chúc tự động','Quản trị riêng của Quang Minh')+'<p class="letter-empty">Đang tải…</p>','greeting-manage');
 try{const result=await greetingRequest('manage');if(!canOpenLetters()||letterViewMode!=='greeting-manage'||!letterDialog().open)return;greetingAdmin=result;renderGreetingManager()}
 catch(e){if(letterViewMode==='greeting-manage'&&letterDialog().open)letterModal(letterHeader('Lời chúc tự động')+'<p class="letter-error">'+esc(e.message)+'</p><div class="letter-form">'+letterButton('Thử lại','greeting-manage','letter-secondary')+'</div>','greeting-manage')}
}
function greetingCheck(k,title,desc){
 return '<label class="greeting-option"><span><strong>'+esc(title)+'</strong><small>'+esc(desc)+'</small></span><input name="'+k+'" type="checkbox" '+(greetingAdmin.config[k]?'checked':'')+'></label>';
}
function captureGreetingManager(){
 const form=document.getElementById('greetingAdminForm');if(!form||!greetingAdmin)return;
 const c=greetingAdmin.config;
 c.frequency=form.elements.frequency.value;
 for(const key of ['entryEnabled','eventPopup','eventPush'])c[key]=form.elements[key].checked;
 c.messages[greetingAdminGroup]=[...form.querySelectorAll('[data-greeting-row]')].map(row=>[row.querySelector('[data-greeting-title]').value,row.querySelector('[data-greeting-message]').value]);
}
function renderGreetingManager(){
 if(!canOpenLetters()||!greetingAdmin)return;
 const c=greetingAdmin.config,rows=c.messages[greetingAdminGroup];
 const tabs=Object.entries(greetingGroups).map(([key,label])=>'<button type="button" data-letter-action="greeting-group" data-letter-id="'+key+'" aria-pressed="'+(key===greetingAdminGroup)+'" class="'+(key===greetingAdminGroup?'letter-primary':'letter-secondary')+'">'+greetingEmojis[key]+' '+esc(label)+'</button>').join('');
 const cards=rows.map(([title,message],i)=>'<section class="greeting-edit-card" data-greeting-row><label>Tiêu đề<input data-greeting-title maxlength="100" required value="'+esc(title)+'"></label><label>Lời chúc<textarea data-greeting-message rows="3" maxlength="400" required>'+esc(message)+'</textarea></label><div class="greeting-edit-actions">'+letterButton('Xem trước','greeting-preview','letter-secondary',String(i))+letterButton('Xóa mẫu','greeting-remove','letter-danger',String(i))+'</div></section>').join('');
 letterModal(letterHeader('Lời chúc tự động','Cài đặt dành riêng cho Quang Minh')+'<form class="letter-form greeting-admin-form" id="greetingAdminForm"><div class="greeting-settings-box">'+greetingCheck('entryEnabled','Popup 1 · Lời chúc đăng nhập','Tự chọn lời chúc theo ngày và giờ Việt Nam.')+'<label>Tần suất<select name="frequency">'+[['login','Mỗi lần đăng nhập mới'],['daily','Một lần mỗi ngày'],['period','Một lần mỗi buổi (sáng / trưa / tối)']].map(([k,v])=>'<option value="'+k+'" '+(c.frequency===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+greetingCheck('eventPopup','Popup 2 · Thiệp sự kiện','Tự mở phong bì khi thiệp đến hạn.')+greetingCheck('eventPush','Thông báo điện thoại cho thiệp','Chỉ gửi khi Nhã đã cấp quyền trên thiết bị.')+'</div><div class="greeting-library-heading"><h3>Kho lời chúc</h3><small>'+GREETING_COUNT(c)+' mẫu · ngày 1 ưu tiên đầu tháng, thứ Hai ưu tiên đầu tuần</small></div><div class="greeting-tabs">'+tabs+'</div>'+cards+'<div class="letter-compose-actions">'+letterButton('+ Thêm mẫu','greeting-add','letter-secondary')+letterButton('Khôi phục mẫu nhóm này','greeting-default','letter-secondary')+'</div><p class="letter-hint">Mẫu mới chỉ có hiệu lực sau khi lưu. Lời chúc tự động không tạo thiệp sự kiện, không gửi thông báo điện thoại.</p><div class="greeting-savebar"><button type="submit" class="letter-primary">Lưu cài đặt lời chúc</button>'+letterButton('Thiệp sự kiện','manage','letter-secondary')+'</div><p class="letter-error" id="greetingAdminError" role="alert"></p></form>','greeting-manage');
}
function GREETING_COUNT(c){return Object.values(c.messages).reduce((sum,rows)=>sum+rows.length,0)}
async function saveGreetingManager(){
 const f=document.getElementById('greetingAdminForm');if(!canOpenLetters()||!greetingAdmin||greetingAdminBusy||!f?.reportValidity())return;
 captureGreetingManager();
 for(const [group,rows] of Object.entries(greetingAdmin.config.messages)){
  if(!rows.length||rows.some(r=>!r[0].trim()||!r[1].trim())){
   greetingAdminGroup=group;renderGreetingManager();document.getElementById('greetingAdminError').textContent='Mỗi nhóm cần ít nhất một mẫu có đủ tiêu đề và lời chúc.';return;
  }
 }
 greetingAdminBusy=true;f.querySelectorAll('button').forEach(b=>b.disabled=true);
 try{const state=await greetingRequest('manage',{action:'save',revision:greetingAdmin.revision,config:greetingAdmin.config});if(!canOpenLetters()||letterViewMode!=='greeting-manage')return;greetingAdmin={...greetingAdmin,...state};renderGreetingManager();toast('Đã lưu cài đặt lời chúc')}
 catch(e){const error=document.getElementById('greetingAdminError');if(error)error.textContent=e.message;else toast(e.message)}
 finally{greetingAdminBusy=false;f.querySelectorAll('button').forEach(b=>b.disabled=false)}
}
function greetingAdminAction(action,id){
 if(!canOpenLetters()||greetingAdminBusy)return;
 if(action==='greeting-manage'){showGreetingManager();return}
 if(!greetingAdmin)return;
 if(action==='greeting-back'){renderGreetingManager();return}
 captureGreetingManager();const rows=greetingAdmin.config.messages[greetingAdminGroup];
 if(action==='greeting-group'&&Object.hasOwn(greetingGroups,id))greetingAdminGroup=id;
 else if(action==='greeting-add'){if(rows.length>=10){toast('Tối đa 10 mẫu mỗi nhóm');return}rows.push(['',''])}
 else if(action==='greeting-remove'){if(rows.length<=1){toast('Cần giữ ít nhất một mẫu');return}if(!confirm('Xóa mẫu lời chúc này?'))return;rows.splice(Number(id),1)}
 else if(action==='greeting-default'){if(!confirm('Khôi phục mẫu có sẵn của nhóm này?'))return;greetingAdmin.config.messages[greetingAdminGroup]=structuredClone(greetingAdmin.defaults.messages[greetingAdminGroup])}
 else if(action==='greeting-preview'){
  const row=rows[Number(id)];if(!row||!row[0].trim()||!row[1].trim()){toast('Nhập tiêu đề và lời chúc trước');return}
  letterModal(greetingMarkup({group:greetingAdminGroup,title:row[0],message:row[1]},true),'entry-preview');return;
 }else return;
 renderGreetingManager();
}
document.addEventListener('submit',e=>{if(e.target.id==='greetingAdminForm'){e.preventDefault();saveGreetingManager()}});
document.addEventListener('voyage:ready',()=>maybeShowLetter());
