import { execFileSync } from 'node:child_process';
import { copyFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const cli = 'C:/Users/vinhle/AppData/Local/Programs/orca/resources/bin/orca.exe';
const page = process.argv[2] || 'f08f1faa-0a27-4770-a803-23f53848c777';
const outputDir = path.resolve('docs/mobile/evidence/visual-recovery/app-renders');

const evidence = {
  batch: 'VR-01',
  timestamp: new Date().toISOString(),
  platform: 'React Native Web (Expo SDK 58 export served locally at http://127.0.0.1:19006/)',
  note: 'Rendered evidence captured from live web runtime at matched 390x844 and narrow 320x740 viewports. Physical iPhone testing remains PENDING_OWNER_DEVICE_SCREENSHOT.',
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
    const buttons = [...document.querySelectorAll('[role=button]')].map(b => ({
      text: b.textContent.trim().replace(/\\s+/g, ' '),
      rect: b.getBoundingClientRect()
    }));
    return {
      screen: ${JSON.stringify(screenName)},
      viewport: ${JSON.stringify(viewportName)},
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      scrollWidth: Math.max(doc.scrollWidth, body.scrollWidth),
      scrollHeight: Math.max(doc.scrollHeight, body.scrollHeight),
      hasOverflow,
      buttonCount: buttons.length,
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

  // UI-01 @ 390x844
  console.log('Measuring & capturing UI-01 (390x844)...');
  setViewport(390, 844);
  measure('UI-01', '390x844');
  capture('UI01-welcome-390x844.png');

  // UI-01 @ 320x740
  console.log('Measuring & capturing UI-01 (320x740)...');
  setViewport(320, 740);
  measure('UI-01', '320x740');
  capture('UI01-welcome-320x740.png');

  // Navigate to UI-02
  console.log('Navigating to UI-02...');
  setViewport(390, 844);
  click('Bắt đầu');
  waitText('Cho phép dùng camera');

  // UI-02 @ 390x844
  console.log('Measuring & capturing UI-02 (390x844)...');
  measure('UI-02', '390x844');
  capture('UI02-permission-390x844.png');

  // UI-02 @ 320x740
  console.log('Measuring & capturing UI-02 (320x740)...');
  setViewport(320, 740);
  measure('UI-02', '320x740');
  capture('UI02-permission-320x740.png');

  // Inject denial mock before clicking to reach UI-02b
  console.log('Injecting camera denial mock to transition to UI-02b...');
  evaluate(`(() => {
    if (navigator.mediaDevices) {
      navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('Permission denied', 'NotAllowedError'));
    }
    return true;
  })()`);

  // Trigger permission request -> rejected by mock -> navigates to UI-02b
  console.log('Clicking Cho phép camera with rejection mock...');
  setViewport(390, 844);
  click('Cho phép camera');
  waitText('Chưa có quyền camera');

  // UI-02b @ 390x844
  console.log('Measuring & capturing UI-02b (390x844)...');
  measure('UI-02b', '390x844');
  capture('UI02b-denied-390x844.png');

  // UI-02b @ 320x740
  console.log('Measuring & capturing UI-02b (320x740)...');
  setViewport(320, 740);
  measure('UI-02b', '320x740');
  capture('UI02b-denied-320x740.png');

  console.log('All 6 renders captured successfully.');
  evidence.success = true;
} catch (error) {
  console.error('Capture error:', error);
  evidence.success = false;
  evidence.error = String(error);
} finally {
  const jsonPath = path.resolve('docs/mobile/evidence/visual-recovery/vr01-render-evidence.json');
  try {
    writeFileSync(jsonPath, JSON.stringify(evidence, null, 2));
    console.log(`Saved render evidence to ${jsonPath}`);
  } catch (e) {
    console.log('Evidence output:', JSON.stringify(evidence, null, 2));
  }
}
