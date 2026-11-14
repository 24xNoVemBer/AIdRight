import assert from 'node:assert/strict';
import test from 'node:test';
import { createMockController, DEMO_CONFIG, reduceSession, startSession, validateConfig } from '../../src/core/index.ts';

const identity = { sessionId: 'qa-session', startedAt: '2026-11-13T10:00:00+07:00' };
const ev = (eventId: string, elapsedMs: number, payload: Record<string, unknown>, sessionId = identity.sessionId) => ({
  schemaVersion: 1, sessionId, eventId, elapsedMs, source: 'manual', ...payload,
});
const progress = (eventId: string, elapsedMs: number, stepId: string, progressId = eventId) =>
  ev(eventId, elapsedMs, { type: 'progress', stepId, progressId });
const fakeClock = () => {
  let now = 100;
  return {
    clock: { nowMs: () => now, wallTime: () => identity.startedAt },
    advance(ms: number) { now += ms; },
  };
};

test('fatal event in final-step batch preempts completion in either event order', () => {
  for (const reverse of [false, true]) {
    let state = startSession(DEMO_CONFIG, identity);
    for (const [index, stepId] of ['check', 'call', 'airway', 'breaths'].entries()) {
      state = reduceSession(state, [progress(`step-${index}`, index + 1, stepId)]);
    }
    const finalStep = progress('last-progress', 10, 'cycle');
    const fatal = ev('fatal', 10, { type: 'error_started', ruleId: 'demo_fatal' });
    state = reduceSession(state, reverse ? [fatal, finalStep] : [finalStep, fatal]);
    assert.equal(state.status, 'running');
    assert.equal(state.currentStepId, 'cycle');
    assert.equal(state.fatalEverOccurred, true);
    assert.ok(state.pauseReasons.includes('fatal:demo_fatal'));
  }
});

test('fatal clearance removes only its latch while tracking remains; same-batch recovery cannot progress', () => {
  let state = startSession(DEMO_CONFIG, identity);
  state = reduceSession(state, [
    ev('fatal', 1, { type: 'error_started', ruleId: 'demo_fatal' }),
    ev('tracking', 1, { type: 'pause', reason: 'tracking' }),
  ]);
  state = reduceSession(state, [
    ev('clear-fatal', 2, { type: 'error_cleared', ruleId: 'demo_fatal' }),
    progress('blocked', 2, 'check'),
  ]);
  assert.deepEqual(state.pauseReasons, ['tracking']);
  assert.equal(state.currentStepId, 'check');
  state = reduceSession(state, [ev('tracking-resume', 3, { type: 'resume', reason: 'tracking' })]);
  state = reduceSession(state, [progress('allowed', 4, 'check')]);
  assert.equal(state.currentStepId, 'call');
});

test('progress IDs deduplicate synthetic actions across event IDs', () => {
  let state = startSession(DEMO_CONFIG, identity);
  state = reduceSession(state, [progress('event-one', 1, 'check', 'action-one')]);
  state = reduceSession(state, [progress('event-two', 2, 'call', 'action-one')]);
  assert.equal(state.currentStepId, 'call');
  assert.deepEqual(state.seenProgressIds, ['action-one']);
  assert.ok(state.timeline.some(item => item.type === 'progress_rejected' && item.reason === 'duplicate_progress'));
});

test('malformed, stale-session, and unknown physical/confidence input are rejected without progress', () => {
  let state = startSession(DEMO_CONFIG, identity);
  state = reduceSession(state, [
    null,
    ev('wrong-session', 1, { type: 'progress', stepId: 'check', progressId: 'old' }, 'previous-session'),
    { ...progress('confidence', 1, 'check'), confidence: 0.99 },
    { ...progress('physical', 1, 'check'), breathCount: 1 },
  ]);
  assert.equal(state.currentStepId, 'check');
  assert.equal(state.completedStepIds.length, 0);
  assert.equal(state.timeline.filter(item => item.type === 'input_rejected').length, 4);
});

test('a batch cannot use future-step progress to skip the current step', () => {
  const state = reduceSession(startSession(DEMO_CONFIG, identity), [
    progress('future', 1, 'call'),
    progress('current', 2, 'check'),
  ]);
  assert.deepEqual(state.completedStepIds, ['check']);
  assert.equal(state.currentStepId, 'call');
});

test('script pause/resume excludes paused time and a long gap catches up by one step only', () => {
  const { clock, advance } = fakeClock();
  const controller = createMockController(DEMO_CONFIG, clock);
  controller.start('script-qa');
  advance(DEMO_CONFIG.scriptIntervalMs - 1);
  controller.tick();
  controller.action({ type: 'pause', reason: 'background' });
  advance(DEMO_CONFIG.scriptIntervalMs * 20);
  controller.tick();
  assert.equal(controller.snapshot().currentStepId, 'check');
  controller.action({ type: 'resume', reason: 'background' });
  controller.tick();
  assert.equal(controller.snapshot().currentStepId, 'check');
  advance(DEMO_CONFIG.scriptIntervalMs);
  controller.tick();
  assert.equal(controller.snapshot().currentStepId, 'call');
  advance(DEMO_CONFIG.scriptIntervalMs * 20);
  controller.tick();
  assert.equal(controller.snapshot().currentStepId, 'airway');
});

test('retry requires a new session identity and stop is idempotent', () => {
  const { clock } = fakeClock();
  const controller = createMockController(DEMO_CONFIG, clock);
  controller.start('first');
  const stopped = controller.stop();
  assert.strictEqual(controller.stop(), stopped);
  assert.throws(() => controller.retry('first'));
  const retried = controller.retry('second');
  assert.equal(retried.sessionId, 'second');
  assert.equal(retried.startedAt, identity.startedAt);
  assert.equal(retried.currentStepId, 'check');
});

test('results remain unassessed with null score/pass and expose the versioned serialization schema', () => {
  let state = startSession(DEMO_CONFIG, identity);
  for (const [index, stepId] of ['check', 'call', 'airway', 'breaths', 'cycle'].entries()) {
    state = reduceSession(state, [progress(`complete-${index}`, index + 1, stepId)]);
  }
  assert.ok(state.result);
  const serialized = JSON.parse(JSON.stringify(state.result));
  assert.deepEqual(Object.keys(serialized).sort(), [
    'sessionId', 'startedAt', 'moduleId', 'configVersion', 'configSchemaVersion', 'reviewStatus',
    'completion', 'assessment', 'score', 'pass', 'fatalEverOccurred', 'elapsedMs', 'activeTrainingMs',
    'completedStepIds', 'provenance', 'timeline',
  ].sort());
  assert.equal(serialized.completion, 'completed');
  assert.equal(serialized.assessment, 'not_assessed');
  assert.equal(serialized.score, null);
  assert.equal(serialized.pass, null);
  assert.equal(serialized.configSchemaVersion, 1);
});

test('config rejects unknown dangerous fields/operators and does not expose a score rule', () => {
  assert.equal(validateConfig(DEMO_CONFIG).ok, true);
  const invalid = structuredClone(DEMO_CONFIG) as any;
  invalid.rules[0].threshold = 0.9;
  invalid.passRule.operator = 'score_threshold';
  const result = validateConfig(invalid);
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.ok(result.errors.some(error => error.code === 'unsupported_field'));
    assert.ok(result.errors.some(error => error.code === 'unsupported_operator'));
  }
});
