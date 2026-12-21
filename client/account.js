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
let passwordBusy=false,passwordTarget=null;
const managedAccounts=()=>signedIn?.canManageLetters&&Array.isArray(signedIn.managedAccounts)?signedIn.managedAccounts:[];
function ownerPasswordButton(){
 return managedAccounts().length?'<button type="button" class="secret-letter-button" data-password-action="open">🔐 Quản trị tài khoản</button>':'';
}
function passwordManager(){
 if(!signedIn?.canManageLetters)return;
 passwordTarget=null;
 letterModal(letterHeader('Quản trị tài khoản','Chỉ dành cho Quang Minh')+
 '<div class="account-manager">'+managedAccounts().map(a=>'<div class="account-manage-card"><div class="account-manage-avatar" aria-hidden="true">'+(a.owner?'QM':'KN')+'</div><div class="account-manage-info"><strong>'+esc(a.owner?'Quang Minh':a.name)+'</strong><span>'+esc(a.email)+'</span><small>'+ (a.owner?'Quản trị viên':'Thành viên')+'</small></div><button type="button" class="letter-secondary" data-password-action="select" data-target-email="'+esc(a.email)+'">'+(a.owner?'Đổi mật khẩu':'Đặt lại mật khẩu')+'</button></div>').join('')+'<p class="letter-hint">Không xem được mật khẩu cũ. Khi đặt lại mật khẩu của một tài khoản, chỉ các phiên của tài khoản đó hết hiệu lực.</p></div>','password-manager');
}
function passwordForm(target){
 if(!signedIn?.canManageLetters||!managedAccounts().some(a=>a.email===target.email))return;
 passwordTarget=target;
 const self=target.email===signedIn.email;
 letterModal(letterHeader(self?'Đổi mật khẩu':'Đặt lại mật khẩu',self?'Tài khoản quản trị viên':'Tài khoản thành viên')+
 '<form id="ownerPasswordForm" class="letter-form"><div class="account-target"><strong>'+esc(self?'Quang Minh':target.name)+'</strong><span>'+esc(target.email)+'</span></div><label>Mật khẩu hiện tại của Quang Minh<input type="password" name="currentPassword" maxlength="256" autocomplete="current-password" required></label><div class="password-candidate"><label>Mật khẩu mới<input id="ownerPasswordCandidate" name="newPassword" type="password" autocomplete="new-password" minlength="12" maxlength="256" required placeholder="Tự nhập mật khẩu mới"></label><div class="letter-compose-actions"><button type="button" class="letter-secondary" data-password-action="generate">Tạo ngẫu nhiên</button><button type="button" class="letter-secondary" data-password-action="show">Hiện</button><button type="button" class="letter-secondary" data-password-action="copy">Sao chép</button></div><label>Nhập lại mật khẩu mới<input name="confirmPassword" type="password" autocomplete="new-password" minlength="12" maxlength="256" required placeholder="Xác nhận mật khẩu mới"></label></div><p class="letter-hint">Tự nhập ít nhất 12 ký tự (nên từ 15 ký tự), hoặc tạo ngẫu nhiên 32 ký tự. '+(self?'Lưu ở nơi an toàn trước khi xác nhận.':'Lưu và gửi riêng mật khẩu mới cho thành viên. Thành viên cần đăng nhập lại và bật lại thông báo điện thoại nếu sử dụng.')+'</p><label class="greeting-option"><span>Đã lưu mật khẩu mới ở nơi an toàn</span><input type="checkbox" name="saved" required></label><button class="letter-primary" type="submit" id="passwordConfirm">'+(self?'Đổi mật khẩu & đăng nhập lại':'Đặt lại mật khẩu')+'</button><p id="ownerPasswordError" class="letter-error" role="status"></p><button type="button" class="letter-secondary" data-password-action="open">Quay lại danh sách tài khoản</button></form>','password');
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
 if(action==='copy'){if(!field.value){passwordMessage('Hãy nhập hoặc tạo mật khẩu mới trước.');return}try{await navigator.clipboard.writeText(field.value);passwordMessage('Đã sao chép. Hãy lưu ở nơi an toàn.')}catch{field.type='text';field.select();passwordMessage('Hãy sao chép mật khẩu thủ công.')}return}
 if(action==='generate'){
  const bytes=crypto.getRandomValues(new Uint8Array(24));
  field.value=btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const form=document.getElementById('ownerPasswordForm');form.elements.confirmPassword.value=field.value;form.elements.saved.checked=false;
  passwordMessage('Đã tạo mật khẩu ngẫu nhiên. Bạn vẫn có thể sửa trực tiếp.');
 }
});
document.addEventListener('input',e=>{
 if(e.target.id==='ownerPasswordCandidate'||e.target.name==='confirmPassword'&&e.target.form?.id==='ownerPasswordForm'){
  const form=document.getElementById('ownerPasswordForm');if(form){form.elements.saved.checked=false;passwordMessage('')}
 }
});
document.addEventListener('submit',async e=>{
 if(e.target.id!=='ownerPasswordForm')return;e.preventDefault();
 if(!signedIn?.canManageLetters||passwordBusy||!passwordTarget)return;
 const form=e.target;if(!form.reportValidity())return;
 const newPassword=form.elements.newPassword.value;
 if(newPassword.length<12||newPassword.length>256||!newPassword.trim()){passwordMessage('Mật khẩu cần từ 12 đến 256 ký tự.');return}
 if(newPassword!==form.elements.confirmPassword.value){passwordMessage('Hai mật khẩu mới không khớp.');return}
 const currentPassword=form.elements.currentPassword.value;
 const target=passwordTarget,self=target.email===signedIn.email;
 if(self&&typeof cloudBusy!=='undefined'&&cloudBusy){passwordMessage('Đợi đồng bộ dữ liệu hoàn tất trước khi đổi mật khẩu.');return}
 if(self&&typeof cloudState!=='undefined'&&cloudState.dirty&&!confirm('Có nội dung chưa đồng bộ. Bản cục bộ vẫn được giữ. Tiếp tục đổi mật khẩu?'))return;
 if(!confirm('Đặt mật khẩu mới cho '+(self?'Quang Minh':target.name)+'? Các phiên đăng nhập của tài khoản này sẽ hết hiệu lực.'))return;
 passwordBusy=true;form.querySelectorAll('button,input').forEach(b=>b.disabled=true);
 try{
  passwordMessage('Đang xác thực và đặt mật khẩu…');
  const ticket=await passwordRequest({action:'prepare-custom',targetEmail:target.email});
  if(ticket.targetEmail!==target.email)throw Error('Tài khoản không hợp lệ.');
  const currentCredential=await accountPasswordCredential(signedIn.email,currentPassword);
  const derived=await deriveAccountPassword(newPassword,ticket.salt);
  if(!letterDialog().open||letterViewMode!=='password'||passwordTarget!==target)return;
  const result=await passwordRequest({action:'change-custom',currentPassword:currentCredential,password:derived,...ticket});form.reset();letterContent().innerHTML='';

  if(result.self){location.replace('/login.html');return}
  passwordTarget=null;
  if(letterDialog().open)passwordManager();
  toast('Đã đặt lại mật khẩu '+target.name+'. Hãy gửi mật khẩu mới riêng cho thành viên.');
 }
 catch(err){passwordMessage(err.message+' Nếu mạng gián đoạn, hãy kiểm tra mật khẩu mới đã lưu trước khi thử lại.');}
 finally{passwordBusy=false;form.querySelectorAll('button,input').forEach(b=>b.disabled=false)}
});
document.addEventListener('DOMContentLoaded',()=>letterDialog()?.addEventListener('close',()=>{
 if(!letterDialog().open&&document.getElementById('ownerPasswordForm')){passwordTarget=null;letterContent().innerHTML=''}
}));
