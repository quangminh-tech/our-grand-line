import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const src=readFileSync('client/cloud.js','utf8');
function scenario({enabled=true,dirty=false,editing=false,remoteRevision='r2'}={}){
 const local=new Map([['grandline-d1-sync-v1',JSON.stringify({enabled,dirty,revision:'r1'})]]);
 const calls=[],state={editing,remoteRevision};let tick;
 const ctx=vm.createContext({console,localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,v)},document:{activeElement:null,hidden:false,getElementById:()=>null,querySelector:()=>state.editing?{}:null,addEventListener(){}},window:{addEventListener(){}},setInterval:f=>{tick=f},setTimeout:()=>1,clearTimeout(){},fetch:async(path,opts)=>{calls.push(opts.method);return {ok:true,status:200,json:async()=>({revision:state.remoteRevision,data:{favoriteItems:[{name:'Quán mới'}]}})}},confirm:()=>true});
 vm.runInContext('let d={favoriteItems:[]},page="favorites",voyageSettingsTab="appearance",storageReadFailed=false,hadLocalDiaryAtBoot=false,key="diary",renderCount=0;const readDiaryData=x=>x,defaults=()=>({}),relationErrors=()=>[],render=()=>renderCount++,toast=()=>{},ensureFavoriteRecords=()=>{};',ctx);
 vm.runInContext(src,ctx);return {state,calls,local,tick:()=>tick(),run:s=>vm.runInContext(s,ctx)};
}
test('enabled devices pull new shared diary, dirty conflicts preserve data',async()=>{
 const a=scenario();await a.run('cloudInitialize()');assert.equal(a.run('d.favoriteItems[0].name'),'Quán mới');assert.equal(a.run('cloudState.revision'),'r2');
 const b=scenario({dirty:true});await b.run('cloudInitialize()');assert.equal(b.run('cloudConflict'),true);assert.equal(b.run('d.favoriteItems.length'),0);assert.deepEqual(b.calls,['GET']);
});
test('remote pull waits until user finishes editing; new device can join existing D1',async()=>{
 const a=scenario({editing:true});await a.run('cloudInitialize()');assert.equal(a.run('d.favoriteItems.length'),0);a.state.editing=false;await a.run('cloudInitialize()');assert.equal(a.run('d.favoriteItems.length'),1);
 const b=scenario({enabled:false});await b.run('cloudEnable()');assert.equal(b.run('cloudState.enabled'),true);assert.equal(b.run('d.favoriteItems[0].name'),'Quán mới');
});

test('authenticated fresh device joins shared D1; existing unsynced records are never overwritten automatically',async()=>{
 const a=scenario({enabled:false});await a.run('cloudJoinFreshDevice()');assert.equal(a.run('cloudState.enabled'),true);assert.equal(a.run('d.favoriteItems[0].name'),'Quán mới');
 const b=scenario({enabled:false});b.run('hadLocalDiaryAtBoot=true;d.favoriteItems.push({name:"Quán chỉ có trên điện thoại"})');await b.run('cloudJoinFreshDevice()');assert.equal(b.run('cloudState.enabled'),false);assert.equal(b.run('d.favoriteItems[0].name'),'Quán chỉ có trên điện thoại');assert.deepEqual(b.calls,[]);
});
