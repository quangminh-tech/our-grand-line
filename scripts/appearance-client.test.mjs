import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync('client/voyage.js','utf8');
function setup(initial={},remote=null){
 const store=new Map(Object.entries(initial)),dataset={},calls=[];
 const ctx=vm.createContext({console,Date,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},document:{documentElement:{dataset},getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}},window:{addEventListener(){}},fetch:async(path,opts)=>{calls.push([opts.method,path]);if(opts.method==='POST'){remote=JSON.parse(opts.body);return {ok:true,json:async()=>({ok:true})}}return {ok:true,json:async()=>({prefs:remote})}}});
 vm.runInContext(source,ctx);
 return {ctx,store,dataset,calls,run:x=>vm.runInContext(x,ctx),remote:()=>remote};
}
test('loads old device setting, updates theme without replacing DOM, persists to account',async()=>{
 const a=setup({'grandline-voyage-v1':JSON.stringify({theme:'sunset',intensity:'medium',motion:false,avatar:'classic'})});
 assert.equal(a.dataset.voyageTheme,'sunset');
 await a.run('loadVoyageAccount({email:"first@example.test"})');
 a.run('setVoyagePref("theme","moon");setVoyagePref("intensity","clear");setVoyagePref("avatar","jinbe")');
 await new Promise(r=>setTimeout(r,30));
 assert.deepEqual(a.remote(),{theme:'moon',intensity:'clear',motion:false,avatar:'jinbe'});
 assert.equal(a.dataset.voyageIntensity,'clear');
 const another=setup({},a.remote());await another.run('loadVoyageAccount({email:"first@example.test"})');
 assert.equal(another.dataset.voyageTheme,'moon');assert.equal(another.dataset.voyageAvatar,'jinbe');
});
test('pending local changes survive reload and reconnect',async()=>{
 const a=setup({'grandline-voyage-v1:first@example.test':JSON.stringify({prefs:{theme:'coral',intensity:'clear',motion:true,avatar:'bonney'},pending:true})},{theme:'island',intensity:'soft',motion:true,avatar:'khue'});
 await a.run('loadVoyageAccount({email:"first@example.test"})');await new Promise(r=>setTimeout(r,20));
 assert.equal(a.remote().theme,'coral');assert.equal(JSON.parse(a.store.get('grandline-voyage-v1:first@example.test')).pending,false);
});
test('all controls and themes use safe, known values',()=>{
 const a=setup();a.run('setVoyagePref("theme","not-real")');assert.equal(a.dataset.voyageTheme,'island');
 a.run('setVoyagePref("intensity","clear")');assert.equal(a.dataset.voyageIntensity,'clear');
 assert.match(source,/data-voyage-intensity/);assert.match(source,/role="status"/);
});
