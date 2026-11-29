import test from 'node:test';
import assert from 'node:assert/strict';
import {createStationRemote} from '../js/screens/goi6/station-remote.js';
const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const item={classId:id,sessionId:id,studentId:id,stationId:id,result:{id,timestamp:'2026-01-01T00:00:00Z'}};
function setup() {
 const data=new Map([['station_pending_queue_v1',[item]]]); let fail=false, calls=0;
 const storage={getDurable:async k=>({ok:true,value:data.get(k)}),setDurable:async(k,v)=>{if(fail)return false;data.set(k,structuredClone(v));return true;},getDurableCopiesForExport:async()=>({ok:true,copies:[{source:'indexeddb',value:data.get('station_pending_queue_v1')}],issues:[]})};
 const remote=createStationRemote({storage,fetchImpl:async()=>{calls++;return {status:201,ok:true,text:async()=>JSON.stringify({id})}}}); remote.setToken('token');
 return {remote,data,fail:()=>fail=true,calls:()=>calls};
}
test('review persists a hold before RPC and preserves queue through lost ACK and flush',async()=>{
 const s=setup(); let sent=0;
 const review=await s.remote.reviewRecovery({item,fingerprint:'a'.repeat(64),decision:'accept',call:async()=>{sent++;throw Error('lost')}});
 assert.equal(review.ok,false); assert.equal(sent,1);
 await s.remote.flushQueue(); assert.equal(s.calls(),0); assert.deepEqual(s.data.get('station_pending_queue_v1'),[item]);
});
test('review fails closed when hold cannot persist',async()=>{
 const s=setup();s.fail();let sent=0;
 const review=await s.remote.reviewRecovery({item,fingerprint:'a'.repeat(64),decision:'accept',call:async()=>{sent++;}});
 assert.equal(review.ok,false);assert.equal(sent,0);
});
test('review requires matching acknowledgement and successful receipt commit',async()=>{
 const s=setup();const response={result_id:id,fingerprint:'a'.repeat(64),status:'accepted_late',verification:'teacher_attested',reviewed_at:'2026-11-29T11:00:00Z'};
 const review=await s.remote.reviewRecovery({item,fingerprint:'a'.repeat(64),decision:'accept',call:async()=>response});
 assert.equal(review.ok,true);await s.remote.flushQueue();assert.equal(s.calls(),0);assert.deepEqual(s.data.get('station_pending_queue_v1'),[item]);
});
test('divergent mirrors block decisions before RPC',async()=>{
 const s=setup(); let calls=0;
 const storage={getDurable:async k=>({ok:true,value:s.data.get(k)}),setDurable:async(k,v)=>{s.data.set(k,v);return true},getDurableCopiesForExport:async()=>({ok:true,copies:[{source:'indexeddb',value:[item]},{source:'localStorage',value:[{...item,result:{...item.result,outcome:'different'}}]}],issues:[]})};
 const remote=createStationRemote({storage});
 const result=await remote.reviewRecovery({item,fingerprint:'a'.repeat(64),decision:'accept',call:async()=>{calls++}});
 assert.equal(result.error,'result_id_conflict');assert.equal(calls,0);
});
test('direct send and flush skip held result, even after an invalid acknowledgement',async()=>{
 const s=setup(); await s.remote.reviewRecovery({item,fingerprint:'a'.repeat(64),decision:'reject',call:async()=>({result_id:id,fingerprint:'wrong',status:'rejected',verification:'x',reviewed_at:'2026-11-29T11:00:00Z'})});
 const result=await s.remote.sendResult({sessionId:id,classId:id,studentId:id,result:item.result});
 assert.equal(result.error,'review_held');await s.remote.flushQueue();assert.equal(s.calls(),0);
});
test('failed receipt commit retains hold after server acknowledgement',async()=>{
 const s=setup(); const response={result_id:id,fingerprint:'a'.repeat(64),status:'rejected',verification:'teacher_attested',reviewed_at:'2026-11-29T11:00:00Z'};
 const review=await s.remote.reviewRecovery({item,fingerprint:'a'.repeat(64),decision:'reject',call:async()=>{s.fail();return response;}});
 assert.equal(review.error,'receipt_write_failed');assert.equal(review.serverAcknowledged,true);await s.remote.flushQueue();assert.equal(s.calls(),0);
});
test('flush sends unrelated item while preserving held item; resolved receipt is not pending',async()=>{
 const s=setup();const other={...item,result:{...item.result,id:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'}};
 s.data.set('station_pending_queue_v1',[item,other]);
 await s.remote.reviewRecovery({item,fingerprint:'a'.repeat(64),decision:'accept',call:async()=>({result_id:id,fingerprint:'a'.repeat(64),status:'accepted_late',verification:'teacher_attested',reviewed_at:'2026-11-29T11:00:00Z'})});
 // Confirm the unrelated UUID in the response.
 const storage={getDurable:async k=>({ok:true,value:s.data.get(k)}),setDurable:async(k,v)=>{s.data.set(k,structuredClone(v));return true}};
 const remote=createStationRemote({storage,fetchImpl:async(_url,init)=>({status:201,ok:true,text:async()=>JSON.stringify({id:JSON.parse(init.body).result.id})})});remote.setToken('token');
 assert.equal(await remote.getPendingCount({classId:id}),1);
 const result=await remote.flushQueue({classId:id});
 assert.equal(result.sentCount,1);assert.equal(result.pendingCount,0);assert.deepEqual(s.data.get('station_pending_queue_v1'),[item]);assert.equal(await remote.getPendingCount({classId:id}),0);
});
test('unresolved hold remains pending',async()=>{
 const s=setup();await s.remote.reviewRecovery({item,fingerprint:'a'.repeat(64),decision:'accept',call:async()=>{throw Error('lost')}});
 assert.equal(await s.remote.getPendingCount({classId:id}),1);
});
test('receipt resolves only the exact retained envelope and cached receipt cannot resolve a conflicting envelope',async()=>{
 const s=setup(); const receipt={result_id:id,fingerprint:'a'.repeat(64),status:'accepted_late',verification:'teacher_attested',reviewed_at:'2026-11-29T11:00:00Z'};
 await s.remote.reviewRecovery({item,fingerprint:'a'.repeat(64),decision:'accept',call:async()=>receipt});
 assert.equal(await s.remote.getPendingCount({classId:id}),0);
 const changed={...item,result:{...item.result,timestamp:'2026-01-02T00:00:00Z'}};s.data.set('station_pending_queue_v1',[changed]);
 assert.equal(await s.remote.getPendingCount({classId:id}),1);
 let called=false;const retry=await s.remote.reviewRecovery({item:changed,fingerprint:'a'.repeat(64),decision:'accept',call:async()=>{called=true;return receipt}});
 assert.equal(retry.ok,false); assert.equal(called,false);assert.equal((await s.remote.flushQueue()).sentCount,0);
});
test('known server denial is surfaced and hold is retained',async()=>{
 const s=setup(); const err=Object.assign(new Error('review_window_expired'),{reviewDenial:'review_window_expired'});
 const review=await s.remote.reviewRecovery({item,fingerprint:'a'.repeat(64),decision:'accept',call:async()=>{throw err}});
 assert.equal(review.error,'review_window_expired');assert.equal(await s.remote.getPendingCount({classId:id}),1);await s.remote.flushQueue();assert.equal(s.calls(),0);
});
test('slow review RPC does not hold queue lock while unrelated results flush',async()=>{
 const s=setup();const other={...item,result:{...item.result,id:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'}};s.data.set('station_pending_queue_v1',[item,other]);
 let release, entered;const started=new Promise(resolve=>entered=resolve);
 const review=s.remote.reviewRecovery({item,fingerprint:'a'.repeat(64),decision:'accept',call:()=>{entered();return new Promise(resolve=>release=resolve)}});
 await started;
 const flush=await Promise.race([s.remote.flushQueue(),new Promise(resolve=>setTimeout(()=>resolve('blocked'),200))]);
 assert.notEqual(flush,'blocked');assert.equal(s.calls(),1);
 release({result_id:id,fingerprint:'a'.repeat(64),status:'accepted_late',verification:'teacher_attested',reviewed_at:'2026-11-29T11:00:00Z'});assert.equal((await review).ok,true);
});
test('a changed durable hold after ACK prevents receipt commit',async()=>{
 const s=setup();const response={result_id:id,fingerprint:'a'.repeat(64),status:'accepted_late',verification:'teacher_attested',reviewed_at:'2026-11-29T11:00:00Z'};
 const review=await s.remote.reviewRecovery({item,fingerprint:'a'.repeat(64),decision:'accept',call:async()=>{
   const key='station_pending_queue_v1:reviews_v1';s.data.set(key,s.data.get(key).map(m=>({...m,decision:'reject'})));return response;
 }});
 assert.equal(review.ok,false);assert.equal(review.serverAcknowledged,true);assert.equal(review.error,'review_conflict');
 assert.equal(s.data.get('station_pending_queue_v1:reviews_v1')[0].receipt,undefined);
});

test("a malformed ACK does not resolve the durable original", async () => {
  const fixture = setup();
  const fingerprint = "a".repeat(64);
  const response = await fixture.remote.reviewRecovery({
    item, fingerprint, decision: "accept",
    call: async () => ({result_id: id, fingerprint, status: "accepted_late",
      verification: "teacher_attested", reviewed_at: "invalid"}),
  });
  assert.equal(response.error, "invalid_ack");
  assert.equal((await fixture.remote.getPendingQueue()).length, 1);
});

test("a held UUID cannot report different content or missing source as stored", async () => {
  const fixture = setup();
  await fixture.remote.reviewRecovery({item, fingerprint:"a".repeat(64), decision:"accept",
    call: async () => { throw new Error("Synthetic lost ACK"); }});
  const conflict = await fixture.remote.enqueueResult({
    classId:item.classId, sessionId:item.sessionId, studentId:item.studentId, sourceStationId:item.stationId,
    result:{...item.result,durationSec:45},
  });
  assert.equal(conflict.error,"result_id_conflict");
  assert.equal(conflict.persisted,false);
  assert.deepEqual(await fixture.remote.getQueue(),[item]);
  fixture.data.set("station_pending_queue_v1",[]);
  const missing = await fixture.remote.enqueueResult({
    classId:item.classId, sessionId:item.sessionId, studentId:item.studentId,
    sourceStationId:item.stationId, result:item.result,
  });
  assert.equal(missing.error,"source_missing");
  assert.equal(missing.persisted,false);
});
