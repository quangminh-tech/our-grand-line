// Only two preprovisioned accounts. Secrets contain salted hashes of generated
// 192-bit bootstrap passwords. V20 custom credentials use browser PBKDF2
// and a server-side HMAC pepper; no plaintext passwords stored.
const enc=new TextEncoder();
const hex=bytes=>Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
const digest=async value=>hex(await crypto.subtle.digest('SHA-256',enc.encode(value)));
const token=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const eq=(a,b)=>{if(a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0};
const cookieName='__Host-grandline';
function users(env){
 try{
  const cfg=JSON.parse(env.AUTH_USERS);
  if(!Array.isArray(cfg.users)||cfg.users.length!==2||new Set(cfg.users.map(u=>u.email)).size!==2||! /^[a-f0-9]{64}$/.test(cfg.rateKey))return null;
  if(!cfg.users.every(u=>typeof u.email==='string'&&u.email===u.email.toLowerCase()&&typeof u.name==='string'&&/^[a-f0-9]{32}$/.test(u.salt)&&/^[a-f0-9]{64}$/.test(u.hash)))return null;
  return cfg;
 }catch{return null}
}
// The D1 override is tied to the original AUTH_USERS secret. A deliberate
// bootstrap reset invalidates the override; ordinary redeploys do not.
async function effectiveUser(env,cfg,u){
 if(!u)return u;
 const base=await digest(u.hash);
 const row=await env.DB.prepare('SELECT bootstrap_id,salt,hash FROM auth_owner_password WHERE email=?').bind(u.email).first();
 if(!row||row.bootstrap_id!==base)return {...u,bootstrapId:base};
 if(!/^[a-f0-9]{32}$/.test(row.salt)||! /^(?:pbkdf2-v1\$)?[a-f0-9]{64}$/.test(row.hash))throw Error('Invalid account credential');
 return {...u,salt:row.salt,hash:row.hash,bootstrapId:base,rotated:true,custom:row.hash.startsWith('pbkdf2-v1$')};
}
async function ownerHmac(cfg,value){
 const key=await crypto.subtle.importKey('raw',enc.encode(cfg.rateKey),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return hex(await crypto.subtle.sign('HMAC',key,enc.encode(value)));
}
async function passwordVerifier(cfg,u,password){
 if(u?.custom){
  if(typeof password!=='string'||! /^[a-f0-9]{64}$/.test(password))return '';
  return 'pbkdf2-v1$'+await ownerHmac(cfg,'account-pbkdf2-v1:'+u.salt+':'+password);
 }
 return u?.rotated?ownerHmac(cfg,'owner-password-v1:'+u.salt+':'+password):digest((u?.salt||'00000000000000000000000000000000')+':'+password);
}
function authCookie(request){
 const v=(request.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1);
 return /^[a-f0-9]{64}$/.test(v||'')?v:null;
}
function setSessionCookie(value,age,remember=true){
 return cookieName+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict'+(remember?'; Max-Age='+age:'');
}
async function currentUser(request,env,cfg){
 const value=authCookie(request);if(!value||!cfg||!env.DB)return null;
 const row=await env.DB.prepare('SELECT email,credential_id FROM auth_sessions WHERE token_hash=? AND expires_at>?').bind(await digest(value),Date.now()).first();
 const u=await effectiveUser(env,cfg,cfg.users.find(x=>x.email===row?.email));return u&&eq(await digest(u.hash),row.credential_id)?u:null;
}
function authReply(data,status=200,cookie){
 const r=json(data,status);if(cookie)r.headers.set('Set-Cookie',cookie);return r;
}
function safePost(req){return req.method==='POST'&&req.headers.get('Origin')===new URL(req.url).origin&&req.headers.get('Content-Type')?.split(';')[0].trim()==='application/json'}
// Only public password-derivation parameters; never a hash, secret or session.
async function passwordParameters(request,env,cfg){
 if(!safePost(request))return json({error:'Yêu cầu không hợp lệ.'},403);
 if(!cfg||!env.DB)return json({error:'Chưa cấu hình tài khoản.'},503);
 const input=await readLetterInput(request);
 if(typeof input?.email!=='string'||input.email.length>254)return json({error:'Email không hợp lệ.'},400);
 const email=input.email.trim().toLowerCase();
 const u=await effectiveUser(env,cfg,cfg.users.find(x=>x.email===email));
 // Unknown accounts receive deterministic dummy parameters rather than an error.
 return json(u?(u.custom?{scheme:'pbkdf2-v1',salt:u.salt}:{scheme:'legacy'}):{scheme:'pbkdf2-v1',salt:(await ownerHmac(cfg,'dummy-salt-v1:'+email)).slice(0,32)});
}
async function login(request,env,cfg){
 if(!safePost(request))return authReply({error:'Yêu cầu không hợp lệ.'},403);
 if(!cfg||!env.DB)return authReply({error:'Chưa cấu hình tài khoản. Liên hệ người quản lý.'},503);
 // Size check before parsing. Reject oversized streamed bodies too.
 const reader=request.body?.getReader(); if(!reader)return authReply({error:'Thiếu thông tin đăng nhập.'},400);
 let bytes=0,parts=[];
 for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>4096){await reader.cancel();return authReply({error:'Yêu cầu quá dài.'},413)}parts.push(value)}
 let input;try{input=JSON.parse(await new Blob(parts).text())}catch{return authReply({error:'Thông tin không hợp lệ.'},400)}
 if(!input||typeof input.email!=='string'||typeof input.password!=='string'||input.email.length>254||input.password.length>256)return authReply({error:'Thông tin không hợp lệ.'},400);
 const now=Date.now(),windowMs=15*60*1000,windowId=Math.floor(now/windowMs);
 const ip=request.headers.get('CF-Connecting-IP')||'unknown';
 const bucket=await digest(cfg.rateKey+':'+ip+':'+windowId);
 // Atomic increment prevents concurrent attempts bypassing the limit.
 const limit=await env.DB.prepare('INSERT INTO auth_attempts(bucket,expires_at,attempts) VALUES(?,?,1) ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1 RETURNING attempts').bind(bucket,(windowId+1)*windowMs).first();
 if(limit.attempts>8)return authReply({error:'Thử quá nhiều lần. Vui lòng đợi tối đa 15 phút.'},429);
 const email=input.email.trim().toLowerCase(),u=await effectiveUser(env,cfg,cfg.users.find(x=>x.email===email));
 const candidate=await passwordVerifier(cfg,u,input.password);
 if(!eq(candidate,u?.hash||'0'.repeat(64))||!u)return authReply({error:'Email hoặc mật khẩu không đúng.'},401);
 const t=token(),age=input.remember===true?30*86400:12*3600;
 const previous=authCookie(request);
 const statements=[env.DB.prepare('DELETE FROM auth_sessions WHERE expires_at<=?').bind(now),env.DB.prepare('DELETE FROM auth_attempts WHERE expires_at<=?').bind(now)];
 if(previous)statements.push(env.DB.prepare('DELETE FROM auth_sessions WHERE token_hash=?').bind(await digest(previous)));
 statements.push(env.DB.prepare('INSERT INTO auth_sessions(token_hash,email,credential_id,expires_at) VALUES(?,?,?,?)').bind(await digest(t),u.email,await digest(u.hash),now+age*1000));
 await env.DB.batch(statements);
 return authReply({name:canManageLetters(u)?'Quang Minh':u.name},200,setSessionCookie(t,age,input.remember===true));
}
async function logout(request,env){
 if(!safePost(request))return authReply({error:'Yêu cầu không hợp lệ.'},403);
 const t=authCookie(request);if(t&&env.DB)await env.DB.prepare('DELETE FROM auth_sessions WHERE token_hash=?').bind(await digest(t)).run();
 return authReply({ok:true},200,setSessionCookie('',0));
}


// V19 generated-password flow remains compatible. V20 custom flow issues
// a per-target salt and ticket, then accepts a browser-derived credential.
// V21: explicit session-authorized reset, only for the configured admin.
// Legacy change actions retain their password reauthentication requirement.
async function ownerPasswordApi(request,env,cfg,identity){
 if(!canManageLetters(identity))return json({error:'Chỉ Quang Minh có quyền đổi mật khẩu.'},403);
 if(!safePost(request))return json({error:'Yêu cầu không hợp lệ.'},403);
 const input=await readLetterInput(request);
 if(!input)return json({error:'Yêu cầu không hợp lệ.'},400);
 // Only accounts actually provisioned in AUTH_USERS are valid targets.
 const requested=input.targetEmail===undefined?identity.email:input.targetEmail;
 if(typeof requested!=='string')return json({error:'Tài khoản không hợp lệ.'},400);
 const target=await effectiveUser(env,cfg,cfg.users.find(u=>u.email===requested));
 if(!target)return json({error:'Tài khoản không hợp lệ.'},400);
 const now=Date.now(),session=await digest(authCookie(request));
 const ticketFor=(password,expires)=>ownerHmac(cfg,JSON.stringify(['account-change-v2',identity.email,identity.hash,session,target.email,target.hash,expires,password]));
 if(input.action==='prepare'){
  const password=btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const expires=now+10*60000;
  return json({targetEmail:target.email,password,expires,ticket:await ticketFor(password,expires)});
 }
 const customTicket=(salt,expires,reset=false)=>ownerHmac(cfg,JSON.stringify([reset?'account-session-reset-v1':'account-custom-v1',identity.email,identity.hash,session,target.email,target.hash,expires,salt]));
 if(input.action==='prepare-custom'||input.action==='prepare-reset'){
  const reset=input.action==='prepare-reset',salt=hex(crypto.getRandomValues(new Uint8Array(16))),expires=now+(reset?2:10)*60000;
  return json({targetEmail:target.email,salt,expires,ticket:await customTicket(salt,expires,reset)});
 }
 const reset=input.action==='reset-custom',custom=reset||input.action==='change-custom';
 if((!custom&&input.action!=='change')||(!reset&&(typeof input.currentPassword!=='string'||input.currentPassword.length>256))||typeof input.password!=='string'||typeof input.ticket!=='string'||! /^[a-f0-9]{64}$/.test(input.ticket)||!Number.isSafeInteger(input.expires)||input.expires<now||input.expires>now+(reset?2:10)*60000)return json({error:'Yêu cầu hết hạn hoặc không hợp lệ. Thử lại.'},400);
 if(custom){
  if(typeof input.salt!=='string'||! /^[a-f0-9]{32}$/.test(input.salt)||! /^[a-f0-9]{64}$/.test(input.password)||!eq(await customTicket(input.salt,input.expires,reset),input.ticket))return json({error:'Yêu cầu mật khẩu mới không hợp lệ.'},400);
 }else if(! /^[A-Za-z0-9_-]{32}$/.test(input.password)||!eq(await ticketFor(input.password,input.expires),input.ticket))return json({error:'Mật khẩu tạo mới không hợp lệ.'},400);
 const windowMs=15*60000,windowId=Math.floor(now/windowMs);
 const bucket=await digest(cfg.rateKey+(reset?':owner-session-reset:':':owner-change:')+identity.email+':'+windowId);
 const limit=await env.DB.prepare('INSERT INTO auth_attempts(bucket,expires_at,attempts) VALUES(?,?,1) ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1 RETURNING attempts').bind(bucket,(windowId+1)*windowMs).first();
 if(limit.attempts>5)return json({error:'Thử quá nhiều lần. Vui lòng đợi tối đa 15 phút.'},429);
 if(!reset&&!eq(await passwordVerifier(cfg,identity,input.currentPassword),identity.hash))return json({error:'Mật khẩu hiện tại không đúng.'},400);
 const salt=custom?input.salt:hex(crypto.getRandomValues(new Uint8Array(16))),hash=await passwordVerifier(cfg,{rotated:true,custom,salt},input.password);
 // Atomically require the actor's credential and session to remain current,
 // and the target's credential to match the prepared ticket. Same table and
 // verifier format as V18, so existing owner rotations keep working.
 const actorGuard=identity.rotated?
  'EXISTS(SELECT 1 FROM auth_owner_password WHERE email=? AND bootstrap_id=? AND hash=?)':
  'NOT EXISTS(SELECT 1 FROM auth_owner_password WHERE email=? AND bootstrap_id=?)';
 const actorArgs=identity.rotated?[identity.email,identity.bootstrapId,identity.hash]:[identity.email,identity.bootstrapId];
 const sessionGuard='EXISTS(SELECT 1 FROM auth_sessions WHERE token_hash=? AND email=? AND credential_id=? AND expires_at>?)';
 const sessionArgs=[session,identity.email,await digest(identity.hash),Date.now()];
 const guard=actorGuard+' AND '+sessionGuard;
 const result=target.rotated?
 await env.DB.prepare('UPDATE auth_owner_password SET salt=?,hash=?,updated_at=? WHERE email=? AND bootstrap_id=? AND hash=? AND '+guard).bind(salt,hash,now,target.email,target.bootstrapId,target.hash,...actorArgs,...sessionArgs).run():
 await env.DB.prepare('INSERT INTO auth_owner_password(email,bootstrap_id,salt,hash,updated_at) SELECT ?,?,?,?,? WHERE '+guard+' ON CONFLICT(email) DO UPDATE SET bootstrap_id=excluded.bootstrap_id,salt=excluded.salt,hash=excluded.hash,updated_at=excluded.updated_at WHERE auth_owner_password.bootstrap_id<>excluded.bootstrap_id').bind(target.email,target.bootstrapId,salt,hash,now,...actorArgs,...sessionArgs).run();
 if(!result.meta.changes)return json({error:'Tài khoản hoặc phiên đăng nhập đã thay đổi. Tải lại trang và thử lại.'},409);
 // The affected account's previous sessions fail credential_id validation.
 // Do not clear the administrator's cookie when resetting the other account.
 const self=target.email===identity.email;
 return authReply({ok:true,targetEmail:target.email,self},200,self?setSessionCookie('',0):undefined);
}
