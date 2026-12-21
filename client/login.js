const form=document.getElementById('login-form'),error=document.getElementById('login-error'),password=document.getElementById('password'),toggle=document.getElementById('toggle-password');
toggle.onclick=()=>{const visible=password.type==='password';password.type=visible?'text':'password';toggle.textContent=visible?'Ẩn':'Hiện';toggle.setAttribute('aria-label',visible?'Ẩn mật khẩu':'Hiện mật khẩu');toggle.setAttribute('aria-pressed',String(visible))};
form.onsubmit=async e=>{
 e.preventDefault();error.hidden=true;const button=form.querySelector('[type=submit]');button.disabled=true;button.textContent='Đang đăng nhập…';
 try{const email=form.email.value,remember=form.remember.checked;const credential=await accountPasswordCredential(email,password.value);const result=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({email,password:credential,remember})});
 const data=await result.json();if(!result.ok)throw Error(data.error||'Đăng nhập không thành công.');password.value='';location.replace('/');
 }catch(err){error.textContent=err.message||'Không kết nối được.';error.hidden=false;button.disabled=false;button.textContent='Ra khơi cùng nhau →'}
};
