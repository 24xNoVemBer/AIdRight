import { validateConfig } from './config.ts';
import { finalizeSession, reduceSession, startSession } from './session.ts';
import type { Clock, MockAction, MockController, SessionState, Source } from './types.ts';

export function createMockController(config: unknown, clock: Clock): MockController {
  const validation = validateConfig(config);
  if (!validation.ok) throw new Error('Invalid mock config');
  const moduleConfig = validation.config;
  let state: SessionState | undefined;
  let originMs = 0;
  let lastNowMs = 0;
  let sequence = 0;
  let scriptBaselineMs = 0;
  const usedSessionIds = new Set<string>();
  function snapshot(): SessionState {
    if (!state) throw new Error('Start a session first');
    return state;
  }
  function elapsed(): number {
    const now = clock.nowMs();
    if (!Number.isFinite(now) || now < lastNowMs || now - originMs < snapshot().elapsedMs) throw new Error('Invalid or regressing monotonic clock');
    lastNowMs = now;
    return now - originMs;
  }
  function dispatch(batch: readonly unknown[]): SessionState {
    const before = snapshot();
    state = reduceSession(before, batch);
    const interrupted = state.timeline.slice(before.timeline.length).some(entry =>
      entry.type === 'paused' || entry.type === 'resumed' ||
      ((entry.type === 'error_started' || entry.type === 'error_cleared') && moduleConfig.rules.some(rule => rule.id === entry.ruleId && rule.severity === 'fatal')));
    if (before.currentStepId !== state.currentStepId || before.pauseReasons.length > 0 || state.pauseReasons.length > 0 || interrupted) scriptBaselineMs = state.activeTrainingMs;
    return state;
  }
  function send(payload: Record<string, unknown>, source: Source): SessionState {
    const current = snapshot();
    if (current.status === 'finalized') return current;
    const elapsedMs = elapsed();
    return dispatch([{ schemaVersion: 1, sessionId: current.sessionId, eventId: `controller:${++sequence}`, elapsedMs, source, ...payload }]);
  }
  function start(sessionId: string): SessionState {
    if (usedSessionIds.has(sessionId)) throw new Error('Retry requires a new session ID');
    const now = clock.nowMs();
    if (!Number.isFinite(now)) throw new Error('Invalid monotonic clock');
    const fresh = startSession(moduleConfig, { sessionId, startedAt: clock.wallTime() });
    usedSessionIds.add(sessionId);
    originMs = now; lastNowMs = now; sequence = 0; scriptBaselineMs = 0;
    state = fresh;
    return fresh;
  }
  function action(action: MockAction): SessionState {
    if (action.type === 'next') return send({ type: 'progress', stepId: snapshot().currentStepId, progressId: `manual:${sequence + 1}` }, 'manual');
    return send(action, 'manual');
  }
  function tick(): SessionState {
    let current = send({ type: 'tick' }, 'mock');
    if (current.status === 'running' && current.pauseReasons.length === 0 && current.activeTrainingMs - scriptBaselineMs >= moduleConfig.scriptIntervalMs) {
      current = send({ type: 'progress', stepId: current.currentStepId, progressId: `script:${sequence + 1}` }, 'mock');
    }
    return current;
  }
  function stop(): SessionState {
    const current = snapshot();
    if (current.status === 'finalized') return current;
    state = finalizeSession(current, elapsed());
    return state;
  }
  return { start, retry: start, snapshot, dispatch, action, tick, stop };
}
