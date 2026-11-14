import { useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import * as Orientation from 'expo-screen-orientation';
import * as KeepAwake from 'expo-keep-awake';
import { createOrientationController } from './policy';

export const setTrainingOrientation = createOrientationController(async training => {
  if (Platform.OS !== 'web') await Orientation.lockAsync(training ? Orientation.OrientationLock.LANDSCAPE : Orientation.OrientationLock.PORTRAIT_UP);
});
let nextTag = 0;
export function useTrainingWakeLock(enabled: boolean, onError?: (error: unknown) => void) {
  const [foreground, setForeground] = useState(AppState.currentState === 'active' || AppState.currentState == null);
  const callback = useRef(onError); callback.current = onError;
  const tag = useRef(`first-aide-${++nextTag}`).current;
  const tail = useRef<Promise<void>>(Promise.resolve());
  useEffect(() => { const sub = AppState.addEventListener('change', state => setForeground(state === 'active')); return () => sub.remove(); }, []);
  useEffect(() => {
    if (!enabled || !foreground) return;
    let alive = true;
    tail.current = tail.current.catch(() => {}).then(async () => { if (alive) await KeepAwake.activateKeepAwakeAsync(tag); }).catch(error => { callback.current?.(error); });
    return () => { alive = false; tail.current = tail.current.catch(() => {}).then(() => KeepAwake.deactivateKeepAwake(tag)).catch(error => { callback.current?.(error); }); };
  }, [enabled, foreground, tag]);
}
