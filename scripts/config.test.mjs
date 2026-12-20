import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {makeConfig} from './configure.mjs';
const template=JSON.parse(await readFile(new URL('../wrangler.template.jsonc',import.meta.url),'utf8'));
const id='12345678-1234-1234-1234-123456789abc';
test('config uses existing database, keeps dashboard variables and does not embed emails',()=>{
 const cfg=makeConfig(template,id);
 assert.equal(cfg.name,'our-grand-line');assert.equal(cfg.d1_databases[0].database_id,id);
 assert.equal(cfg.keep_vars,true);assert.equal(cfg.preview_urls,false);
 assert.equal(cfg.vars,undefined);assert.notEqual(template.d1_databases[0].database_id,id);
});
test('invalid or missing database ID fails closed',()=>{
 for(const val of [undefined,'','REPLACE_WITH_D1_DATABASE_ID','grand-line-db'])assert.throws(()=>makeConfig(template,val));
});
test('unexpected Worker binding is rejected',()=>{
 const wrong=structuredClone(template);wrong.name='wrong';
 assert.throws(()=>makeConfig(wrong,id));
});

import {pendingMigrations} from './check-migrations.mjs';
test('deploy blocks a missing migration and invalid remote response',()=>{
 const result=[{success:true,results:[{name:'0000_diary.sql'}]}];
 assert.deepEqual(pendingMigrations(['0000_diary.sql'],result),[]);
 assert.deepEqual(pendingMigrations(['0000_diary.sql','0001_new.sql'],result),['0001_new.sql']);
 assert.throws(()=>pendingMigrations(['0000_diary.sql'],[{success:false}]));
});
