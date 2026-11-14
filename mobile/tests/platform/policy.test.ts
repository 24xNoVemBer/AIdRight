import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createOrientationController, createAudioService, createResultStore } from '../../src/platform/policy.ts';
import { createMockController, DEMO_CONFIG } from '../../src/core/index.ts';

const result = () => { const c = createMockController(DEMO_CONFIG, { nowMs: () => 0, wallTime: () => '2026-01-01T00:00:00Z' }); c.start('session'); return c.stop().result!; };

test('orientation serializes a slow landscape lock before a requested portrait and recovers after failure', async () => {
  const calls: boolean[] = []; let release!: () => void;
  const gate = new Promise<void>(r => { release = r; });
  const controller = createOrientationController(async training => { calls.push(training); if (calls.length === 1) await gate; if (calls.length === 2) throw Error('lock failed'); });
  const first = controller(true); const second = controller(false); release(); await first; await assert.rejects(second, /lock failed/); await controller(false);
  assert.deepEqual(calls, [true, false, false]);
});

test('fatal speech stops prior cue and failure remains observable', async () => {
  const calls: string[] = [];
  const service = createAudioService({ stop: async () => { calls.push('stop'); }, cue: async () => { calls.push('cue'); }, speech: async text => { calls.push(text); if (text === 'bad') throw Error('speech failed'); } });
  await service.speakerTest(); await service.speak('fatal', 'fatal');
  assert.deepEqual(calls, ['stop', 'cue', 'stop', 'fatal']);
  await assert.rejects(service.speak('bad'), /speech failed/);
});

test('store deduplicates session and rejects corrupt and unsupported data', async () => {
  let value: string | null = null; const port = { read: async () => value, write: async (v: string) => { value = v; }, clear: async () => { value = null; }, share: async (_v: string) => true };
  const store = createResultStore(port); await store.saveResult(result()); await store.saveResult(result());
  assert.equal((await store.loadResults()).length, 1);
  value = '{"version":2,"results":[]}'; await assert.rejects(store.loadResults(), /Invalid/);
  value = '{"version":1,"results":[{"sessionId":"x"}]}'; await assert.rejects(store.loadResults(), /Invalid/);
  await assert.rejects(store.saveResult({ ...result(), score: 10 } as never), /Invalid/);
});

test('normal prompts cannot interrupt an active fatal prompt', async () => {
  const calls: string[] = []; let finish!: () => void; const pending = new Promise<void>(resolve => { finish = resolve; });
  const service = createAudioService({ stop: async () => { calls.push('stop'); }, cue: async () => {}, speech: async text => { calls.push(text); if (text === 'fatal') await pending; } });
  const fatal = service.speak('fatal', 'fatal'); await new Promise(resolve => setTimeout(resolve, 0)); await service.speak('normal'); finish(); await fatal;
  assert.deepEqual(calls, ['stop', 'fatal']);
});

test('storage failure is surfaced and later attempts can recover', async () => {
  let fail = true; let value: string | null = null;
  const store = createResultStore({ read: async () => value, write: async v => { if (fail) throw Error('disk full'); value = v; }, clear: async () => { value = null; }, share: async () => false });
  await assert.rejects(store.saveResult(result()), /disk full/); fail = false; await store.saveResult(result());
  assert.equal((await store.loadResults()).length, 1); assert.equal(await store.exportResult(result()), 'unavailable'); await store.clearResults(); assert.deepEqual(await store.loadResults(), []);
});
