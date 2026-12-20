import {readFile,readdir,writeFile,copyFile,cp,mkdir,rm} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('..',import.meta.url));
const client=resolve(root,'client'),dist=resolve(root,'dist');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp'};
const assets={};
for(const name of await readdir(client)){
 const mime=types[extname(name)];if(!mime)continue;
 assets['/'+name]=[mime,(await readFile(resolve(client,name))).toString('base64')];
}
const relation=await readFile(resolve(client,'relations.js'),'utf8');
const api=await readFile(resolve(root,'worker/api.js'),'utf8');
const worker=relation+'\n'+api+'\nconst ASSETS='+JSON.stringify(assets)+';\n'+`
export default {async fetch(request,env,ctx){
 // Fail closed: do not trust identity headers sent by clients.
 const allow = String(env.ALLOWED_EMAILS || '').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
 if(!allow.length || !ctx?.access) return new Response('Access required', {status:403,headers:{'Cache-Control':'no-store'}});
 let identity;
 try { identity = await ctx.access.getIdentity(); } catch { return new Response('Access required',{status:403}); }
 if(!identity?.email || !allow.includes(identity.email.toLowerCase()))return new Response('Access denied',{status:403,headers:{'Cache-Control':'no-store'}});
 // Both explicitly authorized people share this diary; no other account can access it.
 const owner='grand-line-private';
 const url=new URL(request.url);
 if(url.pathname==='/api/diary')return diaryApi(request,env,owner);
 const asset=ASSETS[url.pathname==='/'?'/index.html':url.pathname];
 if(!asset)return new Response('Not found',{status:404});
 if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405});
 const binary=atob(asset[1]);const bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
 return new Response(request.method==='HEAD'?null:bytes,{headers:{'Content-Type':asset[0],'Cache-Control':asset[0].startsWith('text/html')?'no-store':'private, max-age=3600','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'}});
}};`;
await rm(dist,{recursive:true,force:true});
await mkdir(resolve(dist,'server'),{recursive:true});
await writeFile(resolve(dist,'server/index.js'),worker);
await cp(resolve(root,'drizzle'),resolve(dist,'drizzle'),{recursive:true});
console.log('Worker built; '+Object.keys(assets).length+' embedded assets and D1 migration');
