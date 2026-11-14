import { execFileSync } from 'node:child_process';
import { copyFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const cli = 'C:/Users/vinhle/AppData/Local/Programs/orca/resources/bin/orca.exe';
const page = process.argv[2] || 'f08f1faa-0a27-4770-a803-23f53848c777';
const outputDir = path.resolve('docs/mobile/evidence/visual-recovery/app-renders');

const evidence = {
  batch: 'VR-03',
  timestamp: new Date().toISOString(),
  platform: 'React Native Web (Expo SDK 58 export served locally at http://127.0.0.1:19006/)',
  note: 'Rendered evidence captured from live web runtime at matched 390x844 (portrait) and 844x390 (landscape) viewports covering all 16 VR-03 target nodes (UI07a-d, UI07, UI08, UI08b, UI09, UI09b, UI10, UI10a-b, UI11, UI11a-c, plus History). Physical iPhone testing remains PENDING_OWNER_DEVICE_SCREENSHOT.',
  renders: [],
  measurements: [],
};

function call(command, ...args) {
  const raw = execFileSync(cli, [command, '--page', page, ...args, '--json'], {
    encoding: 'utf8',
    maxBuffer: 2_000_000,
    timeout: 45_000,
    windowsHide: true,
  });
  const payload = JSON.parse(raw);
  assert.equal(payload.ok, true, raw);
  return payload.result;
}

function evaluate(expression) {
  const result = call('eval', '--expression', expression);
  assert.equal(result.origin, 'http://127.0.0.1:19006/');
  return JSON.parse(result.result);
}

function click(textMatch) {
  evaluate(`(() => {
    const buttons = [...document.querySelectorAll('[role=button], button')];
    const target = buttons.find(b => b.textContent.includes(${JSON.stringify(textMatch)}));
    if (!target) throw new Error('Button not found: ' + ${JSON.stringify(textMatch)});
    target.click();
    return true;
  })()`);
}

function waitText(text) {
  call('wait', '--text', text);
}

function setViewport(width, height) {
  call('viewport', '--width', String(width), '--height', String(height), '--mobile');
}

function capture(filename, full = false) {
  const shot = call(full ? 'full-screenshot' : 'screenshot');
  const targetPath = path.join(outputDir, filename);
  copyFileSync(shot.path, targetPath);
  evidence.renders.push({ filename, path: path.relative(process.cwd(), targetPath) });
}

function measure(screenName, viewportName) {
  const data = evaluate(`(() => {
    const doc = document.documentElement;
    const body = document.body;
    const hasOverflow = doc.scrollWidth > window.innerWidth || body.scrollWidth > window.innerWidth;
    const buttons = [...document.querySelectorAll('[role=button], button')].map(b => {
      const r = b.getBoundingClientRect();
      return {
        text: b.textContent.trim().replace(/\\s+/g, ' '),
        rect: {
          top: Math.round(r.top),
          bottom: Math.round(r.bottom),
          left: Math.round(r.left),
          right: Math.round(r.right),
          width: Math.round(r.width),
          height: Math.round(r.height)
        },
        isVisible: r.width > 0 && r.height > 0,
        isWithinViewportY: r.bottom <= window.innerHeight && r.top >= 0
      };
    });
    const clippedButtons = buttons.filter(b => b.isVisible && (!b.isWithinViewportY));
    return {
      screen: ${JSON.stringify(screenName)},
      viewport: ${JSON.stringify(viewportName)},
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      scrollWidth: Math.max(doc.scrollWidth, body.scrollWidth),
      scrollHeight: Math.max(doc.scrollHeight, body.scrollHeight),
      hasOverflow,
      buttonCount: buttons.length,
      clippedButtonCount: clippedButtons.length,
      clippedButtons: clippedButtons.map(b => ({ text: b.text, rect: b.rect })),
      bodyTextSnippet: body.innerText.slice(0, 300).replace(/\\n+/g, ' | ')
    };
  })()`);
  evidence.measurements.push(data);
  return data;
}

try {
  console.log('Navigating to http://127.0.0.1:19006/ and reloading...');
  call('goto', '--url', 'http://127.0.0.1:19006/');
  call('reload');
  waitText('First AIde');

  setViewport(390, 844);
  click('Tôi đã hiểu, Bắt đầu');
  waitText('Cho phép dùng camera');

  click('Demo không cần camera');
  waitText('Hôm nay tập tình huống nào?');

  // ==========================================
  // RUN 1: Clean Drowning Session to Completion
  // ==========================================
  console.log('=== RUN 1: Clean Drowning Session (UI07a-d, UI07, UI11a, UI11b, History) ===');
  click('Chọn đuối nước');
  waitText('Đặt búp bê và điện thoại');

  click('Đã đặt xong');
  waitText('Xoay ngang điện thoại');

  setViewport(844, 390);
  try { click('Tiếp tục'); } catch {}
  waitText('Căn chỉnh khung tập');

  click('Thấy vai');
  click('Búp bê');
  click('Đủ sáng');
  waitText('Đã khóa vị trí búp bê');

  waitText('TÌNH HUỐNG');
  waitText('Tạm dừng kịch bản');
  click('Tạm dừng kịch bản'); // Pause auto driver!

  // 1. UI-07a (Kiểm tra phản ứng)
  console.log('Capturing UI-07a (Kiểm tra phản ứng)...');
  waitText('Vỗ vai');
  measure('UI-07a', '844x390');
  capture('UI07a-check-844x390.png');

  // 2. UI-07b (Gọi 115)
  console.log('Advancing to UI-07b (Gọi 115)...');
  click('Điều khiển thử nghiệm nội bộ');
  click('Bước tiếp theo (mô phỏng)');
  click('Điều khiển thử nghiệm nội bộ');
  waitText('bật loa ngoài');
  measure('UI-07b', '844x390');
  capture('UI07b-call-844x390.png');

  // 3. UI-07c (Ngửa đầu nâng cằm)
  console.log('Advancing to UI-07c (Ngửa đầu nâng cằm)...');
  click('Điều khiển thử nghiệm nội bộ');
  click('Bước tiếp theo (mô phỏng)');
  click('Điều khiển thử nghiệm nội bộ');
  waitText('nâng cằm');
  measure('UI-07c', '844x390');
  capture('UI07c-airway-844x390.png');

  // 4. UI-07d (5 hơi thổi đầu)
  console.log('Advancing to UI-07d (5 hơi thổi đầu)...');
  click('Điều khiển thử nghiệm nội bộ');
  click('Bước tiếp theo (mô phỏng)');
  click('Điều khiển thử nghiệm nội bộ');
  waitText('Thổi 5 hơi');
  measure('UI-07d', '844x390');
  capture('UI07d-breaths-844x390.png');

  // 5. UI-07 (Ép tim đúng nhịp)
  console.log('Advancing to UI-07 (Ép tim đúng nhịp)...');
  click('Điều khiển thử nghiệm nội bộ');
  click('Bước tiếp theo (mô phỏng)');
  click('Điều khiển thử nghiệm nội bộ');
  waitText('thổi ngạt');
  measure('UI-07', '844x390');
  capture('UI07-cpr-good-844x390.png');

  // Finish session
  console.log('Advancing Step 5 to complete session (UI-11a)...');
  click('Điều khiển thử nghiệm nội bộ');
  click('Bước tiếp theo (mô phỏng)');
  waitText('Hoàn tất kịch bản mô phỏng!');
  measure('UI-11a', '844x390');
  capture('UI11a-completed-844x390.png');

  // UI-11b (Result - Met)
  console.log('Navigating to Result met (UI-11b)...');
  setViewport(390, 844);
  click('Xem kết quả');
  waitText('HOÀN TẤT');
  measure('UI-11b', '390x844');
  capture('UI11b-result-met-390x844.png');

  // History Screen (with populated results)
  console.log('Opening History from Result Screen...');
  click('Lịch sử');
  waitText('Lịch sử mô phỏng');
  measure('History', '390x844');
  capture('History-390x844.png');

  // Return to home
  console.log('Returning to home from History...');
  click('Trang chủ');
  waitText('Hôm nay tập tình huống nào?');

  // ==========================================
  // RUN 2: Drowning with Errors & Interruption
  // ==========================================
  console.log('=== RUN 2: Drowning Errors & Interruption (UI08, UI08b, UI09, UI09b, UI11c, UI11) ===');
  click('Chọn đuối nước');
  waitText('Đặt búp bê và điện thoại');

  click('Đã đặt xong');
  waitText('Xoay ngang điện thoại');

  setViewport(844, 390);
  try { click('Tiếp tục'); } catch {}
  waitText('Căn chỉnh khung tập');

  click('Thấy vai');
  click('Búp bê');
  click('Đủ sáng');
  waitText('Đã khóa vị trí búp bê');

  waitText('TÌNH HUỐNG');
  waitText('Tạm dừng kịch bản');
  click('Tạm dừng kịch bản');

  // Advance to step 5 (CPR)
  console.log('Advancing to Step 5 for warning test...');
  click('Điều khiển thử nghiệm nội bộ');
  click('Bước tiếp theo (mô phỏng)');
  click('Bước tiếp theo (mô phỏng)');
  click('Bước tiếp theo (mô phỏng)');
  click('Bước tiếp theo (mô phỏng)');

  // 6. UI-08 (Cảnh báo chậm)
  console.log('Triggering warning for UI-08...');
  click('Bắt đầu cảnh báo mô phỏng');
  click('Điều khiển thử nghiệm nội bộ');
  waitText('Ép theo nhịp!');
  measure('UI-08', '844x390');
  capture('UI08-cpr-warning-844x390.png');

  // 7. UI-08b (Mất theo dõi)
  console.log('Clearing warning and triggering tracking loss for UI-08b...');
  click('Điều khiển thử nghiệm nội bộ');
  click('Xóa cảnh báo mô phỏng');
  click('Mô phỏng mất theo dõi');
  click('Điều khiển thử nghiệm nội bộ');
  waitText('Đưa búp bê vào khung hình');
  measure('UI-08b', '844x390');
  capture('UI08b-tracking-lost-844x390.png');

  // 8. UI-09 (Lỗi nghiêm trọng)
  console.log('Resuming tracking and triggering fatal error for UI-09...');
  click('Điều khiển thử nghiệm nội bộ');
  click('Khôi phục theo dõi mô phỏng');
  click('Bắt đầu lỗi nghiêm trọng mô phỏng');
  click('Điều khiển thử nghiệm nội bộ');
  waitText('ĐẶT XUỐNG!');
  measure('UI-09', '844x390');
  capture('UI09-fatal-error-844x390.png');

  // 9. UI-09b (Đã sửa lỗi)
  console.log('Clearing fatal error to show recovery UI-09b...');
  click('Điều khiển thử nghiệm nội bộ');
  click('Xác nhận đã sửa lỗi mô phỏng');
  waitText('Đã sửa');
  measure('UI-09b', '844x390');
  capture('UI09b-fatal-recovered-844x390.png');

  // 10. UI-11c (Phiên đã dừng)
  console.log('Stopping session for UI-11c...');
  click('Dừng phiên');
  waitText('Phiên đã dừng');
  measure('UI-11c', '844x390');
  capture('UI11c-stopped-844x390.png');

  // 11. UI-11 (Kết quả chưa đạt)
  console.log('Ending session to view unmet result (UI-11)...');
  setViewport(390, 844);
  click('Kết thúc và xem kết quả');
  waitText('CÓ LỖI MÔ PHỎNG');
  measure('UI-11', '390x844');
  capture('UI11-result-unmet-390x844.png');

  // Return to home
  console.log('Returning to home from UI-11...');
  click('Trang chủ');
  waitText('Hôm nay tập tình huống nào?');

  // ==========================================
  // RUN 3: Seizure Demo (UI-10a, UI-10, UI-10b)
  // ==========================================
  console.log('=== RUN 3: Seizure Demo (UI-10a, UI-10, UI-10b) ===');
  click('Chọn demo co giật');
  waitText('Co giật: cần 2 người');
  measure('UI-10a', '390x844');
  capture('UI10a-seizure-setup-390x844.png');

  click('Bắt đầu demo');
  waitText('Xoay ngang điện thoại');

  setViewport(844, 390);
  try { click('Tiếp tục'); } catch {}
  waitText('Căn chỉnh khung tập');

  click('Thấy vai');
  click('Búp bê');
  click('Đủ sáng');
  waitText('Đã khóa vị trí búp bê');

  waitText('TÌNH HUỐNG');
  waitText('Tạm dừng kịch bản');
  click('Tạm dừng kịch bản');

  // 12. UI-10 (Co giật: BỎ THÌA RA!)
  console.log('Triggering fatal error for seizure (UI-10)...');
  click('Điều khiển thử nghiệm nội bộ');
  click('Bắt đầu lỗi nghiêm trọng mô phỏng');
  click('Điều khiển thử nghiệm nội bộ');
  waitText('BỎ THÌA RA!');
  measure('UI-10', '844x390');
  capture('UI10-seizure-fatal-844x390.png');

  // 13. UI-10b (Co giật kết quả)
  console.log('Ending seizure demo for UI-10b...');
  click('Điều khiển thử nghiệm nội bộ');
  click('Kết thúc mô phỏng');
  setViewport(390, 844);
  waitText('CÓ LỖI MÔ PHỎNG');
  measure('UI-10b', '390x844');
  capture('UI10b-seizure-result-390x844.png');

  console.log('Batch VR-03 capture completed successfully: all 17 screenshots captured.');
  evidence.success = true;
} catch (error) {
  console.error('Capture error:', error);
  evidence.success = false;
  evidence.error = String(error);
} finally {
  const jsonPath = path.resolve('docs/mobile/evidence/visual-recovery/vr03-render-evidence.json');
  try {
    writeFileSync(jsonPath, JSON.stringify(evidence, null, 2));
    console.log(`Saved render evidence to ${jsonPath}`);
  } catch (e) {
    console.log('Evidence output:', JSON.stringify(evidence, null, 2));
  }
}
