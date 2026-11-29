import test from 'node:test';
import assert from 'node:assert/strict';
import { createStationRemote } from '../js/screens/goi6/station-remote.js';

const result = {id:'e0500000-0000-4000-8000-000000000061', module:'cpr', level:1, outcome:'pass', timestamp:'2026-11-28T10:00:00.000Z',durationSec:30};
const row = {classId:'e0500000-0000-4000-8000-000000000021',sessionId:'e0500000-0000-4000-8000-000000000031',studentId:'e0500000-0000-4000-8000-000000000041',result,meta:{learnerLabel:'synthetic'},queuedAt:'x'};

test('export preserves both divergent copies without metadata or writes', async () => {
  const a=[row], b=[{...row,result:{...result,durationSec:31}}];
  let writes=0;
  const storage={getDurableCopiesForExport:async()=>({ok:true,copies:[{source:'indexeddb',value:a},{source:'localStorage',value:b}]}), setDurable:async()=>{writes++;}};
  const remote=createStationRemote({storage});
  const out=await remote.exportReconciliation({classId:row.classId});
  assert.equal(out.ok,true);
  assert.deepEqual(out.copies.map(c=>c.source),['indexeddb','localStorage']);
  assert.deepEqual(out.copies[0].items,[{classId:row.classId,sessionId:row.sessionId,studentId:row.studentId,result}]);
  assert.equal(out.copies[1].items[0].result.durationSec,31);
  assert.equal(writes,0);
  assert.equal(a[0].meta.learnerLabel,'synthetic');
});

test('export fails closed on unreadable, oversized or unsafe copies', async () => {
  for (const read of [
    {ok:false},
    {ok:true,copies:[{source:'indexeddb',value:Array(101).fill(row)}]},
    {ok:true,copies:[{source:'localStorage',value:[{...row,result:{...result,token:'secret'}}]}]},
    {ok:true,copies:[{source:'localStorage',value:[{...row,classId:{token:'secret'}}]}]},
    {ok:true,copies:[{source:'indexeddb',value:[row]},{source:'localStorage',value:'bad'}]},
  ]) {
    const remote=createStationRemote({storage:{getDurableCopiesForExport:async()=>read}});
    const out=await remote.exportReconciliation({classId:row.classId});
    assert.equal(out.ok,false);
    assert.equal(out.copies,undefined);
  }
});

test('read-only export reads separate divergent IndexedDB and localStorage copies', async () => {
  const {createStorage} = await import('../js/core/storage.js');
  const original=[row], second=[{...row,result:{...result,durationSec:31}}];
  const raw=JSON.stringify(second); let writes=0;
  const localStorage={getItem:()=>raw, setItem:()=>writes++, removeItem:()=>writes++};
  const indexedDB={open() { const req={result:{transaction(){return {objectStore(){return {get(){const op={result:original};queueMicrotask(()=>op.onsuccess());return op;},put(){writes++;}};}};}}}; queueMicrotask(()=>req.onsuccess()); return req;}};
  const remote=createStationRemote({storage:createStorage({indexedDB,localStorage})});
  const out=await remote.exportReconciliation({classId:row.classId});
  assert.equal(out.ok,true);
  assert.equal(out.copies.length,2);
  assert.equal(out.copies[0].items[0].result.durationSec,30);
  assert.equal(out.copies[1].items[0].result.durationSec,31);
  assert.equal(writes,0);
});

test('C6 cannot offer export when navigated directly to pending state', async () => {
  const {installDomShim}=await import('./dom-shim.js');
  const {setStationRemote}=await import('../js/screens/goi6/station-api.js');
  const {render}=await import('../js/screens/goi6/c6-thoat-tram.js');
  installDomShim(); const old=globalThis.location; globalThis.location={search:'?api=live',hash:''};
  setStationRemote({getQueue:async()=>[row]});
  try {const frame=await render({params:{state:'con-ket-qua-chua-gui'},store:{getRuntime:()=>null}});
    assert.equal([...frame.querySelectorAll('button')].some(b=>b.textContent==='Chuẩn bị tệp đối soát'),false);
  } finally {setStationRemote(null);globalThis.location=old;}
});


test('scoped export never includes another class and fails closed for orphan rows', async () => {
  const other={...row,classId:'e0500000-0000-4000-8000-000000000022'};
  const storage={getDurableCopiesForExport:async()=>({ok:true,copies:[{source:'indexeddb',value:[row,other]}]})};
  const remote=createStationRemote({storage});
  const out=await remote.exportReconciliation({classId:row.classId});
  assert.equal(out.ok,true); assert.equal(out.copies[0].items.length,1);
  const orphan=createStationRemote({storage:{getDurableCopiesForExport:async()=>({ok:true,copies:[{source:'indexeddb',value:[row,{...row,classId:null}]}]})}});
  const blocked=await orphan.exportReconciliation({classId:row.classId});
  assert.equal(blocked.ok,false); assert.equal(blocked.copies,undefined);
});

test('C5 keeps original learner when server acknowledgement is ambiguous', async () => {
  const {createStore}=await import('../js/core/store.js');
  const {createStorage}=await import('../js/core/storage.js');
  const {setStationRemote,verifyStationQr,openStationSession,recordStationTurnResult,reassignLastTurnLearner}=await import('../js/screens/goi6/station-api.js');
  let queue=[]; const old=globalThis.location; globalThis.location={search:'?api=live',hash:''};
  const storage={get:async()=>structuredClone(queue),set:async(_key,value)=>{queue=structuredClone(value);return true;}};
  const fetchImpl=async url => url.endsWith('/open')
    ? {ok:true,status:200,text:async()=>JSON.stringify({stationToken:'synthetic',stationId:'station',class:{id:'class',name:'Synthetic',kind:'thuong'},session:{id:'s1',kind:'tap'},assignment:{module:'cpr',level:1}})}
    : {ok:true,status:200,text:async()=>'{"id":"wrong"}'};
  const remote=createStationRemote({storage,fetchImpl}); setStationRemote(remote);
  try {
    const store=createStore({storage:createStorage({indexedDB:null,localStorage:null})});
    const qr=await verifyStationQr('synthetic');
    await openStationSession(store,{classKey:qr.classKey,stationNumber:2,pin:'2468'});
    await recordStationTurnResult(store,{learner:{id:'first',label:'Synthetic'},sessionId:'s1',result},{online:true});
    const before=structuredClone(queue); assert.equal(before.length,1);
    assert.equal(await reassignLastTurnLearner(store,{id:'second',label:'Synthetic'}),null);
    assert.deepEqual(queue,before); assert.equal(queue[0].studentId,'first');
  } finally {setStationRemote(null);globalThis.location=old;}
});
