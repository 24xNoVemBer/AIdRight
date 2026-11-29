import test from 'node:test';
import assert from 'node:assert/strict';
import {installDomShim} from '../../app/test/dom-shim.js';
import {createInstructorApi} from '../js/api.js';
import {d6XuatScreen} from '../js/screens/d6-xuat.js';

test('D6 requires a reason, submits the original file and displays per-item status', async()=>{
  installDomShim(); const base=createInstructorApi(); let calls=[];
  const api={...base, reconcilePendingResults:async (...args)=>{calls.push(args);return {results:[{index:0,status:'pending'}]};}};
  const screen=await d6XuatScreen.render({api,params:{classId:'ctd-07'}});
  const file=screen.querySelector('#d6-reconciliation-file');
  assert.ok(file);
  const item={classId:'fake',sessionId:'fake',studentId:'fake',result:{id:'fake'}};
  file.files=[{size:100,text:async()=>JSON.stringify([item])}];
  let btn=[...screen.querySelectorAll('button')].find(b=>b.textContent==='Đối soát');
  btn.click(); await new Promise(r=>setImmediate(r)); assert.equal(calls.length,0);
  const reason=screen.querySelector('#d6-reconciliation-reason'); reason.value='  kiểm thử  ';
  btn.click(); await new Promise(r=>setImmediate(r));
  assert.equal(calls.length,1); assert.deepEqual(calls[0],[ 'ctd-07', [item], 'kiểm thử' ]);
  assert.ok(screen.textContent.includes('Chưa xác nhận'));
});

test('D6 rejects oversized files without calling API', async()=>{
  installDomShim(); const base=createInstructorApi(); let calls=0;
  const screen=await d6XuatScreen.render({api:{...base,reconcilePendingResults:async()=>{calls++;}},params:{classId:'ctd-07'}});
  screen.querySelector('#d6-reconciliation-file').files=[{size:1048577,text:async()=>{throw Error('must not read');}}];
  screen.querySelector('#d6-reconciliation-reason').value='kiểm thử';
  [...screen.querySelectorAll('button')].find(b=>b.textContent==='Đối soát').click();
  await new Promise(r=>setImmediate(r)); assert.equal(calls,0); assert.ok(screen.textContent.includes('giới hạn'));
});

test('device queue is never read when owner authorization fails', async()=>{
  installDomShim(); const base=createInstructorApi(); let reads=0;
  const api={...base,reconcilePendingResults:async()=>{throw new Error('not_owner');}};
  const screen=await d6XuatScreen.render({api,params:{classId:'ctd-07'},reconciliationRemote:{exportReconciliation:async()=>{reads++;}}});
  const button=[...screen.querySelectorAll('button')].find(b=>b.textContent==='Kiểm tra dữ liệu trên thiết bị');
  assert.ok(button); button.click(); await new Promise(r=>setImmediate(r));
  assert.equal(reads,0); assert.ok(screen.textContent.includes('Không thể kiểm tra quyền'));
});

test('device queue uses authorized class scope and reconciles each preserved copy', async()=>{
  installDomShim(); const base=createInstructorApi(); let reads=0; const calls=[];
  const item={classId:'ctd-07',sessionId:'session',studentId:'student',result:{id:'result'}};
  const api={...base,reconcilePendingResults:async(...args)=>{calls.push(args);return {results:args[1].map((_,i)=>({index:i,status:'pending'}))};}};
  const remote={exportReconciliation:async({classId})=>{reads++; assert.equal(classId,'ctd-07'); return {ok:true,copies:[{source:'indexeddb',items:[item]},{source:'localStorage',items:[item]}]};}};
  const screen=await d6XuatScreen.render({api,params:{classId:'ctd-07'},reconciliationRemote:remote});
  [...screen.querySelectorAll('button')].find(b=>b.textContent==='Kiểm tra dữ liệu trên thiết bị').click();
  await new Promise(r=>setImmediate(r)); assert.equal(reads,1); assert.deepEqual(calls[0][1],[]);
  screen.querySelector('#d6-reconciliation-reason').value='Đối soát dữ liệu giả';
  [...screen.querySelectorAll('button')].find(b=>b.textContent==='Đối soát bản IndexedDB').click();
  await new Promise(r=>setImmediate(r)); assert.deepEqual(calls[1],[ 'ctd-07',[item], 'Đối soát dữ liệu giả' ]);
  assert.ok(screen.textContent.includes('Chưa xác nhận'));
});
