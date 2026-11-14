import { CameraController } from './camera';
import { renderScreen } from './screens';
import type { BatchViewModel, MockCheckId, ScreenId, UIAction } from './view-model';

function playBeep() {
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      const ctx = new AudioContextClass();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    }
  } catch {
    // AudioContext blocked or unsupported
  }
}

/** Mock navigation only: never interprets camera frames or medical signals. */
export function mountApp(root: HTMLElement): () => void {
  let screen: ScreenId = 'UI-01';
  // Default to Frame 23:2 initial state (shoulders unverified, doll and lighting ready)
  const checklist: Record<MockCheckId, boolean> = { shoulders: false, doll: true, lighting: true };
  let countdownValue = 3;
  let loadingProgress = 60;
  let completed = false;
  let countdownTimer: ReturnType<typeof setInterval> | undefined;
  let loadingTimer: ReturnType<typeof setTimeout> | undefined;
  let lockTimer: ReturnType<typeof setTimeout> | undefined;
  let revision = 0;
  let disposed = false;
  let previewBlocked = false;
  let previewAttempt = 0;

  const video = document.createElement('video');
  video.autoplay = true;
  video.muted = true;
  video.playsInline = true;
  video.setAttribute('aria-label', 'Xem trước camera, không nhận diện AI');

  const camera = new CameraController(() => {
    if (camera.status !== 'ready' && screen === 'UI-06' && !completed) {
      cancelCountdown();
      screen = 'UI-05';
    }
    render();
  });

  function cancelCountdown() {
    clearInterval(countdownTimer);
    countdownTimer = undefined;
  }

  function cancelLoading() {
    clearTimeout(loadingTimer);
    loadingTimer = undefined;
  }

  function cancelLock() {
    clearTimeout(lockTimer);
    lockTimer = undefined;
  }

  function stopCamera() {
    previewAttempt++;
    camera.stop();
    video.srcObject = null;
    previewBlocked = false;
  }

  function playPreview() {
    const attempt = ++previewAttempt;
    const stream = camera.stream;
    void video.play().then(() => {
      if (!disposed && attempt === previewAttempt && camera.stream === stream && previewBlocked) {
        previewBlocked = false;
        render();
      }
    }).catch(() => {
      if (
        !disposed &&
        attempt === previewAttempt &&
        camera.stream === stream &&
        !previewBlocked &&
        camera.status === 'ready' &&
        (screen === 'UI-05' || screen === 'UI-05b' || screen === 'UI-06')
      ) {
        previewBlocked = true;
        render();
      }
    });
  }

  function checkOrientationAndProceed() {
    const isLandscape = window.innerWidth > window.innerHeight;
    if (isLandscape) {
      startLoadingModel();
    } else {
      screen = 'UI-04b';
      render();
    }
  }

  function startLoadingModel() {
    screen = 'UI-04c';
    loadingProgress = 60;
    render();
    void camera.request();

    cancelLoading();
    loadingTimer = setTimeout(() => {
      if (disposed || screen !== 'UI-04c') return;
      loadingProgress = 100;
      render();
      loadingTimer = setTimeout(() => {
        if (disposed || screen !== 'UI-04c') return;
        screen = 'UI-05';
        render();
      }, 400);
    }, 600);
  }

  function evaluateCalibrationLock() {
    const allSatisfied = Object.values(checklist).every(Boolean);
    if (allSatisfied && screen === 'UI-05') {
      screen = 'UI-05b';
      cancelLock();
      lockTimer = setTimeout(() => {
        if (!disposed && screen === 'UI-05b') {
          triggerCountdown();
        }
      }, 2000);
    } else if (!allSatisfied && screen === 'UI-05b') {
      cancelLock();
      screen = 'UI-05';
    }
  }

  function triggerCountdown() {
    cancelLock();
    cancelCountdown();
    screen = 'UI-06';
    countdownValue = 3;
    completed = false;
    render();

    const startedAt = performance.now();
    countdownTimer = setInterval(() => {
      countdownValue = Math.max(0, 3 - Math.floor((performance.now() - startedAt) / 1000));
      if (countdownValue <= 0) {
        cancelCountdown();
        completed = true;
        stopCamera();
        root.dispatchEvent(new CustomEvent('first-aide:countdown-complete', { bubbles: true }));
      }
      render();
    }, 1000);
  }

  function render() {
    if (disposed) return;
    const focusedId = document.activeElement?.id;
    const oldScreen = root.querySelector('main')?.getAttribute('data-screen');

    const isCalibrationOrCountdown =
      screen === 'UI-05' || screen === 'UI-05b' || screen === 'UI-06';

    const allChecked = Object.values(checklist).every(Boolean);

    const snapshot: BatchViewModel = {
      screen,
      source: 'mock',
      camera: { status: camera.status, message: camera.message },
      checklist: { ...checklist },
      countdown: { value: countdownValue, completed },
      loadingProgress,
      previewBlocked,
      canStartCountdown:
        camera.status === 'ready' && !previewBlocked && allChecked,
      isLocked: screen === 'UI-05b',
    };

    const currentRevision = ++revision;
    root.replaceChildren(
      renderScreen(
        snapshot,
        (action) => {
          if (currentRevision === revision && !disposed) dispatch(action);
        },
        video
      )
    );

    if (camera.stream && isCalibrationOrCountdown) {
      if (video.srcObject !== camera.stream) {
        video.srcObject = camera.stream;
        playPreview();
      }
    } else {
      video.srcObject = null;
    }

    if (oldScreen && oldScreen !== screen) {
      root.querySelector<HTMLElement>('h1')?.focus();
    } else if (focusedId) {
      document.getElementById(focusedId)?.focus();
    }
  }

  function dispatch(action: UIAction) {
    switch (action.type) {
      case 'start':
        if (screen !== 'UI-01') return;
        screen = 'UI-02';
        break;

      case 'back': {
        cancelCountdown();
        cancelLoading();
        cancelLock();
        completed = false;
        countdownValue = 3;

        const previous: Record<ScreenId, ScreenId> = {
          'UI-01': 'UI-01',
          'UI-02': 'UI-01',
          'UI-02b': 'UI-02',
          'UI-03': 'UI-02',
          'UI-04': 'UI-03',
          'UI-04b': 'UI-04',
          'UI-04c': 'UI-04',
          'UI-05': 'UI-04',
          'UI-05b': 'UI-05',
          'UI-06': 'UI-05',
        };

        const targetScreen = previous[screen];
        if (targetScreen === 'UI-04' || targetScreen === 'UI-03' || targetScreen === 'UI-02' || targetScreen === 'UI-01') {
          stopCamera();
        }
        screen = targetScreen;
        render();
        if (screen === 'UI-05' || screen === 'UI-05b') {
          void camera.request();
        }
        return;
      }

      case 'request-camera': {
        if (screen !== 'UI-02') return;
        void camera.request().then((ready) => {
          if (!disposed && screen === 'UI-02') {
            screen = ready ? 'UI-03' : 'UI-02b';
            render();
          }
        });
        return;
      }

      case 'retry-camera': {
        if (screen !== 'UI-02b' && screen !== 'UI-02') return;
        void camera.request().then((ready) => {
          if (!disposed && (screen === 'UI-02b' || screen === 'UI-02')) {
            if (ready) {
              screen = 'UI-03';
            } else {
              screen = 'UI-02b';
            }
            render();
          }
        });
        return;
      }

      case 'select-drowning':
        if (screen !== 'UI-03') return;
        screen = 'UI-04';
        break;

      case 'positioned':
        if (screen !== 'UI-04') return;
        playBeep();
        checkOrientationAndProceed();
        return;

      case 'rotate-landscape':
        if (screen !== 'UI-04b') return;
        startLoadingModel();
        return;

      case 'model-loaded':
        if (screen !== 'UI-04c') return;
        cancelLoading();
        screen = 'UI-05';
        break;

      case 'mock-check':
        if (screen !== 'UI-05' && screen !== 'UI-05b') return;
        checklist[action.id] = action.checked;
        evaluateCalibrationLock();
        break;

      case 'play-preview':
        playPreview();
        return;

      case 'start-countdown': {
        if (
          (screen !== 'UI-05' && screen !== 'UI-05b') ||
          camera.status !== 'ready' ||
          previewBlocked ||
          !Object.values(checklist).every(Boolean)
        ) {
          return;
        }
        triggerCountdown();
        return;
      }
    }
    render();
  }

  function suspend() {
    cancelCountdown();
    cancelLoading();
    cancelLock();
    stopCamera();
    if (screen !== 'UI-01') screen = 'UI-02';
    render();
  }

  const onOrientationChange = () => {
    if (screen === 'UI-04b' && window.innerWidth > window.innerHeight) {
      startLoadingModel();
    }
  };

  const onVisibility = () => {
    if (document.hidden) suspend();
  };

  window.addEventListener('resize', onOrientationChange);
  window.addEventListener('orientationchange', onOrientationChange);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', suspend);

  render();

  return () => {
    disposed = true;
    cancelCountdown();
    cancelLoading();
    cancelLock();
    stopCamera();
    window.removeEventListener('resize', onOrientationChange);
    window.removeEventListener('orientationchange', onOrientationChange);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pagehide', suspend);
    root.replaceChildren();
  };
}
