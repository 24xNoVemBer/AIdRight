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
  ]) {
    const remote=createStationRemote({storage:{getDurableCopiesForExport:async()=>read}});
    const out=await remote.exportReconciliation({classId:row.classId});
    assert.equal(out.ok,false);
    assert.equal(out.copies,undefined);
  }
});

test('read-only export reads separate divergent IndexedDB and localStorage copies', async () => {
  const {createStorage} = await import('../js/core/storage.js');
  const original=[row,{...row,result:{...result,metrics:{meanRateBpm:1n}}}];
  const second=[{...row,result:{...result,durationSec:31}}];
  const raw=JSON.stringify(second); let writes=0;
  const localStorage={getItem:()=>raw, setItem:()=>writes++, removeItem:()=>writes++};
  const indexedDB={open() { const req={result:{transaction(){return {objectStore(){return {get(){const op={result:original};queueMicrotask(()=>op.onsuccess());return op;},put(){writes++;}};}};}}}; queueMicrotask(()=>req.onsuccess()); return req;}};
  const remote=createStationRemote({storage:createStorage({indexedDB,localStorage})});
  const out=await remote.exportReconciliation({classId:row.classId});
  assert.equal(out.ok,true);
  assert.equal(out.copies.length,2);
  assert.equal(out.copies[0].items[0].result.durationSec,30);
  assert.equal(out.copies[0].excludedCount,1);
  assert.equal(original[1].result.metrics.meanRateBpm,1n);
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


test('scoped export excludes other classes and preserves unscoped legacy rows', async () => {
  const other={...row,classId:'e0500000-0000-4000-8000-000000000022'};
  const storage={getDurableCopiesForExport:async()=>({ok:true,copies:[{source:'indexeddb',value:[row,other]}]})};
  const remote=createStationRemote({storage});
  const out=await remote.exportReconciliation({classId:row.classId});
  assert.equal(out.ok,true); assert.equal(out.copies[0].items.length,1);
  const orphan=createStationRemote({storage:{getDurableCopiesForExport:async()=>({ok:true,copies:[{source:'indexeddb',value:[row,{...row,classId:null}]}]})}});
  const blocked=await orphan.exportReconciliation({classId:row.classId});
  assert.equal(blocked.ok,true); assert.deepEqual(blocked.copies[0].items,[{classId:row.classId,sessionId:row.sessionId,studentId:row.studentId,result}]); assert.equal(blocked.copies[0].excludedCount,1);
});

test('limits apply to each scoped mirror and invalid items are excluded without writes', async () => {
  const other={...row,classId:'e0500000-0000-4000-8000-000000000022'};
  const invalid={...row,result:{...result,token:'secret'}};
  const a=[...Array(150).fill(other),row,invalid,{...row,classId:null}];
  const b=[row,{...row,result:{...result,durationSec:31}}];
  const snapshot=structuredClone([a,b]); let writes=0;
  const remote=createStationRemote({storage:{getDurableCopiesForExport:async()=>({ok:true,copies:[{source:'indexeddb',value:a},{source:'localStorage',value:b}]}),setDurable:async()=>{writes++;throw Error('write failed');}}});
  const out=await remote.exportReconciliation({classId:row.classId});
  assert.equal(out.ok,true); assert.equal(out.copies[0].items.length,1); assert.equal(out.copies[0].excludedCount,2);
  assert.equal(out.copies[1].items.length,2); assert.deepEqual([a,b],snapshot); assert.equal(writes,0);
});

test('rejects storage failures and oversized scoped exports without changing either copy', async () => {
  const enormous={...row,result:{...result,steps:Array.from({length:200},()=>({id:'x',label:'x'.repeat(240),status:'ok'}))}};
  const queue=Array(11).fill(enormous); let writes=0;
  for (const read of [async()=>{throw Error('read failed');}, async()=>({ok:false})]) {
    const remote=createStationRemote({storage:{getDurableCopiesForExport:read,setDurable:async()=>{writes++;return false;}}});
    assert.equal((await remote.exportReconciliation({classId:row.classId})).error,'storage_read_failed');
  }
  const remote=createStationRemote({storage:{getDurableCopiesForExport:async()=>({ok:true,copies:[{source:'indexeddb',value:queue}]}),setDurable:async()=>{writes++;return false;}}});
  assert.equal((await remote.exportReconciliation({classId:row.classId})).error,'export_too_large');
  assert.equal(writes,0); assert.equal(queue.length,11);
});

test('invalid scoped shapes and overlong strings do not block valid rows', async () => {
  const queue=[row,{...row,result:{...result,steps:{id:'bad'}}},{...row,result:{...result,comparisonText:'x'.repeat(257)}}];
  const remote=createStationRemote({storage:{getDurableCopiesForExport:async()=>({ok:true,copies:[{source:'indexeddb',value:queue}]})}});
  const out=await remote.exportReconciliation({classId:row.classId});
  assert.equal(out.ok,true); assert.equal(out.copies[0].excludedCount,2); assert.equal(out.copies[0].items.length,1); assert.equal(queue.length,3);
});

test('non-JSON IndexedDB values stay in the original copy without altering later valid items', async () => {
  const queue = [
    {...row, result: {...result, metrics: new Date("2026-11-29T00:00:00Z")}},
    {...row, result: {...result, steps: Array(1)}},
    {...row, result: {...result, prop: undefined}},
    {...row, result: {...result, metrics: {meanRateBpm: 1n}}},
    {...row, result: {...result, comparisonText: String.fromCharCode(0xd800)}},
    {...row, result: {...result, durationSec: Number.MIN_VALUE}},
    row,
  ];
  const original = structuredClone(queue);
  const remote = createStationRemote({
    storage: {getDurableCopiesForExport: async () => ({
      ok: true, copies: [{source: "indexeddb", value: queue}],
    })},
  });
  const exported = await remote.exportReconciliation({classId: row.classId});
  assert.equal(exported.ok, true);
  assert.equal(exported.copies[0].excludedCount, 6);
  assert.deepEqual(exported.copies[0].items.map(item => item.result), [result]);
  assert.deepEqual(queue, original);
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


test('malformed mirrors are reported independently and readable copies remain available', async () => {
  const {createStorage} = await import('../js/core/storage.js');
  for (const [idbValue, raw, expectedSource, issueSource] of [
    [[row], '{bad json', 'indexeddb', 'localStorage'],
    ['not an array', JSON.stringify([row]), 'localStorage', 'indexeddb'],
  ]) {
    let writes = 0;
    const localStorage = {getItem: () => raw, setItem: () => writes++, removeItem: () => writes++};
    const indexedDB = {open() {const req={result:{transaction(){return {objectStore(){return {get(){const op={result:idbValue}; queueMicrotask(()=>op.onsuccess());return op;}};}};}}};queueMicrotask(()=>req.onsuccess());return req;}};
    const out = await createStationRemote({storage:createStorage({indexedDB,localStorage})}).exportReconciliation({classId:row.classId});
    assert.equal(out.ok, true);
    assert.deepEqual(out.copies.map(c => c.source), [expectedSource]);
    assert.deepEqual(out.issues, [{source:issueSource,error:'invalid_queue'}]);
    assert.equal(out.copies[0].items.length,1);
    assert.equal(writes,0);
  }
});

test('recovery read aborts an IndexedDB upgrade rather than creating storage', async () => {
  const {createStorage} = await import('../js/core/storage.js');
  let aborted = false, creates = 0;
  const indexedDB = {open() {
    const req={result:{objectStoreNames:{contains:()=>false},createObjectStore(){creates++;}},transaction:{abort(){aborted=true;}}};
    queueMicrotask(()=>{req.onupgradeneeded({oldVersion:0}); req.onerror();});
    return req;
  }};
  const localStorage={getItem:()=>JSON.stringify([row])};
  const out=await createStationRemote({storage:createStorage({indexedDB,localStorage})}).exportReconciliation({classId:row.classId});
  assert.equal(aborted,true); assert.equal(creates,0);
  assert.equal(out.copies[0].source,'localStorage');
  assert.deepEqual(out.issues,[]);
});

test("limits isolate the oversized mirror and preserve the readable sibling", async () => {
  const storage = {getDurableCopiesForExport: async () => ({ok: true, copies: [
    {source: "indexeddb", value: Array(101).fill(row)},
    {source: "localStorage", value: [row]},
  ]})};
  const outcome = await createStationRemote({storage}).exportReconciliation({classId: row.classId});
  assert.equal(outcome.ok, true);
  assert.deepEqual(outcome.issues, [{source: "indexeddb", error: "export_too_large"}]);
  assert.equal(outcome.copies[0].source, "localStorage");
  assert.equal(outcome.copies[0].items.length, 1);
});

test("offline record retains the captured station without exporting queue metadata", async () => {
  const {createStore} = await import("../js/core/store.js");
  const {createStorage} = await import("../js/core/storage.js");
  const {setStationRemote, verifyStationQr, openStationSession, recordStationTurnResult} =
    await import("../js/screens/goi6/station-api.js");
  const oldLocation = globalThis.location;
  globalThis.location = {search: "?api=live", hash: ""};
  const stationId = "e0500000-0000-4000-8000-000000000051";
  let queue = [];
  const storage = {
    getDurable: async () => ({ok: true, value: queue}),
    setDurable: async (_, value) => { queue = structuredClone(value); return true; },
    getDurableCopiesForExport: async () => ({ok: true, copies: [{source: "indexeddb", value: queue}]}),
  };
  const remote = createStationRemote({storage, fetchImpl: async () => ({
    ok: true, status: 200, text: async () => JSON.stringify({stationToken: "synthetic", stationId,
      class: {id: row.classId, name: "Synthetic", kind: "thuong"},
      session: {id: row.sessionId, kind: "tap"}, assignment: {module: "cpr", level: 1}}),
  })});
  setStationRemote(remote);
  try {
    const store = createStore({storage: createStorage({indexedDB: null, localStorage: null})});
    const qr = await verifyStationQr("synthetic");
    await openStationSession(store, {classKey: qr.classKey, stationNumber: 1, pin: "2468"});
    await recordStationTurnResult(store, {learner: {id: row.studentId, label: "Synthetic"}, result}, {online: false});
    const exported = await remote.exportReconciliation({classId: row.classId});
    assert.equal(queue[0].stationId, stationId);
    assert.equal(exported.copies[0].items[0].stationId, stationId);
    assert.equal(exported.copies[0].items[0].result.id, result.id);
    assert.equal(Object.hasOwn(exported.copies[0].items[0], "meta"), false);
  } finally {
    setStationRemote(null);
    globalThis.location = oldLocation;
  }
});
