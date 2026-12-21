/* Explicit opt-in, serialized writes, revision conflict detection and local-first safety. */
const CLOUD_KEY='grandline-d1-sync-v1';
let cloudState={enabled:false,revision:null,dirty:false,paused:false};
try{const saved=JSON.parse(localStorage.getItem(CLOUD_KEY));if(saved&&typeof saved==='object')cloudState={...cloudState,...saved}}catch{}
let cloudLastCheck=0,cloudRetryAfter=0,cloudFailures=0;
let cloudRecovery=false,cloudStarted=false,cloudReady=false,cloudBusy=false,cloudConflict=false,cloudTimer=null,cloudMessage='Chưa lưu trên tài khoản',cloudRemote=false;
const canManageDiary=()=>typeof signedIn!=='undefined'&&signedIn?.canManageLetters===true;
const CLOUD_BASE='grandline-d1-base-v1';
function cloudComparable(value){
 if(Array.isArray(value))return value.map(cloudComparable);
 if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,cloudComparable(value[k])]));
 return value;
}
function cloudContent(value){const copy={...value};delete copy.lastUpdatedAt;delete copy.lastUpdatedBy;return copy}
function cloudEqual(a,b){return JSON.stringify(cloudComparable(a))===JSON.stringify(cloudComparable(b))}
function cloudRememberBase(data,revision){try{localStorage.setItem(CLOUD_BASE,JSON.stringify({revision,data:cloudContent(data)}))}catch{}}
function cloudBase(){try{return JSON.parse(localStorage.getItem(CLOUD_BASE)||'null')}catch{return null}}
function cloudMerge(base,local,remote){
 const ABSENT=Symbol('absent');
 const eq=(a,b)=>a===ABSENT||b===ABSENT?a===b:cloudEqual(a,b);
 const obj=x=>x!==ABSENT&&x!==null&&typeof x==='object'&&!Array.isArray(x);
 const get=(o,k)=>Object.hasOwn(o,k)?o[k]:ABSENT;
 function merge(b,l,r){
  if(eq(l,b))return r;if(eq(r,b)||eq(l,r))return l;
  if(obj(b)&&obj(l)&&obj(r)){
   const out=Object.create(null);for(const k of new Set([...Object.keys(b),...Object.keys(l),...Object.keys(r)])){
    const v=merge(get(b,k),get(l,k),get(r,k));if(v!==ABSENT)out[k]=v;
   }return out;
  }
  const byId=x=>Array.isArray(x)&&x.every(v=>obj(v)&&typeof v.id==='string')&&new Set(x.map(v=>v.id)).size===x.length;
  if(byId(b)&&byId(l)&&byId(r)){
   const bm=Object.fromEntries(b.map(v=>[v.id,v])),lm=Object.fromEntries(l.map(v=>[v.id,v])),rm=Object.fromEntries(r.map(v=>[v.id,v]));
   const out=[];for(const id of new Set([...r.map(v=>v.id),...l.map(v=>v.id),...b.map(v=>v.id)])){const v=merge(get(bm,id),get(lm,id),get(rm,id));if(v!==ABSENT)out.push(v)}return out;
  }throw Error('Dữ liệu cùng thay đổi');
 }
 return merge(cloudContent(base),cloudContent(local),cloudContent(remote));
}
function persistCloud(){try{localStorage.setItem(CLOUD_KEY,JSON.stringify(cloudState))}catch{}}
function updateCloudBadge(){
 const button=document.getElementById('cloudBadge');
 if(button){button.disabled=!canManageDiary();button.textContent=cloudState.enabled?(cloudConflict?'⚠ Xung đột':cloudBusy?'☁ Đang đồng bộ':cloudState.dirty?'☁ Chờ lưu':cloudMessage.startsWith('Có bản mới')?'☁ Có bản mới':cloudReady&&!cloudMessage.startsWith('Chưa đồng bộ')?'☁ D1':'☁ Chưa kết nối'):'☁ Chưa đồng bộ';button.title=cloudMessage;button.setAttribute('aria-label',cloudMessage);button.classList.toggle('cloud-alert',cloudConflict||cloudState.dirty||!cloudState.enabled||!cloudReady||cloudMessage.startsWith('Chưa đồng bộ'))}
 const status=document.getElementById('cloudStatus');if(status)status.textContent=cloudMessage+(localStorage.getItem('grandline-before-d1-pull')?' · Có bản dự phòng trong Cài đặt':'');const detail=document.getElementById('cloudRevision');if(detail)detail.textContent=cloudState.revision?'Phiên bản: '+cloudState.revision.slice(0,8)+(cloudLastCheck?' · Kiểm tra '+new Date(cloudLastCheck).toLocaleTimeString('vi-VN'):''):'Chưa kết nối bản chung';
}
function cloudStatus(message){cloudMessage=message;updateCloudBadge()}
function cloudExportBackup(){const backup=localStorage.getItem('grandline-before-d1-pull');if(!backup){toast('Chưa có bản dự phòng.');return}const archived=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k?.startsWith('grandline-recovery-'))archived.push({key:k,raw:localStorage.getItem(k)})}if(archived.length)download('our-grand-line-recovery.json',JSON.stringify({latest:backup,archived},null,2),'application/json');else download('our-grand-line-before-d1-pull.json',backup,'application/json')}
function cloudSettings(){
 if(!canManageDiary())return '<p id="cloudStatus" role="status">'+esc(cloudMessage)+'</p><small id="cloudRevision">'+esc(cloudState.revision?'Phiên bản: '+cloudState.revision.slice(0,8):'Chưa kết nối bản chung')+'</small><p class="muted">Nhật ký tự lưu và đồng bộ khi có mạng. Có thể tải bản sao để giữ dữ liệu của mình.</p>';
 return '<div class="cloud-panel"><strong>☁ Nhật ký chung · D1</strong><p id="cloudStatus">'+esc(cloudMessage)+'</p><p id="cloudRevision" class="muted">'+esc(cloudState.revision?'Phiên bản: '+cloudState.revision.slice(0,8):'Chưa kết nối bản chung')+'</p><small>Database là nguồn dữ liệu chính. Thay đổi được gửi tự động khi lưu.</small></div>';
}
async function cloudRequest(method,data,knownRevision=null){
 const path='/api/diary'+(method==='GET'&&knownRevision?'?revision='+encodeURIComponent(knownRevision):'');
 const response=await fetch(path,{method,credentials:'same-origin',cache:'no-store',...(data?{headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})});
 let payload={};try{payload=await response.json()}catch{}
 if(response.status===401){location.replace('/login.html');throw Error('Phiên đăng nhập đã hết hạn.')}
 if(!response.ok){const error=new Error(payload.error||'CSDL chưa truy cập được');error.status=response.status;throw error}return payload;
}
function cloudQueue(){
 if(!cloudStarted)return;
 cloudState.dirty=true;persistCloud();updateCloudBadge();
 if(cloudReady&&!cloudConflict){clearTimeout(cloudTimer);cloudTimer=setTimeout(cloudFlush,350)}
}
async function cloudFlush(){
 if(!cloudState.enabled||!cloudReady||cloudBusy||cloudConflict||!cloudState.dirty||storageReadFailed||Date.now()<cloudRetryAfter)return;
 const errors=relationErrors(d);if(errors.length){cloudStatus('Chưa đồng bộ: '+errors[0]);return}
 cloudBusy=true;cloudStatus('Đang lưu vào D1…');
 const snapshot=JSON.stringify(d);
 try{
  const result=await cloudRequest('PUT',{revision:cloudState.revision,data:JSON.parse(snapshot)});
  cloudFailures=0;cloudRetryAfter=0;cloudLastCheck=Date.now();cloudState.revision=result.revision;cloudRememberBase(JSON.parse(snapshot),result.revision);
  cloudState.dirty=JSON.stringify(d)!==snapshot;
  persistCloud();cloudRemote=true;cloudStatus(cloudState.dirty?'Có thay đổi đang chờ lưu':'Đã đồng bộ CSDL riêng tư');
 }catch(error){
  cloudState.dirty=true;persistCloud();
  cloudFailures++;cloudRetryAfter=Date.now()+Math.min(60000,3000*2**Math.min(cloudFailures-1,5));
  if(error.status===409){cloudStatus('Có bản mới trên D1 · chờ kiểm tra thay đổi');setTimeout(()=>cloudInitialize(true),Math.max(0,cloudRetryAfter-Date.now()))}
  else cloudStatus('Chưa đồng bộ: '+error.message);
 }finally{cloudBusy=false;updateCloudBadge()}
 if(cloudState.enabled&&!cloudConflict&&cloudState.dirty&&cloudMessage==='Có thay đổi đang chờ lưu')cloudQueue();
}
// Legacy manual snapshot operations are disabled for both accounts.
// Backups remain available for recovery; never replace the entire D1 journal from a browser.
function cloudEnable(){return false}
function cloudPull(){return false}
function cloudPause(){return false}
function cloudRetry(){return false}
function cloudCanApplyRemote(){
 const active=document.activeElement;
 return !document.querySelector('dialog[open]')&&!(active&&active.matches('input,select,textarea,[contenteditable="true"]'));
}
async function cloudInitialize(force=false){
 if(cloudBusy||!cloudState.enabled||cloudConflict||storageReadFailed||Date.now()<cloudRetryAfter)return;
 if(!force&&Date.now()-cloudLastCheck<30000){if(cloudState.dirty)cloudFlush();return}
 cloudLastCheck=Date.now();
 cloudBusy=true;cloudStatus('Đang kiểm tra phiên bản D1…');
 try{
  const savedBase=cloudBase();
  if(!cloudState.dirty&&savedBase?.revision===cloudState.revision&&!cloudEqual(cloudContent(d),savedBase.data)){cloudState.dirty=true;persistCloud()}
  const remote=await cloudRequest('GET',null,savedBase?.revision===cloudState.revision?cloudState.revision:null);
  if(remote.unchanged){cloudReady=true;cloudRemote=true;if(!cloudState.dirty){cloudFailures=0;cloudRetryAfter=0}cloudStatus(cloudState.dirty?'Chờ lưu thay đổi cục bộ':'Đã đồng bộ CSDL riêng tư');return}
  if(!remote.data&&cloudState.revision){cloudConflict=true;cloudStatus('Không tìm thấy bản D1 trước đó. Dữ liệu cục bộ được giữ.');return}
  if(remote.revision!==cloudState.revision){
    if(cloudState.dirty){
      if(!cloudCanApplyRemote()){cloudStatus('Có bản mới trên D1 · cập nhật sau khi thao tác');return}
      const base=cloudBase();
      try{
       if(!remote.data||!base||base.revision!==cloudState.revision)throw Error('Thiếu bản đối chiếu');
       const remoteData=readDiaryData(remote.data,defaults()),merged=readDiaryData(cloudMerge(base.data,d,remoteData),defaults());
       if(relationErrors(merged).length)throw Error('Dữ liệu liên kết xung đột');
       localStorage.setItem('grandline-before-d1-pull',JSON.stringify(d));localStorage.setItem(key,JSON.stringify(merged));d=merged;
       cloudState.revision=remote.revision;cloudRememberBase(remoteData,remote.revision);persistCloud();cloudReady=true;cloudStatus('Đã hợp nhất thay đổi · chờ lưu');render();
      }catch{cloudConflict=true;cloudStatus('Có thay đổi trùng nhau. Dữ liệu trên thiết bị được giữ; hãy tải bản sao để đối chiếu.');return}
    }else
    if(remote.data){
      if(!cloudCanApplyRemote()){cloudStatus('Có bản mới trên D1 · cập nhật sau khi thao tác');return}
      const next=readDiaryData(remote.data,defaults());if(relationErrors(next).length)throw Error('Bản D1 có lỗi liên kết.');
      d=next;storageReadFailed=false;localStorage.setItem(key,JSON.stringify(d));cloudState.revision=remote.revision;cloudRememberBase(next,remote.revision);persistCloud();if(page!=='settings'||voyageSettingsTab!=='appearance')render();
    }
  }
  if(remote.data&&!cloudState.dirty)cloudRememberBase(readDiaryData(remote.data,defaults()),remote.revision);
  cloudReady=true;cloudRemote=!!remote.data;if(!cloudState.dirty){cloudFailures=0;cloudRetryAfter=0}cloudStatus(cloudState.dirty?'Chờ lưu thay đổi cục bộ':'Đã đồng bộ CSDL riêng tư');
 }catch(error){cloudFailures++;cloudRetryAfter=Date.now()+Math.min(60000,3000*2**Math.min(cloudFailures-1,5));cloudStatus('Chưa đồng bộ: '+error.message)}
 finally{cloudBusy=false;updateCloudBadge();if(cloudReady&&cloudState.dirty&&!cloudConflict&&!cloudMessage.startsWith('Có bản mới'))cloudFlush()}
}
// No diary polling while idle. Coalesce focus, navigation and interaction events.
function cloudOnActivity(resume=false){
 if(document.hidden||cloudBusy||cloudConflict||!cloudCanApplyRemote()||Date.now()-cloudLastCheck<(resume?5000:30000)||Date.now()<cloudRetryAfter)return;
 if(cloudStarted&&cloudState.enabled)cloudInitialize(resume);
 else if(typeof signedIn!=='undefined'&&signedIn){cloudLastCheck=Date.now();cloudJoinFreshDevice()}
}
document.addEventListener('DOMContentLoaded',updateCloudBadge);
window.addEventListener('focus',()=>cloudOnActivity(true));
window.addEventListener('online',()=>{cloudRetryAfter=0;cloudLastCheck=0;cloudOnActivity(true)});
window.addEventListener('pageshow',()=>cloudOnActivity(true));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)cloudOnActivity(true);else if(cloudState.dirty)cloudFlush()});
document.addEventListener('pointerup',()=>cloudOnActivity());
document.addEventListener('keydown',()=>cloudOnActivity());
// D1-first boot. A device with legacy local-only data keeps a separate recovery copy.
async function cloudJoinFreshDevice(){
 if(cloudBusy||cloudStarted||typeof signedIn==='undefined'||!signedIn)return;
 cloudBusy=true;cloudLastCheck=Date.now();cloudStatus('Đang tải nhật ký chung từ D1…');
 try{
  const remote=await cloudRequest('GET');
  if(!remote.data){
   if(cloudState.revision||hadLocalDiaryAtBoot||storageReadFailed){cloudStatus('Chưa tìm thấy nhật ký D1. Bản cục bộ được giữ; không tự ghi đè.');return}
   ensureFavoriteRecords();cloudState={enabled:true,revision:null,dirty:true};persistCloud();cloudReady=true;cloudStarted=true;cloudRemote=false;
   cloudStatus('Đang tạo nhật ký chung');render();return;
  }
  const next=readDiaryData(remote.data,defaults());if(relationErrors(next).length)throw Error('Bản D1 có lỗi liên kết.');
  const old=localStorage.getItem(key);
  if(storageReadFailed){if(old)localStorage.setItem('grandline-before-d1-pull',old)}
  else if(hadLocalDiaryAtBoot&&!cloudEqual(cloudContent(d),cloudContent(next))){
   if(cloudState.enabled&&cloudState.dirty&&cloudState.revision===remote.revision){
    cloudReady=true;cloudStarted=true;cloudRememberBase(next,remote.revision);cloudStatus('Có thay đổi đang chờ lưu');render();return;
   }
   const base=cloudBase();
   if(cloudState.enabled&&cloudState.dirty&&base?.revision===cloudState.revision){
    try{
     const merged=readDiaryData(cloudMerge(base.data,d,next),defaults());if(relationErrors(merged).length)throw Error('Xung đột');
     localStorage.setItem('grandline-before-d1-pull',JSON.stringify(d));localStorage.setItem(key,JSON.stringify(merged));d=merged;
     cloudState={enabled:true,revision:remote.revision,dirty:true};cloudRememberBase(next,remote.revision);persistCloud();cloudReady=true;cloudStarted=true;cloudStatus('Đã hợp nhất thay đổi · chờ lưu');render();return;
    }catch{}
   }
   // Preserve a differing legacy or conflicted snapshot before showing the shared database.
   // Repeated boot must never overwrite a previous recovery backup.
   if(old&&(!cloudState.enabled||cloudState.dirty||!base||!cloudEqual(cloudContent(d),base.data))){
    const prior=localStorage.getItem('grandline-before-d1-pull');
    if(prior&&prior!==old)localStorage.setItem('grandline-recovery-'+Date.now(),old);
    else localStorage.setItem('grandline-before-d1-pull',old);
    cloudRecovery=true;
   }
  }
  localStorage.setItem(key,JSON.stringify(next));d=next;storageReadFailed=false;
  cloudState={enabled:true,revision:remote.revision,dirty:false};cloudRememberBase(next,remote.revision);persistCloud();cloudReady=true;cloudStarted=true;cloudConflict=false;cloudRemote=true;
  cloudStatus('Đã tải nhật ký D1'+(cloudRecovery?' · Có bản cục bộ đã sao lưu':''));render();
 }catch(error){cloudStatus('Chưa tải được D1: '+error.message)}
 finally{cloudBusy=false;updateCloudBadge();if(cloudStarted&&cloudState.dirty)cloudFlush()}
}
function openCloudSettings(){if(!canManageDiary())return;voyageSettingsTab='privacy';go('settings')}


