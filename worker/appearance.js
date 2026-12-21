function validAppearance(p){
 return p&&typeof p==='object'&&!Array.isArray(p)&&Object.keys(p).length===4&&
 ['island','sea','sunset','paper','moon','coral','mist','auto'].includes(p.theme)&&
 ['soft','medium','clear'].includes(p.intensity)&&typeof p.motion==='boolean'&&
 ['khue','classic','bonney','jinbe'].includes(p.avatar);
}
async function appearanceApi(request,env,identity){
 if(request.method==='GET'){
  const row=await env.DB.prepare('SELECT prefs FROM account_appearance WHERE email=?').bind(identity.email).first();
  return json({prefs:row?JSON.parse(row.prefs):null});
 }
 if(!safePost(request))return json({error:'Yêu cầu không hợp lệ'},403);
 let payload;try{const raw=await request.text();if(raw.length>1024)return json({error:'Dữ liệu quá lớn'},413);payload=JSON.parse(raw)}catch{return json({error:'Dữ liệu không hợp lệ'},400)}
 if(!validAppearance(payload))return json({error:'Giao diện không hợp lệ'},422);
 await env.DB.prepare('INSERT INTO account_appearance(email,prefs) VALUES(?,?) ON CONFLICT(email) DO UPDATE SET prefs=excluded.prefs').bind(identity.email,JSON.stringify(payload)).run();
 return json({ok:true});
}
