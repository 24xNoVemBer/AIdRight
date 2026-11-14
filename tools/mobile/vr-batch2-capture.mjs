import { execFileSync } from 'node:child_process';
import { copyFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const cli = 'C:/Users/vinhle/AppData/Local/Programs/orca/resources/bin/orca.exe';
const page = process.argv[2] || 'f08f1faa-0a27-4770-a803-23f53848c777';
const outputDir = path.resolve('docs/mobile/evidence/visual-recovery/app-renders');

const evidence = {
  batch: 'VR-02',
  timestamp: new Date().toISOString(),
  platform: 'React Native Web (Expo SDK 58 export served locally at http://127.0.0.1:19006/)',
  note: 'Rendered evidence captured from live web runtime at matched 390x844 (portrait) and 844x390 (landscape) viewports. Physical iPhone testing remains PENDING_OWNER_DEVICE_SCREENSHOT.',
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
    const buttons = [...document.querySelectorAll('[role=button]')].map(b => {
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
      buttons,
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

  // Go to UI-02
  console.log('Navigating to UI-02...');
  setViewport(390, 844);
  click('Bắt đầu');
  waitText('Cho phép dùng camera');

  // Use camera-free demo to reach UI-03
  console.log('Selecting Demo không cần camera to reach UI-03...');
  click('Demo không cần camera');
  waitText('Hôm nay tập tình huống nào?');

  // 1. UI-03 (Chọn tình huống) @ 390x844
  console.log('Measuring & capturing UI-03 (390x844)...');
  setViewport(390, 844);
  measure('UI-03', '390x844');
  capture('UI03-selection-390x844.png');

  // 2. UI-03 @ 320x740
  console.log('Measuring & capturing UI-03 (320x740)...');
  setViewport(320, 740);
  measure('UI-03', '320x740');
  capture('UI03-selection-320x740.png');

  // Navigate to UI-04
  console.log('Selecting Đuối nước to navigate to UI-04...');
  setViewport(390, 844);
  click('Chọn đuối nước');
  waitText('Đặt búp bê và điện thoại');

  // 3. UI-04 (Hướng dẫn đặt máy) @ 390x844
  console.log('Measuring & capturing UI-04 (390x844)...');
  setViewport(390, 844);
  measure('UI-04', '390x844');
  capture('UI04-setup-390x844.png');

  // 4. UI-04 @ 320x740
  console.log('Measuring & capturing UI-04 (320x740)...');
  setViewport(320, 740);
  measure('UI-04', '320x740');
  capture('UI04-setup-320x740.png');

  // Navigate to UI-04b
  console.log('Clicking Đã đặt xong to navigate to UI-04b...');
  setViewport(390, 844);
  click('Đã đặt xong');
  waitText('Xoay ngang điện thoại');

  // 5. UI-04b (Xoay ngang điện thoại) @ 390x844
  console.log('Measuring & capturing UI-04b (390x844)...');
  setViewport(390, 844);
  measure('UI-04b', '390x844');
  capture('UI04b-rotation-390x844.png');

  // 6. UI-04b @ 320x740
  console.log('Measuring & capturing UI-04b (320x740)...');
  setViewport(320, 740);
  measure('UI-04b', '320x740');
  capture('UI04b-rotation-320x740.png');

  // Arm timer interceptor to pause UI-04c so we can capture it cleanly!
  console.log('Arming timer interceptor on UI-04b before landscape switch...');
  evaluate(`(() => {
    window.__origSetTimeout = window.setTimeout;
    window.__intercept4c = true;
    window.setTimeout = function(fn, delay, ...args) {
      if (window.__intercept4c && delay === 650) {
        window.__resume4c = () => {
          window.__intercept4c = false;
          return window.__origSetTimeout(fn, 10, ...args);
        };
        return 999991;
      }
      return window.__origSetTimeout(fn, delay, ...args);
    };
    return true;
  })()`);

  // Switch to landscape (844x390) which triggers transition to UI-04c
  console.log('Setting viewport to landscape (844x390)...');
  setViewport(844, 390);

  // Wait for UI-04c
  console.log('Waiting for UI-04c (Đang chuẩn bị mô phỏng)…');
  waitText('Đang chuẩn bị mô phỏng');

  // 7. UI-04c (Đang chuẩn bị mô phỏng) @ 844x390
  console.log('Measuring & capturing UI-04c (844x390)...');
  measure('UI-04c', '844x390');
  capture('UI04c-loading-844x390.png');

  // Resume transition from UI-04c to UI-05
  console.log('Resuming transition to UI-05...');
  evaluate(`(() => {
    if (window.__resume4c) {
      window.__resume4c();
    }
    return true;
  })()`);

  // Wait for calibration screen UI-05
  console.log('Waiting for UI-05 Căn chỉnh khung tập...');
  waitText('Căn chỉnh khung tập');

  // 8. UI-05 (Căn chỉnh – chưa thấy vai) @ 844x390
  console.log('Measuring & capturing UI-05 (844x390)...');
  measure('UI-05', '844x390');
  capture('UI05-calibration-844x390.png');

  // Arm timer interceptor for UI-05b (delay 2000) and UI-06 countdown (setInterval)
  console.log('Arming timer interceptors for UI-05b and UI-06 countdown before locking...');
  evaluate(`(() => {
    window.__intercept5b = true;
    const origSetTimeout = window.setTimeout;
    window.setTimeout = function(fn, delay, ...args) {
      if (window.__intercept5b && delay === 2000) {
        window.__resume5b = () => {
          window.__intercept5b = false;
          return origSetTimeout(fn, 10, ...args);
        };
        return 999993;
      }
      return origSetTimeout(fn, delay, ...args);
    };

    window.__origSetInterval = window.setInterval;
    window.__interceptCountdown = true;
    window.setInterval = function(fn, delay, ...args) {
      if (window.__interceptCountdown && delay === 1000) {
        window.__resumeCountdown = () => {
          window.__interceptCountdown = false;
          return window.__origSetInterval(fn, delay, ...args);
        };
        return 999992;
      }
      return window.__origSetInterval(fn, delay, ...args);
    };
    return true;
  })()`);

  // Toggle checks to reach UI-05b
  console.log('Toggling checklist items for UI-05b...');
  click('Thấy vai');
  click('Búp bê');
  click('Đủ sáng');
  waitText('Đã khóa vị trí búp bê');

  // 9. UI-05b (Căn chỉnh – đang khóa vị trí) @ 844x390
  console.log('Measuring & capturing UI-05b (844x390)...');
  measure('UI-05b', '844x390');
  capture('UI05b-locked-844x390.png');

  // Resume transition from UI-05b to UI-06
  console.log('Resuming transition from UI-05b to UI-06...');
  evaluate(`(() => {
    if (window.__resume5b) {
      window.__resume5b();
    }
    return true;
  })()`);

  // Wait for transition to UI-06
  console.log('Waiting for transition to UI-06 (Kịch bản và đếm ngược)...');
  waitText('TÌNH HUỐNG');

  // 10. UI-06 (Kịch bản và đếm ngược) @ 844x390
  console.log('Measuring & capturing UI-06 (844x390)...');
  measure('UI-06', '844x390');
  capture('UI06-countdown-844x390.png');

  console.log('Batch VR-02 capture completed successfully: 10 screenshots captured.');
  evidence.success = true;
} catch (error) {
  console.error('Capture error:', error);
  evidence.success = false;
  evidence.error = String(error);
} finally {
  const jsonPath = path.resolve('docs/mobile/evidence/visual-recovery/vr02-render-evidence.json');
  try {
    writeFileSync(jsonPath, JSON.stringify(evidence, null, 2));
    console.log(`Saved render evidence to ${jsonPath}`);
  } catch (e) {
    console.log('Evidence output:', JSON.stringify(evidence, null, 2));
  }
}
