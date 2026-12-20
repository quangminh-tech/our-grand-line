import {readdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

export function pendingMigrations(files,result){
  if(!Array.isArray(result)||result.length!==1||result[0].success!==true||!Array.isArray(result[0].results)||
     result[0].results.some(r=>typeof r.name!=='string'))
    throw new Error('Không đọc được danh sách migration từ D1.');
  const applied=new Set(result[0].results.map(r=>r.name));
  return files.filter(f=>!applied.has(f));
}
async function main(){
  const files=(await readdir(new URL('../drizzle',import.meta.url))).filter(f=>f.endsWith('.sql')).sort();
  if(!files.length)throw new Error('Không tìm thấy migration trong project.');
  const cmd=process.platform==='win32'?'npx.cmd':'npx';
  const out=spawnSync(cmd,['--yes','wrangler@4','d1','execute','DB','--remote','--config','wrangler.jsonc','--command','SELECT name FROM d1_migrations','--json'],{encoding:'utf8',cwd:fileURLToPath(new URL('..',import.meta.url)),maxBuffer:1024*1024});
  if(out.error||out.status!==0)throw new Error('Không kiểm tra được migration D1. Kiểm tra token, database ID và chạy db:status. Nếu chưa tạo bảng, cần duyệt db:migrate trước.');
  let data;try{data=JSON.parse(out.stdout)}catch{throw new Error('Wrangler không trả JSON hợp lệ. Dừng deploy để bảo vệ dữ liệu.')}
  const pending=pendingMigrations(files,data);
  if(pending.length)throw new Error('D1 còn migration chưa áp dụng: '+pending.join(', ')+'. Cần sao lưu, xem SQL và chạy db:migrate trước.');
  console.log('D1 đã áp dụng đủ '+files.length+' migration của source.');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e.message);process.exitCode=1});
