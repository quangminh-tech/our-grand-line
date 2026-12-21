// Browser-side password stretching avoids expensive KDF work on Workers Free.
// The derived value is a password-equivalent secret; use HTTPS and never persist it.
async function deriveAccountPassword(password,salt){
 if(typeof password!=='string'||! /^[a-f0-9]{32}$/.test(salt))throw Error('Thông tin mật khẩu không hợp lệ.');
 const bytes=Uint8Array.from(salt.match(/../g),b=>parseInt(b,16));
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
 const result=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:bytes,iterations:600000},key,256);
 return Array.from(new Uint8Array(result),n=>n.toString(16).padStart(2,'0')).join('');
}
async function accountPasswordCredential(email,password){
 const res=await fetch('/api/auth/parameters',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',body:JSON.stringify({email})});
 const p=await res.json();if(!res.ok)throw Error(p.error||'Không thể xác thực tài khoản.');
 if(p.scheme==='legacy')return password;
 if(p.scheme==='pbkdf2-v1')return deriveAccountPassword(password,p.salt);
 throw Error('Phương thức đăng nhập không được hỗ trợ.');
}
