// Account is independent from the shared diary profile.
let signedIn=null;
async function loadAccount(){
 try{
 const res=await fetch('/api/auth/me',{cache:'no-store',credentials:'same-origin'});if(res.status===401){location.replace('/login.html');return}
 if(!res.ok)return;
 signedIn=await res.json();lettersAccountChanged(signedIn);const label=document.getElementById('accountName');if(label)label.textContent=signedIn.name;
 const btn=document.getElementById('logoutBtn');if(btn)btn.hidden=false;
 }catch{}
}
async function signOut(){
 if(typeof cloudBusy!=='undefined'&&cloudBusy){toast('Đang đồng bộ, vui lòng đợi một chút.');return}
 if(typeof cloudState!=='undefined'&&cloudState.dirty&&!confirm('Có nội dung chưa đồng bộ. Bản cục bộ vẫn được giữ. Đăng xuất?'))return;
 try{if(letterAccount&&!canOpenLetters())await disableGreetingPush().catch(()=>{});const res=await fetch('/api/auth/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}',credentials:'same-origin'});if(!res.ok)throw Error();location.replace('/login.html')}catch{toast('Chưa đăng xuất được. Vui lòng thử lại.')}
}
document.addEventListener('DOMContentLoaded',()=>{document.getElementById('logoutBtn')?.addEventListener('click',signOut);loadAccount()});
window.addEventListener('pageshow',e=>{if(e.persisted)loadAccount()});

// Owner-only password rotation. Candidate remains in modal memory, never storage.
let passwordDraft=null,passwordBusy=false,passwordGeneration=0;
function ownerPasswordButton(){
 return signedIn?.canManageLetters?'<button type="button" class="secret-letter-button" data-password-action="open">🔐 Đổi mật khẩu</button>':'';
}
function passwordForm(){
 if(!signedIn?.canManageLetters)return;
 letterModal(letterHeader('Đổi mật khẩu','Chỉ tài khoản Quang Minh')+
 '<form id="ownerPasswordForm" class="letter-form"><label>Tài khoản<input readonly value="'+esc(signedIn.email)+'" autocomplete="username"></label><label>Mật khẩu hiện tại<input type="password" name="currentPassword" maxlength="256" autocomplete="current-password" required></label><div class="password-candidate"><label>Mật khẩu mới<input id="ownerPasswordCandidate" readonly type="password" autocomplete="new-password" value="" placeholder="Bấm Tạo mật khẩu mới"></label><div class="letter-compose-actions"><button type="button" class="letter-secondary" data-password-action="generate">Tạo mật khẩu mới</button><button type="button" class="letter-secondary" data-password-action="show">Hiện</button><button type="button" class="letter-secondary" data-password-action="copy">Sao chép</button></div></div><p class="letter-hint">Mật khẩu ngẫu nhiên 32 ký tự. Hãy lưu vào trình quản lý mật khẩu trước khi xác nhận. Mật khẩu Khuê Nhã không thay đổi.</p><label class="greeting-option"><span>Đã lưu mật khẩu mới ở nơi an toàn</span><input type="checkbox" name="saved" required></label><button class="letter-primary" type="submit" id="passwordConfirm" disabled>Đổi mật khẩu & đăng nhập lại</button><p id="ownerPasswordError" class="letter-error" role="status"></p></form>','password');
}
async function passwordRequest(input){
 const res=await fetch('/api/auth/password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),credentials:'same-origin',cache:'no-store'});
 const data=await res.json().catch(()=>({}));if(!res.ok)throw Error(data.error||'Không thể thực hiện thao tác.');return data;
}
function passwordMessage(message){const el=document.getElementById('ownerPasswordError');if(el)el.textContent=message}
document.addEventListener('click',async e=>{
 const button=e.target.closest('[data-password-action]');if(!button||!signedIn?.canManageLetters||passwordBusy)return;
 const action=button.dataset.passwordAction;
 if(action==='open'){passwordDraft=null;passwordGeneration++;passwordForm();return}
 const field=document.getElementById('ownerPasswordCandidate');if(!field)return;
 if(action==='show'){field.type=field.type==='password'?'text':'password';button.textContent=field.type==='password'?'Hiện':'Ẩn';return}
 if(action==='copy'){if(!passwordDraft){passwordMessage('Hãy tạo mật khẩu mới trước.');return}try{await navigator.clipboard.writeText(passwordDraft.password);passwordMessage('Đã sao chép. Hãy lưu ở nơi an toàn.')}catch{field.type='text';field.select();passwordMessage('Hãy sao chép mật khẩu thủ công.')}return}
 if(action==='generate'){
  const gen=++passwordGeneration;passwordDraft=null;field.value='';document.getElementById('passwordConfirm').disabled=true;
  document.querySelector('#ownerPasswordForm [name=saved]').checked=false;
  passwordBusy=true;button.disabled=true;
  try{const candidate=await passwordRequest({action:'prepare'});if(gen!==passwordGeneration||!letterDialog().open||letterViewMode!=='password')return;passwordDraft=candidate;field.value=candidate.password;document.getElementById('passwordConfirm').disabled=false;passwordMessage('Mật khẩu mới có hiệu lực xác nhận trong 10 phút.')}
  catch(err){passwordMessage(err.message)}finally{passwordBusy=false;button.disabled=false}
 }
});
document.addEventListener('submit',async e=>{
 if(e.target.id!=='ownerPasswordForm')return;e.preventDefault();
 if(!signedIn?.canManageLetters||passwordBusy||!passwordDraft)return;
 const form=e.target;if(!form.reportValidity())return;
 if(typeof cloudBusy!=='undefined'&&cloudBusy){passwordMessage('Đợi đồng bộ dữ liệu hoàn tất trước khi đổi mật khẩu.');return}
 if(typeof cloudState!=='undefined'&&cloudState.dirty&&!confirm('Có nội dung chưa đồng bộ. Bản cục bộ vẫn được giữ. Tiếp tục đổi mật khẩu?'))return;
 if(!confirm('Đổi mật khẩu Quang Minh và đăng xuất các phiên hiện tại?'))return;
 passwordBusy=true;form.querySelectorAll('button').forEach(b=>b.disabled=true);
 const payload={action:'change',currentPassword:form.elements.currentPassword.value,...passwordDraft};
 try{await passwordRequest(payload);passwordDraft=null;form.reset();letterContent().innerHTML='';location.replace('/login.html')}
 catch(err){passwordMessage(err.message+' Nếu mạng gián đoạn khi xác nhận, hãy thử đăng nhập bằng mật khẩu mới đã lưu.');form.querySelectorAll('button').forEach(b=>b.disabled=false)}
 finally{passwordBusy=false}
});
document.addEventListener('DOMContentLoaded',()=>letterDialog()?.addEventListener('close',()=>{
 if(!letterDialog().open&&document.getElementById('ownerPasswordForm')){passwordDraft=null;passwordGeneration++;letterContent().innerHTML=''}
}));
