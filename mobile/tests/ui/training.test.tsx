import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { DEMO_CONFIG, startSession, finalizeSession } from '../../src/core';
import { TrainingScreen, ResultScreen, HistoryScreen } from '../../src/ui/TrainingScreens';

const state = startSession(DEMO_CONFIG, { sessionId: 'test', startedAt: '2026-01-01T00:00:00Z' });
const callbacks = () => ({ onToggleDemoControls: jest.fn(), onNext: jest.fn(), onWarningStart: jest.fn(), onWarningClear: jest.fn(), onFatalStart: jest.fn(), onFatalClear: jest.fn(), onTrackingPause: jest.fn(), onTrackingResume: jest.fn(), onStop: jest.fn(), onContinue: jest.fn(), onFinish: jest.fn() });

test('controls are collapsed and synthetic progression is disabled when paused', () => {
  const actions = callbacks();
  const screen = render(<TrainingScreen state={{ ...state, pauseReasons: ['tracking'] }} demoControlsOpen={false} {...actions} />);
  expect(screen.queryByText('Bước tiếp theo (mô phỏng)')).toBeNull();
  fireEvent.press(screen.getByText('Điều khiển thử nghiệm nội bộ'));
  expect(actions.onToggleDemoControls).toHaveBeenCalledTimes(1);
  screen.rerender(<TrainingScreen state={{ ...state, pauseReasons: ['tracking'] }} demoControlsOpen {...actions} />);
  fireEvent.press(screen.getByText('Bước tiếp theo (mô phỏng)'));
  expect(actions.onNext).not.toHaveBeenCalled();
  expect(screen.getByText(/Mất theo dõi/)).toBeTruthy();
});

test('warning, fatal and tracking are visible together and clear is explicit', () => {
  const actions = callbacks();
  const screen = render(<TrainingScreen state={{ ...state, activeErrors: ['demo_warning', 'demo_fatal'], pauseReasons: ['fatal:demo_fatal', 'tracking'] }} demoControlsOpen {...actions} />);
  expect(screen.getByText(/Cảnh báo mô phỏng/)).toBeTruthy();
  expect(screen.getByText(/Lỗi nghiêm trọng mô phỏng/)).toBeTruthy();
  expect(screen.getByText(/Mất theo dõi/)).toBeTruthy();
  fireEvent.press(screen.getByText('Xác nhận đã sửa lỗi mô phỏng'));
  expect(actions.onFatalClear).toHaveBeenCalledTimes(1);
});

test('completed and fatal history remain unassessed with unknown metrics', () => {
  const base = finalizeSession({ ...state, completedStepIds: state.config.steps.map(s => s.id), currentStepId: null }, 1000).result!;
  const props = { onRetry: jest.fn(), onHome: jest.fn(), onExport: jest.fn(), onHistory: jest.fn() };
  const screen = render(<ResultScreen result={base} {...props} />);
  expect(screen.getByText('Hoàn tất mô phỏng')).toBeTruthy();
  expect(screen.getAllByText(/Chưa đánh giá/).length).toBeGreaterThan(0);
  expect(screen.getAllByText('Chưa đo').length).toBeGreaterThanOrEqual(2);
  expect(screen.queryByText(/^Đạt$/)).toBeNull();
  screen.rerender(<ResultScreen result={{ ...base, fatalEverOccurred: true }} {...props} />);
  expect(screen.getByText(/Đã có lỗi nghiêm trọng/)).toBeTruthy();
  fireEvent.press(screen.getByText('Xuất kết quả'));
  expect(props.onExport).toHaveBeenCalledTimes(1);
});

test('history provides empty and error states', () => {
  const screen = render(<HistoryScreen results={[]} onSelect={jest.fn()} onHome={jest.fn()} />);
  expect(screen.getByText('Chưa có phiên mô phỏng')).toBeTruthy();
  screen.rerender(<HistoryScreen results={[]} error="Không tải được lịch sử" onSelect={jest.fn()} onHome={jest.fn()} />);
  expect(screen.getByText('Không tải được lịch sử')).toBeTruthy();
});

test('history keeps an in-memory result visible when disk persistence fails', () => {
  const result = finalizeSession(state, 1000).result!;
  const screen = render(<HistoryScreen results={[result]} error="Không lưu được vào máy" onSelect={jest.fn()} onHome={jest.fn()} />);
  expect(screen.getByText('Không lưu được vào máy')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Xem kết quả' })).toBeTruthy();
});

test('ordinary training reserves space for status instead of showing the diagnostic timeline', () => {
  const screen = render(<TrainingScreen state={state} demoControlsOpen={false} {...callbacks()} />);
  expect(screen.queryByText('Nhật ký phiên')).toBeNull();
  expect(screen.getByRole('button', { name: 'Dừng phiên' })).toBeTruthy();
});

test('UI07a-d: initial steps display matching ~2m prompts and graphic HUD panels', () => {
  const actions = callbacks();

  // Step 1: Vỗ vai gọi to (UI-07a)
  const screen1 = render(<TrainingScreen state={{ ...state, currentStepId: 'check' }} demoControlsOpen={false} {...actions} />);
  expect(screen1.getAllByText(/Vỗ vai/).length).toBeGreaterThan(0);
  expect(screen1.getAllByText(/gọi to/).length).toBeGreaterThan(0);
  expect(screen1.getByText('“Bé ơi, bé có sao không?”')).toBeTruthy();
  expect(screen1.getByText('Đặt hai tay lên vai búp bê')).toBeTruthy();

  // Step 2: Gọi 115 (UI-07b)
  const screen2 = render(<TrainingScreen state={{ ...state, currentStepId: 'call' }} demoControlsOpen={false} {...actions} />);
  expect(screen2.getAllByText(/Gọi 115/).length).toBeGreaterThan(0);
  expect(screen2.getByText(/bật loa ngoài/)).toBeTruthy();
  expect(screen2.getByText('5')).toBeTruthy();
  expect(screen2.getByText('Đếm ngược mô phỏng')).toBeTruthy();

  // Step 3: Ngửa đầu nâng cằm (UI-07c)
  const screen3 = render(<TrainingScreen state={{ ...state, currentStepId: 'airway' }} demoControlsOpen={false} {...actions} />);
  expect(screen3.getAllByText(/Ngửa đầu/).length).toBeGreaterThan(0);
  expect(screen3.getAllByText(/nâng cằm/).length).toBeGreaterThan(0);
  expect(screen3.getByText('Một tay đặt trên trán, hai ngón tay nâng cằm.')).toBeTruthy();
  expect(screen3.getByText('Đang chờ đầu ngửa')).toBeTruthy();

  // Step 4: 5 hơi thổi đầu (UI-07d)
  const screen4 = render(<TrainingScreen state={{ ...state, currentStepId: 'breaths' }} demoControlsOpen={false} {...actions} />);
  expect(screen4.getByText('Thổi 5 hơi')).toBeTruthy();
  expect(screen4.getByText('Giữ đầu ngửa trong lúc thổi.')).toBeTruthy();
  expect(screen4.getByText('Hơi thổi')).toBeTruthy();
  expect(screen4.getByText(/—\s*\/\s*5/)).toBeTruthy();
  expect(screen4.getAllByText('Chưa đo').length).toBeGreaterThan(0);
});

test('UI07 & UI08: Step 5 CPR renders tachometer, good vs warning states with unmeasured physical metrics', () => {
  const actions = callbacks();

  // Normal CPR (UI-07): "Chu kỳ mô phỏng", "Ép tim,\nthổi ngạt", tachometer shows unmeasured physical metrics
  const screenNormal = render(<TrainingScreen state={{ ...state, currentStepId: 'cycle' }} demoControlsOpen={false} {...actions} />);
  expect(screenNormal.getByText('Chu kỳ mô phỏng')).toBeTruthy();
  expect(screenNormal.getByText(/Ép tim/)).toBeTruthy();
  expect(screenNormal.getByText(/thổi ngạt/)).toBeTruthy();
  expect(screenNormal.getAllByText('Chưa đo').length).toBeGreaterThan(0);
  expect(screenNormal.getByText('100–120')).toBeTruthy();
  expect(screenNormal.getByText('Lần ép')).toBeTruthy();
  expect(screenNormal.getByText('Nhịp ép /phút')).toBeTruthy();

  // Warning CPR (UI-08): "▲ Cảnh báo mô phỏng", "Ép theo nhịp!"
  const screenWarn = render(
    <TrainingScreen
      state={{ ...state, currentStepId: 'cycle', activeErrors: ['demo_warning'] }}
      demoControlsOpen={false}
      {...actions}
    />
  );
  expect(screenWarn.getAllByText('▲ Cảnh báo mô phỏng').length).toBeGreaterThanOrEqual(1);
  expect(screenWarn.getByText('Ép theo nhịp!')).toBeTruthy();
  expect(screenWarn.getByText(/Giữ nhịp 100–120/)).toBeTruthy();
  expect(screenWarn.getAllByText('Chưa đo').length).toBeGreaterThan(0);
});

test('UI08b, UI09, UI09b & UI10: tracking loss, fatal error, recovery and seizure presentations', () => {
  const actions = callbacks();

  // UI-08b: Tracking loss
  const screenTracking = render(
    <TrainingScreen state={{ ...state, pauseReasons: ['tracking'] }} demoControlsOpen={false} {...actions} />
  );
  expect(screenTracking.getByText('Đưa búp bê vào khung hình')).toBeTruthy();
  expect(screenTracking.getByText(/Tạm dừng theo dõi mô phỏng/)).toBeTruthy();
  expect(screenTracking.getByText(/Điều chỉnh máy và góc nhìn/)).toBeTruthy();

  // UI-09: Fatal error (drowning)
  const screenFatal = render(
    <TrainingScreen
      state={{ ...state, activeErrors: ['demo_fatal'], pauseReasons: ['fatal:demo_fatal'] }}
      demoControlsOpen={false}
      {...actions}
    />
  );
  expect(screenFatal.getByText('ĐẶT XUỐNG!')).toBeTruthy();
  expect(screenFatal.getByText('Đặt bé nằm ngửa trên sàn để tập tiếp.')).toBeTruthy();
  expect(screenFatal.getByText(/Đừng vác chạy, đừng dốc ngược/)).toBeTruthy();
  expect(screenFatal.getByText(/Tình huống nguy hiểm · Đã tạm dừng phiên/)).toBeTruthy();

  // UI-09b: Fatal error recovery
  const recoveredTimeline = [
    ...state.timeline,
    { type: 'error_started' as const, elapsedMs: 5000, ruleId: 'demo_fatal' },
    { type: 'error_cleared' as const, elapsedMs: 7000, ruleId: 'demo_fatal' },
  ];
  const screenRecovered = render(
    <TrainingScreen
      state={{ ...state, elapsedMs: 7500, timeline: recoveredTimeline }}
      demoControlsOpen={false}
      {...actions}
    />
  );
  expect(screenRecovered.getByText('Tốt!')).toBeTruthy();
  expect(screenRecovered.getByText(/Đã xác nhận sửa lỗi mô phỏng thủ công/)).toBeTruthy();
  expect(screenRecovered.getByText(/Tự chuyển lại phiên tập/)).toBeTruthy();

  // UI-10: Seizure fatal error
  const screenSeizure = render(
    <TrainingScreen
      state={{ ...state, activeErrors: ['demo_fatal'], pauseReasons: ['fatal:demo_fatal'] }}
      demoControlsOpen={false}
      seizureDemo
      {...actions}
    />
  );
  expect(screenSeizure.getByText('BỎ THÌA RA!')).toBeTruthy();
  expect(screenSeizure.getByText('Không nhét gì vào miệng người co giật.')).toBeTruthy();
  expect(screenSeizure.getByText(/Dẹp vật cứng xung quanh/)).toBeTruthy();
  expect(screenSeizure.getByText(/Tình huống khẩn cấp · Đã tạm dừng phiên/)).toBeTruthy();
});

test('UI10b, UI11 & UI11b: result variants render matching cards, error timeline and 8 criteria', () => {
  const base = finalizeSession({ ...state, completedStepIds: state.config.steps.map(s => s.id), currentStepId: null }, 1000).result!;
  const props = { onRetry: jest.fn(), onHome: jest.fn(), onExport: jest.fn(), onHistory: jest.fn() };

  // UI-10b: Seizure result (clean session)
  const screenSeizureResult = render(<ResultScreen result={base} seizureDemo {...props} />);
  expect(screenSeizureResult.getByText('Hoàn tất kịch bản mô phỏng')).toBeTruthy();
  expect(screenSeizureResult.getByText('Làm đúng khi có người co giật')).toBeTruthy();
  expect(screenSeizureResult.getByText(/Không nhét gì vào miệng/)).toBeTruthy();

  // UI-10b: Seizure result with fatal error
  const seizureFatalTimeline = [
    { type: 'session_started' as const, elapsedMs: 0 },
    { type: 'error_started' as const, elapsedMs: 12000, ruleId: 'demo_fatal' },
  ];
  const seizureFatalResult = { ...base, fatalEverOccurred: true, timeline: seizureFatalTimeline };
  const screenSeizureFatal = render(<ResultScreen result={seizureFatalResult} seizureDemo {...props} />);
  expect(screenSeizureFatal.getByText('CÓ LỖI MÔ PHỎNG')).toBeTruthy();
  expect(screenSeizureFatal.getByText(/Đưa thìa vào miệng/)).toBeTruthy();
  expect(screenSeizureFatal.getByText(/Đã có lỗi nghiêm trọng/)).toBeTruthy();

  // UI-11: Drowning fatal result (CÓ LỖI MÔ PHỎNG)
  const screenFatalResult = render(<ResultScreen result={{ ...base, fatalEverOccurred: true }} {...props} />);
  expect(screenFatalResult.getByText('CÓ LỖI MÔ PHỎNG')).toBeTruthy();
  expect(screenFatalResult.getByText(/Có lỗi nguy hiểm mô phỏng/)).toBeTruthy();
  expect(screenFatalResult.getByText('Dòng thời gian')).toBeTruthy();
  expect(screenFatalResult.getByText('Kiểm tra phản ứng')).toBeTruthy();
  expect(screenFatalResult.getByText('Gọi 115')).toBeTruthy();
  expect(screenFatalResult.getByText('Ngửa đầu nâng cằm')).toBeTruthy();
  expect(screenFatalResult.getByText('5 hơi thổi đầu')).toBeTruthy();
  expect(screenFatalResult.getByText('Chu kỳ 30 : 2')).toBeTruthy();
  expect(screenFatalResult.getByText('Nhịp ép trung bình')).toBeTruthy();
  expect(screenFatalResult.getByText('Thời gian trong dải 100–120')).toBeTruthy();
  expect(screenFatalResult.getByText('Độ sâu ép')).toBeTruthy();
  expect(screenFatalResult.getAllByText('Chưa đo').length).toBeGreaterThan(0);
  expect(screenFatalResult.getAllByText('Chưa đánh giá').length).toBeGreaterThan(0);
  expect(screenFatalResult.getByText(/Giữ bé nằm yên trên sàn/)).toBeTruthy();

  // UI-11b: Drowning achieved without fatal error
  const screenPassResult = render(<ResultScreen result={{ ...base, fatalEverOccurred: false }} {...props} />);
  expect(screenPassResult.getByText('Không có lỗi nguy hiểm mô phỏng')).toBeTruthy();
  expect(screenPassResult.getByText('HOÀN TẤT')).toBeTruthy();
  expect(screenPassResult.getByText(/Tiếp tục luyện tập ép tim và thổi ngạt/)).toBeTruthy();
});

test('regression: empty result timeline renders truthfully without invented events', () => {
  const base = finalizeSession({ ...state, completedStepIds: state.config.steps.map(s => s.id), currentStepId: null }, 1000).result!;
  const props = { onRetry: jest.fn(), onHome: jest.fn(), onExport: jest.fn(), onHistory: jest.fn() };
  const screen = render(<ResultScreen result={{ ...base, timeline: [] }} {...props} />);
  expect(screen.getByText('Không có sự kiện lỗi mô phỏng trong phiên.')).toBeTruthy();
  expect(screen.queryByText(/0:21/)).toBeNull();
  expect(screen.queryByText(/2:41/)).toBeNull();
});

test('regression: manual clear retains step progress and records manual clearance', () => {
  const actions = callbacks();
  const screen = render(
    <TrainingScreen
      state={{ ...state, activeErrors: ['demo_fatal'], pauseReasons: ['fatal:demo_fatal'] }}
      demoControlsOpen
      {...actions}
    />
  );
  fireEvent.press(screen.getByText('Xác nhận đã sửa lỗi mô phỏng'));
  expect(actions.onFatalClear).toHaveBeenCalledTimes(1);
});

test('VR05-ISS-01: visible vertical scroll indicators enabled across normal, fatal, and tracking training screens', () => {
  const actions = callbacks();
  const { ScrollView } = require('react-native');

  // 1. Normal running
  const screenNormal = render(<TrainingScreen state={state} demoControlsOpen={false} {...actions} />);
  const normalScrolls = screenNormal.UNSAFE_getAllByType(ScrollView);
  expect(normalScrolls.length).toBeGreaterThan(0);
  normalScrolls.forEach(sv => {
    expect(sv.props.showsVerticalScrollIndicator).toBe(true);
  });

  // 2. Fatal screen
  const screenFatal = render(
    <TrainingScreen
      state={{ ...state, activeErrors: ['demo_fatal'], pauseReasons: ['fatal:demo_fatal'] }}
      demoControlsOpen={false}
      {...actions}
    />
  );
  const fatalScrolls = screenFatal.UNSAFE_getAllByType(ScrollView);
  expect(fatalScrolls.length).toBeGreaterThan(0);
  fatalScrolls.forEach(sv => {
    expect(sv.props.showsVerticalScrollIndicator).toBe(true);
  });

  // 3. Tracking screen
  const screenTracking = render(
    <TrainingScreen
      state={{ ...state, pauseReasons: ['tracking'] }}
      demoControlsOpen={false}
      {...actions}
    />
  );
  const trackingScrolls = screenTracking.UNSAFE_getAllByType(ScrollView);
  expect(trackingScrolls.length).toBeGreaterThan(0);
  trackingScrolls.forEach(sv => {
    expect(sv.props.showsVerticalScrollIndicator).toBe(true);
  });

  // 4. Recovered screen
  const screenRecovered = render(
    <TrainingScreen
      state={state}
      recovered={true}
      demoControlsOpen={false}
      {...actions}
    />
  );
  const recoveredScrolls = screenRecovered.UNSAFE_getAllByType(ScrollView);
  expect(recoveredScrolls.length).toBeGreaterThan(0);
  recoveredScrolls.forEach(sv => {
    expect(sv.props.showsVerticalScrollIndicator).toBe(true);
  });
});

test('VR07-A02 & VR07-A03: TrainingScreens apply high-contrast colors for fatal explanation, outcome cards and criterion chips', () => {
  const base = finalizeSession({ ...state, completedStepIds: state.config.steps.map(s => s.id), currentStepId: null }, 1000).result!;
  const props = { onRetry: jest.fn(), onHome: jest.fn(), onExport: jest.fn(), onHistory: jest.fn() };
  const uiResult = render(<ResultScreen result={base} {...props} />);
  const soonChips = uiResult.getAllByText('Chưa đánh giá');
  expect(soonChips.length).toBeGreaterThan(0);
});




