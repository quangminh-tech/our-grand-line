import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
const app=read('client/app.js'), care=read('client/cycle-care.js'), linked=read('client/linked.js');
const day='2026-12-21';
function setup(){
 let captured,changes=0,toastText='';
 const d={periodCare:{[day]:{extra:[{id:'c1',text:'Old',done:true}],note:'Note',response:'Reply',ask:true}},mealLogs:[{id:'meal1',tasteId:'deleted',name:'Soup',type:'Món ăn',date:day,portion:'old'}],tastes:[],discomfort:[{id:'d1',date:day,mood:'😣 Khó chịu',severity:'Nhẹ',note:'Nhẹ · Old',resolved:day}],wishlist:[{id:'g1',title:'Goal'}],fund:[{id:'f1',type:'Đóng góp',date:day,amount:100}],fundAllocations:[{id:'a1',goalId:'g1',amount:40,date:day}],healthCases:[{id:'h1'}],medications:[{id:'m1',caseId:'h1',title:'Med',instructions:'As prescribed'}],medicationLogs:[{id:'l1',medicationId:'m1',date:day,status:'Chưa dùng'}],healthProfile:{}};
 const ctx=vm.createContext({d,today:()=>day,validDate:v=>/^\d{4}-\d{2}-\d{2}$/.test(v),fmt:x=>x,esc:x=>String(x??''),uid:()=> 'new-id',toast:x=>toastText=x,changed:()=>changes++,confirm:()=>true,field:(name,label,type,value)=>JSON.stringify({name,value}),modal:(title,html,save)=>captured={title,html,save},money:String,$:()=>({open:false}),btn:(l,a)=>a,delBtn:(k,id)=>'del:'+k+':'+id});
 vm.runInContext(read('client/relations.js')+'\n'+linked+'\n'+care+'\n'+app.slice(app.indexOf('function deleteRecord'),app.indexOf('const profileGroups'))+'\n'+app.slice(app.indexOf('function logMeal'),app.indexOf('function nutrition')),ctx);
 return {ctx,d,run:s=>vm.runInContext(s,ctx),get form(){return captured},get changes(){return changes},get toast(){return toastText}};
}
test('care request edit retains id, checked state and date; clear note keeps checklist',()=>{
 const t=setup();t.run("careRequest('"+day+"','c1')");
 assert.match(t.form.html,/Old/);assert.equal(t.form.save({text:'   '}),false);assert.equal(t.d.periodCare[day].extra[0].text,'Old');
 t.form.save({text:' Updated '});assert.deepEqual(t.d.periodCare[day].extra[0],{id:'c1',text:'Updated',done:true});
 assert.match(t.run("careRequestRows(d.periodCare['"+day+"'].extra,'"+day+"')"),/careRequest:/);
 t.run("clearCareNote('"+day+"')");assert.equal(t.d.periodCare[day].note,undefined);assert.equal(t.d.periodCare[day].ask,true);
 t.run("removeCareRequest('"+day+"','c1')");assert.equal(t.d.periodCare[day].extra.length,0);
});
test('meal log editable even if parent taste has been deleted',()=>{
 const t=setup();t.run("logMeal('deleted','meal1')");assert.match(t.form.html,/old/);
 t.form.save({date:day,time:'12:30',portion:'new',note:'new note'});
 assert.equal(t.d.mealLogs.length,1);assert.equal(t.d.mealLogs[0].id,'meal1');assert.equal(t.d.mealLogs[0].tasteId,'deleted');assert.equal(t.d.mealLogs[0].portion,'new');
 t.run("deleteRecord('mealLogs','meal1')");assert.equal(t.d.mealLogs.length,0);
});
test('medication log edit preserves association and rejects invalid status',()=>{
 const t=setup();t.run("medicationLog('m1','l1')");assert.match(t.form.html,/Chưa dùng/);
 assert.equal(t.form.save({date:day,status:'Invalid'}),false);
 assert.equal(t.form.save({date:day,time:'10:00',status:'Không chắc',note:'updated'}),true);
 assert.equal(t.d.medicationLogs.length,1);assert.equal(t.d.medicationLogs[0].id,'l1');assert.equal(t.d.medicationLogs[0].medicationId,'m1');
 t.run("deleteRecord('medications','m1')");assert.equal(t.d.medications.length,1);
 t.run("deleteRecord('medicationLogs','l1')");assert.equal(t.d.medicationLogs.length,0);
});
test('allocation editing does not double count and prevents overdraft',()=>{
 const t=setup();t.run("allocationEdit('g1','a1')");
 assert.equal(t.form.save({date:day,amount:'101'}),false);assert.equal(t.d.fundAllocations[0].amount,40);
 t.form.save({date:day,amount:'90'});assert.equal(t.d.fundAllocations.length,1);assert.equal(t.d.fundAllocations[0].id,'a1');assert.equal(t.run('ledgerSummary(d).unallocated'),10);
 t.run("deleteRecord('fund','f1')");assert.equal(t.d.fund.length,1);
 t.run("deleteRecord('fundAllocations','a1')");assert.equal(t.d.fundAllocations.length,0);
});
test('discomfort edit retains resolved date without duplicating severity prefix',()=>{
 const t=setup();t.run("recordDiscomfort('d1')");assert.match(t.form.html,/"value":"Old"/);
 t.form.save({date:day,mood:'😣 Khó chịu',severity:'Nhẹ',note:'Updated'});assert.equal(t.d.discomfort.length,1);assert.equal(t.d.discomfort[0].id,'d1');assert.equal(t.d.discomfort[0].resolved,day);assert.equal(t.d.discomfort[0].note,'Nhẹ · Updated');
 t.run("deleteRecord('discomfort','d1')");assert.equal(t.d.discomfort.length,0);
});
test('header badge removed, editor routing retained',()=>{
 assert.doesNotMatch(read('client/index.html'),/id="cloudBadge"/);
 for(const action of ['careRequest(t,id)','logMeal(t,id)','allocationEdit(t,id)','medicationLog(t,id)','recordDiscomfort(t)'])assert.ok(app.includes(action));
});
