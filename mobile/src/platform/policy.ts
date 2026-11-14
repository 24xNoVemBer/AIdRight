import type { SessionResult } from '../core/types.ts';

type OrientationPort = (training: boolean) => Promise<void>;
export function createOrientationController(lock: OrientationPort) {
  let tail: Promise<void> = Promise.resolve();
  return (training: boolean) => { const current = tail.catch(() => {}).then(() => lock(training)); tail = current; return current; };
}

type AudioPort = { stop(): Promise<void>; cue(): Promise<void>; speech(text: string): Promise<void> };
export function createAudioService(port: AudioPort) {
  let generation = 0;
  let fatal = false;
  let stopTail: Promise<void> = Promise.resolve();
  function halt() { const next = stopTail.catch(() => {}).then(() => port.stop()); stopTail = next; return next; }
  async function stop() { generation++; fatal = false; await halt(); }
  async function start(run: () => Promise<void>, priority: 'normal' | 'fatal') {
    if (fatal && priority === 'normal') return;
    const current = ++generation; fatal = priority === 'fatal';
    try { await halt(); if (current === generation) await run(); }
    finally { if (current === generation) fatal = false; }
  }
  return { stop, speakerTest: () => start(() => port.cue(), 'normal'), speak: (text: string, priority: 'normal' | 'fatal' = 'normal') => start(() => port.speech(text), priority) };
}

type StorePort = { read(): Promise<string | null>; write(value: string): Promise<void>; clear(): Promise<void>; share(value: string): Promise<boolean> };
const text = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const number = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const obj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const keys = (v: Record<string, unknown>, allowed: string[]) => Object.keys(v).every(k => allowed.includes(k));
const entryTypes = ['session_started','step_completed','error_started','error_cleared','paused','resumed','input_rejected','progress_rejected','finalized'];
function validResult(value: unknown): value is SessionResult {
  if (!obj(value) || !keys(value, ['sessionId','startedAt','moduleId','configVersion','configSchemaVersion','reviewStatus','completion','assessment','score','pass','fatalEverOccurred','elapsedMs','activeTrainingMs','completedStepIds','provenance','timeline'])) return false;
  return text(value.sessionId) && text(value.startedAt) && text(value.moduleId) && text(value.configVersion) && value.configSchemaVersion === 1 && value.reviewStatus === 'draft' && (value.completion === 'completed' || value.completion === 'stopped') && value.assessment === 'not_assessed' && value.score === null && value.pass === null && typeof value.fatalEverOccurred === 'boolean' && number(value.elapsedMs) && number(value.activeTrainingMs) && value.activeTrainingMs <= value.elapsedMs && Array.isArray(value.completedStepIds) && value.completedStepIds.every(text) && Array.isArray(value.provenance) && value.provenance.every(x => x === 'mock' || x === 'manual') && Array.isArray(value.timeline) && value.timeline.every(e => obj(e) && keys(e, ['type','elapsedMs','eventId','source','stepId','ruleId','reason']) && typeof e.type === 'string' && entryTypes.includes(e.type) && number(e.elapsedMs) && ['eventId','stepId','ruleId','reason'].every(k => e[k] === undefined || text(e[k])) && (e.source === undefined || e.source === 'mock' || e.source === 'manual'));
}
export function createResultStore(port: StorePort) {
  let tail: Promise<unknown> = Promise.resolve();
  function exclusive<T>(fn: () => Promise<T>): Promise<T> { const result = tail.catch(() => {}).then(fn); tail = result; return result; }
  async function read() { const raw = await port.read(); if (raw === null) return []; let data: unknown; try { data = JSON.parse(raw); } catch { throw Error('Invalid stored results'); } if (!obj(data) || !keys(data, ['version','results']) || data.version !== 1 || !Array.isArray(data.results) || !data.results.every(validResult)) throw Error('Invalid stored results'); return data.results as SessionResult[]; }
  function validate(result: SessionResult) { if (!validResult(result)) throw Error('Invalid result'); }
  return {
    loadResults: () => exclusive(read),
    saveResult: (result: SessionResult) => exclusive(async () => { validate(result); const results = await read(); if (!results.some(r => r.sessionId === result.sessionId)) await port.write(JSON.stringify({ version: 1, results: [...results, result] })); }),
    clearResults: () => exclusive(() => port.clear()),
    exportResult: (result: SessionResult) => exclusive(async () => { validate(result); return (await port.share(JSON.stringify({ version: 1, result }))) ? 'shared' as const : 'unavailable' as const; }),
  };
}
