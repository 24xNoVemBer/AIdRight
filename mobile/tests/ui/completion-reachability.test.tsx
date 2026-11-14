import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react-native';
import { AppState, Dimensions, ScrollView } from 'react-native';
import App from '../../App';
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
  jest.useFakeTimers();
  Object.defineProperty(AppState, 'currentState', { configurable: true, value: 'active' });
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, callback) => {
    return { remove: () => {} };
  });
  Dimensions.set({
    window: { width: 844, height: 390, scale: 1, fontScale: 1 },
    screen: { width: 844, height: 390, scale: 1, fontScale: 1 },
  });
});

afterEach(() => {
  cleanup();
  jest.useRealTimers();
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

async function ready(scenario: 'drowning' | 'seizure' = 'drowning') {
  render(<App />);
  await act(async () => {});

  fireEvent.press(screen.getByText('Bắt đầu'));
  fireEvent.press(screen.getByText('Demo không cần camera'));

  fireEvent.press(screen.getByText(scenario === 'drowning' ? 'Chọn đuối nước' : 'Chọn demo co giật'));
  await act(async () => {
    fireEvent.press(screen.getByText(scenario === 'drowning' ? 'Đã đặt xong · Tiếp tục' : 'Tiếp tục'));
  });
  await act(async () => { jest.advanceTimersByTime(1000); });

  for (const name of [/Thấy vai và nửa người trên/, /Búp bê trong khung/, /Đủ sáng/]) {
    fireEvent.press(screen.getByText(name));
  }
  await act(async () => { jest.advanceTimersByTime(2000); });
  await act(async () => { jest.advanceTimersByTime(3000); });
}

describe('VR07-L01 Completion & Interrupted Scroll Reachability and Contrast', () => {
  test('drowning completion route renders scrollable container with visible indicator, truthful copy, and reachable CTA', async () => {
    await ready('drowning');
    await act(async () => { jest.advanceTimersByTime(40000); });

    // 1. Completion heading, subtext, and truthful unassessed copy
    expect(screen.getByText('Hoàn tất kịch bản mô phỏng!')).toBeTruthy();
    expect(screen.getByText(/Ngoài đời: ép tim tiếp cho đến khi nhân viên cấp cứu tới hoặc bé thở lại/)).toBeTruthy();
    expect(screen.getByText(/Kịch bản kỹ thuật đã kết thúc\. Chưa đánh giá kỹ năng y khoa/)).toBeTruthy();
    expect(screen.getByText('Nhấn nút bên dưới để xem kết quả')).toBeTruthy();

    // 2. SafetyNotice and emergency number 115
    expect(screen.getByText(/Đây là công cụ luyện tập/)).toBeTruthy();
    expect(screen.getByText('115')).toBeTruthy();

    // 3. ScrollView container exists with visible indicator
    const scrollViews = screen.UNSAFE_getAllByType(ScrollView);
    expect(scrollViews.length).toBeGreaterThan(0);
    const completionScrollView = scrollViews[0];
    expect(completionScrollView.props.showsVerticalScrollIndicator).toBe(true);

    // 4. CTA button "Xem kết quả" has >= 44px touch target and high contrast styles
    const actionBtn = screen.getByRole('button', { name: 'Xem kết quả' });
    expect(actionBtn).toBeTruthy();

    const flattenedBtnStyle = Array.isArray(actionBtn.props.style)
      ? Object.assign({}, ...actionBtn.props.style.flat().filter(Boolean))
      : actionBtn.props.style;
    expect(flattenedBtnStyle.minHeight).toBeGreaterThanOrEqual(44);
    expect(flattenedBtnStyle.backgroundColor).toBe('#FFFFFF');

    // 5. Trigger navigation into results
    await act(async () => {
      fireEvent.press(actionBtn);
    });

    // 6. Confirms arrival at results screen
    expect(screen.getByText('CÓ LỖI MÔ PHỎNG')).toBeTruthy();
    expect(screen.getAllByText('Chưa đánh giá').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Chưa đo').length).toBeGreaterThanOrEqual(2);
  });

  test('seizure completion route shares responsive scrollable presentation and navigates to results', async () => {
    await ready('seizure');
    await act(async () => { jest.advanceTimersByTime(16000); });

    expect(screen.getByText('Hoàn tất kịch bản mô phỏng!')).toBeTruthy();
    const actionBtn = screen.getByRole('button', { name: 'Xem kết quả' });
    expect(actionBtn).toBeTruthy();

    const scrollViews = screen.UNSAFE_getAllByType(ScrollView);
    expect(scrollViews.length).toBeGreaterThan(0);
    expect(scrollViews[0].props.showsVerticalScrollIndicator).toBe(true);

    await act(async () => {
      fireEvent.press(actionBtn);
    });

    expect(screen.getByText(/Co giật · Kết quả demo/)).toBeTruthy();
  });

  test('interrupted session screen provides scrollable container with operable resume and finish actions', async () => {
    await ready('drowning');

    // Stop session from training screen
    fireEvent.press(screen.getByRole('button', { name: 'Dừng phiên' }));

    // Verifies interrupted screen content
    expect(screen.getByText('Phiên đã dừng')).toBeTruthy();
    expect(screen.getByText(/Phiên mô phỏng đang tạm dừng/)).toBeTruthy();

    // Verifies ScrollView wrapper with indicator
    const scrollViews = screen.UNSAFE_getAllByType(ScrollView);
    expect(scrollViews.length).toBeGreaterThan(0);
    expect(scrollViews[0].props.showsVerticalScrollIndicator).toBe(true);

    const continueBtn = screen.getByRole('button', { name: 'Tiếp tục phiên' });
    const finishBtn = screen.getByRole('button', { name: 'Kết thúc và xem kết quả' });
    expect(continueBtn).toBeTruthy();
    expect(finishBtn).toBeTruthy();

    // Resume returns to training
    await act(async () => {
      fireEvent.press(continueBtn);
    });
    expect(screen.queryByText('Phiên đã dừng')).toBeNull();
    expect(screen.getByText('Kiểm tra phản ứng')).toBeTruthy();
  });
});
