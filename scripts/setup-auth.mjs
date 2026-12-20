import {createInterface} from 'node:readline/promises';
import {randomBytes,createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
if(!process.stdin.isTTY||!existsSync('wrangler.jsonc'))throw Error('Chạy npm run configure trước, từ thư mục dự án trong terminal.');
const rl=createInterface({input:process.stdin,output:process.stdout});
const emailPattern=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
let people;
try{
 const a=(await rl.question('Email Minh Quang: ')).trim().toLowerCase();
 const b=(await rl.question('Email Khuê Nhã: ')).trim().toLowerCase();
 if(!emailPattern.test(a)||!emailPattern.test(b)||a===b)throw Error('Cần hai địa chỉ email khác nhau và hợp lệ.');
 const confirm=await rl.question('Tạo hai mật khẩu ngẫu nhiên mới? Nếu chạy lại sẽ đổi mật khẩu cả hai. Nhập YES: ');
 if(confirm!=='YES'){console.log('Đã hủy.');process.exit(0)}
 people=[{email:a,name:'Minh Quang'},{email:b,name:'Khuê Nhã'}];
}finally{rl.close()}
const rows=people.map(p=>{
 const password=randomBytes(24).toString('base64url'),salt=randomBytes(16).toString('hex');
 return {...p,password,salt,hash:createHash('sha256').update(salt+':'+password).digest('hex')}
});
const cfg={rateKey:randomBytes(32).toString('hex'),users:rows.map(({password,...row})=>row)};
const cmd=process.platform==='win32'?'npx.cmd':'npx';
const result=spawnSync(cmd,['--yes','wrangler@4','secret','put','AUTH_USERS','--config','wrangler.jsonc'],{input:JSON.stringify(cfg)+'\n',stdio:['pipe','inherit','inherit']});
if(result.status!==0||result.error)throw Error('Không lưu được secret. Chưa xuất mật khẩu; kiểm tra Wrangler login và chạy lại.');
console.log('\nLƯU HAI MẬT KHẨU VÀO PASSWORD MANAGER NGAY. Không chụp/gửi ảnh màn hình.\n');
for(const row of rows)console.log(row.name+' | '+row.email+'\nMật khẩu: '+row.password+'\n');
console.log('Đã lưu hash trên Worker. Chỉ đăng nhập được sau khi V13 và migration được deploy.');
