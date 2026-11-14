import type { Diagnostic, ModuleConfig, ValidationResult } from './types.ts';

export function freeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validateConfig(input: unknown): ValidationResult {
  const errors: Diagnostic[] = [];
  const fail = (path: string, code: string) => { errors.push({ path, code }); };
  function shape(value: unknown, keys: string[], path: string): value is Record<string, unknown> {
    if (!isRecord(value)) { fail(path, 'expected_object'); return false; }
    for (const key of Object.keys(value)) if (!keys.includes(key)) fail(`${path}.${key}`, 'unsupported_field');
    for (const key of keys) if (!Object.hasOwn(value, key)) fail(`${path}.${key}`, 'required');
    return true;
  }
  function text(value: unknown, path: string) { if (!isText(value)) fail(path, 'expected_nonempty_string'); }
  function operator(value: unknown, expected: string, path: string) {
    if (shape(value, ['operator'], path) && value.operator !== expected) fail(`${path}.operator`, 'unsupported_operator');
  }
  function list(value: unknown, path: string, keys: string[]): Record<string, unknown>[] {
    if (!Array.isArray(value)) { fail(path, 'expected_array'); return []; }
    const ids = new Set<string>();
    return value.filter((item, i) => {
      const p = `${path}[${i}]`;
      if (!shape(item, keys, p)) return false;
      text(item.id, `${p}.id`);
      if (isText(item.id)) {
        if (ids.has(item.id)) fail(`${p}.id`, 'duplicate_id');
        ids.add(item.id);
      }
      return true;
    });
  }
  if (!shape(input, ['schemaVersion', 'moduleId', 'version', 'reviewStatus', 'steps', 'rules', 'prompts', 'scriptIntervalMs', 'finishRule', 'passRule'], '$')) return { ok: false, errors };
  if (input.schemaVersion !== 1) fail('$.schemaVersion', 'unsupported_version');
  if (input.reviewStatus !== 'draft') fail('$.reviewStatus', 'draft_only');
  text(input.moduleId, '$.moduleId');
  text(input.version, '$.version');
  if (typeof input.scriptIntervalMs !== 'number' || !Number.isFinite(input.scriptIntervalMs) || input.scriptIntervalMs <= 0) fail('$.scriptIntervalMs', 'expected_positive_finite_ms');
  const prompts = list(input.prompts, '$.prompts', ['id', 'text']);
  prompts.forEach((p, i) => text(p.text, `$.prompts[${i}].text`));
  const promptIds = prompts.map(p => p.id);
  const steps = list(input.steps, '$.steps', ['id', 'name', 'promptId', 'doneWhen']);
  if (steps.length === 0) fail('$.steps', 'at_least_one_step');
  steps.forEach((s, i) => {
    text(s.name, `$.steps[${i}].name`);
    text(s.promptId, `$.steps[${i}].promptId`);
    if (!promptIds.includes(s.promptId)) fail(`$.steps[${i}].promptId`, 'unknown_prompt');
    operator(s.doneWhen, 'synthetic_event', `$.steps[${i}].doneWhen`);
  });
  const rules = list(input.rules, '$.rules', ['id', 'severity', 'promptId']);
  rules.forEach((r, i) => {
    if (r.severity !== 'warning' && r.severity !== 'fatal') fail(`$.rules[${i}].severity`, 'unsupported_severity');
    text(r.promptId, `$.rules[${i}].promptId`);
    if (!promptIds.includes(r.promptId)) fail(`$.rules[${i}].promptId`, 'unknown_prompt');
  });
  operator(input.finishRule, 'all_steps', '$.finishRule');
  operator(input.passRule, 'not_assessed', '$.passRule');
  if (errors.length) return { ok: false, errors };
  // Copy the JSON-shaped schema so caller mutation cannot rewrite an active session.
  const config: ModuleConfig = {
    schemaVersion: 1, moduleId: input.moduleId as string, version: input.version as string, reviewStatus: 'draft',
    steps: steps.map(s => ({ id: s.id as string, name: s.name as string, promptId: s.promptId as string, doneWhen: { operator: 'synthetic_event' } })),
    rules: rules.map(r => ({ id: r.id as string, severity: r.severity as 'warning' | 'fatal', promptId: r.promptId as string })),
    prompts: prompts.map(p => ({ id: p.id as string, text: p.text as string })),
    scriptIntervalMs: input.scriptIntervalMs as number,
    finishRule: { operator: 'all_steps' }, passRule: { operator: 'not_assessed' },
  };
  return { ok: true, config: freeze(config) };
}

export const DEMO_CONFIG: ModuleConfig = freeze({
  schemaVersion: 1, moduleId: 'drowning-synthetic-demo', version: '0.1.0-draft', reviewStatus: 'draft',
  steps: [
    { id: 'check', name: 'Kiểm tra phản ứng', promptId: 'demo_step', doneWhen: { operator: 'synthetic_event' } },
    { id: 'call', name: 'Gọi 115', promptId: 'demo_step', doneWhen: { operator: 'synthetic_event' } },
    { id: 'airway', name: 'Ngửa đầu, nâng cằm', promptId: 'demo_step', doneWhen: { operator: 'synthetic_event' } },
    { id: 'breaths', name: '5 hơi thổi đầu tiên', promptId: 'demo_step', doneWhen: { operator: 'synthetic_event' } },
    { id: 'cycle', name: '30 ép : 2 thổi', promptId: 'demo_step', doneWhen: { operator: 'synthetic_event' } },
  ],
  rules: [
    { id: 'demo_warning', severity: 'warning', promptId: 'demo_warning_prompt' },
    { id: 'demo_fatal', severity: 'fatal', promptId: 'demo_fatal_prompt' },
  ],
  prompts: [
    { id: 'demo_step', text: 'Synthetic demonstration step; no action measured or assessed.' },
    { id: 'demo_warning_prompt', text: 'Synthetic warning demonstration.' },
    { id: 'demo_fatal_prompt', text: 'Synthetic interruption; clear this reason to continue the demo.' },
  ],
  scriptIntervalMs: 1000,
  finishRule: { operator: 'all_steps' }, passRule: { operator: 'not_assessed' },
});
