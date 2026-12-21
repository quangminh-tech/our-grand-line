// Authority comes from the authenticated Worker session, never a request body or header.
const LETTER_OWNER='quangminh.lkc@gmail.com';
const canManageLetters=identity=>identity?.email===LETTER_OWNER;
const LETTER_TZ=7*3600*1000;
const LETTER_THEMES=['rose','ocean','gold'];
function letterDate(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))return null;
 const parsed=Date.parse(value+':00+07:00');
 return Number.isFinite(parsed)&&new Date(parsed+LETTER_TZ).toISOString().slice(0,16)===value?parsed:null;
}
const letterCadence=row=>row.cadence||row.repeat_mode;
const LETTER_OCCASIONS=['custom','welcome','week','month','birthday','holiday','newyear','valentine','women','oct20','christmas','care','special'];
function calendarLetterAt(row,now,offset=0){
 const a=new Date(row.due_at+LETTER_TZ),c=new Date(now+LETTER_TZ),yearly=letterCadence(row)==='yearly';
 const y=c.getUTCFullYear()+(yearly?offset:0),m=yearly?a.getUTCMonth():c.getUTCMonth()+offset;
 const last=new Date(Date.UTC(y,m+1,0)).getUTCDate();
 return Date.UTC(y,m,Math.min(last,a.getUTCDate()),a.getUTCHours(),a.getUTCMinutes())-LETTER_TZ;
}
function letterOccurrence(row,now=Date.now()){
 if(row.due_at>now)return null;
 const repeat=letterCadence(row);
 if(repeat==='once')return row.due_at;
 if(repeat==='weekly')return row.due_at+Math.floor((now-row.due_at)/604800000)*604800000;
 let occurrence=calendarLetterAt(row,now);
 if(occurrence>now)occurrence=calendarLetterAt(row,now,-1);
 return Math.max(row.due_at,occurrence);
}
function nextLetterOccurrence(row,now=Date.now()){
 if(row.due_at>now)return row.due_at;
 const repeat=letterCadence(row);
 if(repeat==='once')return null;
 if(repeat==='weekly')return letterOccurrence(row,now)+604800000;
 const next=calendarLetterAt(row,now);
 return next>now?next:calendarLetterAt(row,now,1);
}
function letterView(row,now,manage=false){
 const occurrence=letterOccurrence(row,now),read=occurrence!==null&&row.opened_occurrence>=occurrence;
 const out={id:row.id,title:row.title,message:row.message,theme:row.theme,occasion:row.occasion||'custom',occurrence,read};
 return manage?{...out,dueAt:row.due_at,repeat:letterCadence(row),nextAt:nextLetterOccurrence(row,now),editable:row.due_at>now}:out;
}
async function readLetterInput(request){
 const reader=request.body?.getReader();if(!reader)return null;
 let size=0,parts=[];
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>12000){await reader.cancel();return null}parts.push(value)}
 const value=JSON.parse(await new Blob(parts).text());return isObject(value)?value:null}catch{return null}
}
async function lettersApi(request,env,cfg,identity,path){
 const owner=canManageLetters(identity),manage=path==='/api/letters/manage',now=Date.now();
 const recipient=cfg.users.find(u=>u.email!==LETTER_OWNER)?.email;
 if(manage&&!owner)return json({error:'Không có quyền quản lý.'},403);
 if(!manage&&(owner||identity.email!==recipient||!cfg.users.some(u=>u.email===LETTER_OWNER)))return json({error:'Không có quyền truy cập.'},403);
 if(request.method==='GET'){
  if(manage){
   const {results}=await env.DB.prepare('SELECT * FROM surprise_letters WHERE sender=? AND recipient=? ORDER BY due_at DESC').bind(LETTER_OWNER,recipient).all();
   return json({letters:results.map(r=>letterView(r,now,true))});
  }
  const {results}=await env.DB.prepare('SELECT * FROM surprise_letters WHERE sender=? AND recipient=? AND due_at<=? ORDER BY due_at ASC').bind(LETTER_OWNER,identity.email,now).all();
  return json({eventPopup:(await getGreetingSettings(env)).config.eventPopup,letters:results.map(r=>letterView(r,now)).sort((a,b)=>Number(b.occasion==='welcome')-Number(a.occasion==='welcome')||a.occurrence-b.occurrence)});
 }
 if(!safePost(request))return json({error:'Yêu cầu không hợp lệ.'},403);
 const input=await readLetterInput(request);
 if(!input)return json({error:'Nội dung không hợp lệ hoặc quá dài.'},400);
 if(!manage){
  if(input.action!=='read'||typeof input.id!=='string'||!Number.isSafeInteger(input.occurrence))return json({error:'Yêu cầu không hợp lệ.'},400);
  const row=await env.DB.prepare('SELECT * FROM surprise_letters WHERE id=? AND sender=? AND recipient=? AND due_at<=?').bind(input.id,LETTER_OWNER,identity.email,now).first();
  if(!row||letterOccurrence(row,now)!==input.occurrence)return json({error:'Thiệp không còn khả dụng. Hãy tải lại.'},404);
  await env.DB.prepare('UPDATE surprise_letters SET opened_occurrence=? WHERE id=? AND sender=? AND recipient=? AND opened_occurrence<?').bind(input.occurrence,row.id,LETTER_OWNER,identity.email,input.occurrence).run();
  return json({ok:true});
 }
 if(!recipient)return json({error:'Chưa cấu hình người nhận.'},400);
 if(input.action==='delete'&&typeof input.id==='string'){
  await env.DB.prepare('DELETE FROM surprise_letters WHERE id=? AND sender=? AND recipient=?').bind(input.id,LETTER_OWNER,recipient).run();return json({ok:true});
 }
 const title=typeof input.title==='string'?input.title.trim():'',message=typeof input.message==='string'?input.message.trim():'';
 const occasion=LETTER_OCCASIONS.includes(input.occasion)?input.occasion:'custom';
 const legacyRepeat=input.repeat==='monthly'?'monthly':'once';
 const due=input.sendNow===true?Math.floor(now/60000)*60000:letterDate(input.schedule);
 if(!['create','update'].includes(input.action)||!title||title.length>100||!message||message.length>2000||!LETTER_THEMES.includes(input.theme)||(!['once','weekly','monthly','yearly'].includes(input.repeat)||(occasion==='welcome'&&input.repeat!=='once'))||due===null||due<now-366*86400000||due>now+5*366*86400000)return json({error:'Kiểm tra tiêu đề, lời nhắn và ngày gửi.'},400);
 if(input.action==='create'){
  const id=crypto.randomUUID();
  const result=await env.DB.prepare('INSERT INTO surprise_letters(id,sender,recipient,title,message,theme,repeat_mode,due_at,created_at,cadence,occasion) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM surprise_letters WHERE sender=?)<200').bind(id,LETTER_OWNER,recipient,title,message,input.theme,legacyRepeat,due,now,input.repeat,occasion,LETTER_OWNER).run();
  return result.meta.changes?json({ok:true,id}):json({error:'Tối đa 200 thiệp. Hãy xóa bớt các thiệp cũ.'},409);
 }
 if(typeof input.id!=='string')return json({error:'Thiếu mã thiệp.'},400);
 const result=await env.DB.prepare('UPDATE surprise_letters SET title=?,message=?,theme=?,repeat_mode=?,due_at=?,cadence=?,occasion=? WHERE id=? AND sender=? AND recipient=? AND due_at>?').bind(title,message,input.theme,legacyRepeat,due,input.repeat,occasion,input.id,LETTER_OWNER,recipient,now).run();
 return result.meta.changes?json({ok:true}):json({error:'Chỉ sửa được thiệp chưa đến giờ gửi.'},409);
}
