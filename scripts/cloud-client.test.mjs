import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const src=readFileSync('client/cloud.js','utf8');
function scenario({enabled=true,dirty=false,editing=false,remoteRevision='r2',owner=true}={}){
 const local=new Map([['grandline-d1-sync-v1',JSON.stringify({enabled,dirty,revision:'r1'})]]);
 const calls=[],state={editing,remoteRevision};let tick;
 const ctx=vm.createContext({console,localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,v)},document:{activeElement:null,hidden:false,getElementById:()=>null,querySelector:()=>state.editing?{}:null,addEventListener(){}},window:{addEventListener(){}},setInterval:f=>{tick=f},setTimeout:()=>1,clearTimeout(){},fetch:async(path,opts)=>{calls.push(opts.method);return {ok:true,status:200,json:async()=>({revision:state.remoteRevision,data:{favoriteItems:[{name:'Quán mới'}]}})}},confirm:()=>true});
 ctx.role=owner;vm.runInContext('let signedIn={canManageLetters:role},d={favoriteItems:[]},page="favorites",voyageSettingsTab="appearance",storageReadFailed=false,hadLocalDiaryAtBoot=false,key="diary",renderCount=0;const readDiaryData=x=>x,defaults=()=>({}),relationErrors=()=>[],render=()=>renderCount++,toast=()=>{},ensureFavoriteRecords=()=>{};',ctx);
 vm.runInContext(src,ctx);return {state,calls,local,tick:()=>tick(),run:s=>vm.runInContext(s,ctx)};
}
test('enabled devices pull new shared diary, dirty conflicts preserve data',async()=>{
 const a=scenario();await a.run('cloudInitialize()');assert.equal(a.run('d.favoriteItems[0].name'),'Quán mới');assert.equal(a.run('cloudState.revision'),'r2');
 const b=scenario({dirty:true});await b.run('cloudInitialize()');assert.equal(b.run('cloudConflict'),true);assert.equal(b.run('d.favoriteItems.length'),0);assert.deepEqual(b.calls,['GET']);
});
test('remote pull waits until user finishes editing; new device can join existing D1',async()=>{
 const a=scenario({editing:true});await a.run('cloudInitialize()');assert.equal(a.run('d.favoriteItems.length'),0);a.state.editing=false;await a.run('cloudInitialize(true)');assert.equal(a.run('d.favoriteItems.length'),1);
 const b=scenario({enabled:false});await b.run('cloudJoinFreshDevice()');assert.equal(b.run('cloudState.enabled'),true);assert.equal(b.run('d.favoriteItems[0].name'),'Quán mới');
});

test('authenticated fresh device joins shared D1; existing unsynced records are never overwritten automatically',async()=>{
 const a=scenario({enabled:false});await a.run('cloudJoinFreshDevice()');assert.equal(a.run('cloudState.enabled'),true);assert.equal(a.run('d.favoriteItems[0].name'),'Quán mới');
 const b=scenario({enabled:false});b.run('hadLocalDiaryAtBoot=true;d.favoriteItems.push({name:"Quán chỉ có trên điện thoại"});localStorage.setItem(key,JSON.stringify(d))');await b.run('cloudJoinFreshDevice()');assert.equal(b.run('cloudState.enabled'),true);assert.equal(b.run('d.favoriteItems[0].name'),'Quán mới');assert.deepEqual(b.calls,['GET']);assert.match(b.local.get('grandline-before-d1-pull'),/Quán chỉ có trên điện thoại/);
});

test('member cannot invoke manual enable, pull, pause or retry; shared normal writes remain available',async()=>{
 const a=scenario({owner:false});a.run('cloudReady=true;cloudState.dirty=true');
 await a.run('cloudEnable()');await a.run('cloudPull()');a.run('cloudPause();cloudPause(false);cloudRetry()');
 assert.deepEqual(a.calls,[]);assert.equal(a.run('cloudState.enabled'),true);
 await a.run('cloudFlush()');assert.deepEqual(a.calls,['PUT']);
});
test('member with legacy local data loads D1 and retains a separate recovery copy',async()=>{
 const a=scenario({owner:false,enabled:false});a.run('hadLocalDiaryAtBoot=true;d.favoriteItems=[{name:"Cục bộ"}];localStorage.setItem(key,JSON.stringify(d))');
 await a.run('cloudJoinFreshDevice()');assert.equal(a.run('d.favoriteItems[0].name'),'Quán mới');assert.equal(a.run('cloudState.enabled'),true);assert.match(a.local.get('grandline-before-d1-pull'),/Cục bộ/);
});
test('independent record edits merge; same record conflicts remain protected',()=>{
 const a=scenario();
 assert.equal(a.run('JSON.stringify(cloudMerge({items:[{id:"a",name:"A"}]},{items:[{id:"a",name:"A"},{id:"b",name:"B"}]},{items:[{id:"a",name:"A"},{id:"c",name:"C"}]}).items.map(x=>x.id).sort())'),'["a","b","c"]');
 assert.throws(()=>a.run('cloudMerge({x:1},{x:2},{x:3})'),/Dữ liệu cùng thay đổi/);
});

test('idle does not poll; activity coalesces repeated checks; known revision is sent only after base is captured',async()=>{
 const a=scenario();await a.run('cloudInitialize(true)');assert.equal(a.calls.length,1);
 a.run('cloudOnActivity();cloudOnActivity(true);cloudOnActivity()');assert.equal(a.calls.length,1);
 a.run('cloudLastCheck=Date.now()-31000');await a.run('cloudInitialize()');assert.equal(a.calls.length,2);
 assert.doesNotMatch(src,/setInterval\s*\(/);
});
