import React from 'react';
import { act, render, waitFor } from '@testing-library/react-native';
import { AppState } from 'react-native';
import { CameraPreview } from '../../src/platform/camera';
import { CameraView, Camera } from 'expo-camera';

jest.mock('expo-camera', () => { const view = Object.assign(jest.fn(() => null), { isAvailableAsync: jest.fn(async () => true) }); return { CameraView: view, Camera: { getCameraPermissionsAsync: jest.fn() } }; });
const camera = Camera as jest.Mocked<typeof Camera>;
beforeEach(() => { Object.defineProperty(AppState, 'currentState', { configurable: true, value: 'active' }); });

test('preview never requests permission and releases on background', async () => {
  camera.getCameraPermissionsAsync.mockResolvedValue({ granted: true, canAskAgain: true } as never);
  let stateChange: ((state: string) => void) | undefined;
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, listener) => { stateChange = listener as (state: string) => void; return { remove: jest.fn() }; });
  const statuses: string[] = [];
  render(<CameraPreview enabled onStatus={s => statuses.push(s)} />);
  await waitFor(() => expect(statuses).toContain('loading'));
  await act(async () => { await Promise.resolve(); });
  expect(statuses).not.toContain('error');
  expect(CameraView).toHaveBeenCalled();
  expect(statuses).toContain('loading');
  act(() => stateChange?.('background'));
  await waitFor(() => expect(statuses).toContain('idle'));
});

test('denial and permission failures are visible without mounting camera', async () => {
  jest.clearAllMocks(); camera.getCameraPermissionsAsync.mockRejectedValueOnce(Error('permission failure'));
  const statuses: string[] = [];
  render(<CameraPreview enabled onStatus={s => statuses.push(s)} />);
  await waitFor(() => expect(statuses).toContain('error'));
  expect(CameraView).not.toHaveBeenCalled();
});

test('denied permission is reported and the preview does not mount', async () => {
  jest.clearAllMocks(); camera.getCameraPermissionsAsync.mockResolvedValueOnce({ granted: false, canAskAgain: false } as never);
  const statuses: string[] = []; render(<CameraPreview enabled onStatus={s => statuses.push(s)} />);
  await waitFor(() => expect(statuses).toContain('denied')); expect(CameraView).not.toHaveBeenCalled();
});

test('unavailable camera reports unavailable without a permission request', async () => {
  jest.clearAllMocks(); (CameraView.isAvailableAsync as jest.Mock).mockResolvedValueOnce(false);
  const statuses: string[] = []; render(<CameraPreview enabled onStatus={s => statuses.push(s)} />);
  await waitFor(() => expect(statuses).toContain('unavailable'));
  expect(camera.getCameraPermissionsAsync).not.toHaveBeenCalled();
});
