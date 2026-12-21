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
