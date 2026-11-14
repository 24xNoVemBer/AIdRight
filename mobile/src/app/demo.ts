import { createMockController, DEMO_CONFIG } from '../core/index.ts';
import type { Clock, MockAction, SessionState } from '../core/index.ts';
import type { Scenario } from './flow.ts';

interface Stage { waitMs: number; action: MockAction }
const drowningTrace: readonly Stage[] = [
  { waitMs: 4000, action: { type: 'next' } },
  { waitMs: 2000, action: { type: 'error_started', ruleId: 'demo_warning' } },
  { waitMs: 3000, action: { type: 'error_cleared', ruleId: 'demo_warning' } },
  { waitMs: 2000, action: { type: 'next' } },
  { waitMs: 3000, action: { type: 'error_started', ruleId: 'demo_fatal' } },
  { waitMs: 4000, action: { type: 'error_cleared', ruleId: 'demo_fatal' } },
  { waitMs: 4000, action: { type: 'next' } },
  { waitMs: 4000, action: { type: 'next' } },
  { waitMs: 6000, action: { type: 'next' } },
];
const seizureTrace: readonly Stage[] = [
  { waitMs: 3000, action: { type: 'error_started', ruleId: 'demo_fatal' } },
  { waitMs: 4000, action: { type: 'error_cleared', ruleId: 'demo_fatal' } },
  { waitMs: 4000, action: { type: 'next' } },
];

/** Presentation pacing only: these durations are not medical thresholds. */
export function createDemoSession(scenario: Scenario, clock: Clock) {
  const config = {
    ...DEMO_CONFIG,
    // The explicit trace owns progression; the base controller still owns validation/time.
    scriptIntervalMs: Number.MAX_SAFE_INTEGER,
    ...(scenario === 'seizure' ? {
      moduleId: 'seizure-single-error-synthetic-demo',
      steps: [{ id: 'seizure-demo', name: 'Demo lỗi vật ở miệng', promptId: 'demo_step', doneWhen: { operator: 'synthetic_event' as const } }],
    } : {}),
  };
  const controller = createMockController(config, clock);
  const trace = scenario === 'seizure' ? seizureTrace : drowningTrace;
  let playing = false;
  let stage = 0;
  let stageElapsed = 0;
  let lastTick = clock.nowMs();
  function start(sessionId: string): SessionState {
    playing = false; stage = 0; stageElapsed = 0; lastTick = clock.nowMs();
    return controller.start(sessionId);
  }
  function tick(): SessionState {
    const now = clock.nowMs();
    const delta = Math.max(0, Math.min(now - lastTick, 1000));
    lastTick = now;
    let current = controller.tick();
    if (current.status === 'finalized') { playing = false; return current; }
    if (!playing || current.pauseReasons.some(reason => reason !== 'fatal:demo_fatal')) return current;
    stageElapsed += delta;
    const next = trace[stage];
    if (next && stageElapsed >= next.waitMs) {
      stage++; stageElapsed = 0;
      current = controller.action(next.action);
      if (current.status === 'finalized') playing = false;
    }
    return current;
  }
  return {
    start,
    snapshot: controller.snapshot,
    action: controller.action,
    dispatch: controller.dispatch,
    tick,
    stop() { playing = false; return controller.stop(); },
    setPlaying(value: boolean) { playing = value; lastTick = clock.nowMs(); },
    isPlaying() { return playing; },
  };
}

export type DemoSession = ReturnType<typeof createDemoSession>;
