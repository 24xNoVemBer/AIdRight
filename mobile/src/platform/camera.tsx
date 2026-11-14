import React, { useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet } from 'react-native';
import { Camera, CameraView } from 'expo-camera';

export type CameraStatus = 'idle' | 'loading' | 'ready' | 'denied' | 'unavailable' | 'error';
export type CameraPermission = { granted: boolean; canAskAgain: boolean };
export async function getCameraPermission(): Promise<CameraPermission> { const { granted, canAskAgain } = await Camera.getCameraPermissionsAsync(); return { granted, canAskAgain }; }
export async function requestCameraPermission(): Promise<CameraPermission> { const { granted, canAskAgain } = await Camera.requestCameraPermissionsAsync(); return { granted, canAskAgain }; }
export function CameraPreview({ enabled, onStatus }: { enabled: boolean; onStatus?: (status: CameraStatus, message?: string) => void }) {
  const [foreground, setForeground] = useState(AppState.currentState === 'active' || AppState.currentState == null);
  const [mounted, setMounted] = useState(false);
  const callback = useRef(onStatus); callback.current = onStatus;
  useEffect(() => { const sub = AppState.addEventListener('change', state => setForeground(state === 'active')); return () => sub.remove(); }, []);
  useEffect(() => {
    let alive = true; setMounted(false);
    if (!enabled || !foreground) { callback.current?.('idle'); return () => { alive = false; }; }
    callback.current?.('loading');
    CameraView.isAvailableAsync().then(async available => { if (!alive) return; if (!available) { callback.current?.('unavailable'); return; } const permission = await getCameraPermission(); if (!alive) return; if (!permission.granted) callback.current?.('denied'); else setMounted(true); }).catch(error => { if (alive) callback.current?.('error', String(error)); });
    return () => { alive = false; };
  }, [enabled, foreground]);
  if (!enabled || !foreground || !mounted) return null;
  return <CameraView style={StyleSheet.absoluteFill} facing="back" active onCameraReady={() => callback.current?.('ready')} onMountError={event => { setMounted(false); callback.current?.('error', event.message); }} />;
}
