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

test('D6 denies an explicit class route if only another class resolves', async () => {
  installDomShim();
  let reads = 0;
  const api = {
    ...createInstructorApi(),
    getClassDetail: async () => ({id: "owned-class", name: "Lớp khác"}),
    reconcilePendingResults: async () => { throw new Error("unexpected"); },
  };
  const screen = await d6XuatScreen.render({
    api, params: {classId: "foreign-class"},
    reconciliationRemote: {exportReconciliation: async () => { reads++; }},
  });
  assert.equal(reads, 0);
  assert.equal(screen.querySelector("#d6-reconciliation-file"), null);
  assert.ok(screen.textContent.includes("Không thể mở dữ liệu lớp này"));
});

test('device queue uses authorized class scope and reconciles each preserved copy', async()=>{
  installDomShim(); const base=createInstructorApi(); let reads=0; const calls=[];
  const item={classId:'ctd-07',sessionId:'session',studentId:'student',result:{id:'result'}};
  const api={...base,reconcilePendingResults:async(...args)=>{calls.push(args);return {results:args[1].map((_,i)=>({index:i,status:'pending'}))};}};
  const remote={exportReconciliation:async({classId})=>{reads++; assert.equal(classId,'ctd-07'); return {ok:true,copies:[{source:'indexeddb',items:[item],excludedCount:1},{source:'localStorage',items:[item],excludedCount:0}]};}};
  const screen=await d6XuatScreen.render({api,params:{classId:'ctd-07'},reconciliationRemote:remote});
  [...screen.querySelectorAll('button')].find(b=>b.textContent==='Kiểm tra dữ liệu trên thiết bị').click();
  await new Promise(r=>setImmediate(r)); assert.equal(reads,1); assert.deepEqual(calls[0][1],[]); assert.ok(screen.textContent.includes('1 mục không đủ điều kiện'));
  screen.querySelector('#d6-reconciliation-reason').value='Đối soát dữ liệu giả';
  [...screen.querySelectorAll('button')].find(b=>b.textContent==='Đối soát bản IndexedDB').click();
  await new Promise(r=>setImmediate(r)); assert.deepEqual(calls[1],[ 'ctd-07',[item], 'Đối soát dữ liệu giả' ]);
  assert.ok(screen.textContent.includes('Chưa xác nhận'));
});

test('live reconciliation forwards the unchanged envelope to the server RPC and propagates denial', async()=>{
  const {createSupabaseInstructorApi}=await import('../js/api-supabase.js');
  const item={classId:'class-id',sessionId:'session-id',studentId:'student-id',result:{id:'result-id',metrics:{handsOffCount:1}}};
  const calls=[]; let denied=false;
  const client={rpc:async(name,args)=>{calls.push([name,args]);return denied ? {data:null,error:{message:'not_owner'}} : {data:{results:[{index:0,status:'pending'}]},error:null};}};
  const api=createSupabaseInstructorApi(client);
  assert.deepEqual(await api.reconcilePendingResults('class-id',[item],'reason'),{results:[{index:0,status:'pending'}]});
  assert.deepEqual(calls[0],['reconcile_pending_results',{p_class_id:'class-id',p_items:[item],p_reason:'reason'}]);
  denied=true; await assert.rejects(api.reconcilePendingResults('class-id',[item],'reason'),/not_owner/);
});


test('device reconciliation shows malformed mirror while offering the valid copy', async () => {
  installDomShim();
  const api={...createInstructorApi(),reconcilePendingResults:async()=>({results:[]})};
  const reconciliationRemote={exportReconciliation:async()=>({ok:true,copies:[{source:'indexeddb',items:[],excludedCount:0}],issues:[{source:'localStorage',error:'invalid_queue'}]})};
  const screen=await d6XuatScreen.render({api,params:{classId:'ctd-07'},reconciliationRemote});
  [...screen.querySelectorAll('button')].find(b=>b.textContent==='Kiểm tra dữ liệu trên thiết bị').click();
  await new Promise(r=>setImmediate(r));
  assert.ok(screen.textContent.includes('Bản localStorage không thể đọc'));
  assert.ok([...screen.querySelectorAll('button')].some(b=>b.textContent==='Đối soát bản IndexedDB'));
});

test('device review requires confirmation and reports server acknowledgement separately from local receipt', async()=>{
  installDomShim(); const base=createInstructorApi(); let calls=0;
  const item={classId:'ctd-07',sessionId:'session',studentId:'student',result:{id:'result',timestamp:'2026-01-01'}};
  const api={...base,assessOfflineRecovery:async(_id,items)=>({results:items.map((_,index)=>({index,status:'pending_review',result_id:'result',fingerprint:'a'.repeat(64),student_code:'HS-01',session_kind:'tap',session_started_at:'start',session_ended_at:'end',review_deadline:'deadline',can_accept:true,can_reject:true}))}),reviewOfflineRecovery:async()=>{calls++},reconcilePendingResults:async()=>({results:[]})};
  const remote={exportReconciliation:async()=>({ok:true,copies:[{source:'indexeddb',items:[item]}],issues:[]}),getReviewMarkers:async()=>[],reviewRecovery:async()=>({ok:false,serverAcknowledged:true})};
  const screen=await d6XuatScreen.render({api,params:{classId:'ctd-07'},reconciliationRemote:remote});
  const button=label=>[...screen.querySelectorAll('button')].find(b=>b.textContent===label);
  button('Kiểm tra dữ liệu trên thiết bị').click();await new Promise(r=>setImmediate(r));
  screen.querySelector('#d6-reconciliation-reason').value='Đối soát';button('Đối soát bản IndexedDB').click();await new Promise(r=>setImmediate(r));
  assert.ok(screen.textContent.includes('HS-01'));assert.ok(screen.textContent.includes('deadline'));
  const select=screen.querySelector('select'); select.value='teacher_observed';
  const inputs=[...screen.querySelectorAll('input')];const reason=inputs.find(i=>i.getAttribute('name')?.startsWith('input-'));reason.value='Tôi đã quan sát';
  button('Chấp nhận lượt muộn').click();await new Promise(r=>setImmediate(r));assert.ok(screen.textContent.includes('xác nhận trước'));
  inputs.find(i=>i.getAttribute('type')==='checkbox').checked=true;
  button('Chấp nhận lượt muộn').click();await new Promise(r=>setImmediate(r));assert.ok(screen.textContent.includes('chưa lưu được biên nhận'));assert.equal(calls,0);
});

test('D6 disables decisions for conflicting device mirrors',async()=>{
 installDomShim();const item={classId:'ctd-07',sessionId:'session',studentId:'student',result:{id:'result',timestamp:'one'}};
 const api={...createInstructorApi(),reconcilePendingResults:async()=>({results:[]}),assessOfflineRecovery:async(_id,items)=>({results:items.map((_,index)=>({index,status:'pending_review',result_id:'result',fingerprint:'a'.repeat(64),can_accept:true,can_reject:true}))}),reviewOfflineRecovery:async()=>{throw Error('must not call')}};
 const remote={exportReconciliation:async()=>({ok:true,copies:[{source:'indexeddb',items:[item]},{source:'localStorage',items:[{...item,result:{...item.result,timestamp:'two'}}]}],issues:[]}),getReviewMarkers:async()=>[],reviewRecovery:async()=>{throw Error('must not call')}};
 const screen=await d6XuatScreen.render({api,params:{classId:'ctd-07'},reconciliationRemote:remote});const button=label=>[...screen.querySelectorAll('button')].find(b=>b.textContent===label);
 button('Kiểm tra dữ liệu trên thiết bị').click();await new Promise(r=>setImmediate(r));screen.querySelector('#d6-reconciliation-reason').value='test';button('Đối soát bản IndexedDB').click();await new Promise(r=>setImmediate(r));
 assert.equal(button('Chấp nhận lượt muộn').disabled,true);assert.equal(button('Từ chối lượt muộn').disabled,true);assert.ok(screen.textContent.includes('cùng UUID nhưng khác nội dung'));
});

test('review RPC exposes explicit database denial and logout is local to this device',async()=>{
 const {createSupabaseInstructorApi}=await import('../js/api-supabase.js');let signedOut;
 const api=createSupabaseInstructorApi({rpc:async()=>({data:null,error:{code:'22023',message:'review_window_expired'}}),auth:{signOut:async opts=>{signedOut=opts;return {error:null}}}});
 await assert.rejects(api.reviewOfflineRecovery('class',{},'fp','accept','teacher_observed','reason'),e=>e.reviewDenial==='review_window_expired');
 await api.logout();assert.deepEqual(signedOut,{scope:'local'});
});

test('D6 allows comparison but disables review when a mirror is unreadable',async()=>{
 installDomShim();const item={classId:'ctd-07',sessionId:'session',studentId:'student',result:{id:'result',timestamp:'one'}};
 const api={...createInstructorApi(),reconcilePendingResults:async()=>({results:[]}),assessOfflineRecovery:async(_id,items)=>({results:items.map((_,index)=>({index,status:'pending_review',result_id:'result',fingerprint:'a'.repeat(64),can_accept:true}))}),reviewOfflineRecovery:async()=>{throw Error('must not call')}};
 const remote={exportReconciliation:async()=>({ok:true,copies:[{source:'localStorage',items:[item]}],issues:[{source:'indexeddb',error:'storage_read_failed'}]}),getReviewMarkers:async()=>[],reviewRecovery:async()=>{throw Error('must not call')}};
 const screen=await d6XuatScreen.render({api,params:{classId:'ctd-07'},reconciliationRemote:remote});const button=label=>[...screen.querySelectorAll('button')].find(b=>b.textContent===label);
 button('Kiểm tra dữ liệu trên thiết bị').click();await new Promise(r=>setImmediate(r));screen.querySelector('#d6-reconciliation-reason').value='test';button('Đối soát bản localStorage').click();await new Promise(r=>setImmediate(r));
 assert.equal(button('Chấp nhận lượt muộn').disabled,true);assert.ok(screen.textContent.includes('không thể quyết định cho đến khi đọc đủ'));
});

test('live client falls back to memory when sessionStorage access is blocked',async()=>{
 const {createActiveInstructorApi}=await import('../js/api.js');
 const previous=Object.getOwnPropertyDescriptor(globalThis,'sessionStorage');
 Object.defineProperty(globalThis,'sessionStorage',{configurable:true,get(){throw Error('denied')}});
 try {assert.ok(createActiveInstructorApi({mode:'live',url:'https://example.invalid',publishableKey:'test'}));}
 finally {if(previous)Object.defineProperty(globalThis,'sessionStorage',previous);else delete globalThis.sessionStorage;}
});
