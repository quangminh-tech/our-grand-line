const publicAssets=new Set(['/login.html','/login.css','/login.js','/password-crypto.js','/merry.webp','/merry-icon.webp','/app-icon-192.png','/app-icon-512.png','/app-icon-180.png','/manifest.webmanifest','/notice-sw.js']);
function assetResponse(request,path){
 const asset=ASSETS[path];if(!asset)return new Response('Not found',{status:404});
 if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405});
 const binary=atob(asset[1]),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
 return new Response(request.method==='HEAD'?null:bytes,{headers:{
  'Content-Type':asset[0],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY',
  'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
 }});
}
export default {async scheduled(controller,env,ctx){ctx.waitUntil(pushDueLetters(env));},async fetch(request,env){
 const url=new URL(request.url),path=url.pathname,cfg=users(env);
 try{
  if(path==='/api/auth/parameters')return await passwordParameters(request,env,cfg);
  if(path==='/api/auth/login')return await login(request,env,cfg);
  if(path==='/api/auth/logout')return await logout(request,env);
  if(publicAssets.has(path))return assetResponse(request,path);
  const identity=await currentUser(request,env,cfg);
  if(!identity){
   if(path.startsWith('/api/'))return json({error:'Vui lòng đăng nhập.'},401);
   if(path==='/'||path==='/index.html')return new Response(null,{status:303,headers:{Location:'/login.html','Cache-Control':'no-store'}});
   return new Response('Access required',{status:401,headers:{'Cache-Control':'no-store'}});
  }
  if(path==='/api/auth/password')return await ownerPasswordApi(request,env,cfg,identity);
  if(path==='/api/auth/me')return json({email:identity.email,name:canManageLetters(identity)?'Quang Minh':identity.name,canManageLetters:canManageLetters(identity),...(canManageLetters(identity)?{managedAccounts:cfg.users.map(u=>({email:u.email,name:canManageLetters(u)?'Quang Minh':u.name,owner:canManageLetters(u)}))}:{})});
  if(path==='/api/greetings/manage'||path==='/api/greetings/entry')return await greetingApi(request,env,cfg,identity,path);
  if(path==='/api/letters/push')return await pushApi(request,env,cfg,identity);
  if(path==='/api/letters/manage'||path==='/api/letters/inbox')return await lettersApi(request,env,cfg,identity,path);
  if(path==='/api/appearance')return await appearanceApi(request,env,identity);
  if(path==='/api/withdrawals')return await withdrawalApi(request,env,identity);
  if(path==='/api/diary')return await diaryApi(request,env,'grand-line-private',canManageLetters(identity)?'Quang Minh':identity.name);
  return assetResponse(request,path==='/'?'/index.html':path);
 }catch(error){console.error('Worker request failed',error?.name||'Error');return json({error:'Không thể kết nối. Vui lòng thử lại.'},503)}
}};
