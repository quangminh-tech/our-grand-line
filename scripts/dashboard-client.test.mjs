import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(f,'utf8');
test('upcoming events always use a single internal grid track and avoid shrinking text',()=>{
 const html=read('client/index.html');
 const sheets=[...html.matchAll(/rel="stylesheet" href="([^"?]+)/g)].map(m=>[m[1],read('client/'+m[1])]);
 const relevant=sheets.flatMap(([name,css])=>[...css.matchAll(/([^{}]*\.dash-upcoming\s+\.rows\s*)\{([^{}]*)\}/g)].map(m=>[name,m[2]]));
 assert.deepEqual(relevant,[['dashboard.css','display:grid;grid-template-columns:minmax(0,1fr)']]);
 const css=read('client/dashboard.css');
 assert.match(css,/\.dash-upcoming\s+\.entry\{[^}]*flex-wrap:wrap/);
 assert.match(css,/\.dash-upcoming\s+\.entry>\.flex1\{[^}]*flex:1 1 130px/);
 assert.match(css,/\.dash-upcoming\s+\.entry>button\{[^}]*flex:0 0 auto/);
 assert.match(css,/\.visual-dashboard\{[^}]*align-items:start/);
});
test('empty tasks shows a useful message and action; tasks remain interactive',()=>{
 const src=read('client/health-center.js');
 const code=src.slice(src.indexOf('function compactTasks(){'),src.indexOf('function compactTasks(){')+src.slice(src.indexOf('function compactTasks(){')).indexOf('\n}')+2);
 const ctx=vm.createContext({d:{tasks:[]},today:()=> '2026-12-21',esc:String,btn:(label,action)=>'<button data-act="'+action+'">'+label+'</button>',dashboardHeading:(t,b)=>t+b});
 vm.runInContext(code,ctx);
 assert.match(vm.runInContext('compactTasks()',ctx),/Chưa có việc chăm sóc hôm nay/);
 assert.match(vm.runInContext('compactTasks()',ctx),/data-act="add:tasks"/);
 ctx.d.tasks.push({id:'x',text:'Một việc chăm sóc',daily:true,done:'2026-12-21'});
 const output=vm.runInContext('compactTasks()',ctx);
 assert.match(output,/data-task="x" checked/);
 assert.doesNotMatch(output,/task-empty/);
});
