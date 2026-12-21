// Empty Web Push payload: the recipient's service worker shows a generic alert only.
function pushConfig(env){
 try{const c=JSON.parse(env.PUSH_VAPID);return c.privateJwk?.kty==='EC'&&c.privateJwk.crv==='P-256'&&/^[\w-]{87}$/.test(c.publicKey)&&typeof c.subject==='string'&&c.subject.startsWith('mailto:')?c:null}catch{return null}
}
function validPushEndpoint(value){
 if(typeof value!=='string'||value.length>2048)return false;
 try{const u=new URL(value),h=u.hostname;return u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&!u.hash&&u.pathname.length>1&&(h==='fcm.googleapis.com'||h==='updates.push.services.mozilla.com'||h==='web.push.apple.com'||h.endsWith('.push.apple.com')||h.endsWith('.notify.windows.com'))}catch{return false}
}
async function pushApi(request,env,cfg,identity){
 if(canManageLetters(identity)||!cfg.users.some(u=>u.email===LETTER_OWNER))return json({error:'Không có quyền.'},403);
 const c=pushConfig(env),credential=await digest(identity.hash);
 if(request.method==='GET')return json({configured:!!c,publicKey:c?.publicKey||null});
 if(!safePost(request))return json({error:'Yêu cầu không hợp lệ.'},403);
 const input=await readLetterInput(request);
 if(!input||!validPushEndpoint(input.endpoint))return json({error:'Thiết bị không được hỗ trợ.'},400);
 if(input.action==='status'){
  const row=await env.DB.prepare('SELECT endpoint FROM letter_push_subscriptions WHERE endpoint=? AND recipient=? AND credential_id=?').bind(input.endpoint,identity.email,credential).first();
  return json({enabled:!!row});
 }
 if(input.action==='disable'){
  await env.DB.prepare('DELETE FROM letter_push_subscriptions WHERE endpoint=? AND recipient=?').bind(input.endpoint,identity.email).run();
  return json({ok:true});
 }
 if(input.action!=='enable'||!c)return json({error:'Thông báo đẩy chưa được cấu hình.'},400);
 await env.DB.prepare('DELETE FROM letter_push_subscriptions WHERE recipient=? AND credential_id<>? AND endpoint<>?').bind(identity.email,credential,input.endpoint).run();
 const result=await env.DB.prepare('INSERT INTO letter_push_subscriptions(endpoint,recipient,credential_id) SELECT ?,?,? WHERE (SELECT COUNT(*) FROM letter_push_subscriptions WHERE recipient=?)<5 OR EXISTS(SELECT 1 FROM letter_push_subscriptions WHERE endpoint=? AND recipient=?) ON CONFLICT(endpoint) DO UPDATE SET credential_id=excluded.credential_id WHERE recipient=excluded.recipient').bind(input.endpoint,identity.email,credential,identity.email,input.endpoint,identity.email).run();
 return result.meta.changes?json({ok:true}):json({error:'Đã đạt giới hạn 5 thiết bị. Tắt thông báo trên một thiết bị trước.'},409);
}
const pushB64=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
async function pushAuthorization(c,endpoint,now){
 const key=await crypto.subtle.importKey('jwk',c.privateJwk,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
 const jwt=pushB64(enc.encode(JSON.stringify({typ:'JWT',alg:'ES256'})))+'.'+pushB64(enc.encode(JSON.stringify({aud:new URL(endpoint).origin,exp:Math.floor(now/1000)+3600,sub:c.subject})));
 const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,enc.encode(jwt));
 return 'vapid t='+jwt+'.'+pushB64(sig)+', k='+c.publicKey;
}
async function pushDueLetters(env,now=Date.now()){
 const c=pushConfig(env),cfg=users(env);
 const recipient=cfg?await effectiveUser(env,cfg,cfg.users.find(u=>u.email!==LETTER_OWNER)):null;
 if(!c||!recipient||!cfg.users.some(u=>u.email===LETTER_OWNER))return;
 const {results:subs}=await env.DB.prepare('SELECT * FROM letter_push_subscriptions WHERE recipient=? AND credential_id=? LIMIT 5').bind(recipient.email,await digest(recipient.hash)).all();
 if(!subs.length||!(await getGreetingSettings(env)).config.eventPush)return;
 const {results:rows}=await env.DB.prepare('SELECT * FROM surprise_letters WHERE sender=? AND recipient=? AND due_at<=? ORDER BY due_at DESC LIMIT 200').bind(LETTER_OWNER,recipient.email,now).all();
 const pending=rows.map(r=>({id:r.id,occurrence:letterOccurrence(r,now)})).filter((l,i)=>l.occurrence!==null&&rows[i].opened_occurrence<l.occurrence);
 if(!pending.length)return;
 for(const sub of subs){
  if(!validPushEndpoint(sub.endpoint))continue;
  const {results:receipts}=await env.DB.prepare('SELECT letter_id,occurrence FROM letter_push_receipts WHERE endpoint=?').bind(sub.endpoint).all();
  const seen=new Map(receipts.map(r=>[r.letter_id,r.occurrence]));
  const due=pending.filter(l=>(seen.get(l.id)||0)<l.occurrence);if(!due.length)continue;
  const claimed=await env.DB.prepare('UPDATE letter_push_subscriptions SET last_attempt=? WHERE endpoint=? AND last_attempt<?').bind(now,sub.endpoint,now-240000).run();
  if(!claimed.meta.changes)continue;
  try{
   const response=await fetch(sub.endpoint,{method:'POST',redirect:'error',headers:{Authorization:await pushAuthorization(c,sub.endpoint,now),TTL:'86400',Urgency:'normal',Topic:'grandline-greeting'}});
   if(response.status===404||response.status===410){await env.DB.prepare('DELETE FROM letter_push_subscriptions WHERE endpoint=?').bind(sub.endpoint).run();continue}
   if(!response.ok)continue;
   for(let i=0;i<due.length;i+=40)await env.DB.batch(due.slice(i,i+40).map(l=>env.DB.prepare('INSERT INTO letter_push_receipts(endpoint,letter_id,occurrence) VALUES(?,?,?) ON CONFLICT(endpoint,letter_id) DO UPDATE SET occurrence=excluded.occurrence').bind(sub.endpoint,l.id,l.occurrence)));
  }catch{console.error('Greeting push attempt failed')}
 }
}
