import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

// Exercise only visible controls of our local exported React Native Web app through Orca.
const cli = 'C:/Users/vinhle/AppData/Local/Programs/orca/resources/bin/orca.exe';
const page = process.argv[2];
assert.ok(page, 'Pass the existing Orca browserPageId; do not create duplicate tabs.');
const output = path.resolve(process.argv[3] ?? 'docs/mobile/evidence');
mkdirSync(output, { recursive: true });
const report = { kind: 'React Native Web layout smoke, not an iPhone test', checks: [], screenshots: [] };

function call(command, ...args) {
  const raw = execFileSync(cli, [command, '--page', page, ...args, '--json'], { encoding: 'utf8', maxBuffer: 2_000_000, timeout: 45_000, windowsHide: true });
  const payload = JSON.parse(raw);
  assert.equal(payload.ok, true, raw);
  return payload.result;
}
function evaluate(expression) {
  const result = call('eval', '--expression', expression);
  assert.equal(result.origin, 'http://127.0.0.1:19006/');
  return JSON.parse(result.result);
}
function click(label) {
  evaluate(`(() => { const button = [...document.querySelectorAll('[role=button]')].find(e => e.textContent.trim() === ${JSON.stringify(label)}); if (!button) throw Error('Missing visible control: ' + ${JSON.stringify(label)}); if (button.getAttribute('aria-disabled') === 'true') throw Error('Disabled control'); button.click(); return true; })()`);
}
function wait(text) { call('wait', '--text', text); }
function viewport(width, height) { call('viewport', '--width', String(width), '--height', String(height), '--mobile'); }
function capture(name, full = false) {
  const image = call(full ? 'full-screenshot' : 'screenshot');
  const target = path.join(output, `${name}.png`);
  copyFileSync(image.path, target);
  report.screenshots.push(path.relative(process.cwd(), target));
  const measurement = evaluate(`({width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth>innerWidth,fakeClock:document.body.textContent.includes('9:41'),fakeBattery:document.body.textContent.includes('●●● 100%')})`);
  assert.equal(measurement.overflow, false, `${name}: horizontal overflow`);
  assert.equal(measurement.fakeClock, false);
  assert.equal(measurement.fakeBattery, false);
  report.checks.push({ name, ...measurement });
}
function visible(label) {
  const bounds = evaluate(`(() => { const e=[...document.querySelectorAll('*')].find(e=>e.textContent.trim()===${JSON.stringify(label)} && ![...e.children].some(c=>c.textContent.trim()===${JSON.stringify(label)})); if(!e) throw Error('Missing status'); const r=e.getBoundingClientRect(); return {label:${JSON.stringify(label)},top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:innerWidth,height:innerHeight};})()`);
  assert.ok(bounds.top >= 0 && bounds.bottom <= bounds.height && bounds.left >= 0 && bounds.right <= bounds.width, JSON.stringify(bounds));
  report.checks.push({ name: 'critical status in viewport', ...bounds });
}

try {
  call('reload'); viewport(390, 844); call('snapshot', '--interactive'); capture('welcome-390x844-final');
  viewport(320, 740); capture('welcome-320x740-final');
  click('Bắt đầu'); wait('Cho phép camera'); capture('permission-320x740-final');
  click('Demo không cần camera'); wait('Bạn muốn luyện tập gì?');
  click('Chọn đuối nước'); wait('Đã đặt xong · Tiếp tục');
  viewport(844, 390); click('Đã đặt xong · Tiếp tục'); wait('Căn chỉnh khung tập'); capture('calibration-844x390-final');
  for (const label of ['○ Thấy vai và nửa người trên', '○ Búp bê trong khung', '○ Đủ sáng']) click(label);
  wait('Kịch bản luyện tập'); capture('countdown-844x390-final');
  wait('Tạm dừng kịch bản'); click('Tạm dừng kịch bản'); capture('training-844x390-final');
  click('Điều khiển thử nghiệm nội bộ'); click('Bắt đầu cảnh báo mô phỏng'); click('Điều khiển thử nghiệm nội bộ');
  capture('warning-844x390-final'); visible('▲ Cảnh báo mô phỏng');
  click('Điều khiển thử nghiệm nội bộ'); click('Xóa cảnh báo mô phỏng'); click('Bắt đầu lỗi nghiêm trọng mô phỏng'); click('Điều khiển thử nghiệm nội bộ');
  capture('fatal-844x390-final'); visible('■ Lỗi nghiêm trọng mô phỏng · Đã tạm dừng');
  click('Điều khiển thử nghiệm nội bộ'); click('Mô phỏng mất theo dõi'); click('Xác nhận đã sửa lỗi mô phỏng'); click('Điều khiển thử nghiệm nội bộ');
  capture('tracking-844x390-final'); visible('◆ Mất theo dõi · Đã tạm dừng');
  click('Điều khiển thử nghiệm nội bộ'); click('Khôi phục theo dõi mô phỏng');
  // The script is paused near its start; finish only the remaining synthetic steps.
  for (let count = 0; count < 5; count++) {
    const hasNext = evaluate(`[...document.querySelectorAll('[role=button]')].some(e=>e.textContent.trim()==='Bước tiếp theo (mô phỏng)')`);
    if (!hasNext) break;
    click('Bước tiếp theo (mô phỏng)');
  }
  wait('Xem kết quả'); click('Xem kết quả'); viewport(390, 844); wait('Chưa đánh giá'); capture('result-390x844-final', true);
  click('Lịch sử'); wait('Lịch sử mô phỏng'); capture('history-390x844-final');
  report.console = call('console', '--limit', '30').entries;
  report.passed = true;
} catch (error) {
  report.passed = false; report.error = String(error);
  try { capture('visual-smoke-failure'); } catch { /* preserve the original failure */ }
  throw error;
} finally {
  writeFileSync(path.join(output, 'visual-smoke.json'), `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify({ passed: report.passed, screenshots: report.screenshots.length, checks: report.checks.length, error: report.error }));
}
