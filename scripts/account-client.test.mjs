import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import vm from 'node:vm';
test('account administration visible only for administrator, targets the selected account',()=>{
 const document={addEventListener(){}};let modal;
 const ctx=vm.createContext({document,window:{addEventListener(){}},letterModal:(html,mode)=>{modal={html,mode}},letterHeader:t=>t,esc:s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')});
 vm.runInContext(readFileSync('client/account.js','utf8'),ctx);
 vm.runInContext("signedIn={email:'member@example.test',canManageLetters:false}",ctx);
 assert.equal(vm.runInContext('ownerPasswordButton()',ctx),'');
 vm.runInContext('passwordManager()',ctx);assert.equal(modal,undefined);
 vm.runInContext("signedIn={email:'admin@example.test',canManageLetters:true,managedAccounts:[{email:'admin@example.test',name:'Quang Minh',owner:true},{email:'member@example.test',name:'Khuê Nhã',owner:false}]}",ctx);
 assert.match(vm.runInContext('ownerPasswordButton()',ctx),/Quản trị tài khoản/);
 vm.runInContext('passwordManager()',ctx);assert.equal(modal.mode,'password-manager');assert.match(modal.html,/Quang Minh/);assert.match(modal.html,/Khuê Nhã/);
 vm.runInContext('passwordForm(managedAccounts()[1])',ctx);assert.equal(modal.mode,'password');assert.match(modal.html,/member@example.test/);assert.match(modal.html,/Không cần nhập mật khẩu cũ/);assert.doesNotMatch(modal.html,/name="currentPassword"/);assert.match(modal.html,/Đặt lại mật khẩu/);
 assert.match(modal.html,/name="newPassword" type="password"/);assert.match(modal.html,/name="confirmPassword"/);assert.doesNotMatch(modal.html,/readonly/);
 assert.equal(vm.runInContext('passwordTarget.email',ctx),'member@example.test');
 vm.runInContext('passwordForm(managedAccounts()[0])',ctx);assert.match(modal.html,/Đổi mật khẩu & đăng nhập lại/);
});
