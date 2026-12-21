import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
const flag=process.argv.indexOf('--port');
const root=resolve('client'),port=Number(process.env.PORT||(flag>=0?process.argv[flag+1]:undefined)||4173);
if(!Number.isInteger(port)||port<1||port>65535)throw new Error('Invalid preview port');
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp','.gif':'image/gif','.png':'image/png','.webmanifest':'application/manifest+json'};
createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path.startsWith('/api/')){res.writeHead(503,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'Preview only'}));return}
 const file=resolve(root,'.'+(path==='/'?'/index.html':path));
 if(!file.startsWith(root+'/')||!types[extname(file)]){res.writeHead(404);res.end();return}
 try{res.writeHead(200,{'Content-Type':types[extname(file)],'Cache-Control':'no-store'});res.end(await readFile(file))}catch{res.writeHead(404);res.end()}
}).listen(port,'127.0.0.1',()=>console.log('Preview listening on '+port));
