import test from 'node:test';
import assert from 'node:assert/strict';
import { DEMO_CONFIG, validateConfig, startSession, reduceSession, finalizeSession, createMockController } from '../../src/core/index.ts';

const identity = { sessionId: 's1', startedAt: '2026-11-13T09:00:00+07:00' };
const event = (eventId: string, elapsedMs: number, payload: Record<string, unknown>, sessionId = 's1') =>
  ({ schemaVersion: 1, sessionId, eventId, elapsedMs, source: 'mock', ...payload });
const progress = (id: string, ms: number, stepId: string, progressId = id) => event(id, ms, { type: 'progress', stepId, progressId });
function clockDemo() {
  let now = 100;
  const controller = createMockController(DEMO_CONFIG, { nowMs: () => now, wallTime: () => identity.startedAt });
  return { controller, advance(ms: number) { now += ms; } };
}

test('five explicit synthetic actions complete in order without awarding clinical pass', () => {
  let state = startSession(DEMO_CONFIG, identity);
  assert.equal(state.currentStepId, 'check');
  const names = ['check', 'call', 'airway', 'breaths', 'cycle'];
  for (const [i, name] of names.entries()) {
    state = reduceSession(state, [progress(`p${i}`, i + 1, name)]);
    assert.equal(state.completedStepIds.length, i + 1);
  }
  assert.equal(state.status, 'finalized');
  assert.equal(state.result?.completion, 'completed');
  assert.equal(state.result?.assessment, 'not_assessed');
  assert.equal(state.result?.pass, null);
  assert.equal(state.result?.score, null);
  assert.deepEqual(state.result?.provenance, ['mock']);
  assert.equal(state.result?.configVersion, '0.1.0-draft');
  assert.equal(state.result?.timeline.filter(e => e.type === 'step_completed').length, 5);
});

test('fatal preempts completion in either order, even when cleared in the batch', () => {
  for (const reverse of [false, true]) {
    const p = progress('p', 10, 'check');
    const f = event('f', 10, { type: 'error_started', ruleId: 'demo_fatal' });
    const batch = reverse ? [f, p] : [p, f];
    const state = reduceSession(startSession(DEMO_CONFIG, identity), [...batch, event('c', 10, { type: 'error_cleared', ruleId: 'demo_fatal' })]);
    assert.equal(state.currentStepId, 'check');
    assert.equal(state.completedStepIds.length, 0);
    assert.equal(state.fatalEverOccurred, true);
    assert.deepEqual(state.pauseReasons, []);
    assert.equal(finalizeSession(state, 20).result?.pass, null);
  }
});

test('fatal and tracking pause independently; clear resumes the exact saved step', () => {
  let state = reduceSession(startSession(DEMO_CONFIG, identity), [progress('first', 10, 'check')]);
  state = reduceSession(state, [event('f', 20, { type: 'error_started', ruleId: 'demo_fatal' }), event('t', 20, { type: 'pause', reason: 'tracking' })]);
  state = reduceSession(state, [event('fc', 30, { type: 'error_cleared', ruleId: 'demo_fatal' })]);
  assert.deepEqual(state.pauseReasons, ['tracking']);
  state = reduceSession(state, [progress('blocked', 40, 'call')]);
  assert.equal(state.currentStepId, 'call');
  state = reduceSession(state, [event('tc', 50, { type: 'resume', reason: 'tracking' }), progress('also-blocked', 50, 'call')]);
  assert.equal(state.currentStepId, 'call');
  assert.deepEqual(state.pauseReasons, []);
  state = reduceSession(state, [progress('after', 60, 'call')]);
  assert.equal(state.currentStepId, 'airway');
  assert.equal(state.fatalEverOccurred, true);
  assert.equal(state.activeTrainingMs, 30);
});

test('duplicate event and distinct-action ID cannot advance another step', () => {
  const first = progress('e1', 1, 'check', 'distinct-action-1');
  let state = reduceSession(startSession(DEMO_CONFIG, identity), [first]);
  state = reduceSession(state, [first, progress('e2', 2, 'call', 'distinct-action-1')]);
  assert.equal(state.currentStepId, 'call');
  assert.equal(state.completedStepIds.length, 1);
  state = reduceSession(state, [progress('e3', 3, 'cycle')]);
  assert.equal(state.currentStepId, 'call');
});

test('a batch cannot cascade progress through future steps', () => {
  const state = reduceSession(startSession(DEMO_CONFIG, identity), [progress('1', 1, 'check'), progress('2', 2, 'call')]);
  assert.equal(state.currentStepId, 'call');
  assert.deepEqual(state.completedStepIds, ['check']);
});

test('missing, malformed, stale and nonmonotonic input never implies correctness', () => {
  let state = startSession(DEMO_CONFIG, identity);
  state = reduceSession(state, [null, {}, { ...progress('bad', 1, 'check'), source: 'live' }, { ...progress('nan', NaN, 'check') }, event('old', 100, { type: 'progress', stepId: 'check', progressId: 'x' }, 'old-session')]);
  assert.equal(state.elapsedMs, 0);
  assert.equal(state.currentStepId, 'check');
  state = reduceSession(state, [event('tick', 10, { type: 'tick' })]);
  state = reduceSession(state, [progress('late', 9, 'check'), { ...progress('extra', 11, 'check'), confidence: 1 }]);
  assert.equal(state.currentStepId, 'check');
  assert.equal(state.completedStepIds.length, 0);
  assert.equal(state.timeline.filter(e => e.type === 'input_rejected').length, 7);
});

test('warning starts once, clears explicitly and never pauses or awards a score', () => {
  let state = startSession(DEMO_CONFIG, identity);
  state = reduceSession(state, [event('w1', 1, { type: 'error_started', ruleId: 'demo_warning' }), event('w2', 2, { type: 'error_started', ruleId: 'demo_warning' })]);
  assert.deepEqual(state.pauseReasons, []);
  assert.equal(state.activeErrors.length, 1);
  assert.equal(state.timeline.filter(e => e.type === 'error_started').length, 1);
  state = reduceSession(state, [progress('p', 3, 'check')]);
  assert.equal(state.currentStepId, 'call');
  state = reduceSession(state, [event('wc', 4, { type: 'error_cleared', ruleId: 'demo_warning' })]);
  assert.equal(state.activeErrors.length, 0);
  assert.equal(state.timeline.filter(e => e.type === 'error_cleared').length, 1);
  assert.equal(finalizeSession(state, 5).result?.score, null);
});

test('stop/finalize is idempotent and late callbacks cannot mutate the result', () => {
  const original = startSession(DEMO_CONFIG, identity);
  const stopped = finalizeSession(original, 20);
  assert.equal(stopped.result?.completion, 'stopped');
  assert.strictEqual(finalizeSession(stopped, 999), stopped);
  assert.strictEqual(reduceSession(stopped, [progress('late', 21, 'check')]), stopped);
  assert.equal(original.elapsedMs, 0);
  assert.throws(() => finalizeSession(original, -1));
  assert.throws(() => (stopped.result!.timeline as unknown[]).push({}));
});

test('config validation rejects unsupported rules, invalid time, duplicate IDs and bad refs', () => {
  assert.equal(validateConfig(DEMO_CONFIG).ok, true);
  const corruptions: ((c: any) => void)[] = [
    c => c.schemaVersion = 2,
    c => c.extra = true,
    c => c.steps[0].doneWhen.operator = 'confidence',
    c => c.steps[0].doneWhen.threshold = 0.7,
    c => c.steps[1].id = c.steps[0].id,
    c => c.rules[1].id = c.rules[0].id,
    c => c.prompts[1].id = c.prompts[0].id,
    c => c.steps[0].promptId = 'missing',
    c => c.rules[0].promptId = 'missing',
    c => c.rules[0].severity = 'clinical',
    c => c.finishRule.operator = 'guess',
    c => c.passRule.operator = 'passed',
    c => c.reviewStatus = 'approved',
    c => c.steps = [],
    c => c.scriptIntervalMs = NaN,
    c => c.scriptIntervalMs = Infinity,
    c => c.scriptIntervalMs = -1,
    c => c.scriptIntervalMs = 0,
  ];
  for (const corrupt of corruptions) {
    const config = structuredClone(DEMO_CONFIG);
    corrupt(config);
    const result = validateConfig(config);
    assert.equal(result.ok, false);
    if (!result.ok) assert.ok(result.errors.every(e => e.path && e.code));
    assert.throws(() => startSession(config, identity));
  }
  for (const invalid of [undefined, null, [], {}, 'x']) assert.equal(validateConfig(invalid).ok, false);
});

test('validated config is an immutable snapshot of caller data', () => {
  const input = structuredClone(DEMO_CONFIG);
  const state = startSession(input, identity);
  input.steps[0].id = 'changed';
  assert.equal(state.config.steps[0].id, 'check');
  assert.throws(() => (state.config.steps as unknown[]).push({}));
  assert.throws(() => startSession(DEMO_CONFIG, { ...identity, sessionId: '' }));
  assert.throws(() => startSession(DEMO_CONFIG, { ...identity, startedAt: 'yesterday' }));
});

test('mock tick script completes ten independent sessions; retry rejects old callbacks', () => {
  const { controller, advance } = clockDemo();
  assert.throws(() => controller.snapshot());
  for (let session = 0; session < 10; session++) {
    const id = `session-${session}`;
    if (session === 0) controller.start(id); else controller.retry(id);
    if (session > 0) controller.dispatch([event('old-callback', 999999, { type: 'progress', stepId: 'check', progressId: 'old' }, `session-${session - 1}`)]);
    assert.equal(controller.snapshot().currentStepId, 'check');
    for (let i = 0; i < 5; i++) { advance(1000); controller.tick(); }
    const result = controller.snapshot().result!;
    assert.equal(result.completion, 'completed');
    assert.equal(result.sessionId, id);
    assert.equal(result.assessment, 'not_assessed');
    assert.equal(result.pass, null);
    assert.equal(controller.stop().result, result);
    assert.equal(controller.stop().result, result);
  }
  assert.throws(() => controller.retry('session-0'));
});

test('mock pauses without catch-up, manual controls recover, and warning does not block', () => {
  const { controller, advance } = clockDemo();
  controller.start('s1');
  advance(500);
  controller.action({ type: 'pause', reason: 'background' });
  advance(100000);
  controller.tick();
  assert.equal(controller.snapshot().currentStepId, 'check');
  controller.action({ type: 'resume', reason: 'background' });
  controller.tick();
  assert.equal(controller.snapshot().currentStepId, 'check');
  advance(999); controller.tick();
  assert.equal(controller.snapshot().currentStepId, 'check');
  advance(1); controller.tick();
  assert.equal(controller.snapshot().currentStepId, 'call');
  controller.action({ type: 'error_started', ruleId: 'demo_fatal' });
  advance(10000); controller.tick();
  controller.action({ type: 'next' });
  assert.equal(controller.snapshot().currentStepId, 'call');
  controller.action({ type: 'error_cleared', ruleId: 'demo_fatal' });
  controller.action({ type: 'error_started', ruleId: 'demo_warning' });
  controller.action({ type: 'next' });
  assert.equal(controller.snapshot().currentStepId, 'airway');
  assert.equal(controller.stop().result?.fatalEverOccurred, true);
});

test('invalid injected clock cannot advance a session', () => {
  const { controller, advance } = clockDemo();
  controller.start('s1');
  advance(-1);
  assert.throws(() => controller.tick());
  assert.equal(controller.snapshot().currentStepId, 'check');
});

test('a pause and recovery delivered together restart the script wait interval', () => {
  const { controller, advance } = clockDemo();
  controller.start('s1');
  advance(1000);
  controller.dispatch([
    event('pause', 500, { type: 'pause', reason: 'background' }),
    event('resume', 1000, { type: 'resume', reason: 'background' }),
  ]);
  advance(500); controller.tick();
  assert.equal(controller.snapshot().currentStepId, 'check');
  advance(500); controller.tick();
  assert.equal(controller.snapshot().currentStepId, 'call');
});

test('unknown clearance cannot remove a fatal latch; completed fatal demo stays unassessed', () => {
  let state = startSession(DEMO_CONFIG, identity);
  state = reduceSession(state, [event('f', 1, { type: 'error_started', ruleId: 'demo_fatal' })]);
  state = reduceSession(state, [event('wrong-clear', 2, { type: 'error_cleared', ruleId: 'missing' }), event('wrong-resume', 2, { type: 'resume', reason: 'fatal:demo_fatal' })]);
  assert.deepEqual(state.pauseReasons, ['fatal:demo_fatal']);
  state = reduceSession(state, [event('clear', 3, { type: 'error_cleared', ruleId: 'demo_fatal' })]);
  for (const [i, stepId] of ['check', 'call', 'airway', 'breaths', 'cycle'].entries()) state = reduceSession(state, [progress(`p${i}`, 4 + i, stepId)]);
  assert.equal(state.result?.completion, 'completed');
  assert.equal(state.result?.fatalEverOccurred, true);
  assert.equal(state.result?.assessment, 'not_assessed');
  assert.equal(state.result?.pass, null);
});
