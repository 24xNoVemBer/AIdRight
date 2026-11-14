import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { PreparationScreen } from '../../src/ui/PreparationScreens';

test('welcome shows safety notice and invokes start', () => {
  const start = jest.fn();
  const ui = render(<PreparationScreen screen="UI-01" onStart={start} />);
  expect(ui.getByText(/công cụ luyện tập/i)).toBeTruthy();
  expect(ui.getByText(/115/)).toBeTruthy();
  fireEvent.press(ui.getByRole('button', { name: /bắt đầu/i }));
  expect(start).toHaveBeenCalledTimes(1);
});

test('UI-01 renders three-step introduction and unobtrusive secondary access', () => {
  const history = jest.fn();
  const ui = render(<PreparationScreen screen="UI-01" onOpenHistory={history} />);
  expect(ui.getByText('First AIde')).toBeTruthy();
  expect(ui.getByText(/Tập sơ cứu với búp bê/i)).toBeTruthy();
  expect(ui.getByText('Đặt điện thoại trên chân máy')).toBeTruthy();
  expect(ui.getByText('Tập trên búp bê, nghe lời nhắc')).toBeTruthy();
  expect(ui.getByText('Xem lỗi và tập lại cho đúng')).toBeTruthy();
  expect(ui.getByText('1')).toBeTruthy();
  expect(ui.getByText('2')).toBeTruthy();
  expect(ui.getByText('3')).toBeTruthy();
  fireEvent.press(ui.getByRole('button', { name: 'Lịch sử' }));
  expect(history).toHaveBeenCalledTimes(1);
  expect(ui.getByRole('button', { name: /lớp học/i }).props.accessibilityState.disabled).toBe(true);
});

test('UI-02 permission screen renders back button, truthful mock disclosures, and camera-free route', () => {
  const back = jest.fn();
  const request = jest.fn();
  const cameraFree = jest.fn();
  const ui = render(
    <PreparationScreen
      screen="UI-02"
      onBack={back}
      onRequestCamera={request}
      onCameraFreeDemo={cameraFree}
    />
  );
  expect(ui.getByText('Cho phép dùng camera')).toBeTruthy();
  expect(ui.getByText(/Camera dùng để xem trước khung ngắm và hỗ trợ căn chỉnh tại chỗ/i)).toBeTruthy();
  expect(ui.getByText(/Camera chỉ dùng hiển thị xem trước/i)).toBeTruthy();
  expect(ui.getByText(/không ghi hình hay tải lên/i)).toBeTruthy();
  expect(ui.getByText(/chưa có nhận diện AI/i)).toBeTruthy();
  expect(ui.getByText(/không lưu điểm số hay tư thế/i)).toBeTruthy();
  expect(ui.getByText(/tắt quyền bất cứ lúc nào trong cài đặt thiết bị/i)).toBeTruthy();

  // Regression: must NOT make false promises about saving pose points, scores, or verified on-device inference in mock app
  expect(ui.queryByText(/lưu tư thế dạng điểm/i)).toBeNull();
  expect(ui.queryByText(/điểm số của bạn/i)).toBeNull();
  expect(ui.queryByText(/Video được xử lý ngay trên điện thoại/i)).toBeNull();
  expect(ui.queryByText(/tải lên máy chủ/i)).toBeNull();
  expect(ui.queryByText(/lưu video/i)).toBeNull();
  expect(ui.queryByText(/nhận diện chính xác/i)).toBeNull();

  fireEvent.press(ui.getByRole('button', { name: '← Quay lại' }));
  expect(back).toHaveBeenCalledTimes(1);

  fireEvent.press(ui.getByRole('button', { name: 'Cho phép camera' }));
  expect(request).toHaveBeenCalledTimes(1);

  fireEvent.press(ui.getByRole('button', { name: 'Demo không cần camera' }));
  expect(cameraFree).toHaveBeenCalledTimes(1);
});

test('denied permission offers retry and camera-free demo', () => {
  const retry = jest.fn();
  const cameraFree = jest.fn();
  const back = jest.fn();
  const ui = render(
    <PreparationScreen
      screen="UI-02b"
      onRetryCamera={retry}
      onCameraFreeDemo={cameraFree}
      onBack={back}
    />
  );
  expect(ui.getByText('Chưa có quyền camera')).toBeTruthy();
  expect(ui.getAllByText(/cài đặt/i).length).toBeGreaterThan(0);
  expect(ui.getByText(/Android/i)).toBeTruthy();
  expect(ui.getByText(/iPhone/i)).toBeTruthy();
  expect(ui.getByText('Demo không cần camera')).toBeTruthy();

  fireEvent.press(ui.getByRole('button', { name: '← Quay lại' }));
  expect(back).toHaveBeenCalledTimes(1);

  fireEvent.press(ui.getByRole('button', { name: /thử lại/i }));
  expect(retry).toHaveBeenCalledTimes(1);

  fireEvent.press(ui.getByRole('button', { name: 'Demo không cần camera' }));
  expect(cameraFree).toHaveBeenCalledTimes(1);
});

test('future scenario controls are disabled', () => {
  const ui = render(<PreparationScreen screen="UI-03" />);
  expect(ui.getByRole('button', { name: /sắp có/i }).props.accessibilityState.disabled).toBe(true);
});

test('calibration is manual and cannot continue with unchecked items', () => {
  const ui = render(<PreparationScreen screen="UI-05" />);
  expect(ui.getByText(/tự kiểm tra và chọn từng mục/i)).toBeTruthy();
  expect(ui.getByRole('button', { name: /tiếp tục/i }).props.accessibilityState.disabled).toBe(true);
  expect(ui.queryByText(/AI đã phát hiện/i)).toBeNull();
});

test('resource preparation is clearly simulated', () => {
  const ui = render(<PreparationScreen screen="UI-04c" />);
  expect(ui.getByText(/đang chuẩn bị mô phỏng/i)).toBeTruthy();
  expect(ui.getByText(/Tiến độ mô phỏng minh họa: 60%/i)).toBeTruthy();
  expect(ui.getByText(/không tải mô hình AI bên ngoài/i)).toBeTruthy();
  expect(ui.queryByText(/9 MB/i)).toBeNull();
  expect(ui.queryByText(/tải qua mạng/i)).toBeNull();
});

test('UI-03 renders scenarios, roadmap affordances, and triggers scenario selection', () => {
  const choose = jest.fn();
  const back = jest.fn();
  const ui = render(<PreparationScreen screen="UI-03" onChooseScenario={choose} onBack={back} />);

  expect(ui.getByText('Hôm nay tập tình huống nào?')).toBeTruthy();
  expect(ui.getByText('Bạn muốn luyện tập gì?')).toBeTruthy();
  expect(ui.getByText('Đuối nước (trẻ em)')).toBeTruthy();
  expect(ui.getByText('Sẵn sàng')).toBeTruthy();
  expect(ui.getByText(/Quy trình mẫu: Kiểm tra phản ứng, gọi 115/i)).toBeTruthy();
  expect(ui.getByText(/Demo kịch bản kỹ thuật \(~32 giây\)/i)).toBeTruthy();
  expect(ui.getByText('Co giật')).toBeTruthy();
  expect(ui.getByText('Bản demo')).toBeTruthy();
  expect(ui.getByText(/Demo kịch bản kỹ thuật \(~11 giây\)/i)).toBeTruthy();
  expect(ui.getByText('Hóc dị vật')).toBeTruthy();
  expect(ui.getByText('Chảy máu · Rắn cắn · Tai nạn')).toBeTruthy();

  // Negative regressions: no fabricated 4-minute duration or live-recognition promises
  expect(ui.queryByText(/Khoảng 4 phút/i)).toBeNull();
  expect(ui.queryByText(/Bắt lỗi nhấc, dốc ngược, vác chạy/i)).toBeNull();
  expect(ui.queryByText(/Bắt lỗi đưa thìa, đũa/i)).toBeNull();

  fireEvent.press(ui.getByRole('button', { name: 'Chọn đuối nước' }));
  expect(choose).toHaveBeenCalledWith('drowning');

  fireEvent.press(ui.getByRole('button', { name: 'Chọn demo co giật' }));
  expect(choose).toHaveBeenCalledWith('seizure');

  fireEvent.press(ui.getByRole('button', { name: '← Quay lại' }));
  expect(back).toHaveBeenCalledTimes(1);
});

test('UI-04 renders setup diagram, 4 steps, speaker test, and continue button', () => {
  const speaker = jest.fn();
  const continueFn = jest.fn();
  const ui = render(
    <PreparationScreen
      screen="UI-04"
      onSpeakerTest={speaker}
      onContinue={continueFn}
      speakerStatus="Đã phát âm thử."
    />
  );

  expect(ui.getByText('Chuẩn bị')).toBeTruthy();
  expect(ui.getByText('Đặt búp bê và điện thoại')).toBeTruthy();
  expect(ui.getByText('Nhìn từ trên xuống')).toBeTruthy();
  expect(ui.getByText('Búp bê')).toBeTruthy();
  expect(ui.getByText('Bạn quỳ ở đây')).toBeTruthy();
  expect(ui.getByText('45°')).toBeTruthy();
  expect(ui.getByText('khoảng 2 m')).toBeTruthy();
  expect(ui.getByText('Đặt búp bê nằm ngửa trên sàn')).toBeTruthy();
  expect(ui.getByText('Quỳ cạnh ngực búp bê, phía gần máy')).toBeTruthy();
  expect(ui.getByText('Chân máy chéo 45°, cách khoảng 3 bước chân (2 m)')).toBeTruthy();
  expect(ui.getByText('Bật âm lượng to')).toBeTruthy();
  expect(ui.getByText('Đã phát âm thử.')).toBeTruthy();

  fireEvent.press(ui.getByRole('button', { name: 'Thử loa' }));
  expect(speaker).toHaveBeenCalledTimes(1);

  fireEvent.press(ui.getByRole('button', { name: 'Đã đặt xong · Tiếp tục' }));
  expect(continueFn).toHaveBeenCalledTimes(1);
});

test('UI-04b phone rotation screen enforces landscape orientation constraint', () => {
  const continueFn = jest.fn();
  const uiPortrait = render(
    <PreparationScreen screen="UI-04b" isLandscape={false} onContinue={continueFn} />
  );
  expect(uiPortrait.getByText('Xoay ngang điện thoại')).toBeTruthy();
  expect(uiPortrait.getByText(/Màn hình tự chuyển khi máy đã nằm ngang/i)).toBeTruthy();
  expect(uiPortrait.getByRole('button', { name: 'Tiếp tục' }).props.accessibilityState.disabled).toBe(true);

  const uiLandscape = render(
    <PreparationScreen screen="UI-04b" isLandscape={true} onContinue={continueFn} />
  );
  expect(uiLandscape.getByRole('button', { name: 'Tiếp tục' }).props.accessibilityState.disabled).toBe(false);
  fireEvent.press(uiLandscape.getByRole('button', { name: 'Tiếp tục' }));
  expect(continueFn).toHaveBeenCalledTimes(1);
});

test('UI-05 and UI-05b calibration screen handles manual check toggles and locked state', () => {
  const toggle = jest.fn();
  const continueFn = jest.fn();

  // UI-05: Missing shoulders check
  const ui5 = render(
    <PreparationScreen
      screen="UI-05"
      checks={{ shoulders: false, doll: true, light: true }}
      onToggleCheck={toggle}
      onContinue={continueFn}
    />
  );
  expect(ui5.getByText('Căn chỉnh khung tập')).toBeTruthy();
  expect(ui5.getByText(/Lùi máy ra một chút, tôi chưa thấy vai bạn/i)).toBeTruthy();
  expect(ui5.getByText('Đặt búp bê vào khung xanh')).toBeTruthy();
  expect(ui5.getByRole('button', { name: 'Tiếp tục' }).props.accessibilityState.disabled).toBe(true);

  fireEvent.press(ui5.getByText('Thấy vai và nửa người trên'));
  expect(toggle).toHaveBeenCalledWith('shoulders');

  // UI-05b: All checks fulfilled and locking state active
  const ui5b = render(
    <PreparationScreen
      screen="UI-05b"
      checks={{ shoulders: true, doll: true, light: true }}
      preparing={true}
      onContinue={continueFn}
    />
  );
  expect(ui5b.getByText(/Đã khóa vị trí búp bê/i)).toBeTruthy();
  expect(ui5b.getAllByText(/Giữ.*nguyên/i).length).toBeGreaterThanOrEqual(2);
  expect(ui5b.getByText('✓ Búp bê đã ở trong khung')).toBeTruthy();
  expect(ui5b.getByText('◉ Đang khóa vị trí · mô phỏng')).toBeTruthy();
  expect(ui5b.getByText(/Đủ 3 điều kiện liên tục 2 giây/i)).toBeTruthy();
});

test('UI-06 renders scenario brief and giant countdown number', () => {
  const uiDrowning = render(
    <PreparationScreen screen="UI-06" scenario="drowning" countdown={3} />
  );
  expect(uiDrowning.getByText('TÌNH HUỐNG')).toBeTruthy();
  expect(uiDrowning.getByText('Bé 5 tuổi vừa được kéo lên từ hồ bơi. Bé không phản ứng.')).toBeTruthy();
  expect(uiDrowning.getByText('3')).toBeTruthy();
  expect(uiDrowning.getByText('Kịch bản mô phỏng trước phiên tập')).toBeTruthy();
  expect(uiDrowning.queryByText(/Đang đọc to tình huống/i)).toBeNull();
  expect(uiDrowning.getByText(/Bắt đầu sau đếm ngược/i)).toBeTruthy();

  const uiSeizure = render(
    <PreparationScreen screen="UI-06" scenario="seizure" countdown={1} />
  );
  expect(uiSeizure.getByText('Bé đang lên cơn co giật trên sàn nhà. Người nhà hoảng loạn.')).toBeTruthy();
  expect(uiSeizure.getByText('1')).toBeTruthy();
});

test('VR05-ISS-06: native UI-02b with canAskAgain=false promotes Mở Cài đặt and provides host-aware guidance', () => {
  const openSettings = jest.fn();
  const retry = jest.fn();
  const cameraFree = jest.fn();

  const ui = render(
    <PreparationScreen
      screen="UI-02b"
      canAskAgain={false}
      onOpenSettings={openSettings}
      onRetryCamera={retry}
      onCameraFreeDemo={cameraFree}
    />
  );

  // Host-aware copy and explanation
  expect(ui.getByText('Chưa có quyền camera')).toBeTruthy();
  expect(ui.getByText(/Camera chỉ dùng để xem trước khung ngắm/i)).toBeTruthy();
  expect(ui.getByText(/Hệ thống đã ghi nhớ từ chối quyền/i)).toBeTruthy();
  expect(ui.getAllByText(/Expo Go \(hoặc First AIde\)/i).length).toBeGreaterThanOrEqual(2);

  // Primary action is Mở Cài đặt when canAskAgain is false
  const settingsBtn = ui.getByRole('button', { name: 'Mở Cài đặt' });
  expect(settingsBtn).toBeTruthy();
  fireEvent.press(settingsBtn);
  expect(openSettings).toHaveBeenCalledTimes(1);

  // Retry and camera-free remain operable
  const retryBtn = ui.getByRole('button', { name: 'Thử lại' });
  fireEvent.press(retryBtn);
  expect(retry).toHaveBeenCalledTimes(1);

  const cameraFreeBtn = ui.getByRole('button', { name: 'Demo không cần camera' });
  fireEvent.press(cameraFreeBtn);
  expect(cameraFree).toHaveBeenCalledTimes(1);
});

test('VR05-ISS-06: native UI-02b with canAskAgain=true provides Thử lại as primary and Mở Cài đặt as secondary', () => {
  const openSettings = jest.fn();
  const retry = jest.fn();
  const cameraFree = jest.fn();

  const ui = render(
    <PreparationScreen
      screen="UI-02b"
      canAskAgain={true}
      onOpenSettings={openSettings}
      onRetryCamera={retry}
      onCameraFreeDemo={cameraFree}
    />
  );

  expect(ui.queryByText(/Hệ thống đã ghi nhớ từ chối quyền/i)).toBeNull();
  expect(ui.getByRole('button', { name: 'Thử lại' })).toBeTruthy();
  expect(ui.getByRole('button', { name: 'Mở Cài đặt' })).toBeTruthy();
  expect(ui.getByRole('button', { name: 'Demo không cần camera' })).toBeTruthy();

  fireEvent.press(ui.getByRole('button', { name: 'Mở Cài đặt' }));
  expect(openSettings).toHaveBeenCalledTimes(1);
  fireEvent.press(ui.getByRole('button', { name: 'Thử lại' }));
  expect(retry).toHaveBeenCalledTimes(1);
});

test('VR05-ISS-01: preparation screens enable visible vertical scroll indicators', () => {
  const ui = render(<PreparationScreen screen="UI-05" checks={{ shoulders: false, doll: false, light: false }} />);
  const scrollViews = ui.UNSAFE_getAllByType(require('react-native').ScrollView);
  expect(scrollViews.length).toBeGreaterThan(0);
  scrollViews.forEach(sv => {
    expect(sv.props.showsVerticalScrollIndicator).toBe(true);
  });
});

test('VR07-C01: UI-01, UI-02 and UI-02b reject live camera error detection promise and require truthful simulated guidance', () => {
  const ui1 = render(<PreparationScreen screen="UI-01" />);
  expect(ui1.queryByText(/Camera nhìn bạn làm và nhắc ngay khi sai/i)).toBeNull();
  expect(ui1.queryByText(/nhìn bạn làm/i)).toBeNull();
  expect(ui1.getByText(/hướng dẫn mô phỏng/i)).toBeTruthy();
  expect(ui1.getByText(/chưa có nhận diện AI/i)).toBeTruthy();

  const ui2 = render(<PreparationScreen screen="UI-02" />);
  expect(ui2.queryByText(/nhìn bạn tập/i)).toBeNull();
  expect(ui2.getByText(/xem trước khung ngắm và hỗ trợ căn chỉnh tại chỗ/i)).toBeTruthy();

  const ui2bWeb = render(<PreparationScreen screen="UI-02b" />);
  expect(ui2bWeb.queryByText(/nhìn được bạn tập/i)).toBeNull();
  expect(ui2bWeb.getByText(/xem trước khung ngắm/i)).toBeTruthy();
});




