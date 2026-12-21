import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(f,'utf8');
function setup(){
 const day='2026-12-21',d={lastUpdatedAt:'2026-12-21T14:00:00Z',wishlist:[{id:'mba',title:'MBA',date:'2027-06-01',targetVnd:30000000}],fund:[{id:'p1',type:'Đóng góp',person:'Minh Quang',amount:5000000,goalId:'mba',date:'2027-04-01'}],fundAllocations:[]};
 let form;const ctx=vm.createContext({d,today:()=>day,parse:s=>new Date(s+'T12:00:00'),dateKey:x=>[x.getFullYear(),String(x.getMonth()+1).padStart(2,'0'),String(x.getDate()).padStart(2,'0')].join('-'),monthLabel:x=>'T'+(x.getMonth()+1),diff:(a,b)=>(Date.parse(a)-Date.parse(b))/86400000,esc:String,fmt:String,money:String,goalTitle:()=> 'MBA',validDate:s=>/^\d{4}-\d{2}-\d{2}$/.test(s),modal:(title,html,save)=>form={title,html,save},field:()=>'',toast:()=>{},validateRelated:()=>true,btn:(l,a)=>l+' '+a,editBtn:()=>'',delBtn:()=>'',pigFeedFlash:false});
 const dash=read('client/dashboard.js'),finance=read('client/finance-view.js');
 vm.runInContext(read('client/relations.js')+'\n'+dash.slice(dash.indexOf('function fundMonths'),dash.indexOf('function fundChart'))+'\n'+finance.slice(finance.indexOf('function contributionLabel'),finance.indexOf('function cleanGoalsView'))+'\n'+read('client/linked.js'),ctx);
 return {d,ctx,run:s=>vm.runInContext(s,ctx),get form(){return form}};
}
test('legacy promise remains pending on and after due date, excluded from ledger, chart and withdrawal',()=>{
 const t=setup();
 assert.equal(t.run('ledgerSummary(d).balance'),0);assert.equal(t.run('plannedFundTotal(d,"mba")'),5000000);
 assert.equal(t.run('goalProgress(d.wishlist[0]).saved'),0);assert.equal(Math.round(t.run('goalProgress(d.wishlist[0]).projected')),17);
 for(const day of ['2026-12-21','2027-04-01','2027-05-01']){
  assert.equal(t.run('fundMonths(d.fund,"'+day+'").reduce((n,b)=>n+b.incoming,0)'),0);
  assert.equal(t.run('withdrawalAvailable(d,"mba","'+day+'")'),0);
 }
 t.run('d.fund=normalizeFundRows(d)');assert.equal(t.d.fund[0].fundStatus,'planned');
 t.d.lastUpdatedAt='2027-05-01T00:00:00Z';assert.equal(t.run('plannedFundTotal(d)'),5000000);
 t.ctx.today=()=> '2027-04-01';assert.equal(t.run('contributionReminders().length'),1);
 t.ctx.today=()=> '2027-04-02';assert.match(t.run('contributionReminders()[0].title'),/quá ngày/);
});
test('confirm uses same id, records original schedule, actual date and no duplicate',()=>{
 const t=setup();t.run('confirmContribution("p1")');
 assert.equal(t.form.save({date:'2027-04-01'}),false); // no future actual date
 assert.match(t.form.save({date:'2026-12-21'}),/Đã xác nhận/);
 assert.equal(t.d.fund.length,1);assert.equal(t.d.fund[0].id,'p1');assert.equal(t.d.fund[0].plannedDate,'2027-04-01');assert.equal(t.d.fund[0].fundStatus,'confirmed');
 assert.equal(t.form.save({date:'2026-12-21'}),false);
 assert.equal(t.run('ledgerSummary(d).balance'),5000000);assert.equal(t.run('plannedFundTotal(d)'),0);
 assert.equal(t.run('fundMonths(d.fund,"2026-12-21").at(-1).incoming'),5000000);
 assert.equal(t.run('contributionReminders().length'),0);
});
test('legacy allocation backed by promised money remains unfunded until cash exists',()=>{
 const t=setup();t.d.fund[0].goalId='';t.d.fundAllocations.push({id:'a',goalId:'mba',date:'2026-12-21',amount:5000000});
 assert.equal(t.run('ledgerSummary(d).net.mba'),0);assert.equal(t.run('ledgerSummary(d).unfundedAllocations[0]'),'a');
 assert.equal(t.run('withdrawalAvailable(d,"mba","2027-04-01")'),0);
 t.run('confirmContribution("p1")');t.form.save({date:'2026-12-21'});
 assert.equal(t.run('ledgerSummary(d).net.mba'),5000000);
});
