/* Backward-compatible storage schema. Never inject example records or discard historical rows. */
const DATA_VERSION=4;
const ARRAY_KEYS=['events','tasks','periods','notes','journal','wishlist','fund','discomfort','tastes','mealLogs','healthPlans','healthLogs','gutLogs','periodLogs','fundAllocations','healthCases','medications','medicationLogs'];
const OBJECT_KEYS=['profile','cycle','fundSettings','reminder','periodCare','careTemplates','healthDone','gutCare','healthProfile'];
const isRecord=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const validDate=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(parse(value).getTime())&&dateKey(parse(value))===value;
function readDiaryData(raw,base) {
  if(!isRecord(raw)) throw Error('Invalid backup');
  if(!validCareTemplates(raw.careTemplates))throw Error("Invalid care templates");
  const result={...base,...raw,schemaVersion:DATA_VERSION};
  if(raw.fundWithdrawals!==undefined&&(!Array.isArray(raw.fundWithdrawals)||raw.fundWithdrawals.some(x=>!isRecord(x)||typeof x.id!=='string')))throw Error('Invalid withdrawal history');
  for(const name of ARRAY_KEYS) {
    if(raw[name]!==undefined&&(!Array.isArray(raw[name])||raw[name].some(item=>!isRecord(item))))throw Error('Invalid '+name);
    result[name]=raw[name]??base[name];
  }
  for(const name of OBJECT_KEYS) {
    if(raw[name]!==undefined&&!isRecord(raw[name]))throw Error('Invalid '+name);
    result[name]={...base[name],...raw[name]};
  }
  if(raw.reminder&&!raw.reminder.careVersion){result.reminder.before=Math.max(5,Number(raw.reminder.before)||0);result.reminder.after=Math.max(8,Number(raw.reminder.after)||0);result.reminder.recovery=2;result.reminder.careVersion=1;}
  if(raw.favoriteItems!=null&&(!Array.isArray(raw.favoriteItems)||raw.favoriteItems.some(item=>!isRecord(item)||typeof item.name!=='string'||typeof item.key!=='string')))throw Error('Invalid favorites');
  if(result.events.some(e=>typeof e.title!=='string'||!validDate(e.date)))throw Error('Invalid event');
  if(result.fund.some(e=>!validDate(e.date)||!Number.isSafeInteger(Number(e.amount))||Number(e.amount)<=0||!['Đóng góp','Chi từ quỹ'].includes(e.type)))throw Error('Invalid fund');
  result.fund=normalizeFundRows(result);
  if(!['birthday','partnerBirthday','anniversary'].every(k=>!result.profile[k]||validDate(result.profile[k])))throw Error('Invalid profile date');
  for(const key of ['gutLogs','periodLogs']){
    if(result[key].some(x=>!validDate(x.date)||typeof x.id!=='string'||(x.symptoms!==undefined&&(!Array.isArray(x.symptoms)||x.symptoms.some(v=>typeof v!=='string')))||(x.flags!==undefined&&(!Array.isArray(x.flags)||x.flags.some(v=>typeof v!=='string')))))throw Error('Invalid '+key);
  }
  // Legacy recurring items have at most one known completion date. Preserve that record.
  const stamp=Date.parse(raw.lastUpdatedAt), legacyDay=Number.isFinite(stamp)?new Date(stamp+7*3600000).toISOString().slice(0,10):dateKey(new Date());
  result.tasks=result.tasks.map(t=>({...t,date:validDate(t.date)?t.date:validDate(t.done)?t.done:legacyDay,daily:false,done:validDate(t.done)?t.done:''}));
  // Link previously recorded condition data without inventing a diagnosis or money.
  for(const [kind,id,title] of [['gutLogs','case-gut','Dạ dày'],['periodLogs','case-period','Chu kỳ kinh nguyệt']]){
    if(result[kind].some(x=>!x.caseId)||(kind==='gutLogs'&&Object.values(result.healthProfile).some(Boolean))){
      if(!result.healthCases.some(x=>x.id===id))result.healthCases.push({id,title,diagnosis:kind==='gutLogs'?result.healthProfile.diagnosis||'':'',clinician:kind==='gutLogs'?result.healthProfile.clinician||'':'',note:''});
      result[kind]=result[kind].map(x=>x.caseId?x:{...x,caseId:id});if(kind==='gutLogs')result.healthProfile.caseId=id;
    }
  }
  result.profile.name=result.profile.name||'Khuê Nhã';
  return result;
}
