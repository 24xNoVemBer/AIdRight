import React from 'react';
import { act, fireEvent, render, screen, cleanup } from '@testing-library/react-native';
import { AppState, Dimensions } from 'react-native';
import App from '../../App';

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
  speakerTest: jest.fn(async () => {}), speak: jest.fn(async () => {}), stop: jest.fn(async () => {}),
  setTrainingOrientation: jest.fn(async () => {}), useTrainingWakeLock: jest.fn(),
  loadResults: jest.fn(async () => []), saveResult: jest.fn(async () => {}),
  exportResult: jest.fn(async () => 'unavailable'), clearResults: jest.fn(async () => {}),
}));

let appStateListeners: ((state: any) => void)[];
beforeEach(() => {
  jest.useFakeTimers();
  Object.defineProperty(AppState, 'currentState', { configurable: true, value: 'active' });
  appStateListeners = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, callback) => {
    appStateListeners.push(callback);
    return { remove: () => { appStateListeners = appStateListeners.filter(item => item !== callback); } };
  });
  Dimensions.set({ window: { width: 844, height: 390, scale: 1, fontScale: 1 }, screen: { width: 844, height: 390, scale: 1, fontScale: 1 } });
});
afterEach(() => { cleanup(); jest.useRealTimers(); jest.clearAllMocks(); jest.restoreAllMocks(); });

async function ready(scenario: 'drowning' | 'seizure' = 'drowning', camera = false) {
  render(<App />);
  await act(async () => {});
  fireEvent.press(screen.getByText('Bắt đầu'));
  if (camera) await act(async () => { fireEvent.press(screen.getByRole('button', { name: 'Cho phép camera' })); });
  else fireEvent.press(screen.getByText('Demo không cần camera'));
  fireEvent.press(screen.getByText(scenario === 'drowning' ? 'Chọn đuối nước' : 'Chọn demo co giật'));
  await act(async () => { fireEvent.press(screen.getByText(scenario === 'drowning' ? 'Đã đặt xong · Tiếp tục' : 'Tiếp tục')); });
  await act(async () => { jest.advanceTimersByTime(700); });
  for (const name of [/Thấy vai và nửa người trên/, /Búp bê trong khung/, /Đủ sáng/]) fireEvent.press(screen.getByText(name));
  await act(async () => { jest.advanceTimersByTime(2000); });
  await act(async () => { jest.advanceTimersByTime(3000); });
}

test('a full camera-free scripted session reaches an unassessed result with fatal history and can retry', async () => {
  await ready();
  await act(async () => { jest.advanceTimersByTime(40000); });
  fireEvent.press(screen.getByText('Xem kết quả'));
  expect(screen.getAllByText(/Chưa đánh giá|Chưa được đánh giá/i).length).toBeGreaterThan(0);
  expect(screen.queryByText('ĐẠT')).toBeNull();
  expect(require('../../src/platform').saveResult).toHaveBeenCalledTimes(1);
  fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }));
  expect(screen.getByText('Căn chỉnh khung tập')).toBeTruthy();
  expect(screen.queryByText('9:41')).toBeNull();
});

test('permission rejection is recoverable and does not silently start a camera session', async () => {
  render(<App />); await act(async () => {});
  fireEvent.press(screen.getByText('Bắt đầu'));
  await act(async () => { fireEvent.press(screen.getByRole('button', { name: 'Cho phép camera' })); });
  expect(screen.getByText('Chưa có quyền camera')).toBeTruthy();
  expect(require('../../src/platform').requestCameraPermission).toHaveBeenCalledTimes(1);
  fireEvent.press(screen.getByText('Demo không cần camera'));
  expect(screen.getByText('Bạn muốn luyện tập gì?')).toBeTruthy();
});

test('background time cannot advance training and foreground requires explicit resume', async () => {
  await ready();
  await act(async () => { appStateListeners.forEach(callback => callback('background')); });
  await act(async () => { jest.advanceTimersByTime(60000); });
  expect(screen.getByText('Kiểm tra phản ứng')).toBeTruthy();
  await act(async () => { appStateListeners.forEach(callback => callback('active')); });
  expect(screen.getByText('Tiếp tục sau khi quay lại')).toBeTruthy();
  fireEvent.press(screen.getByText('Tiếp tục sau khi quay lại'));
  expect(screen.queryByText('Tiếp tục sau khi quay lại')).toBeNull();
});

test('fatal clearance does not release overlapping tracking pause in the integrated UI', async () => {
  await ready();
  fireEvent.press(screen.getByText('Điều khiển thử nghiệm nội bộ'));
  fireEvent.press(screen.getByText('Bắt đầu lỗi nghiêm trọng mô phỏng'));
  fireEvent.press(screen.getByText('Mô phỏng mất theo dõi'));
  fireEvent.press(screen.getByText('Xác nhận đã sửa lỗi mô phỏng'));
  expect(screen.getByText(/Mất theo dõi · Đã tạm dừng/)).toBeTruthy();
  fireEvent.press(screen.getByText('Bước tiếp theo (mô phỏng)'));
  expect(screen.getByText('Kiểm tra phản ứng')).toBeTruthy();
  fireEvent.press(screen.getByText('Khôi phục theo dõi mô phỏng'));
  fireEvent.press(screen.getByText('Bước tiếp theo (mô phỏng)'));
  expect(screen.getByText('Gọi 115')).toBeTruthy();
});

test('limited seizure route finishes its single-error mock without clinical assessment', async () => {
  await ready('seizure');
  await act(async () => { jest.advanceTimersByTime(16000); });
  fireEvent.press(screen.getByText('Xem kết quả'));
  expect(screen.getByText(/Co giật · Kết quả demo giới hạn/)).toBeTruthy();
  expect(screen.getByText(/Đã có lỗi nghiêm trọng/)).toBeTruthy();
});

test('camera preview remains enabled from calibration through countdown into training', async () => {
  require('../../src/platform').requestCameraPermission.mockResolvedValueOnce({ granted: true, canAskAgain: true });
  await ready('drowning', true);
  const preview = require('../../src/platform').CameraPreview;
  expect(preview.mock.calls.at(-1)[0].enabled).toBe(true);
  expect(screen.getByText('Kiểm tra phản ứng')).toBeTruthy();
});

test('a failed save preserves History selection and export of the same in-memory session', async () => {
  const platform = require('../../src/platform');
  platform.saveResult.mockRejectedValueOnce(Error('disk full'));
  await ready();
  await act(async () => { jest.advanceTimersByTime(40000); });
  fireEvent.press(screen.getByText('Xem kết quả'));
  const retainedResult = platform.saveResult.mock.calls[0][0];
  fireEvent.press(screen.getByRole('button', { name: 'Lịch sử' }));
  expect(screen.getByText(/Chưa lưu được vào máy/)).toBeTruthy();
  fireEvent.press(screen.getByRole('button', { name: 'Xem kết quả' }));
  await act(async () => { fireEvent.press(screen.getByRole('button', { name: 'Xuất kết quả' })); });
  expect(platform.exportResult).toHaveBeenCalledWith(retainedResult);
});

test('a failed history load does not hide a newly completed in-memory session', async () => {
  const platform = require('../../src/platform');
  platform.loadResults.mockRejectedValueOnce(Error('corrupt history'));
  await ready('seizure');
  await act(async () => { jest.advanceTimersByTime(16000); });
  fireEvent.press(screen.getByText('Xem kết quả'));
  fireEvent.press(screen.getByRole('button', { name: 'Lịch sử' }));
  expect(screen.getByText(/Không đọc được lịch sử cục bộ/)).toBeTruthy();
  fireEvent.press(screen.getByRole('button', { name: 'Xem kết quả' }));
  await act(async () => { fireEvent.press(screen.getByRole('button', { name: 'Xuất kết quả' })); });
  expect(platform.exportResult.mock.calls[0][0].moduleId).toBe('seizure-single-error-synthetic-demo');
});
