import { freeze, isRecord, isText, validateConfig } from './config.ts';
import type { SemanticEvent, SessionIdentity, SessionState, TimelineEntry } from './types.ts';

export function startSession(config: unknown, identity: SessionIdentity): SessionState {
  const validation = validateConfig(config);
  if (!validation.ok) throw new Error(`Invalid config: ${validation.errors.map(e => `${e.path}:${e.code}`).join(', ')}`);
  if (!identity || !isText(identity.sessionId) || typeof identity.startedAt !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(identity.startedAt) || !Number.isFinite(Date.parse(identity.startedAt))) throw new Error('Invalid session identity or ISO wall time');
  return freeze({
    sessionId: identity.sessionId, startedAt: identity.startedAt, config: validation.config,
    status: 'running', currentStepId: validation.config.steps[0].id, completedStepIds: [],
    pauseReasons: [], activeErrors: [], fatalEverOccurred: false,
    elapsedMs: 0, activeTrainingMs: 0, timeline: [{ type: 'session_started', elapsedMs: 0 }],
    seenEventIds: [], seenProgressIds: [], provenance: [], result: null,
  });
}

function eventError(input: unknown, state: SessionState, elapsedMs: number): string | null {
  if (!isRecord(input)) return 'invalid_event';
  const fields: Record<string, string[]> = {
    progress: ['stepId', 'progressId'], error_started: ['ruleId'], error_cleared: ['ruleId'],
    pause: ['reason'], resume: ['reason'], tick: [],
  };
  if (typeof input.type !== 'string' || !Object.hasOwn(fields, input.type)) return 'unsupported_event_type';
  const allowed = ['schemaVersion', 'sessionId', 'eventId', 'elapsedMs', 'source', 'type', ...fields[input.type]];
  if (Object.keys(input).some(k => !allowed.includes(k)) || allowed.some(k => !Object.hasOwn(input, k))) return 'unsupported_or_missing_field';
  if (input.schemaVersion !== 1 || !isText(input.sessionId) || !isText(input.eventId) || (input.source !== 'mock' && input.source !== 'manual')) return 'invalid_envelope';
  if (input.sessionId !== state.sessionId) return 'stale_session';
  if (typeof input.elapsedMs !== 'number' || !Number.isFinite(input.elapsedMs) || input.elapsedMs < elapsedMs || input.elapsedMs < 0) return 'invalid_or_nonmonotonic_time';
  if (input.type === 'progress' && (!isText(input.stepId) || !isText(input.progressId) || !state.config.steps.some(s => s.id === input.stepId))) return 'invalid_progress';
  if ((input.type === 'error_started' || input.type === 'error_cleared') && !state.config.rules.some(r => r.id === input.ruleId)) return 'unknown_rule';
  if ((input.type === 'pause' || input.type === 'resume') && !['tracking', 'background', 'camera', 'provider'].includes(input.reason as string)) return 'unknown_pause_reason';
  return null;
}

function advanceTime(state: SessionState, elapsedMs: number): SessionState {
  return { ...state, elapsedMs, activeTrainingMs: state.activeTrainingMs + (state.pauseReasons.length === 0 ? elapsedMs - state.elapsedMs : 0) };
}

export function finalizeSession(state: SessionState, elapsedMs: number): SessionState {
  if (state.status === 'finalized') return state;
  if (!Number.isFinite(elapsedMs) || elapsedMs < state.elapsedMs || elapsedMs < 0) throw new Error('Invalid finalize elapsed time');
  const timed = advanceTime(state, elapsedMs);
  const timeline: TimelineEntry[] = [...state.timeline, { type: 'finalized', elapsedMs }];
  const result = {
    sessionId: state.sessionId, startedAt: state.startedAt, moduleId: state.config.moduleId,
    configVersion: state.config.version, configSchemaVersion: state.config.schemaVersion, reviewStatus: state.config.reviewStatus,
    completion: state.completedStepIds.length === state.config.steps.length ? 'completed' as const : 'stopped' as const,
    assessment: 'not_assessed' as const, score: null, pass: null,
    fatalEverOccurred: state.fatalEverOccurred, elapsedMs, activeTrainingMs: timed.activeTrainingMs,
    completedStepIds: state.completedStepIds, provenance: state.provenance, timeline,
  };
  return freeze({ ...timed, status: 'finalized', timeline, result });
}

export function reduceSession(state: SessionState, batch: readonly unknown[]): SessionState {
  if (state.status === 'finalized') return state;
  const prepared: ({ event: SemanticEvent } | { error: string })[] = [];
  let cursor = state.elapsedMs;
  const seen = new Set(state.seenEventIds);
  for (const input of Array.isArray(batch) ? batch : [null]) {
    // Duplicate transport events do not move the clock, even when retransmitted late.
    if (isRecord(input) && input.sessionId === state.sessionId && typeof input.eventId === 'string' && seen.has(input.eventId)) { prepared.push({ error: 'duplicate_event' }); continue; }
    const error = eventError(input, state, cursor);
    if (error) { prepared.push({ error }); continue; }
    const event = input as SemanticEvent;
    cursor = event.elapsedMs;
    seen.add(event.eventId);
    prepared.push({ event });
  }
  const fatalInBatch = prepared.some(item => {
    if (!('event' in item)) return false;
    const event = item.event;
    return event.type === 'error_started' && state.config.rules.some(r => r.id === event.ruleId && r.severity === 'fatal');
  });
  const startedPaused = state.pauseReasons.length > 0;
  const initialStep = state.currentStepId;
  let progressed = false;
  let next = { ...state };
  const log = (entry: Omit<TimelineEntry, 'elapsedMs'>) => { next.timeline = [...next.timeline, { ...entry, elapsedMs: next.elapsedMs }]; };
  for (const item of prepared) {
    if ('error' in item) { log({ type: 'input_rejected', reason: item.error }); continue; }
    const e = item.event;
    next = advanceTime(next, e.elapsedMs);
    next.seenEventIds = [...next.seenEventIds, e.eventId];
    if (!next.provenance.includes(e.source)) next.provenance = [...next.provenance, e.source];
    const context = { eventId: e.eventId, source: e.source };
    if (e.type === 'error_started' || e.type === 'error_cleared') {
      const rule = state.config.rules.find(r => r.id === e.ruleId)!;
      const reason = `fatal:${rule.id}`;
      if (e.type === 'error_started' && !next.activeErrors.includes(e.ruleId)) {
        next.activeErrors = [...next.activeErrors, e.ruleId];
        if (rule.severity === 'fatal') {
          next.fatalEverOccurred = true;
          next.pauseReasons = [...next.pauseReasons, reason];
        }
        log({ type: 'error_started', ...context, ruleId: e.ruleId });
      } else if (e.type === 'error_cleared' && next.activeErrors.includes(e.ruleId)) {
        next.activeErrors = next.activeErrors.filter(id => id !== e.ruleId);
        next.pauseReasons = next.pauseReasons.filter(id => id !== reason);
        log({ type: 'error_cleared', ...context, ruleId: e.ruleId });
      }
    } else if (e.type === 'pause' || e.type === 'resume') {
      if (e.type === 'pause' && !next.pauseReasons.includes(e.reason)) {
        next.pauseReasons = [...next.pauseReasons, e.reason];
        log({ type: 'paused', ...context, reason: e.reason });
      } else if (e.type === 'resume' && next.pauseReasons.includes(e.reason)) {
        next.pauseReasons = next.pauseReasons.filter(reason => reason !== e.reason);
        log({ type: 'resumed', ...context, reason: e.reason });
      }
    } else if (e.type === 'progress') {
      const duplicate = next.seenProgressIds.includes(e.progressId);
      if (!duplicate) next.seenProgressIds = [...next.seenProgressIds, e.progressId];
      const reason = duplicate ? 'duplicate_progress' : e.stepId !== initialStep || progressed ? 'wrong_step' : startedPaused || next.pauseReasons.length > 0 || fatalInBatch ? 'paused_or_fatal_batch' : null;
      if (reason) { log({ type: 'progress_rejected', ...context, stepId: e.stepId, reason }); continue; }
      progressed = true;
      next.completedStepIds = [...next.completedStepIds, e.stepId];
      next.currentStepId = next.config.steps[next.completedStepIds.length]?.id ?? null;
      log({ type: 'step_completed', ...context, stepId: e.stepId });
      if (next.currentStepId === null) return finalizeSession(next, next.elapsedMs);
    }
  }
  return freeze(next);
}
