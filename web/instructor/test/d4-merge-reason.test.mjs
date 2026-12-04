import test from 'node:test';
import assert from 'node:assert/strict';
import { installDomShim } from '../../app/test/dom-shim.js';
import { createInstructorApi } from '../js/api.js';
import { d4BuoiHocScreen } from '../js/screens/d4-buoi-hoc.js';

test('D4 requires a short reason and passes its trimmed value for a merge', async () => {
  installDomShim();
  const base = createInstructorApi();
  const calls = [];
  const api = {...base, resolveTempStudent: async (classId, options) => {
    calls.push(options);
    return base.resolveTempStudent(classId, options);
  }};
  const screen = await d4BuoiHocScreen.render({api, params:{classId:'ctd-07', state:'ghep-ten-tam'}, pollIntervalMs:0});
  const dialog = screen.querySelector('#d4-merge-dialog');
  const select = dialog.querySelector('#d4-merge-select');
  select.value = 'do-khanh';
  select.dispatchEvent({type:'change',target:select});
  let merge = dialog.querySelectorAll('button').find(b => b.textContent === 'Ghép');
  merge.click();
  await new Promise(r => setImmediate(r));
  assert.equal(calls.length, 0, 'blank reason must not reach API');
  let reason = dialog.querySelector('#d4-merge-reason');
  assert.ok(reason, 'dialog must provide a reason field');
  assert.equal(dialog.textContent.includes('lý do'), true);
  reason.value = 'x'.repeat(201);
  reason.dispatchEvent({type:'input',target:reason});
  merge = dialog.querySelectorAll('button').find(b => b.textContent === 'Ghép');
  merge.click();
  await new Promise(r => setImmediate(r));
  assert.equal(calls.length, 0, 'reason over 200 characters must not reach API');
  reason = dialog.querySelector('#d4-merge-reason');
  reason.value = '  Xác nhận cùng học viên  ';
  reason.dispatchEvent({type:'input',target:reason});
  merge = dialog.querySelectorAll('button').find(b => b.textContent === 'Ghép');
  merge.click();
  await new Promise(r => setImmediate(r));
  assert.equal(calls.length, 1);
  assert.equal(calls[0].reason, 'Xác nhận cùng học viên');
  assert.equal(calls[0].targetStudentId, 'do-khanh');
  screen.destroy();
});

test('D4 still adds a temporary student without a merge reason', async () => {
  installDomShim();
  const base = createInstructorApi();
  const calls = [];
  const api = {...base, resolveTempStudent: async (classId, options) => {
    calls.push(options);
    return base.resolveTempStudent(classId, options);
  }};
  const screen = await d4BuoiHocScreen.render({api, params:{classId:'ctd-07', state:'ghep-ten-tam'}, pollIntervalMs:0});
  const dialog = screen.querySelector('#d4-merge-dialog');
  dialog.querySelectorAll('button').find(b => b.textContent === 'Thêm làm học viên mới').click();
  await new Promise(r => setImmediate(r));
  assert.equal(calls.length, 1);
  assert.equal(calls[0].mode, 'add_new');
  assert.equal('reason' in calls[0], false);
  assert.equal(dialog.open, false);
  screen.destroy();
});
