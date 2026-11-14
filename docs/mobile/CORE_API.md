# Pure mock core API — DRAFT, non-clinical

M0-CORE contract, published before implementation. Import from `mobile/src/core/index.ts` (consumer bundlers may omit `.ts`). No React, camera, speech, persistence, or native imports. Historical browser-only/B1a ownership proposals are superseded by the explicit M0-CORE dispatch. This does not approve clinical content or Han's contract.

```ts
export function validateConfig(input: unknown): ValidationResult;
export const DEMO_CONFIG: ModuleConfig;
export function startSession(config: unknown, identity: SessionIdentity): SessionState;
export function reduceSession(state: SessionState, batch: readonly unknown[]): SessionState;
export function finalizeSession(state: SessionState, elapsedMs: number): SessionState;
export function createMockController(config: unknown, clock: Clock): MockController;
```

`ValidationResult = { ok:true; config:ModuleConfig } | { ok:false; errors:Diagnostic[] }`;
`Diagnostic = { path:string; code:string }`. Invalid start/config throws `Error`; malformed events produce timeline diagnostics without progress.

```ts
type Source = 'mock' | 'manual';
interface Clock { nowMs(): number; wallTime(): string; }
interface SessionIdentity { sessionId:string; startedAt:string; }
type MockAction =
  | { type:'next' }
  | { type:'error_started' | 'error_cleared'; ruleId:string }
  | { type:'pause' | 'resume'; reason:'tracking' | 'background' | 'camera' | 'provider' };
interface MockController {
  start(sessionId:string): SessionState;
  retry(sessionId:string): SessionState;
  snapshot(): SessionState;
  dispatch(batch: readonly unknown[]): SessionState;
  action(action:MockAction): SessionState;
  tick(): SessionState;
  stop(): SessionState;
}
interface SemanticProvider {
  readonly provenance: 'mock' | 'manual';
  start(sessionId:string, emit:(batch:readonly unknown[])=>void): void;
  stop(): void;
}
```

Event envelope: `{schemaVersion:1, sessionId, eventId, elapsedMs, source}`. Payload union: `{type:'progress',stepId,progressId}`, `{type:'error_started'|'error_cleared',ruleId}`, `{type:'pause'|'resume',reason}`, or `{type:'tick'}`. IDs are nonempty strings; elapsed is finite, nonnegative and never decreases. Event and progress IDs deduplicate session-wide. Only current-step progress while running advances one step; progress IDs describe synthetic actions, never physical breaths or compressions. Unknown fields/types/sources are rejected. A fatal activation anywhere in a valid batch blocks all progression in that batch, even if also cleared; a batch that starts paused cannot progress. Late callbacks must retain their captured session ID.

Config shape: `{schemaVersion:1,moduleId,version,reviewStatus:'draft',steps:[{id,name,promptId,doneWhen:{operator:'synthetic_event'}}],rules:[{id,severity:'warning'|'fatal',promptId}],prompts:[{id,text}],scriptIntervalMs,finishRule:{operator:'all_steps'},passRule:{operator:'not_assessed'}}`. All fields required; unsupported fields/operators, duplicate IDs, unknown prompt refs and nonpositive/nonfinite script intervals fail. Config is copied/frozen on validation. No confidence, physical count, medical threshold, or scoring operator is supported.

State exposes `sessionId`, `startedAt`, `config`, `status:'running'|'finalized'`, `currentStepId`, `completedStepIds`, `pauseReasons`, `activeErrors`, `fatalEverOccurred`, `elapsedMs`, `activeTrainingMs`, `timeline`, `seenEventIds`, `seenProgressIds`, `result`. Final result includes module/config version, timeline, source provenance, `completion:'completed'|'stopped'`, `assessment:'not_assessed'`, `score:null`, `pass:null`. Fatal-ever is separately retained and a pass is never emitted. Warnings start/clear independently and do not pause; fatal reasons use `fatal:<ruleId>`. Stop/finalize is idempotent and freezes results against late events. Retry requires a previously unused session ID on this controller. Caller owns persistent/global session-ID uniqueness.

```ts
import { createMockController, DEMO_CONFIG } from '../../core/index.ts';
const demo = createMockController(DEMO_CONFIG, {
  nowMs: () => performance.now(),
  wallTime: () => new Date().toISOString(),
});
demo.start('unique-session-1');
demo.action({ type:'next' }); // synthetic step, not correctness
demo.action({ type:'error_started', ruleId:'demo_fatal' });
demo.action({ type:'pause', reason:'tracking' });
demo.action({ type:'error_cleared', ruleId:'demo_fatal' }); // tracking remains
demo.action({ type:'resume', reason:'tracking' });
demo.tick(); // at most one scripted step after active interval; no catch-up
const result = demo.stop().result;
```

Root integration owns timer/foreground cleanup and rerendering snapshots. Call `tick()` from an owned timer; no internal scheduler exists. Paused time never accumulates script progress; each resume resets the script interval. Background the controller before native teardown, explicitly resume after recovery. `snapshot()` before start throws. The provider interface is only a future adapter seam: Han's raw observations require a separately agreed runtime validator, clock/epoch mapping, freshness/gap policy and distinct-event contract before any live provider is introduced. Never label this mock interface or camera preview as working CV.
