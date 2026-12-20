import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createInterface} from 'node:readline/promises';
import {stdin,stdout} from 'node:process';
import {resolve} from 'node:path';

export function makeConfig(template,id){
  const dbId=String(id??'').trim();
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(dbId))
    throw new Error('D1_DATABASE_ID không hợp lệ. Dùng UUID của grand-line-db đang có.');
  const config=structuredClone(template);
  if(config.name!=='our-grand-line'||config.d1_databases?.length!==1||
    config.d1_databases[0].binding!=='DB'||config.d1_databases[0].database_name!=='grand-line-db')
    throw new Error('Template không khớp Worker/database hiện tại.');
  config.d1_databases[0].database_id=dbId;
  config.keep_vars=true;
  delete config.vars;
  return config;
}
async function main(){
  const template=JSON.parse(await readFile(new URL('../wrangler.template.jsonc',import.meta.url),'utf8'));
  let id=process.env.D1_DATABASE_ID;
  if(!id&&!process.argv.includes('--ci')&&stdin.isTTY){
    const rl=createInterface({input:stdin,output:stdout});
    try{id=await rl.question('UUID của database grand-line-db đang có: ');}finally{rl.close();}
  }
  const config=makeConfig(template,id);
  await writeFile(new URL('../wrangler.jsonc',import.meta.url),JSON.stringify(config,null,2)+'\n',{mode:0o600});
  console.log('Đã tạo cấu hình cục bộ (gitignore). Không thay đổi Worker hoặc database.');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  main().catch(e=>{console.error(e.message);process.exitCode=1});
}
