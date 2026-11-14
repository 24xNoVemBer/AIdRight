import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react-native';
import { Linking, Platform } from 'react-native';
import App from '../../App';
import * as platform from '../../src/platform';
import { colors } from '../../src/ui/tokens';

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaProvider: ({ children }: any) => children, SafeAreaView: View };
});
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('../../src/platform', () => ({
  CameraPreview: jest.fn(({ enabled, onStatus }: any) => {
    require('react').useEffect(() => { if (enabled) onStatus?.('ready'); }, [enabled, onStatus]);
    return null;
  }),
  getCameraPermission: jest.fn(async () => ({ granted: false, canAskAgain: true })),
  requestCameraPermission: jest.fn(async () => ({ granted: false, canAskAgain: true })),
  speakerTest: jest.fn(async () => {}),
  speak: jest.fn(async () => {}),
  stop: jest.fn(async () => {}),
  setTrainingOrientation: jest.fn(async () => {}),
  useTrainingWakeLock: jest.fn(),
  loadResults: jest.fn(async () => []),
  saveResult: jest.fn(async () => {}),
  exportResult: jest.fn(async () => 'unavailable'),
  clearResults: jest.fn(async () => {}),
}));

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  cleanup();
  jest.restoreAllMocks();
});

describe('VR05-ISS-06 / VR07-E01 Integrated Permission Recovery in App', () => {
  test('permanent camera denial (canAskAgain=false) promotes Mở Cài đặt to primary and calls Linking.openSettings once', async () => {
    const openSettingsSpy = jest.spyOn(Linking, 'openSettings').mockImplementation(async () => {});
    const requestMock = jest.mocked(platform.requestCameraPermission);
    requestMock.mockResolvedValueOnce({ granted: false, canAskAgain: false });

    render(<App />);
    await act(async () => {});

    // Navigate Welcome -> Permission
    fireEvent.press(screen.getByRole('button', { name: /bắt đầu/i }));
    expect(screen.getByText('Cho phép dùng camera')).toBeTruthy();

    // Trigger permission request resulting in permanent denial
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Cho phép camera' }));
    });

    // Verify UI-02b state
    expect(screen.getByText('Chưa có quyền camera')).toBeTruthy();
    expect(screen.getByText(/Camera chỉ dùng để xem trước khung ngắm và hỗ trợ căn chỉnh tại chỗ/i)).toBeTruthy();
    expect(screen.getByText(/Hệ thống đã ghi nhớ từ chối quyền/i)).toBeTruthy();
    expect(screen.getAllByText(/Expo Go \(hoặc First AIde\)/i).length).toBeGreaterThanOrEqual(2);

    // Verify button hierarchy: Mở Cài đặt is primary (colored brand), Thử lại is secondary
    const openSettingsBtn = screen.getByRole('button', { name: 'Mở Cài đặt' });
    const retryBtn = screen.getByRole('button', { name: 'Thử lại' });
    const cameraFreeBtn = screen.getByRole('button', { name: 'Demo không cần camera' });

    expect(openSettingsBtn).toBeTruthy();
    expect(retryBtn).toBeTruthy();
    expect(cameraFreeBtn).toBeTruthy();

    // Primary button has brand background; secondary has white background
    const settingsFlattened = Array.isArray(openSettingsBtn.props.style)
      ? Object.assign({}, ...openSettingsBtn.props.style.flat().filter(Boolean))
      : openSettingsBtn.props.style;
    const retryFlattened = Array.isArray(retryBtn.props.style)
      ? Object.assign({}, ...retryBtn.props.style.flat().filter(Boolean))
      : retryBtn.props.style;

    expect(settingsFlattened.backgroundColor).toBe(colors.brand);
    expect(retryFlattened.backgroundColor).toBe(colors.white);

    // Press Mở Cài đặt and assert Linking.openSettings called once
    expect(openSettingsSpy).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.press(openSettingsBtn);
    });
    expect(openSettingsSpy).toHaveBeenCalledTimes(1);

    // Assert no silent camera or session started
    expect(screen.queryByText(/Bước 1/i)).toBeNull();
    expect(screen.queryByText(/Căn chỉnh khung tập/i)).toBeNull();
  });

  test('rejected openSettings promise displays visible failure feedback while retry and camera-free remain operable', async () => {
    jest.spyOn(Linking, 'openSettings').mockRejectedValueOnce(new Error('Settings app unavailable'));
    const requestMock = jest.mocked(platform.requestCameraPermission);
    requestMock.mockResolvedValueOnce({ granted: false, canAskAgain: false });

    render(<App />);
    await act(async () => {});

    fireEvent.press(screen.getByRole('button', { name: /bắt đầu/i }));
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Cho phép camera' }));
    });

    const openSettingsBtn = screen.getByRole('button', { name: 'Mở Cài đặt' });
    await act(async () => {
      fireEvent.press(openSettingsBtn);
    });

    // Visible failure feedback rendered
    expect(screen.getAllByText('Không thực hiện được thao tác. Bạn có thể thử lại hoặc dùng demo không camera.').length).toBeGreaterThan(0);

    // Retry and Camera-Free still operable
    const retryBtn = screen.getByRole('button', { name: 'Thử lại' });
    const cameraFreeBtn = screen.getByRole('button', { name: 'Demo không cần camera' });
    expect(retryBtn).toBeTruthy();
    expect(cameraFreeBtn).toBeTruthy();

    // User recovers via camera-free demo
    fireEvent.press(cameraFreeBtn);
    expect(screen.getAllByText(/Bạn muốn luyện tập gì\?/i).length).toBeGreaterThan(0);
  });

  test('grant on retry after permission change navigates to expected scenario selection without silent session start', async () => {
    const requestMock = jest.mocked(platform.requestCameraPermission);
    requestMock.mockResolvedValueOnce({ granted: false, canAskAgain: false });

    render(<App />);
    await act(async () => {});

    fireEvent.press(screen.getByRole('button', { name: /bắt đầu/i }));
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Cho phép camera' }));
    });

    expect(screen.getByText('Chưa có quyền camera')).toBeTruthy();

    // Now user changed permission in system and presses Thử lại
    requestMock.mockResolvedValueOnce({ granted: true, canAskAgain: true });
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }));
    });

    // Navigates to scenario selection UI-03
    expect(screen.getAllByText(/Bạn muốn luyện tập gì\?/i).length).toBeGreaterThan(0);
    expect(requestMock).toHaveBeenCalledTimes(2);

    // No silent session or camera started
    expect(screen.queryByText(/Bước 1/i)).toBeNull();
  });

  test('P2 metadata regression: delayed permission result after Back does not update metadata or corrupt flow', async () => {
    let resolvePermission!: (val: { granted: boolean; canAskAgain: boolean }) => void;
    const pendingPromise = new Promise<{ granted: boolean; canAskAgain: boolean }>(resolve => {
      resolvePermission = resolve;
    });

    const requestMock = jest.mocked(platform.requestCameraPermission);
    requestMock.mockImplementationOnce(() => pendingPromise);

    render(<App />);
    await act(async () => {});

    // Go to UI-02
    fireEvent.press(screen.getByRole('button', { name: /bắt đầu/i }));
    expect(screen.getByText('Cho phép dùng camera')).toBeTruthy();

    // Start permission request (async pending)
    fireEvent.press(screen.getByRole('button', { name: 'Cho phép camera' }));

    // Before permission resolves, user navigates Back to UI-01 (increments generation)
    fireEvent.press(screen.getByRole('button', { name: '← Quay lại' }));
    expect(screen.getByText(/công cụ luyện tập/i)).toBeTruthy();

    // Now the stale permission promise resolves with permanent denial
    await act(async () => {
      resolvePermission({ granted: false, canAskAgain: false });
    });

    // The welcome screen must remain visible; no stale error message or navigation occurred
    expect(screen.getByText(/công cụ luyện tập/i)).toBeTruthy();
    expect(screen.queryByText(/Camera đã bị từ chối trong Cài đặt hệ thống/i)).toBeNull();
    expect(screen.queryByText('Chưa có quyền camera')).toBeNull();
  });

  test('web vs native guidance distinction on UI-02b', () => {
    // Component level render with Platform.OS = 'web'
    const origPlatform = Platform.OS;
    try {
      Platform.OS = 'web';
      const { PreparationScreen } = require('../../src/ui/PreparationScreens');
      const uiWeb = render(
        <PreparationScreen
          screen="UI-02b"
          canAskAgain={false}
          onOpenSettings={jest.fn()}
          onRetryCamera={jest.fn()}
          onCameraFreeDemo={jest.fn()}
        />
      );

      // Web cards
      expect(uiWeb.getByText('Android / Máy tính (Chrome)')).toBeTruthy();
      expect(uiWeb.getByText('iPhone (Safari / Trình duyệt)')).toBeTruthy();
      expect(uiWeb.queryByText(/Expo Go \(hoặc First AIde\)/i)).toBeNull();
      // On web, no native "Mở Cài đặt" button
      expect(uiWeb.queryByRole('button', { name: 'Mở Cài đặt' })).toBeNull();
      expect(uiWeb.getByRole('button', { name: 'Thử lại' })).toBeTruthy();
      expect(uiWeb.getByRole('button', { name: 'Demo không cần camera' })).toBeTruthy();
    } finally {
      Platform.OS = origPlatform;
    }
  });
});
