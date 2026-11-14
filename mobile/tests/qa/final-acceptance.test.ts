import assert from 'node:assert/strict';
import test from 'node:test';
import { createDemoSession } from '../../src/app/demo.ts';
import { createFlow, transition } from '../../src/app/flow.ts';

const wallTime = '2026-11-13T10:00:00+07:00';

function finishTrace(scenario: 'drowning' | 'seizure') {
  let now = 0;
  const driver = createDemoSession(scenario, {
    nowMs: () => now,
    wallTime: () => wallTime,
  });
  driver.start(`final-qa-${scenario}`);
  driver.setPlaying(true);
  for (let i = 0; i < 60; i++) {
    now += 1000;
    driver.tick();
  }
  return driver.snapshot();
}

test('camera denial fallback stays mock-only when an older permission grant arrives late', () => {
  let flow = transition(createFlow(), { type: 'start' });
  const requestGeneration = flow.generation;
  flow = transition(flow, { type: 'permission', granted: false, generation: requestGeneration });
  assert.equal(flow.screen, 'UI-02b');

  flow = transition(flow, { type: 'camera-free' });
  const fallbackGeneration = flow.generation;
  flow = transition(flow, { type: 'permission', granted: true, generation: requestGeneration });
  assert.equal(flow.screen, 'UI-03');
  assert.equal(flow.cameraFree, true);
  assert.equal(flow.generation, fallbackGeneration);

  flow = transition(flow, { type: 'choose', scenario: 'drowning' });
  assert.equal(flow.scenario, 'drowning');
  assert.equal(flow.cameraFree, true);
});

test('drowning trace completes every configured mock step and fatal clearance keeps its step', () => {
  const state = finishTrace('drowning');
  const completed = state.timeline.filter(event => event.type === 'step_completed').map(event => event.stepId);
  assert.deepEqual(completed, state.config.steps.map(step => step.id));

  const fatalStarted = state.timeline.find(event => event.type === 'error_started' && event.ruleId === 'demo_fatal');
  const fatalCleared = state.timeline.find(event => event.type === 'error_cleared' && event.ruleId === 'demo_fatal');
  assert.ok(fatalStarted);
  assert.ok(fatalCleared);
  assert.equal(state.result?.completion, 'completed');
  assert.equal(state.result?.fatalEverOccurred, true);
  assert.equal(state.result?.assessment, 'not_assessed');
  assert.equal(state.result?.pass, null);
  assert.equal(state.result?.score, null);
});

test('fatal start then clearance in the running mock session preserves the current step', () => {
  const driver = createDemoSession('drowning', {
    nowMs: () => 0,
    wallTime: () => wallTime,
  });
  driver.start('final-qa-fatal-recovery');

  const stepBeforeFatal = driver.snapshot().currentStepId;
  const paused = driver.action({ type: 'error_started', ruleId: 'demo_fatal' });
  assert.equal(paused.currentStepId, stepBeforeFatal);
  assert.ok(paused.pauseReasons.includes('fatal:demo_fatal'));
  const timelineBeforeClear = paused.timeline.length;

  const recovered = driver.action({ type: 'error_cleared', ruleId: 'demo_fatal' });
  assert.equal(recovered.currentStepId, stepBeforeFatal);
  assert.deepEqual(recovered.pauseReasons, []);
  const fatalStartIndex = recovered.timeline.findIndex(event => event.type === 'error_started' && event.ruleId === 'demo_fatal');
  const fatalClearIndex = recovered.timeline.findIndex(event => event.type === 'error_cleared' && event.ruleId === 'demo_fatal');
  assert.ok(fatalStartIndex >= 0 && fatalStartIndex < timelineBeforeClear);
  assert.ok(fatalClearIndex > fatalStartIndex);
  assert.equal(recovered.timeline.slice(fatalStartIndex + 1, fatalClearIndex).some(event => event.type === 'step_completed'), false);
});

test('seizure trace stays a one-error mock and never produces an assessment', () => {
  const state = finishTrace('seizure');
  assert.equal(state.config.steps.length, 1);
  assert.equal(state.config.moduleId, 'seizure-single-error-synthetic-demo');
  assert.equal(state.timeline.filter(event => event.type === 'error_started').length, 1);
  assert.equal(state.timeline.filter(event => event.type === 'error_cleared').length, 1);
  assert.equal(state.result?.completion, 'completed');
  assert.equal(state.result?.fatalEverOccurred, true);
  assert.equal(state.result?.assessment, 'not_assessed');
  assert.equal(state.result?.score, null);
  assert.equal(state.result?.pass, null);
});
