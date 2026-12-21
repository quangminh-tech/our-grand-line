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

// Administration is visible only to the owner and uses the actual server account list.
let passwordDraft=null,passwordBusy=false,passwordGeneration=0,passwordTarget=null;
const managedAccounts=()=>signedIn?.canManageLetters&&Array.isArray(signedIn.managedAccounts)?signedIn.managedAccounts:[];
function ownerPasswordButton(){
 return managedAccounts().length?'<button type="button" class="secret-letter-button" data-password-action="open">🔐 Quản trị tài khoản</button>':'';
}
function passwordManager(){
 if(!signedIn?.canManageLetters)return;
 passwordDraft=null;passwordTarget=null;passwordGeneration++;
 letterModal(letterHeader('Quản trị tài khoản','Chỉ dành cho Quang Minh')+
 '<div class="account-manager">'+managedAccounts().map(a=>'<div class="account-manage-card"><div class="account-manage-avatar" aria-hidden="true">'+(a.owner?'QM':'KN')+'</div><div class="account-manage-info"><strong>'+esc(a.owner?'Quang Minh':a.name)+'</strong><span>'+esc(a.email)+'</span><small>'+ (a.owner?'Quản trị viên':'Thành viên')+'</small></div><button type="button" class="letter-secondary" data-password-action="select" data-target-email="'+esc(a.email)+'">'+(a.owner?'Đổi mật khẩu':'Đặt lại mật khẩu')+'</button></div>').join('')+'<p class="letter-hint">Không xem được mật khẩu cũ. Khi đặt lại mật khẩu của một tài khoản, chỉ các phiên của tài khoản đó hết hiệu lực.</p></div>','password-manager');
}
function passwordForm(target){
 if(!signedIn?.canManageLetters||!managedAccounts().some(a=>a.email===target.email))return;
 passwordDraft=null;passwordTarget=target;passwordGeneration++;
 const self=target.email===signedIn.email;
 letterModal(letterHeader(self?'Đổi mật khẩu':'Đặt lại mật khẩu',self?'Tài khoản quản trị viên':'Tài khoản thành viên')+
 '<form id="ownerPasswordForm" class="letter-form"><div class="account-target"><strong>'+esc(self?'Quang Minh':target.name)+'</strong><span>'+esc(target.email)+'</span></div><label>Mật khẩu hiện tại của Quang Minh<input type="password" name="currentPassword" maxlength="256" autocomplete="current-password" required></label><div class="password-candidate"><label>Mật khẩu mới<input id="ownerPasswordCandidate" readonly type="password" autocomplete="off" value="" placeholder="Bấm Tạo mật khẩu mới"></label><div class="letter-compose-actions"><button type="button" class="letter-secondary" data-password-action="generate">Tạo mật khẩu mới</button><button type="button" class="letter-secondary" data-password-action="show">Hiện</button><button type="button" class="letter-secondary" data-password-action="copy">Sao chép</button></div></div><p class="letter-hint">Mật khẩu ngẫu nhiên 32 ký tự. '+(self?'Lưu ở nơi an toàn trước khi xác nhận.':'Lưu và gửi riêng mật khẩu mới cho thành viên. Thành viên cần đăng nhập lại và bật lại thông báo điện thoại nếu sử dụng.')+'</p><label class="greeting-option"><span>Đã lưu mật khẩu mới ở nơi an toàn</span><input type="checkbox" name="saved" required></label><button class="letter-primary" type="submit" id="passwordConfirm" disabled>'+(self?'Đổi mật khẩu & đăng nhập lại':'Đặt lại mật khẩu')+'</button><p id="ownerPasswordError" class="letter-error" role="status"></p><button type="button" class="letter-secondary" data-password-action="open">Quay lại danh sách tài khoản</button></form>','password');
}
async function passwordRequest(input){
 const res=await fetch('/api/auth/password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),credentials:'same-origin',cache:'no-store'});
 const data=await res.json().catch(()=>({}));if(!res.ok)throw Error(data.error||'Không thể thực hiện thao tác.');return data;
}
function passwordMessage(message){const el=document.getElementById('ownerPasswordError');if(el)el.textContent=message}
document.addEventListener('click',async e=>{
 const button=e.target.closest('[data-password-action]');if(!button||!signedIn?.canManageLetters||passwordBusy)return;
 const action=button.dataset.passwordAction;
 if(action==='open'){passwordManager();return}
 if(action==='select'){const target=managedAccounts().find(a=>a.email===button.dataset.targetEmail);if(target)passwordForm(target);return}
 const field=document.getElementById('ownerPasswordCandidate');if(!field||!passwordTarget)return;
 if(action==='show'){field.type=field.type==='password'?'text':'password';button.textContent=field.type==='password'?'Hiện':'Ẩn';return}
 if(action==='copy'){if(!passwordDraft){passwordMessage('Hãy tạo mật khẩu mới trước.');return}try{await navigator.clipboard.writeText(passwordDraft.password);passwordMessage('Đã sao chép. Hãy lưu ở nơi an toàn.')}catch{field.type='text';field.select();passwordMessage('Hãy sao chép mật khẩu thủ công.')}return}
 if(action==='generate'){
  const gen=++passwordGeneration,targetEmail=passwordTarget.email;passwordDraft=null;field.value='';document.getElementById('passwordConfirm').disabled=true;
  document.querySelector('#ownerPasswordForm [name=saved]').checked=false;
  passwordBusy=true;button.disabled=true;
  try{const candidate=await passwordRequest({action:'prepare',targetEmail});if(gen!==passwordGeneration||!letterDialog().open||letterViewMode!=='password'||passwordTarget?.email!==candidate.targetEmail)return;passwordDraft=candidate;field.value=candidate.password;document.getElementById('passwordConfirm').disabled=false;passwordMessage('Mật khẩu mới có hiệu lực xác nhận trong 10 phút.')}
  catch(err){passwordMessage(err.message)}finally{passwordBusy=false;button.disabled=false}
 }
});
document.addEventListener('submit',async e=>{
 if(e.target.id!=='ownerPasswordForm')return;e.preventDefault();
 if(!signedIn?.canManageLetters||passwordBusy||!passwordDraft||passwordDraft.targetEmail!==passwordTarget?.email)return;
 const form=e.target;if(!form.reportValidity())return;
 const target=passwordTarget,self=target.email===signedIn.email;
 if(self&&typeof cloudBusy!=='undefined'&&cloudBusy){passwordMessage('Đợi đồng bộ dữ liệu hoàn tất trước khi đổi mật khẩu.');return}
 if(self&&typeof cloudState!=='undefined'&&cloudState.dirty&&!confirm('Có nội dung chưa đồng bộ. Bản cục bộ vẫn được giữ. Tiếp tục đổi mật khẩu?'))return;
 if(!confirm('Đặt mật khẩu mới cho '+(self?'Quang Minh':target.name)+'? Các phiên đăng nhập của tài khoản này sẽ hết hiệu lực.'))return;
 passwordBusy=true;form.querySelectorAll('button').forEach(b=>b.disabled=true);
 const payload={action:'change',currentPassword:form.elements.currentPassword.value,...passwordDraft};
 try{
  const result=await passwordRequest(payload);passwordDraft=null;form.reset();letterContent().innerHTML='';
  if(result.self){location.replace('/login.html');return}
  passwordTarget=null;
  if(letterDialog().open)passwordManager();
  toast('Đã đặt lại mật khẩu '+target.name+'. Hãy gửi mật khẩu mới riêng cho thành viên.');
 }
 catch(err){passwordMessage(err.message+' Nếu mạng gián đoạn, hãy kiểm tra mật khẩu mới đã lưu trước khi thử lại.');form.querySelectorAll('button').forEach(b=>b.disabled=false)}
 finally{passwordBusy=false}
});
document.addEventListener('DOMContentLoaded',()=>letterDialog()?.addEventListener('close',()=>{
 if(!letterDialog().open&&document.getElementById('ownerPasswordForm')){passwordDraft=null;passwordTarget=null;passwordGeneration++;letterContent().innerHTML=''}
}));
