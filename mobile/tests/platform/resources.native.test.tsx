import React from 'react';
import { render, act, waitFor } from '@testing-library/react-native';
import { AppState } from 'react-native';
import { useTrainingWakeLock } from '../../src/platform/resources';
import * as KeepAwake from 'expo-keep-awake';

jest.mock('expo-keep-awake', () => ({ activateKeepAwakeAsync: jest.fn(), deactivateKeepAwake: jest.fn() }));
function Owner({ enabled, onError }: {enabled: boolean; onError: (error: unknown) => void}) { useTrainingWakeLock(enabled, onError); return null; }
beforeEach(() => { Object.defineProperty(AppState, 'currentState', { configurable: true, value: 'active' }); jest.clearAllMocks(); });

test('late activation is followed by release when leaving', async () => {
  let release!: () => void;
  (KeepAwake.activateKeepAwakeAsync as jest.Mock).mockImplementation(() => new Promise<void>(r => { release = r; }));
  (KeepAwake.deactivateKeepAwake as jest.Mock).mockResolvedValue(undefined);
  const view = render(<Owner enabled onError={jest.fn()} />);
  await waitFor(() => expect(KeepAwake.activateKeepAwakeAsync).toHaveBeenCalledTimes(1));
  view.rerender(<Owner enabled={false} onError={jest.fn()} />);
  await act(async () => { release(); });
  await waitFor(() => expect(KeepAwake.deactivateKeepAwake).toHaveBeenCalledWith((KeepAwake.activateKeepAwakeAsync as jest.Mock).mock.calls[0][0]));
});

test('wake acquisition errors are surfaced', async () => {
  (KeepAwake.activateKeepAwakeAsync as jest.Mock).mockRejectedValue(Error('wake failed'));
  (KeepAwake.deactivateKeepAwake as jest.Mock).mockResolvedValue(undefined);
  const onError = jest.fn(); render(<Owner enabled onError={onError} />);
  await waitFor(() => expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'wake failed' })));
});
