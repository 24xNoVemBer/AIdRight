import assert from 'node:assert/strict';
import test from 'node:test';
import { createFlow, transition } from '../../src/app/flow.ts';

function calibration() {
  let flow = createFlow();
  for (const action of [
    { type: 'start' }, { type: 'permission', granted: true, generation: 1 },
    { type: 'choose', scenario: 'drowning' }, { type: 'prepared' },
    { type: 'rotated' }, { type: 'resources-ready', generation: 2 },
  ] as const) flow = transition(flow, action);
  return flow;
}

test('camera denial is explicit and a camera-free mock route is labelled in state', () => {
  let flow = transition(createFlow(), { type: 'start' });
  flow = transition(flow, { type: 'permission', granted: false, generation: flow.generation });
  assert.equal(flow.screen, 'UI-02b');
  flow = transition(flow, { type: 'camera-free' });
  assert.equal(flow.screen, 'UI-03');
  assert.equal(flow.cameraFree, true);
});

test('calibration cannot lock until all manual checks are set; clearing one unlocks', () => {
  let flow = calibration();
  assert.deepEqual(Object.values(flow.checks), [false, false, false]);
  flow = transition(flow, { type: 'check', id: 'shoulders', checked: true });
  flow = transition(flow, { type: 'check', id: 'doll', checked: true });
  assert.equal(flow.screen, 'UI-05');
  flow = transition(flow, { type: 'check', id: 'lighting', checked: true });
  assert.equal(flow.screen, 'UI-05b');
  flow = transition(flow, { type: 'check', id: 'doll', checked: false });
  assert.equal(flow.screen, 'UI-05');
});

test('only the current countdown generation may open training', () => {
  let flow = calibration();
  for (const id of ['shoulders', 'doll', 'lighting'] as const) {
    flow = transition(flow, { type: 'check', id, checked: true });
  }
  flow = transition(flow, { type: 'lock-ready', generation: flow.generation });
  assert.equal(flow.screen, 'UI-06');
  const oldGeneration = flow.generation;
  flow = transition(flow, { type: 'home' });
  flow = transition(flow, { type: 'countdown-done', generation: oldGeneration });
  assert.equal(flow.screen, 'UI-03');
});

test('backgrounding calibration/countdown invalidates timers and requires new checks', () => {
  let flow = calibration();
  for (const id of ['shoulders', 'doll', 'lighting'] as const) {
    flow = transition(flow, { type: 'check', id, checked: true });
  }
  const oldGeneration = flow.generation;
  flow = transition(flow, { type: 'suspend' });
  assert.equal(flow.screen, 'UI-05');
  assert.ok(flow.generation > oldGeneration);
  assert.deepEqual(Object.values(flow.checks), [false, false, false]);
  assert.equal(transition(flow, { type: 'lock-ready', generation: oldGeneration }), flow);
});

test('late permission callbacks cannot navigate away from welcome after back', () => {
  let flow = transition(createFlow(), { type: 'start' });
  const requestGeneration = flow.generation;
  flow = transition(flow, { type: 'back' });
  const next = transition(flow, { type: 'permission', granted: true, generation: requestGeneration });
  assert.equal(next.screen, 'UI-01');
});

test('seizure is a limited demo route and a completed session retries at calibration', () => {
  let flow = transition(transition(createFlow(), { type: 'start' }), { type: 'camera-free' });
  flow = transition(flow, { type: 'choose', scenario: 'seizure' });
  assert.equal(flow.screen, 'UI-10a');
  assert.equal(flow.scenario, 'seizure');
  assert.equal(transition(flow, { type: 'completed' }), flow);
  assert.equal(transition(flow, { type: 'resources-ready', generation: flow.generation }), flow);
});

test('uncheck and recheck cannot revive a cancelled lock callback', () => {
  let flow = calibration();
  for (const id of ['shoulders', 'doll', 'lighting'] as const) flow = transition(flow, { type: 'check', id, checked: true });
  const expired = flow.generation;
  flow = transition(flow, { type: 'check', id: 'doll', checked: false });
  flow = transition(flow, { type: 'check', id: 'doll', checked: true });
  assert.equal(transition(flow, { type: 'lock-ready', generation: expired }), flow);
});

test('late resource readiness and untagged permission data cannot advance a new flow', () => {
  let flow = transition(createFlow(), { type: 'start' });
  const original = flow.generation;
  flow = transition(transition(flow, { type: 'back' }), { type: 'start' });
  assert.equal(transition(flow, { type: 'permission', granted: true, generation: original }), flow);
  assert.equal(transition(flow, { type: 'permission', granted: true } as never), flow);
});
