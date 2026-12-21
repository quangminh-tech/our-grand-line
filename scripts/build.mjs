import {readFile,readdir,writeFile,copyFile,cp,mkdir,rm} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('..',import.meta.url));
const client=resolve(root,'client'),dist=resolve(root,'dist');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.gif':'image/gif','.png':'image/png','.webmanifest':'application/manifest+json'};
const assets={};
for(const name of await readdir(client)){
 const mime=types[extname(name)];if(!mime)continue;
 assets['/'+name]=[mime,(await readFile(resolve(client,name))).toString('base64')];
}
const relation=await readFile(resolve(client,'relations.js'),'utf8');
const api=await readFile(resolve(root,'worker/api.js'),'utf8');
const auth=await readFile(resolve(root,'worker/auth.js'),'utf8');
const letters=await readFile(resolve(root,'worker/letters.js'),'utf8');
const push=await readFile(resolve(root,'worker/push.js'),'utf8');
const greetings=await readFile(resolve(root,'worker/greetings.js'),'utf8');
const appearance=await readFile(resolve(root,'worker/appearance.js'),'utf8');
const withdrawals=await readFile(resolve(root,'worker/withdrawals.js'),'utf8');
const router=await readFile(resolve(root,'worker/router.js'),'utf8');
const worker=[relation,api,auth,letters,greetings,push,appearance,withdrawals,'const ASSETS='+JSON.stringify(assets)+';',router].join('\n');
await rm(dist,{recursive:true,force:true});
await mkdir(resolve(dist,'server'),{recursive:true});
await writeFile(resolve(dist,'server/index.js'),worker);
await cp(resolve(root,'drizzle'),resolve(dist,'drizzle'),{recursive:true});
console.log('Worker built; '+Object.keys(assets).length+' embedded assets and D1 migration');
