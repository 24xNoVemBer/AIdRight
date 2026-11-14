export type ScreenId =
  | 'UI-01'
  | 'UI-02'
  | 'UI-02b'
  | 'UI-03'
  | 'UI-04'
  | 'UI-04b'
  | 'UI-04c'
  | 'UI-05'
  | 'UI-05b'
  | 'UI-06';

export type CameraStatus = 'idle' | 'requesting' | 'ready' | 'denied' | 'unavailable' | 'error';
export type MockCheckId = 'shoulders' | 'doll' | 'lighting';

export interface BatchViewModel {
  readonly screen: ScreenId;
  readonly source: 'mock';
  readonly camera: { readonly status: CameraStatus; readonly message: string };
  readonly checklist: Readonly<Record<MockCheckId, boolean>>;
  readonly countdown: { readonly value: number; readonly completed: boolean };
  readonly loadingProgress: number;
  readonly previewBlocked: boolean;
  readonly canStartCountdown: boolean;
  readonly isLocked: boolean;
}

export type UIAction =
  | {
      type:
        | 'start'
        | 'back'
        | 'request-camera'
        | 'retry-camera'
        | 'select-drowning'
        | 'positioned'
        | 'rotate-landscape'
        | 'model-loaded'
        | 'start-countdown'
        | 'play-preview';
    }
  | { type: 'mock-check'; id: MockCheckId; checked: boolean };

export type UICallback = (action: UIAction) => void;
