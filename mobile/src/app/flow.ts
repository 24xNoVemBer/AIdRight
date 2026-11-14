export type Scenario = 'drowning' | 'seizure';
export type CheckId = 'shoulders' | 'doll' | 'lighting';
export type Screen =
  | 'UI-01' | 'UI-02' | 'UI-02b' | 'UI-03' | 'UI-04' | 'UI-04b'
  | 'UI-04c' | 'UI-05' | 'UI-05b' | 'UI-06' | 'UI-10a'
  | 'training' | 'completed' | 'interrupted' | 'results' | 'history' | 'future';

export interface Flow {
  readonly screen: Screen;
  readonly scenario: Scenario;
  readonly cameraFree: boolean;
  readonly checks: Readonly<Record<CheckId, boolean>>;
  readonly generation: number;
}

export type FlowAction =
  | { type: 'start' | 'camera-free' | 'prepared' | 'rotated'
      | 'suspend' | 'home' | 'back' | 'completed' | 'interrupt' | 'continue'
      | 'results' | 'retry' | 'history' | 'future' }
  | { type: 'permission'; granted: boolean; generation: number }
  | { type: 'choose'; scenario: Scenario }
  | { type: 'check'; id: CheckId; checked: boolean }
  | { type: 'lock-ready' | 'countdown-done' | 'resources-ready'; generation: number };

const emptyChecks = (): Record<CheckId, boolean> => ({ shoulders: false, doll: false, lighting: false });

export function createFlow(): Flow {
  return { screen: 'UI-01', scenario: 'drowning', cameraFree: false, checks: emptyChecks(), generation: 0 };
}

export function transition(flow: Flow, action: FlowAction): Flow {
  const at = (...screens: Screen[]) => screens.includes(flow.screen);
  const move = (screen: Screen, extra: Partial<Flow> = {}): Flow => ({ ...flow, screen, ...extra });
  switch (action.type) {
    case 'start':
      return at('UI-01') ? move('UI-02', { generation: flow.generation + 1 }) : flow;
    case 'permission':
      if (!at('UI-02', 'UI-02b') || action.generation !== flow.generation) return flow;
      return move(action.granted ? 'UI-03' : 'UI-02b', { cameraFree: false });
    case 'camera-free':
      return at('UI-02', 'UI-02b', 'UI-04c', 'UI-05', 'UI-05b')
        ? move(at('UI-02', 'UI-02b') ? 'UI-03' : 'UI-05', {
            cameraFree: true, checks: emptyChecks(), generation: flow.generation + 1,
          }) : flow;
    case 'choose':
      return at('UI-03') ? move(action.scenario === 'seizure' ? 'UI-10a' : 'UI-04', {
        scenario: action.scenario, checks: emptyChecks(), generation: flow.generation + 1,
      }) : flow;
    case 'prepared':
      return at('UI-04', 'UI-10a') ? move('UI-04b') : flow;
    case 'rotated':
      return at('UI-04b') ? move('UI-04c') : flow;
    case 'resources-ready':
      return at('UI-04c') && action.generation === flow.generation ? move('UI-05', { checks: emptyChecks() }) : flow;
    case 'check': {
      if (!at('UI-05', 'UI-05b')) return flow;
      if (flow.checks[action.id] === action.checked) return flow;
      const checks = { ...flow.checks, [action.id]: action.checked };
      return move(Object.values(checks).every(Boolean) ? 'UI-05b' : 'UI-05', { checks, generation: flow.generation + 1 });
    }
    case 'lock-ready':
      return at('UI-05b') && flow.generation === action.generation && Object.values(flow.checks).every(Boolean)
        ? move('UI-06') : flow;
    case 'countdown-done':
      return at('UI-06') && flow.generation === action.generation ? move('training') : flow;
    case 'suspend':
      return at('UI-05', 'UI-05b', 'UI-06') ? move('UI-05', {
        checks: emptyChecks(), generation: flow.generation + 1,
      }) : flow;
    case 'completed':
      return at('training') ? move('completed') : flow;
    case 'interrupt':
      return at('training') ? move('interrupted') : flow;
    case 'continue':
      return at('interrupted') ? move('training') : flow;
    case 'results':
      return at('completed', 'interrupted') ? move('results') : flow;
    case 'retry':
      return at('results') ? move('UI-05', { checks: emptyChecks(), generation: flow.generation + 1 }) : flow;
    case 'history':
      return at('UI-03', 'results') ? move('history') : flow;
    case 'future':
      return at('UI-03') ? move('future') : flow;
    case 'home':
      return move('UI-03', { checks: emptyChecks(), generation: flow.generation + 1 });
    case 'back': {
      const previous: Partial<Record<Screen, Screen>> = {
        'UI-02': 'UI-01', 'UI-02b': 'UI-02', 'UI-03': 'UI-01', 'UI-04': 'UI-03',
        'UI-10a': 'UI-03', 'UI-04b': flow.scenario === 'seizure' ? 'UI-10a' : 'UI-04',
        'UI-04c': 'UI-04b', 'UI-05': flow.scenario === 'seizure' ? 'UI-10a' : 'UI-04',
        'UI-05b': 'UI-05', 'UI-06': 'UI-05', history: 'UI-03', future: 'UI-03',
      };
      return previous[flow.screen] ? move(previous[flow.screen]!, {
        checks: emptyChecks(), generation: flow.generation + 1,
      }) : flow;
    }
  }
}

export function isCameraRegion(screen: Screen): boolean {
  return ['UI-04c', 'UI-05', 'UI-05b', 'UI-06', 'training', 'interrupted'].includes(screen);
}
