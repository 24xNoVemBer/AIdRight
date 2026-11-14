export type Source = 'mock' | 'manual';
export type PauseReason = 'tracking' | 'background' | 'camera' | 'provider';
export interface Diagnostic { path: string; code: string; }
export interface ModuleConfig {
  schemaVersion: 1;
  moduleId: string;
  version: string;
  reviewStatus: 'draft';
  steps: { id: string; name: string; promptId: string; doneWhen: { operator: 'synthetic_event' } }[];
  rules: { id: string; severity: 'warning' | 'fatal'; promptId: string }[];
  prompts: { id: string; text: string }[];
  scriptIntervalMs: number;
  finishRule: { operator: 'all_steps' };
  passRule: { operator: 'not_assessed' };
}
export type ValidationResult = { ok: true; config: ModuleConfig } | { ok: false; errors: Diagnostic[] };
export interface SessionIdentity { sessionId: string; startedAt: string; }
export type SemanticEvent = {
  schemaVersion: 1; sessionId: string; eventId: string; elapsedMs: number; source: Source;
} & (
  | { type: 'progress'; stepId: string; progressId: string }
  | { type: 'error_started' | 'error_cleared'; ruleId: string }
  | { type: 'pause' | 'resume'; reason: PauseReason }
  | { type: 'tick' }
);
export interface TimelineEntry {
  type: 'session_started' | 'step_completed' | 'error_started' | 'error_cleared' | 'paused' | 'resumed' | 'input_rejected' | 'progress_rejected' | 'finalized';
  elapsedMs: number;
  eventId?: string;
  source?: Source;
  stepId?: string;
  ruleId?: string;
  reason?: string;
}
export interface SessionResult {
  sessionId: string;
  startedAt: string;
  moduleId: string;
  configVersion: string;
  configSchemaVersion: 1;
  reviewStatus: 'draft';
  completion: 'completed' | 'stopped';
  assessment: 'not_assessed';
  score: null;
  pass: null;
  fatalEverOccurred: boolean;
  elapsedMs: number;
  activeTrainingMs: number;
  completedStepIds: readonly string[];
  provenance: readonly Source[];
  timeline: readonly TimelineEntry[];
}
export interface SessionState extends SessionIdentity {
  config: ModuleConfig;
  status: 'running' | 'finalized';
  currentStepId: string | null;
  completedStepIds: readonly string[];
  pauseReasons: readonly string[];
  activeErrors: readonly string[];
  fatalEverOccurred: boolean;
  elapsedMs: number;
  activeTrainingMs: number;
  timeline: readonly TimelineEntry[];
  seenEventIds: readonly string[];
  seenProgressIds: readonly string[];
  provenance: readonly Source[];
  result: SessionResult | null;
}
export interface Clock { nowMs(): number; wallTime(): string; }
export type MockAction =
  | { type: 'next' }
  | { type: 'error_started' | 'error_cleared'; ruleId: string }
  | { type: 'pause' | 'resume'; reason: PauseReason };
export interface MockController {
  start(sessionId: string): SessionState;
  retry(sessionId: string): SessionState;
  snapshot(): SessionState;
  dispatch(batch: readonly unknown[]): SessionState;
  action(action: MockAction): SessionState;
  tick(): SessionState;
  stop(): SessionState;
}
/** Future Han adapter must validate/map observations before this semantic boundary.
 * No live producer is supported until timing, epochs, freshness and distinct events are agreed. */
export interface SemanticProvider {
  readonly provenance: Source;
  start(sessionId: string, emit: (batch: readonly unknown[]) => void): void;
  stop(): void;
}
