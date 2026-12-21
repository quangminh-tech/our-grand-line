/* Explicit opt-in, serialized writes, revision conflict detection and local-first safety. */
const CLOUD_KEY='grandline-d1-sync-v1';
let cloudState={enabled:false,revision:null,dirty:false,paused:false};
try{const saved=JSON.parse(localStorage.getItem(CLOUD_KEY));if(saved&&typeof saved==='object')cloudState={...cloudState,...saved}}catch{}
let cloudReady=false,cloudBusy=false,cloudConflict=false,cloudTimer=null,cloudMessage='Chưa lưu trên tài khoản',cloudRemote=false;
function persistCloud(){try{localStorage.setItem(CLOUD_KEY,JSON.stringify(cloudState))}catch{}}
function updateCloudBadge(){
 const button=document.getElementById('cloudBadge');
 if(button){button.textContent=cloudState.enabled?(cloudConflict?'⚠ Xung đột':cloudBusy?'☁ Đang đồng bộ':cloudState.dirty?'☁ Chờ lưu':cloudMessage.startsWith('Có bản mới')?'☁ Có bản mới':cloudReady&&!cloudMessage.startsWith('Chưa đồng bộ')?'☁ D1':'☁ Chưa kết nối'):'☁ Chưa đồng bộ';button.title=cloudMessage;button.setAttribute('aria-label',cloudMessage);button.classList.toggle('cloud-alert',cloudConflict||cloudState.dirty||!cloudState.enabled||!cloudReady||cloudMessage.startsWith('Chưa đồng bộ'))}
 const status=document.getElementById('cloudStatus');if(status)status.textContent=cloudMessage;
}
function cloudStatus(message){cloudMessage=message;updateCloudBadge()}
function cloudExportBackup(){const backup=localStorage.getItem('grandline-before-d1-pull');if(backup)download('our-grand-line-before-d1-pull.json',backup,'application/json');else toast('Chưa có bản dự phòng trước đồng bộ.')}
function cloudSettings(){
 return '<div class="cloud-panel"><strong>☁ CSDL riêng tư · D1</strong><p id="cloudStatus">'+esc(cloudMessage)+'</p><small>'+(cloudState.enabled?'Thay đổi được lưu cục bộ trước, rồi đồng bộ vào nhật ký D1 chung của hai tài khoản.':'Chưa gửi nhật ký tới CSDL. Có thể bật đồng bộ sau khi được em đồng ý.')+'</small><div class="actions">'+(!cloudState.enabled?btn('Bật đồng bộ D1','cloudEnable'):btn('Đồng bộ lại','cloudRetry','secondary')+btn('Tạm dừng','cloudPause','mini'))+btn('Tải dữ liệu từ D1','cloudPull','secondary')+(localStorage.getItem('grandline-before-d1-pull')?btn('Tải bản dự phòng','cloudBackup','mini'):'')+'</div></div>';
}
async function cloudRequest(method,data){
 const response=await fetch('/api/diary',{method,credentials:'same-origin',cache:'no-store',...(data?{headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})});
 let payload={};try{payload=await response.json()}catch{}
 if(response.status===401){location.replace('/login.html');throw Error('Phiên đăng nhập đã hết hạn.')}
 if(!response.ok){const error=new Error(payload.error||'CSDL chưa truy cập được');error.status=response.status;throw error}return payload;
}
function cloudQueue(){
 if(!cloudState.enabled)return;
 cloudState.dirty=true;persistCloud();updateCloudBadge();
 if(cloudReady&&!cloudConflict){clearTimeout(cloudTimer);cloudTimer=setTimeout(cloudFlush,450)}
}
async function cloudFlush(){
 if(!cloudState.enabled||!cloudReady||cloudBusy||cloudConflict||!cloudState.dirty||storageReadFailed)return;
 const errors=relationErrors(d);if(errors.length){cloudStatus('Chưa đồng bộ: '+errors[0]);return}
 cloudBusy=true;cloudStatus('Đang lưu vào D1…');
 const snapshot=JSON.stringify(d);
 try{
  const result=await cloudRequest('PUT',{revision:cloudState.revision,data:JSON.parse(snapshot)});
  cloudState.revision=result.revision;
  cloudState.dirty=JSON.stringify(d)!==snapshot;
  persistCloud();cloudRemote=true;cloudStatus(cloudState.dirty?'Có thay đổi đang chờ lưu':'Đã đồng bộ CSDL riêng tư');
 }catch(error){
  cloudState.dirty=true;persistCloud();
  if(error.status===409){cloudConflict=true;cloudStatus('Có bản nhật ký mới trên tài khoản. Bản thiết bị được giữ.');toast('Có thay đổi trên thiết bị khác. Vào Cài đặt để chọn bản nhật ký.')}
  else cloudStatus('Chưa đồng bộ: '+error.message);
 }finally{cloudBusy=false;updateCloudBadge()}
 if(cloudState.enabled&&!cloudConflict&&cloudState.dirty&&cloudMessage==='Có thay đổi đang chờ lưu')cloudQueue();
}
async function cloudEnable(){
 if(cloudBusy)return;
 if(!confirm('Lưu nhật ký riêng tư trên tài khoản để dùng trên nhiều thiết bị? Chỉ tiếp tục nếu Khuê Nhã đồng ý lưu thông tin của em.'))return;
 cloudBusy=true;cloudStatus('Đang kiểm tra CSDL…');
 try{
  const remote=await cloudRequest('GET');
  if(remote.data){
   if(!confirm('Hai đứa đã có nhật ký chung trên D1. Mở bản chung trên thiết bị này? Bản cục bộ sẽ được sao lưu trước.')){cloudRemote=true;cloudStatus('Chưa kết nối nhật ký chung');return}
   const next=readDiaryData(remote.data,defaults());if(relationErrors(next).length)throw Error('Bản D1 có lỗi liên kết.');
   const previous=localStorage.getItem(key);if(previous)localStorage.setItem('grandline-before-d1-pull',previous);
   localStorage.setItem(key,JSON.stringify(next));d=next;storageReadFailed=false;
   cloudState={enabled:true,revision:remote.revision,dirty:false};persistCloud();cloudReady=true;cloudConflict=false;cloudRemote=true;
   cloudStatus('Đã kết nối nhật ký chung');render();toast('Đã đồng bộ nhật ký hai đứa');return
  }
  if(storageReadFailed)throw Error('Cần khôi phục dữ liệu cũ trước khi đồng bộ.');
  ensureFavoriteRecords();const errors=relationErrors(d);if(errors.length)throw Error(errors[0]);
  cloudState={enabled:true,revision:null,dirty:true};persistCloud();cloudReady=true;cloudConflict=false;
  cloudStatus('Đã bật D1, đang chuẩn bị lưu…');
 }catch(error){cloudStatus(error.message);toast(error.message)}
 finally{cloudBusy=false;updateCloudBadge();if(page==='settings'&&voyageSettingsTab!=='appearance')render()}
 if(cloudState.enabled)cloudFlush();
}
async function cloudPull(){
 if(cloudBusy)return;
 if(!confirm('Mở nhật ký đã lưu trên tài khoản? Bản trên thiết bị sẽ được giữ làm bản dự phòng trước.'))return;
 cloudBusy=true;cloudStatus('Đang tải D1…');
 try{
  const remote=await cloudRequest('GET');if(!remote.data)throw Error('CSDL chưa có dữ liệu.');
  const next=readDiaryData(remote.data,defaults());if(relationErrors(next).length)throw Error('Bản D1 có lỗi liên kết.');
  const previous=localStorage.getItem(key);if(previous)localStorage.setItem('grandline-before-d1-pull',previous);
  d=next;storageReadFailed=false;ensureFavoriteRecords();
  localStorage.setItem(key,JSON.stringify(d));
  cloudState={enabled:true,revision:remote.revision,dirty:false};persistCloud();cloudConflict=false;cloudReady=true;cloudRemote=true;
  cloudStatus('Đã tải bản D1');render();toast('Đã mở nhật ký, bản cũ vẫn được sao lưu.');
 }catch(error){cloudStatus(error.message);toast(error.message)}
 finally{cloudBusy=false;updateCloudBadge()}
}
function cloudPause(ask=true){
 if(ask&&!confirm('Tạm dừng đồng bộ? Bản D1 vẫn được giữ nguyên, thay đổi tiếp theo chỉ lưu cục bộ.'))return;
 cloudState.enabled=false;cloudState.paused=true;persistCloud();clearTimeout(cloudTimer);cloudReady=false;cloudConflict=false;cloudStatus('Đã tạm dừng đồng bộ (D1 giữ nguyên)');if(ask&&page==='settings')render();
}
function cloudRetry(){if(!cloudState.enabled)return cloudEnable();if(cloudConflict){toast('Có xung đột. Tải bản D1 sau khi sao lưu hoặc tạm dừng.');return}cloudInitialize()}
function cloudCanApplyRemote(){
 const active=document.activeElement;
 return !document.querySelector('dialog[open]')&&!(active&&active.matches('input,select,textarea,[contenteditable="true"]'));
}
async function cloudInitialize(){
 if(cloudBusy||!cloudState.enabled||cloudConflict)return;
 cloudBusy=true;cloudStatus('Đang kiểm tra phiên bản D1…');
 try{
  const remote=await cloudRequest('GET');
  if(!remote.data&&cloudState.revision){cloudConflict=true;cloudStatus('Không tìm thấy bản D1 trước đó. Dữ liệu cục bộ được giữ.');return}
  if(remote.revision!==cloudState.revision){
    if(cloudState.dirty){cloudConflict=true;cloudStatus('Xung đột phiên bản. Dữ liệu cục bộ được giữ.');return}
    if(remote.data){
      if(!cloudCanApplyRemote()){cloudStatus('Có bản mới trên D1 · cập nhật sau khi thao tác');return}
      const next=readDiaryData(remote.data,defaults());if(relationErrors(next).length)throw Error('Bản D1 có lỗi liên kết.');
      d=next;storageReadFailed=false;localStorage.setItem(key,JSON.stringify(d));cloudState.revision=remote.revision;persistCloud();if(page!=='settings'||voyageSettingsTab!=='appearance')render();
    }
  }
  cloudReady=true;cloudRemote=!!remote.data;cloudStatus(cloudState.dirty?'Chờ lưu thay đổi cục bộ':'Đã đồng bộ CSDL riêng tư');
 }catch(error){cloudStatus('Chưa đồng bộ: '+error.message)}
 finally{cloudBusy=false;updateCloudBadge()}
 if(cloudReady&&cloudState.dirty&&!cloudConflict)cloudFlush();
}
document.addEventListener('DOMContentLoaded',()=>{updateCloudBadge();if(cloudState.enabled)cloudInitialize()});
window.addEventListener('focus',()=>{if(cloudState.enabled&&!cloudConflict&&!cloudBusy)cloudInitialize()});
window.addEventListener('online',()=>{if(cloudState.enabled&&!cloudConflict)cloudInitialize()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&cloudState.enabled&&!cloudConflict)cloudInitialize()});
setInterval(()=>{if(!document.hidden&&cloudState.enabled&&!cloudConflict&&!cloudBusy&&cloudCanApplyRemote())cloudInitialize()},20000);
// Fresh device: authenticated users can read the already existing shared D1 diary.
async function cloudJoinFreshDevice(){
 if(cloudState.enabled||cloudState.paused||cloudBusy||storageReadFailed||hadLocalDiaryAtBoot)return;
 cloudBusy=true;cloudStatus('Đang tìm nhật ký chung…');
 const bootSnapshot=JSON.stringify(d);
 try{
  const remote=await cloudRequest('GET');
  if(!remote.data||hadLocalDiaryAtBoot||JSON.stringify(d)!==bootSnapshot||!cloudCanApplyRemote()){cloudStatus('Chưa đồng bộ · mở Cài đặt');return}
  const next=readDiaryData(remote.data,defaults());if(relationErrors(next).length)throw Error('Bản D1 có lỗi liên kết.');
  localStorage.setItem(key,JSON.stringify(next));d=next;cloudState={enabled:true,revision:remote.revision,dirty:false};persistCloud();cloudReady=true;cloudConflict=false;cloudRemote=true;
  cloudStatus('Đã kết nối nhật ký chung');if(page!=='settings'||voyageSettingsTab!=='appearance')render();
 }catch(error){cloudStatus('Chưa đồng bộ: '+error.message)}
 finally{cloudBusy=false;updateCloudBadge()}
}
function openCloudSettings(){voyageSettingsTab='privacy';go('settings')}


function accountConsentNudge(){
 if(cloudState.enabled||storageReadFailed||localStorage.getItem('grandline-account-storage-seen'))return;
 const el=document.getElementById('noticePopup');if(!el||!el.hidden||document.querySelector('#modal').open)return;
 localStorage.setItem('grandline-account-storage-seen','1');
 el.innerHTML='<div class="notice-icon">'+char(1)+'</div><div class="flex1"><strong>Lưu nhật ký trên tài khoản</strong><small>Để xem trên điện thoại và máy tính. Chỉ bật khi Khuê Nhã đồng ý.</small><div class="actions">'+btn('Bật lưu','accountEnable','mini')+btn('Để sau','noticeClose','mini')+'</div></div>';el.hidden=false;
}
document.addEventListener('DOMContentLoaded',()=>setTimeout(accountConsentNudge,3500));
