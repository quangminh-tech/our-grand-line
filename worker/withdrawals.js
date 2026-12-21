/* Approval workflow stored in the same versioned D1 snapshot as the ledger.
 * No client PUT may modify the workflow or write an expense directly. */
const withdrawalOwner='grand-line-private';
const withdrawalDay=()=>new Date(Date.now()+7*3600000).toISOString().slice(0,10);
function withdrawalCanonical(value){
 if(Array.isArray(value))return value.map(withdrawalCanonical);
 if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,withdrawalCanonical(value[k])]));
 return value;
}
const withdrawalEqual=(a,b)=>JSON.stringify(withdrawalCanonical(a))===JSON.stringify(withdrawalCanonical(b));
async function readWithdrawalProtection(db,owner){
 const [heads,expenses]=await db.batch([
  db.prepare('SELECT v.rev,v.meta FROM diary_heads h JOIN diary_versions v ON v.owner=h.owner AND v.rev=h.rev WHERE h.owner=?').bind(owner),
  db.prepare("SELECT t.payload FROM fund_entries t JOIN diary_heads h ON t.owner=h.owner AND t.rev=h.rev WHERE h.owner=? AND t.kind='Chi từ quỹ'").bind(owner)
 ]);
 const head=heads.results[0];
 return {revision:head?.rev||null,data:head?{fundWithdrawals:JSON.parse(head.meta).fundWithdrawals||[],fund:expenses.results.map(r=>JSON.parse(r.payload))}:null};
}
function withdrawalProtected(previous,next){
 if(next.fundWithdrawals!==undefined&&!Array.isArray(next.fundWithdrawals))return false;
 const expenses=d=>(d?.fund||[]).filter(r=>r.type==='Chi từ quỹ').sort((a,b)=>a.id.localeCompare(b.id));
 return withdrawalEqual(previous?.fundWithdrawals||[],next.fundWithdrawals||[])&&withdrawalEqual(expenses(previous),expenses(next));
}
async function withdrawalApi(request,env,identity){
 if(request.method!=='POST')return json({error:'Phương thức không hỗ trợ'},405);
 if(request.headers.get('Origin')!==new URL(request.url).origin||!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Yêu cầu không hợp lệ'},403);
 const raw=await request.text();if(raw.length>8192)return json({error:'Yêu cầu quá dài'},413);
 let x;try{x=JSON.parse(raw)}catch{return json({error:'Dữ liệu không hợp lệ'},400)}
 if(!isObject(x))return json({error:'Dữ liệu không hợp lệ'},400);
 const actor=canManageLetters(identity)?'Quang Minh':'Khuê Nhã',approver=!canManageLetters(identity);
 if(['approve','reject'].includes(x.action)&&!approver)return json({error:'Chỉ Khuê Nhã có quyền duyệt rút heo.'},403);
 const {revision,data}=await readSnapshot(env.DB,withdrawalOwner);
 if(!data)return json({error:'Nhật ký chưa sẵn sàng.'},409);
 const rows=data.fundWithdrawals||[];
 const existing=rows.find(r=>r.id===x.id);
 if(x.action==='create'&&existing&&existing.requestedBy===actor){if(existing.amount===x.amount&&existing.goalId===x.goalId&&existing.note===x.note?.trim())return json({revision,data});return json({error:'Mã yêu cầu đã được sử dụng. Hãy mở yêu cầu mới.'},409)}
 if(revision!==x.revision)return json({error:'Dữ liệu đã thay đổi. Hãy tải lại và kiểm tra.'},409);
 const day=withdrawalDay(),now=new Date().toISOString();
 if(x.action==='create'){
  if(typeof x.id!=='string'||! /^[a-f0-9-]{36}$/.test(x.id)||existing||rows.length>=200)return json({error:'Mã yêu cầu không hợp lệ hoặc đã hết giới hạn lịch sử.'},422);
  if(typeof x.goalId!=='string'||(x.goalId&&!data.wishlist.some(w=>w.id===x.goalId))||!Number.isSafeInteger(x.amount)||x.amount<=0||typeof x.note!=='string'||!x.note.trim()||x.note.length>500)return json({error:'Nhập nguồn tiền, số tiền và lý do hợp lệ.'},422);
  if(x.amount>withdrawalAvailable(data,x.goalId,day))return json({error:'Nguồn tiền thực tế không đủ. Khoản hẹn góp tương lai chưa thể rút.'},422);
  data.fundWithdrawals=[...rows,{id:x.id,goalId:x.goalId,amount:x.amount,note:x.note.trim(),requestedBy:actor,requestedAt:now,status:'pending'}];
 }else if(['approve','reject','cancel'].includes(x.action)){
  if(!existing||existing.status!=='pending')return json({error:'Yêu cầu đã được xử lý hoặc không tồn tại.'},409);
  if(x.action==='cancel'&&existing.requestedBy!==actor)return json({error:'Chỉ người gửi được hủy yêu cầu.'},403);
  const reason=typeof x.reason==='string'?x.reason.trim():'';
  if(reason.length>500)return json({error:'Lý do quá dài.'},422);
  if(x.action==='approve'){
   if(existing.amount>withdrawalAvailable(data,existing.goalId,day))return json({error:'Số dư thực tế không còn đủ. Không trừ tiền.'},422);
   data.fund=[...data.fund,{id:'withdrawal-'+existing.id,type:'Chi từ quỹ',goalId:existing.goalId,amount:existing.amount,person:existing.requestedBy==='Quang Minh'?'Minh Quang':'Khuê Nhã',date:day,note:existing.note,withdrawalId:existing.id}];
  }
  data.fundWithdrawals=rows.map(r=>r.id===existing.id?{...r,status:({approve:'approved',reject:'rejected',cancel:'cancelled'})[x.action],decidedBy:actor,decidedAt:now,reason}:r);
 }else return json({error:'Thao tác không hợp lệ'},400);
 const errors=checkSnapshot(data);if(errors.length)return json({error:errors.join(' · ')},422);
 const result=await commitSnapshot(env.DB,withdrawalOwner,revision,data,actor);
 if(result.conflict)return json({error:'Dữ liệu đã thay đổi. Hãy tải lại trước khi thử lại.'},409);
 return json({revision:result.revision,data});
}
