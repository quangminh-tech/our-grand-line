/* The build includes relations.js before this module. Password session authentication supplies an authorized editor. */
const recordTables=[
  ['wish_items',['id','title','target_vnd','target_date','payload']],
  ['fund_entries',['id','goal_id','date','kind','amount','person','payload']],
  ['fund_allocations',['id','goal_id','date','amount','payload']],
  ['health_cases',['id','title','payload']],
  ['prescriptions',['id','case_id','title','start_date','end_date','payload']],
  ['medication_logs',['id','medication_id','date','time','status','payload']],
  ['health_records',['kind','id','case_id','medication_id','date','payload']],
  ['diary_records',['kind','id','payload']]
];
const healthKinds=['healthPlans','healthLogs','gutLogs','periodLogs'];
const dedicatedKinds=['wishlist','fund','fundAllocations','healthCases','medications','medicationLogs',...healthKinds];
const genericKinds=diaryLists.filter(k=>!dedicatedKinds.includes(k));
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const isObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const isDate=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x+'T12:00:00Z'))&&new Date(x+'T12:00:00Z').toISOString().slice(0,10)===x;
function checkSnapshot(data){
  if(!isObject(data)||!isObject(data.profile)||!isObject(data.cycle))return ['Thiếu dữ liệu hồ sơ'];
  let count=0;
  for(const k of diaryLists){
    if(!Array.isArray(data[k]))return ['Danh sách không hợp lệ: '+k];
    count+=data[k].length;
    if(data[k].some(r=>!isObject(r)))return ['Bản ghi không hợp lệ: '+k];
  }
  if(count>650)return ['Đã vượt 650 bản ghi trong lần đồng bộ; bản cục bộ vẫn được giữ.'];
  const errors=relationErrors(data);
  if(!validCareTemplates(data.careTemplates))errors.push("Checklist chăm sóc không hợp lệ");
  for(const k of ['fund','fundAllocations','medicationLogs','healthLogs','gutLogs','periodLogs','events','journal'])if(data[k].some(r=>!isDate(r.date)))errors.push('Ngày không hợp lệ: '+k);
  if(data.periods.some(r=>!isDate(r.start)||(r.end&&(!isDate(r.end)||r.end<r.start))))errors.push('Ngày chu kỳ không hợp lệ');
  return errors;
}
function createRows(data){
  const p=JSON.stringify, nullable=x=>x||null;
  return [
    data.wishlist.map(r=>[r.id,String(r.title||''),Number(r.targetVnd||0),nullable(r.date),p(r)]),
    data.fund.map(r=>[r.id,nullable(r.goalId),r.date,r.type,Number(r.amount),String(r.person||''),p(r)]),
    data.fundAllocations.map(r=>[r.id,r.goalId,r.date,Number(r.amount),p(r)]),
    data.healthCases.map(r=>[r.id,String(r.title||''),p(r)]),
    data.medications.map(r=>[r.id,r.caseId,String(r.title),nullable(r.start),nullable(r.end),p(r)]),
    data.medicationLogs.map(r=>[r.id,r.medicationId,r.date,nullable(r.time),r.status,p(r)]),
    healthKinds.flatMap(k=>data[k].map(r=>[k,r.id,nullable(r.caseId),nullable(r.medicationId),nullable(r.date),p(r)])),
    genericKinds.flatMap(k=>data[k].map(r=>[k,r.id,p(r)]))
  ];
}
async function readSnapshot(db, owner){
  // All reads share one D1 batch so the same committed revision is returned.
  const statements=[
    db.prepare('SELECT v.rev,v.meta FROM diary_heads h JOIN diary_versions v ON v.owner=h.owner AND v.rev=h.rev WHERE h.owner=?').bind(owner),
    ...recordTables.map(([table])=>db.prepare('SELECT t.* FROM '+table+' t JOIN diary_heads h ON t.owner=h.owner AND t.rev=h.rev WHERE h.owner=? ORDER BY t.rowid').bind(owner))
  ];
  const result=await db.batch(statements),head=result[0].results[0];
  if(!head)return {revision:null,data:null};
  const data=JSON.parse(head.meta);
  for(const type of diaryLists)data[type]=[];
  const direct=['wishlist','fund','fundAllocations','healthCases','medications','medicationLogs'];
  for(let i=0;i<direct.length;i++)data[direct[i]]=result[i+1].results.map(r=>JSON.parse(r.payload));
  for(const row of [...result[7].results,...result[8].results])if(diaryLists.includes(row.kind))data[row.kind].push(JSON.parse(row.payload));
  data.fund=normalizeFundRows(data);
  return {revision:head.rev,data};
}
async function commitSnapshot(db,owner,expected,data,editor){
  data={...data,fund:normalizeFundRows(data)};
  const rev=crypto.randomUUID(),meta={...data};
  for(const k of diaryLists)delete meta[k];
  meta.lastUpdatedBy=editor;meta.lastUpdatedAt=new Date().toISOString();
  const statements=[db.prepare("INSERT INTO diary_versions(owner,rev,meta,created_at) SELECT ?,?,?,? WHERE COALESCE((SELECT rev FROM diary_heads WHERE owner=?),'')=?").bind(owner,rev,JSON.stringify(meta),new Date().toISOString(),owner,expected||'')];
  const rows=createRows(data);
  recordTables.forEach(([table,columns],i)=>{
    const cols=['owner','rev',...columns], chunk=Math.floor(90/cols.length);
    for(let j=0;j<rows[i].length;j+=chunk){
      const part=rows[i].slice(j,j+chunk);
      const placeholders=part.map(()=> '('+cols.map(()=>'?').join(',')+')').join(',');
      statements.push(db.prepare('INSERT INTO '+table+'('+cols.join(',')+') VALUES '+placeholders).bind(...part.flatMap(row=>[owner,rev,...row])));
    }
  });
  // A stale revision either fails an FK or causes this operation to make no head update.
  statements.push(db.prepare('INSERT INTO diary_heads(owner,rev) SELECT owner,rev FROM diary_versions WHERE owner=? AND rev=? ON CONFLICT(owner) DO UPDATE SET rev=excluded.rev').bind(owner,rev));
  // Child records from the previous revision are removed by cascade; no health history copies are retained.
  statements.push(db.prepare('DELETE FROM diary_versions WHERE owner=? AND rev<>? AND EXISTS(SELECT 1 FROM diary_heads WHERE owner=? AND rev=?)').bind(owner,rev,owner,rev));
  try{
    const results=await db.batch(statements);
    if(!results[0].meta?.changes)return {conflict:true};
    return {revision:rev};
  }catch(error){
    const head=await db.prepare('SELECT rev FROM diary_heads WHERE owner=?').bind(owner).first();
    if((head?.rev||null)!==(expected||null))return {conflict:true};
    throw error;
  }
}
async function diaryApi(request,env,owner,editor){
  if(!owner)return json({error:'Yêu cầu đăng nhập chủ sở hữu.'},401);
  if(!env.DB)return json({error:'CSDL chưa sẵn sàng.'},503);
  try{
    if(request.method==='GET'){
      const known=new URL(request.url).searchParams.get('revision');
      if(known&&known.length<=64){
        const head=await env.DB.prepare('SELECT rev FROM diary_heads WHERE owner=?').bind(owner).first();
        if(head?.rev===known)return json({revision:known,unchanged:true});
      }
      return json(await readSnapshot(env.DB,owner));
    }
    if(request.method!=='PUT')return json({error:'Phương thức không hỗ trợ'},405);
    if(request.headers.get('Origin')!==new URL(request.url).origin||!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Yêu cầu không hợp lệ'},403);
    const body=await request.text();
    if(body.length>1000000)return json({error:'Dữ liệu vượt giới hạn 1 MB/lần đồng bộ.'},413);
    const input=JSON.parse(body);
    if(!isObject(input)||!(input.revision===null||typeof input.revision==='string'))return json({error:'Thiếu phiên bản dữ liệu.'},400);
    const errors=checkSnapshot(input.data);
    if(errors.length)return json({error:errors.join(' · ')},422);
    const current=await readWithdrawalProtection(env.DB,owner);
    if(current.revision!==input.revision)return json({error:'Dữ liệu đã thay đổi trên thiết bị khác.'},409);
    if(!withdrawalProtected(current.data,input.data))return json({error:'Khoản rút phải được Khuê Nhã duyệt. Lịch sử rút không thể sửa trực tiếp.'},403);
    const pending=ledgerSummary(input.data).unfundedAllocations;
    if(pending.length||Object.values(fundActualShortfalls(input.data)).some(v=>v<0)){
      const previous=(await readSnapshot(env.DB,owner)).data;
      if(worsensActualFund(previous,input.data))return json({error:'Không thể làm âm số dư thực tế hoặc mục tiêu.'},422);
      if(pending.some(id=>!previous?.fundAllocations.some(r=>r.id===id&&withdrawalEqual(r,input.data.fundAllocations.find(x=>x.id===id)))))return json({error:'Không thể phân bổ khoản tiền chưa góp thực tế.'},422);
    }
    const result=await commitSnapshot(env.DB,owner,input.revision,input.data,editor);
    return result.conflict?json({error:'Dữ liệu đã thay đổi trên thiết bị khác.'},409):json(result);
  }catch(error){
    // Do not log symptom text, medication data, or personal records.
    console.error('diary API operation failed',error?.name||'Error');
    return json({error:'Không thể truy cập CSDL. Bản sao cục bộ không bị xóa.'},503);
  }
}
