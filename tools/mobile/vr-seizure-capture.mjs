import { execFileSync } from 'node:child_process';
import { copyFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const cli = 'C:/Users/vinhle/AppData/Local/Programs/orca/resources/bin/orca.exe';
const page = process.argv[2] || 'f08f1faa-0a27-4770-a803-23f53848c777';
const outputDir = path.resolve('docs/mobile/evidence/visual-recovery/app-renders');

const evidence = {
  batch: 'VR-03-Seizure',
  timestamp: new Date().toISOString(),
  platform: 'React Native Web (Expo SDK 58 export served locally at http://127.0.0.1:19006/)',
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

  console.log('Opening Seizure setup (UI-10a)...');
  click('Chọn demo co giật');
  waitText('Co giật: cần 2 người');
  measure('UI-10a', '390x844');
  capture('UI10a-seizure-setup-390x844.png');

  console.log('Starting Seizure demo training...');
  click('Bắt đầu demo');
  waitText('Xoay ngang điện thoại');

  setViewport(844, 390);
  waitText('Căn chỉnh khung tập');

  click('Thấy vai');
  click('Búp bê');
  click('Đủ sáng');
  waitText('Đã khóa vị trí búp bê');

  waitText('TÌNH HUỐNG');
  waitText('Tạm dừng kịch bản');
  click('Tạm dừng kịch bản');

  console.log('Triggering fatal error for seizure (UI-10)...');
  click('Điều khiển thử nghiệm nội bộ');
  click('Bắt đầu lỗi nghiêm trọng mô phỏng');
  click('Điều khiển thử nghiệm nội bộ');
  waitText('BỎ THÌA RA!');
  measure('UI-10', '844x390');
  capture('UI10-seizure-fatal-844x390.png');

  console.log('Ending seizure demo for UI-10b...');
  click('Điều khiển thử nghiệm nội bộ');
  click('Kết thúc mô phỏng');
  setViewport(390, 844);
  waitText('CÓ LỖI MÔ PHỎNG');
  measure('UI-10b', '390x844');
  capture('UI10b-seizure-result-390x844.png');

  console.log('Seizure capture completed successfully: 3 screenshots captured.');
  evidence.success = true;
} catch (error) {
  console.error('Seizure capture error:', error);
  evidence.success = false;
  evidence.error = String(error);
} finally {
  const jsonPath = path.resolve('docs/mobile/evidence/visual-recovery/vr03-seizure-evidence.json');
  try {
    writeFileSync(jsonPath, JSON.stringify(evidence, null, 2));
    console.log(`Saved seizure render evidence to ${jsonPath}`);
  } catch (e) {
    console.log('Evidence output:', JSON.stringify(evidence, null, 2));
  }
}
