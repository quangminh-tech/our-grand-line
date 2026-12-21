// Login greetings are separate from scheduled event letters and never enqueue pushes.
const GREETING_GROUPS=['morning','noon','evening','week','month'];
const GREETING_DEFAULTS={
 entryEnabled:true,frequency:'login',eventPopup:true,eventPush:true,
 messages:{
 morning:[
 ['Chào buổi sáng, Khuê Nhã!','Chúc em một ngày mới thật bình an, nhiều năng lượng và có thêm thật nhiều lý do để mỉm cười. ❤️'],
 ['Ngày mới thật thuận lợi nha em!','Mong mọi chuyện hôm nay đều dễ dàng hơn một chút. Nhớ dành thời gian cho chính mình nữa nha.'],
 ['Gửi em một chút nắng','Chúc em hôm nay gặp toàn những điều dễ thương, làm việc suôn sẻ và giữ được nụ cười của mình.'],
 ['Ra khơi cùng ngày mới','Chúc em vững vàng trên hải trình hôm nay. Anh luôn cổ vũ em!'],
 ['Một buổi sáng dịu dàng','Mong em có một buổi sáng thật nhẹ nhàng, một ngày thật vui và trở về nhà với tâm trạng thật tốt.']],
 noon:[
 ['Buổi trưa vui vẻ nha em!','Chúc em nửa ngày còn lại thật suôn sẻ. Nhớ nghỉ một chút và ăn trưa ngon miệng nha.'],
 ['Gửi em chút yêu thương giữa ngày','Mong buổi chiều của em gặp nhiều điều tốt lành. Chậm lại một chút nếu thấy mệt nhé.'],
 ['Nạp lại năng lượng nào!','Chúc em có một khoảng nghỉ thật dễ chịu trước khi tiếp tục hải trình hôm nay.'],
 ['Một lời chúc cho buổi chiều','Chúc em làm được những điều mình muốn và có một buổi chiều thật nhiều niềm vui.'],
 ['Anh gửi em một nụ cười','Mong lời nhắn nhỏ này khiến ngày của em trở nên dễ thương hơn một chút. ❤️']],
 evening:[
 ['Buổi tối bình yên nha em','Mong em có thời gian nghỉ ngơi, làm những điều mình thích và kết thúc ngày bằng một nụ cười.'],
 ['Hôm nay em đã cố gắng rồi','Chúc em có một buổi tối nhẹ nhàng và được thảnh thơi là chính mình.'],
 ['Một bến đỗ nhỏ cuối ngày','Mong Our Grand Line là nơi em có thể ghé lại, thư giãn và lưu giữ những điều thật đẹp.'],
 ['Chúc em ngủ ngon','Chúc em một đêm yên bình, nghỉ ngơi thật tốt và thức dậy với thật nhiều năng lượng.'],
 ['Gửi em chút ấm áp','Dù ngày hôm nay thế nào, mong buổi tối của em được bình yên và dễ chịu. ❤️']],
 week:[
 ['Tuần mới thật may mắn nha em!','Chúc em một tuần mới nhiều năng lượng, công việc thuận lợi và gặp thật nhiều điều tốt đẹp. ❤️'],
 ['Một tuần mới, một hải trình mới','Mong em có thêm những khoảnh khắc đáng nhớ, nhiều tiếng cười và ít áp lực hơn tuần trước.'],
 ['Ra khơi tuần mới nào!','Chúc Khuê Nhã một tuần làm việc suôn sẻ, mọi dự định tiến triển tốt và luôn vui vẻ.'],
 ['Gửi em lời chúc đầu tuần','Mong những điều em đang cố gắng sẽ có kết quả đẹp. Anh luôn cổ vũ em nha.'],
 ['Thứ Hai nhẹ nhàng','Chúc em bắt đầu tuần mới bằng một tâm trạng thật tốt, gặp nhiều người dễ thương và nhiều may mắn.']],
 month:[
 ['Tháng mới thật nhiều may mắn!','Chúc Khuê Nhã một tháng mới bình an, công việc thuận lợi và những điều em mong đợi dần thành hiện thực.'],
 ['Hải trình tháng mới','Mong tháng này đem đến cho em thật nhiều niềm vui và cho hai đứa thêm những kỷ niệm đẹp. ❤️'],
 ['Một tháng thật dịu dàng','Chúc em có đủ thời gian cho bản thân, đủ năng lượng cho công việc và thật nhiều điều để mỉm cười.'],
 ['Chào tháng mới, em nhé!','Mong mọi việc của em suôn sẻ, những khó khăn qua nhanh và niềm vui ở lại thật lâu.'],
 ['Gửi em lời chúc đầu tháng','Chúc em khỏe mạnh, bình yên và tự tin với những lựa chọn của mình.']]
 }
};
function validGreetingSettings(value){
 if(!isObject(value)||!['login','daily','period'].includes(value.frequency)||!['entryEnabled','eventPopup','eventPush'].every(k=>typeof value[k]==='boolean')||!isObject(value.messages))return null;
 const messages={};
 for(const group of GREETING_GROUPS){
  const rows=value.messages[group];
  if(!Array.isArray(rows)||rows.length<1||rows.length>10)return null;
  if(!rows.every(r=>Array.isArray(r)&&r.length===2&&typeof r[0]==='string'&&r[0].trim()&&r[0].length<=100&&typeof r[1]==='string'&&r[1].trim()&&r[1].length<=400))return null;
  messages[group]=rows.map(([a,b])=>[a.trim(),b.trim()]);
 }
 return {entryEnabled:value.entryEnabled,frequency:value.frequency,eventPopup:value.eventPopup,eventPush:value.eventPush,messages};
}
async function getGreetingSettings(env){
 const row=await env.DB.prepare('SELECT config,revision FROM greeting_settings WHERE owner=?').bind(LETTER_OWNER).first();
 if(!row)return {config:structuredClone(GREETING_DEFAULTS),revision:0};
 const config=validGreetingSettings(JSON.parse(row.config));
 if(!config)throw Error('Invalid greeting configuration');
 return {config,revision:row.revision};
}
function greetingPick(config,now=Date.now()){
 const t=new Date(now+LETTER_TZ),date=t.toISOString().slice(0,10),h=t.getUTCHours();
 const period=h<11?'morning':h<17?'noon':'evening';
 const group=t.getUTCDate()===1?'month':t.getUTCDay()===1?'week':period;
 const rows=config.messages[group],day=Math.floor((now+LETTER_TZ)/86400000);
 // Stable for the date; rotate calendar occasions on successive weeks/months.
 const n=group==='month'?t.getUTCFullYear()*12+t.getUTCMonth():group==='week'?Math.floor(day/7):day;
 const [title,message]=rows[((n%rows.length)+rows.length)%rows.length];
 return {date,period,group,title,message};
}
async function greetingApi(request,env,cfg,identity,path){
 const owner=canManageLetters(identity),manage=path==='/api/greetings/manage';
 if(manage!==owner||!cfg.users.some(u=>u.email===LETTER_OWNER))return json({error:'Không có quyền.'},403);
 if(manage&&request.method==='GET')return json({...await getGreetingSettings(env),defaults:GREETING_DEFAULTS});
 if(!safePost(request))return json({error:'Yêu cầu không hợp lệ.'},403);
 // Larger settings document, but still bounded in bytes.
 const reader=request.body?.getReader();if(!reader)return json({error:'Thiếu nội dung.'},400);
 let bytes=0,parts=[];
 try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>80000){await reader.cancel();return json({error:'Nội dung quá dài.'},413)}parts.push(value)}}catch{return json({error:'Nội dung không hợp lệ.'},400)}
 let input;try{input=JSON.parse(await new Blob(parts).text())}catch{return json({error:'Nội dung không hợp lệ.'},400)}
 if(!isObject(input))return json({error:'Nội dung không hợp lệ.'},400);
 if(manage){
  const config=validGreetingSettings(input.config);
  if(input.action!=='save'||!config||!Number.isSafeInteger(input.revision)||input.revision<0)return json({error:'Kiểm tra tần suất và các mẫu lời chúc.'},400);
  const result=input.revision===0?
   await env.DB.prepare('INSERT INTO greeting_settings(owner,config,revision) VALUES(?,?,1) ON CONFLICT(owner) DO NOTHING').bind(LETTER_OWNER,JSON.stringify(config)).run():
   await env.DB.prepare('UPDATE greeting_settings SET config=?,revision=revision+1 WHERE owner=? AND revision=?').bind(JSON.stringify(config),LETTER_OWNER,input.revision).run();
  return result.meta.changes?json({ok:true,config,revision:input.revision+1}):json({error:'Cài đặt đã thay đổi ở nơi khác. Mở lại để tải bản mới.'},409);
 }
 if(input.action!=='claim')return json({error:'Yêu cầu không hợp lệ.'},400);
 const {config}=await getGreetingSettings(env);
 if(!config.entryEnabled)return json({greeting:null});
 const now=Date.now(),greeting=greetingPick(config,now);
 const key=config.frequency==='login'?'session:'+await digest('greeting:'+authCookie(request)):config.frequency==='daily'?'day:'+greeting.date:'period:'+greeting.date+':'+greeting.period;
 // Atomic insert: one greeting per configured scope, including parallel tabs.
 const claim=await env.DB.prepare('INSERT INTO greeting_claims(recipient,scope_key,claimed_at) VALUES(?,?,?) ON CONFLICT(recipient,scope_key) DO NOTHING').bind(identity.email,key,now).run();
 if(!claim.meta.changes)return json({greeting:null});
 await env.DB.prepare('DELETE FROM greeting_claims WHERE claimed_at<?').bind(now-45*86400000).run();
 return json({greeting});
}
