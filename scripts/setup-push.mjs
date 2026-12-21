import {generateKeyPairSync} from 'node:crypto';
import {createInterface} from 'node:readline/promises';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
if(!process.stdin.isTTY||!existsSync('wrangler.jsonc'))throw Error('Chạy npm run configure trước.');
const rl=createInterface({input:process.stdin,output:process.stdout});
const answer=await rl.question('Khởi tạo khóa thông báo đẩy? CHỈ chạy lần đầu; tạo lại sẽ hủy đăng ký cũ. Nhập YES: ');rl.close();
if(answer!=='YES'){console.log('Đã hủy.');process.exit(0)}
const {privateKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'}),privateJwk=privateKey.export({format:'jwk'});
const publicKey=Buffer.concat([Buffer.from([4]),Buffer.from(privateJwk.x,'base64url'),Buffer.from(privateJwk.y,'base64url')]).toString('base64url');
const result=spawnSync(process.platform==='win32'?'npx.cmd':'npx',['--yes','wrangler@4','secret','put','PUSH_VAPID','--config','wrangler.jsonc'],{input:JSON.stringify({privateJwk,publicKey,subject:'mailto:quangminh.lkc@gmail.com'})+'\n',stdio:['pipe','inherit','inherit']});
if(result.status!==0)throw Error('Không lưu được khóa push. Kiểm tra đăng nhập Wrangler.');
console.log('Đã lưu khóa PUSH_VAPID. Nhã có thể bật thông báo từ Cài đặt.');
