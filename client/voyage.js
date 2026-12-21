/* Device cache + separate per-account appearance preferences. */
const VOYAGE_PREF_KEY='grandline-voyage-v1';
const voyageThemes={island:['Đảo bình yên','Bến cảng màu nước'],sea:['Biển sớm','Xanh ngọc dịu nhẹ'],sunset:['Hải trình hoàng hôn','Ánh vàng ấm áp'],paper:['Nhật ký hải trình','Nền giấy tối giản'],moon:['Vịnh ánh trăng','Xanh tím êm dịu'],coral:['Bờ biển san hô','Hồng đào nhẹ nhàng'],mist:['Hải đảo sương sớm','Xanh bạc thanh mát'],auto:['Theo ngày','Luân phiên mỗi ngày']};
const voyageDefaults={theme:'island',intensity:'soft',motion:true,avatar:'khue'};
function cleanVoyagePrefs(x){return {theme:Object.hasOwn(voyageThemes,x?.theme)?x.theme:'island',intensity:['soft','medium','clear'].includes(x?.intensity)?x.intensity:'soft',motion:typeof x?.motion==='boolean'?x.motion:true,avatar:['khue','classic','bonney','jinbe'].includes(x?.avatar)?x.avatar:'khue'}}
function readVoyageCache(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}}
let voyagePrefs=cleanVoyagePrefs(readVoyageCache(VOYAGE_PREF_KEY)),voyageSettingsTab='appearance',voyageAccountKey='',voyagePending=false,voyageBusy=false,voyageLoading=false,voyageSeq=0,voyageStatus='Lưu trên thiết bị này';
function applyVoyageTheme(){
 const themes=Object.keys(voyageThemes).filter(k=>k!=='auto');
 const date=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Ho_Chi_Minh'});
 const t=voyagePrefs.theme==='auto'?themes[Math.floor(Date.parse(date)/86400000)%themes.length]||themes[0]:voyagePrefs.theme;
 const el=document.documentElement;el.dataset.voyageTheme=t;el.dataset.voyageIntensity=voyagePrefs.intensity;el.dataset.voyageMotion=voyagePrefs.motion?'on':'off';el.dataset.voyageAvatar=voyagePrefs.avatar;
}
function updateVoyageUI(){
 applyVoyageTheme();
 document.querySelectorAll('[data-voyage-theme]').forEach(b=>{const selected=b.dataset.voyageTheme===voyagePrefs.theme;b.classList.toggle('chosen',selected);b.setAttribute('aria-pressed',String(selected))});
 document.querySelectorAll('[data-voyage-intensity]').forEach(b=>{const selected=b.dataset.voyageIntensity===voyagePrefs.intensity;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected))});
 const motion=document.querySelector('[data-voyage-motion]');if(motion){motion.classList.toggle('on',voyagePrefs.motion);motion.setAttribute('aria-checked',String(voyagePrefs.motion))}
 const avatar=document.getElementById('voyageAvatar');if(avatar)avatar.value=voyagePrefs.avatar;
 const status=document.getElementById('voyageSaveStatus');if(status)status.textContent=voyageStatus;
}
function persistVoyage(){
 try{localStorage.setItem(VOYAGE_PREF_KEY,JSON.stringify(voyagePrefs));if(voyageAccountKey)localStorage.setItem(voyageAccountKey,JSON.stringify({prefs:voyagePrefs,pending:voyagePending}));return true}catch{return false}
}
function setVoyagePref(k,v){
 if(!Object.hasOwn(voyageDefaults,k))return;
 voyagePrefs=cleanVoyagePrefs({...voyagePrefs,[k]:v});voyageSeq++;voyagePending=true;
 voyageStatus=persistVoyage()?'Đã lưu trên thiết bị · '+(voyageAccountKey?'đang đồng bộ':'chờ tài khoản'):'Chưa lưu được trên thiết bị';
 updateVoyageUI();flushVoyagePrefs();
}
async function voyageRequest(method,prefs){const r=await fetch('/api/appearance',{method,credentials:'same-origin',cache:'no-store',...(prefs?{headers:{'Content-Type':'application/json'},body:JSON.stringify(prefs)}:{})});if(!r.ok)throw Error('Không lưu được giao diện');return r.json()}
async function loadVoyageAccount(identity){
 if(!identity?.email)return;
 const accountKey=VOYAGE_PREF_KEY+':'+identity.email.toLowerCase();
 if(voyageAccountKey===accountKey)return;
 voyageAccountKey=accountKey;voyageLoading=true;
 const cache=readVoyageCache(accountKey);
 if(cache?.prefs&&!voyagePending){voyagePrefs=cleanVoyagePrefs(cache.prefs);voyagePending=cache.pending===true}
 const seq=voyageSeq;updateVoyageUI();
 try{const remote=await voyageRequest('GET');
  if(accountKey!==voyageAccountKey)return;
  if(!voyagePending&&seq===voyageSeq){if(remote.prefs){voyagePrefs=cleanVoyagePrefs(remote.prefs);voyageStatus='Đã lưu trên tài khoản'}else{voyagePending=true}}
  persistVoyage();
 }catch{voyageStatus='Dùng bản lưu thiết bị · chưa kết nối tài khoản'}
 finally{voyageLoading=false;updateVoyageUI();if(voyagePending)flushVoyagePrefs()}
}
async function flushVoyagePrefs(){
 if(!voyageAccountKey||voyageLoading||voyageBusy||!voyagePending)return;
 voyageBusy=true;const seq=voyageSeq,accountKey=voyageAccountKey,prefs={...voyagePrefs};let ok=false;
 try{await voyageRequest('POST',prefs);ok=true;
  if(accountKey===voyageAccountKey&&seq===voyageSeq){voyagePending=false;voyageStatus='Đã lưu trên tài khoản';persistVoyage()}
 }catch{if(accountKey===voyageAccountKey){voyageStatus=persistVoyage()?'Đã lưu thiết bị · chờ đồng bộ':'Chưa lưu được · thử lại khi có mạng'}}
 finally{voyageBusy=false;updateVoyageUI();if(ok&&voyagePending)flushVoyagePrefs()}
}
window.addEventListener('online',flushVoyagePrefs);
window.addEventListener('focus',flushVoyagePrefs);
function voyageOwnerActions(){return (canOpenLetters()?'<div class="greeting-owner-actions"><button type="button" class="secret-letter-button" data-letter-action="greeting-manage">☀️ Lời chúc tự động</button><button type="button" class="secret-letter-button" data-letter-action="manage">💌 Thiệp sự kiện</button>'+ownerPasswordButton()+'</div>':'')}
function refreshVoyageAccountActions(){const node=document.getElementById('voyageOwnerActions');if(node)node.innerHTML=voyageOwnerActions()}
function voyageSettings(){
 const tabs=[['appearance','Giao diện'],['care','Checklist chăm sóc'],['notices','Nhắc nhở'],['privacy',canManageDiary()?'Riêng tư':'Bản sao']];
 return '<div class="voyage-settings"><div class="voyage-settings-top"><img src="app-icon-192.png" alt=""><div><h2>Quản lý hải trình</h2><p>Tùy chỉnh không gian của hai đứa</p></div>'+'<div id="voyageOwnerActions">'+voyageOwnerActions()+'</div>'+'</div><div class="voyage-settings-tabs" role="group" aria-label="Mục cài đặt">'+tabs.map(([id,name])=>'<button type="button" class="'+(voyageSettingsTab===id?'active':'')+'" aria-pressed="'+(voyageSettingsTab===id)+'" data-voyage-tab="'+id+'">'+name+'</button>').join('')+'</div><div data-voyage-panel="'+voyageSettingsTab+'">'+(voyageSettingsTab==='appearance'?appearancePanel():voyageSettingsTab==='care'?careTemplatePanel():notificationSettings())+'</div></div>';
}
function appearancePanel(){
 return '<section class="card voyage-panel"><h2>Background hải trình</h2><p class="muted">Chọn cảnh nền. Nội dung luôn có lớp nền sáng dễ đọc.</p><div class="theme-grid">'+Object.entries(voyageThemes).map(([id,[name,desc]])=>'<button type="button" class="theme-choice '+(voyagePrefs.theme===id?'chosen':'')+'" data-voyage-theme="'+id+'" aria-pressed="'+(voyagePrefs.theme===id)+'"><span class="theme-art theme-'+id+'"></span><strong>'+name+'</strong><small>'+desc+'</small></button>').join('')+'</div><div class="setting-row intensity-row"><div><strong>Độ rõ của nền</strong><small id="voyageSaveStatus" role="status">'+esc(voyageStatus)+'</small></div><div class="intensity-options" role="group" aria-label="Độ rõ của nền">'+[['soft','Dịu mắt'],['medium','Vừa'],['clear','Rõ']].map(([id,label])=>'<button type="button" data-voyage-intensity="'+id+'" class="'+(voyagePrefs.intensity===id?'active':'')+'" aria-pressed="'+(voyagePrefs.intensity===id)+'">'+label+'</button>').join('')+'</div></div><div class="setting-row"><div><strong>Hiệu ứng chuyển động</strong><small>Thuyền và sóng khi tải trang</small></div><button type="button" role="switch" aria-label="Hiệu ứng chuyển động" aria-checked="'+voyagePrefs.motion+'" class="setting-switch '+(voyagePrefs.motion?'on':'')+'" data-voyage-motion><span></span></button></div></section>'+
 '<section class="card voyage-panel"><h2>Thuyền viên đặc biệt</h2><div class="crew-preview"><img src="khue-nha.webp" alt="Chân dung minh họa Khuê Nhã"><div><h3>'+esc(d.profile.name||'Khuê Nhã')+'</h3><p>Chân dung riêng của hải trình</p><button class="mini" data-go="profile">Chỉnh hồ sơ</button></div></div><div class="setting-row"><strong>Avatar thanh điều hướng</strong><select id="voyageAvatar" aria-label="Avatar thanh điều hướng">'+[['khue','Khuê Nhã'],['classic','Biểu tượng trước đây'],['bonney','Bonney'],['jinbe','Jinbe']].map(([id,label])=>'<option value="'+id+'" '+(voyagePrefs.avatar===id?'selected':'')+'>'+label+'</option>').join('')+'</select></div><div class="setting-row"><div><strong>Logo & biểu tượng ứng dụng</strong><small>Logo cố định trên web và màn hình chính</small></div><img class="fixed-logo-preview" src="app-icon-192.png" alt="Logo"></div><p class="note">iPhone: mở web bằng Safari → Chia sẻ → Thêm vào MH chính.</p></section>';
}
function careTemplatePanel(){
 return '<section class="card voyage-panel"><h2>Việc chăm sóc theo giai đoạn</h2><p class="muted">Thêm, sửa, sắp xếp hoặc bỏ việc gợi ý. Mẫu dùng chung khi nhật ký đã đồng bộ; lịch sử đã ghi không bị xoá.</p><div class="care-template-grid">'+Object.entries(carePhaseLabel).map(([phase,name])=>{const rows=careRows(phase);return '<article class="care-template-card"><span class="care-phase '+phase+'">'+name+'</span><strong>'+rows.length+' việc</strong><ul>'+rows.slice(0,3).map(r=>'<li>'+esc(r.text)+'</li>').join('')+'</ul><button type="button" class="mini" data-care-edit="'+phase+'">Chỉnh checklist</button></article>'}).join('')+'</div></section>';
}
function openCareTemplate(phase){
 if(!cloudStarted||!Object.hasOwn(carePhaseLabel,phase))return;
 const rows=careRows(phase);
 const rowHtml=r=>'<div class="template-row" data-template-id="'+esc(r.id)+'"><input aria-label="Nội dung việc" type="text" maxlength="160" required value="'+esc(r.text)+'"><button type="button" class="mini" aria-label="Di chuyển lên" data-template-up>↑</button><button type="button" class="mini" aria-label="Di chuyển xuống" data-template-down>↓</button><button type="button" class="mini" aria-label="Bỏ việc" data-template-remove>×</button></div>';
 modal('Checklist · '+carePhaseLabel[phase],'<p class="muted">Chỉnh danh sách mặc định cho giai đoạn này. Tối đa 15 việc.</p><div id="careTemplateRows">'+rows.map(rowHtml).join('')+'</div><div class="actions"><button type="button" class="secondary" data-template-add>+ Thêm việc</button><button type="button" class="mini" data-template-reset>Về mẫu ban đầu</button></div>',(_x,f)=>{
  const next=[...f.querySelectorAll('.template-row')].map(el=>({id:el.dataset.templateId,text:el.querySelector('input').value.trim()}));
  if(next.length>15||next.some(r=>!validCareId(r.id)||!r.text||r.text.length>160)){toast('Kiểm tra nội dung việc');return false}
  // Snapshot old labels before edits to keep existing historical checkmarks understandable.
  for(const [date,state] of Object.entries(d.periodCare||{}))if(state&&typeof state==='object')for(const row of rows)if(state[row.id]===true&&!state.labels?.[row.id]){state.labels={...(state.labels||{}),[row.id]:careActions[row.id]?.[1]||row.text}}
  d.careTemplates[phase]=next;return 'Đã lưu checklist';
 });
 const f=document.getElementById('modalForm'),list=document.getElementById('careTemplateRows');
 f.onclick=e=>{const b=e.target.closest('button');if(!b)return;const row=b.closest('.template-row');if(b.hasAttribute('data-template-add')){if(list.children.length>=15){toast('Tối đa 15 việc');return}list.insertAdjacentHTML('beforeend',rowHtml({id:'custom-'+uid(),text:''}));list.lastElementChild.querySelector('input').focus()}else if(row&&b.hasAttribute('data-template-remove'))row.remove();else if(row&&b.hasAttribute('data-template-up')&&row.previousElementSibling)list.insertBefore(row,row.previousElementSibling);else if(row&&b.hasAttribute('data-template-down')&&row.nextElementSibling)list.insertBefore(row.nextElementSibling,row);else if(b.hasAttribute('data-template-reset')){if(confirm('Khôi phục mẫu gợi ý ban đầu? Nhấn Lưu để áp dụng.'))list.innerHTML=careTaskIds[phase].map(id=>rowHtml({id,text:careActions[id][1]})).join('')}};
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-voyage-tab],[data-voyage-theme],[data-voyage-intensity],[data-voyage-motion],[data-care-edit]');if(!b)return;if(b.dataset.voyageTab){voyageSettingsTab=b.dataset.voyageTab;render()}else if(b.dataset.voyageTheme&&Object.hasOwn(voyageThemes,b.dataset.voyageTheme))setVoyagePref('theme',b.dataset.voyageTheme);else if(b.dataset.voyageIntensity)setVoyagePref('intensity',b.dataset.voyageIntensity);else if(b.hasAttribute('data-voyage-motion'))setVoyagePref('motion',!voyagePrefs.motion);else if(b.dataset.careEdit)openCareTemplate(b.dataset.careEdit)});
document.addEventListener('change',e=>{if(e.target.id==='voyageIntensity')setVoyagePref('intensity',e.target.value);if(e.target.id==='voyageAvatar')setVoyagePref('avatar',e.target.value)});
applyVoyageTheme();
