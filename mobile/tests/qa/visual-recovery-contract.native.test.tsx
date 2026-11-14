import React from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react-native';
import { AppState, Dimensions } from 'react-native';
import { createMockController, DEMO_CONFIG } from '../../src/core';
import { createDemoSession } from '../../src/app/demo';
import { HistoryScreen, ResultScreen, TrainingScreen } from '../../src/ui/TrainingScreens';
import { PreparationScreen } from '../../src/ui/PreparationScreens';
import App from '../../App';

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: any) => children,
  SafeAreaView: require('react-native').View,
}));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('../../src/platform', () => ({
  CameraPreview: jest.fn(({ enabled, onStatus }: any) => {
    require('react').useEffect(() => { if (enabled) onStatus?.('ready'); }, [enabled, onStatus]);
    return null;
  }),
  requestCameraPermission: jest.fn(async () => ({ granted: true, canAskAgain: true })),
  setTrainingOrientation: jest.fn(async () => {}), useTrainingWakeLock: jest.fn(),
  speakerTest: jest.fn(async () => {}), speak: jest.fn(async () => {}), stop: jest.fn(async () => {}),
  loadResults: jest.fn(async () => []), saveResult: jest.fn(async () => {}),
  exportResult: jest.fn(async () => 'unavailable'),
}));

const callbacks = () => ({
  onToggleDemoControls: jest.fn(), onNext: jest.fn(), onWarningStart: jest.fn(),
  onWarningClear: jest.fn(), onFatalStart: jest.fn(), onFatalClear: jest.fn(),
  onTrackingPause: jest.fn(), onTrackingResume: jest.fn(), onStop: jest.fn(),
  onContinue: jest.fn(), onFinish: jest.fn(),
});
const resultCallbacks = () => ({ onRetry: jest.fn(), onHome: jest.fn(), onExport: jest.fn(), onHistory: jest.fn() });

// Read rendered text, including nested Text, without inspecting styles or component internals.
function renderedText(screen: ReturnType<typeof render>): string {
  function read(node: any): string {
    if (typeof node === 'string' || typeof node === 'number') return String(node);
    if (Array.isArray(node)) return node.map(read).join(' ');
    return node?.children ? read(node.children) : '';
  }
  return read(screen.toJSON());
}

let fixtureSequence = 0;
function fixture(seizure = false) {
  let now = 0;
  const clock = { nowMs: () => now, wallTime: () => '2026-11-13T08:00:00Z' };
  const controller = seizure ? createDemoSession('seizure', clock) : createMockController(DEMO_CONFIG, clock);
  controller.start(`vr03-independent-${++fixtureSequence}`);
  return { controller, at: (ms: number) => { now = ms; } };
}

afterEach(() => { cleanup(); jest.useRealTimers(); jest.clearAllMocks(); jest.restoreAllMocks(); });

test.each(['breaths', 'cycle', 'warning'] as const)('%s has no measured counts/rates without observations', variant => {
  const { controller } = fixture();
  const target = variant === 'breaths' ? 'breaths' : 'cycle';
  while (controller.snapshot().currentStepId !== target) controller.action({ type: 'next' });
  if (variant === 'warning') controller.action({ type: 'error_started', ruleId: 'demo_warning' });
  const screen = render(<TrainingScreen state={controller.snapshot()} demoControlsOpen={false} {...callbacks()} />);
  const text = renderedText(screen);
  expect(text).not.toMatch(/\b(?:112|113|86)\b|\b(?:18|9)\s*\/\s*30|\b2\s*\/\s*5|● Tốt|▲ Chậm/);
  expect(text).toMatch(/Chưa đo/);
});

test.each(['completed', 'fatal', 'stopped'] as const)('%s result remains unassessed without fabricated criteria or score', variant => {
  const { controller, at } = fixture();
  if (variant === 'fatal') {
    at(7000); controller.action({ type: 'error_started', ruleId: 'demo_fatal' });
    at(9000); controller.action({ type: 'error_cleared', ruleId: 'demo_fatal' });
  }
  if (variant !== 'stopped') while (controller.snapshot().currentStepId) controller.action({ type: 'next' });
  const result = controller.stop().result!;
  expect(result).toMatchObject({ assessment: 'not_assessed', score: null, pass: null, fatalEverOccurred: variant === 'fatal' });
  const screen = render(<ResultScreen result={result} {...resultCallbacks()} />);
  const text = renderedText(screen);
  expect(text).not.toMatch(/CHƯA ĐẠT|Điểm kỹ thuật\s*\d|\d+\s*\/\s*100|✓ Đúng|✓ 5\/5|108\s*\/phút|74%|94%|8\s*\/\s*8/);
  expect(text).toMatch(/Chưa đánh giá/);
  if (variant === 'stopped') expect(text).not.toMatch(/HOÀN TẤT/);
});

test('empty result timeline cannot invent errors, dates or warning measurements', () => {
  const { controller } = fixture();
  const result = { ...controller.stop().result!, timeline: [] };
  const screen = render(<ResultScreen result={result} {...resultCallbacks()} />);
  expect(renderedText(screen)).not.toMatch(/0:21|2:41|86\s*(?:lần|BPM)|12\/11|Nhịp đôi lúc nhanh hơn/);
});

test('a seizure session stopped before any fatal event cannot claim detection or fatal history', () => {
  const { controller } = fixture(true);
  const result = controller.stop().result!;
  expect(result.fatalEverOccurred).toBe(false);
  const screen = render(<ResultScreen result={result} seizureDemo {...resultCallbacks()} />);
  expect(renderedText(screen)).not.toMatch(/ĐÃ BẮT ĐƯỢC LỖI|App phát hiện|Đã có lỗi nghiêm trọng|0:12/);
});

test('fatal preempts a recovered prop; manual clear preserves exact step and every independent pause', () => {
  const { controller, at } = fixture();
  controller.action({ type: 'next' });
  const stepId = controller.snapshot().currentStepId;
  controller.action({ type: 'error_started', ruleId: 'demo_warning' });
  controller.action({ type: 'error_started', ruleId: 'demo_fatal' });
  for (const reason of ['tracking', 'camera', 'background', 'provider'] as const) controller.action({ type: 'pause', reason });
  const actions = callbacks();
  actions.onFatalClear.mockImplementation(() => {
    at(7000); controller.action({ type: 'error_cleared', ruleId: 'demo_fatal' });
  });
  actions.onTrackingResume.mockImplementation(() => { controller.action({ type: 'resume', reason: 'tracking' }); });
  const screen = render(<TrainingScreen state={controller.snapshot()} demoControlsOpen recovered {...actions} />);
  expect(screen.getByText(/Lỗi nghiêm trọng mô phỏng/)).toBeTruthy();
  expect(screen.queryByText('Tốt!')).toBeNull();
  fireEvent.press(screen.getByRole('button', { name: 'Xác nhận đã sửa lỗi mô phỏng' }));
  expect(actions.onFatalClear).toHaveBeenCalledTimes(1);
  const cleared = controller.snapshot();
  expect(cleared.currentStepId).toBe(stepId);
  expect(cleared.pauseReasons).toEqual(['tracking', 'camera', 'background', 'provider']);
  expect(cleared.fatalEverOccurred).toBe(true);
  expect(cleared.timeline).toEqual(expect.arrayContaining([expect.objectContaining({ type: 'error_cleared', elapsedMs: 7000, source: 'manual' })]));
  screen.rerender(<TrainingScreen state={cleared} demoControlsOpen recovered {...actions} />);
  fireEvent.press(screen.getByRole('button', { name: 'Bước tiếp theo (mô phỏng)' }));
  expect(actions.onNext).not.toHaveBeenCalled();
  fireEvent.press(screen.getByRole('button', { name: 'Khôi phục theo dõi mô phỏng' }));
  expect(controller.snapshot().pauseReasons).toEqual(['camera', 'background', 'provider']);
  expect(renderedText(screen)).not.toMatch(/Bé đã nằm trên sàn|vật đã rời miệng|camera (?:đã )?(?:xác nhận|phát hiện)/i);
});

test('history selects the actual retained fatal session and result actions remain usable', () => {
  const { controller, at } = fixture();
  at(7000); controller.action({ type: 'error_started', ruleId: 'demo_fatal' });
  at(9000); controller.action({ type: 'error_cleared', ruleId: 'demo_fatal' });
  const result = controller.stop().result!;
  const select = jest.fn();
  const screen = render(<HistoryScreen results={[result]} onSelect={select} onHome={jest.fn()} />);
  fireEvent.press(screen.getByRole('button', { name: 'Xem kết quả' }));
  expect(select).toHaveBeenCalledWith(result);
  const actions = resultCallbacks();
  screen.unmount();
  const detail = render(<ResultScreen result={select.mock.calls[0][0]} {...actions} />);
  expect(renderedText(detail)).toMatch(/00:07.*Bắt đầu lỗi mô phỏng.*demo_fatal/);
  expect(renderedText(detail)).toMatch(/00:09.*Đã xác nhận sửa lỗi mô phỏng.*demo_fatal/);
  for (const [name, callback] of [['Thử lại', actions.onRetry], ['Trang chủ', actions.onHome], ['Xuất kết quả', actions.onExport], ['Lịch sử', actions.onHistory]] as const) {
    fireEvent.press(detail.getByRole('button', { name }));
    expect(callback).toHaveBeenCalledTimes(1);
  }
});

test('seizure preparation does not promise current camera recognition', () => {
  const screen = render(<PreparationScreen screen="UI-10a" onContinue={jest.fn()} />);
  expect(renderedText(screen)).not.toMatch(/App bắt lỗi|App phát hiện/);
});

test('tracking pause does not invent observation duration or automatic recalibration', () => {
  const { controller } = fixture();
  controller.action({ type: 'pause', reason: 'tracking' });
  const screen = render(<TrainingScreen state={controller.snapshot()} demoControlsOpen={false} {...callbacks()} />);
  expect(renderedText(screen)).not.toMatch(/Tôi không thấy|hơn 2 giây|sau 10 giây|tự chạy tiếp khi thấy lại/);
});

test('synthetic fatal activation cannot assert a measured detection or clearance threshold', () => {
  const { controller } = fixture(true);
  controller.action({ type: 'error_started', ruleId: 'demo_fatal' });
  const screen = render(<TrainingScreen state={controller.snapshot()} seizureDemo demoControlsOpen={false} {...callbacks()} />);
  expect(renderedText(screen)).not.toMatch(/Phát hiện:|hơn 0,5 giây|rời miệng hơn 1 giây|Cơn giật/);
});

async function readyApp() {
  jest.useFakeTimers();
  Object.defineProperty(AppState, 'currentState', { configurable: true, value: 'active' });
  jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: jest.fn() });
  Dimensions.set({ window: { width: 844, height: 390, scale: 1, fontScale: 1 }, screen: { width: 844, height: 390, scale: 1, fontScale: 1 } });
  const screen = render(<App />);
  await act(async () => {});
  fireEvent.press(screen.getByRole('button', { name: 'Bắt đầu' }));
  await act(async () => { fireEvent.press(screen.getByRole('button', { name: 'Cho phép camera' })); });
  fireEvent.press(screen.getByRole('button', { name: 'Chọn đuối nước' }));
  fireEvent.press(screen.getByRole('button', { name: 'Đã đặt xong · Tiếp tục' }));
  await act(async () => { jest.advanceTimersByTime(700); });
  for (const name of [/Thấy vai và nửa người trên/, /Búp bê trong khung/, /Đủ sáng/]) fireEvent.press(screen.getByText(name));
  await act(async () => { jest.advanceTimersByTime(2000); });
  return screen;
}

test('countdown retains camera ownership and finalizes/exports one actual unassessed session', async () => {
  const screen = await readyApp();
  const platform = require('../../src/platform');
  const callsBeforeTraining = platform.CameraPreview.mock.calls.length;
  expect(platform.CameraPreview.mock.calls.at(-1)[0].enabled).toBe(true);
  await act(async () => { jest.advanceTimersByTime(3000); });
  expect(platform.CameraPreview.mock.calls.slice(callsBeforeTraining).map(([props]: any[]) => props.enabled)).not.toContain(false);
  await act(async () => { jest.advanceTimersByTime(40000); });
  expect(platform.saveResult).toHaveBeenCalledTimes(1);
  const saved = platform.saveResult.mock.calls[0][0];
  expect(saved).toMatchObject({ completion: 'completed', assessment: 'not_assessed', pass: null, score: null, fatalEverOccurred: true });
  fireEvent.press(screen.getByRole('button', { name: 'Xem kết quả' }));
  await act(async () => { fireEvent.press(screen.getByRole('button', { name: 'Xuất kết quả' })); });
  expect(platform.exportResult).toHaveBeenCalledWith(saved);
});

test('technical completion cannot assert five physical CPR cycles', async () => {
  const screen = await readyApp();
  await act(async () => { jest.advanceTimersByTime(3000); });
  await act(async () => { jest.advanceTimersByTime(40000); });
  expect(require('../../src/platform').saveResult).toHaveBeenCalledTimes(1);
  expect(renderedText(screen)).not.toMatch(/Xong 5 chu kỳ|94%|8\s*\/\s*8/);
});

test('user-requested stop cannot claim a timed camera/person detection', async () => {
  const screen = await readyApp();
  await act(async () => { jest.advanceTimersByTime(3000); });
  fireEvent.press(screen.getByRole('button', { name: 'Dừng phiên' }));
  expect(screen.getByRole('button', { name: 'Tiếp tục phiên' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Kết thúc và xem kết quả' })).toBeTruthy();
  expect(renderedText(screen)).not.toMatch(/Không thấy người tập|30 giây/);
});
