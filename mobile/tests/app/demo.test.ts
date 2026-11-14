import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoSession } from '../../src/app/demo.ts';

function setup(scenario: 'drowning' | 'seizure' = 'drowning') {
  let now = 0;
  const driver = createDemoSession(scenario, { nowMs: () => now, wallTime: () => '2026-11-13T01:00:00+07:00' });
  driver.start('test-session');
  return { driver, advance(seconds: number) { for (let i = 0; i < seconds; i++) { now += 1000; driver.tick(); } }, jump(ms: number) { now += ms; driver.tick(); } };
}

test('automatic drowning trace demonstrates warning, fatal clearance, completion and unassessed result', () => {
  const { driver, advance } = setup();
  driver.setPlaying(true);
  advance(60);
  const state = driver.snapshot();
  assert.equal(state.result?.completion, 'completed');
  assert.equal(state.fatalEverOccurred, true);
  assert.equal(state.result?.pass, null);
  assert.equal(state.result?.score, null);
  assert.ok(state.timeline.some(e => e.ruleId === 'demo_warning' && e.type === 'error_started'));
  assert.ok(state.timeline.some(e => e.ruleId === 'demo_fatal' && e.type === 'error_cleared'));
});

test('manual mode never silently advances and script does not accumulate background time', () => {
  const { driver, advance } = setup();
  advance(20);
  assert.equal(driver.snapshot().currentStepId, 'check');
  driver.setPlaying(true);
  driver.action({ type: 'pause', reason: 'background' });
  advance(30);
  assert.equal(driver.snapshot().currentStepId, 'check');
  driver.action({ type: 'resume', reason: 'background' });
  advance(1);
  assert.equal(driver.snapshot().currentStepId, 'check');
});

test('tracking reason survives synthetic fatal clearance', () => {
  const { driver, advance } = setup();
  driver.action({ type: 'error_started', ruleId: 'demo_fatal' });
  driver.action({ type: 'pause', reason: 'tracking' });
  driver.action({ type: 'error_cleared', ruleId: 'demo_fatal' });
  driver.setPlaying(true);
  advance(30);
  assert.deepEqual(driver.snapshot().pauseReasons, ['tracking']);
  assert.equal(driver.snapshot().currentStepId, 'check');
});

test('seizure trace is a single-error synthetic demo and a long tick cannot cascade', () => {
  const { driver, jump, advance } = setup('seizure');
  driver.setPlaying(true);
  jump(60000);
  assert.equal(driver.snapshot().result, null);
  advance(30);
  assert.equal(driver.snapshot().config.steps.length, 1);
  assert.equal(driver.snapshot().result?.fatalEverOccurred, true);
  assert.equal(driver.snapshot().result?.assessment, 'not_assessed');
});

test('stop is idempotent and retry restarts the trace under a new identity', () => {
  const { driver, advance } = setup();
  const stopped = driver.stop();
  assert.equal(driver.stop(), stopped);
  driver.start('next-session');
  advance(15);
  assert.equal(driver.snapshot().currentStepId, 'check');
  assert.equal(driver.snapshot().fatalEverOccurred, false);
});
