import { expect, test } from '@playwright/test';
import { mockCamera, reachCalibration } from './camera-mock';

test('UI-01 through UI-06 have evidence; countdown completes once and releases camera', async ({ page }, info) => {
  await mockCamera(page);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto('/');
  await page.clock.install();

  const capture = async (screen: string) => {
    await expect(page.locator('main')).toHaveAttribute('data-screen', screen);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    if (info.project.name === 'landscape' && ['UI-05', 'UI-05b', 'UI-06'].includes(screen)) {
      expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)).toBe(true);
    }
    const path = info.outputPath(`${screen}.png`);
    await page.screenshot({ path, fullPage: true });
    await info.attach(screen, { path, contentType: 'image/png' });
  };

  // UI-01
  await capture('UI-01');
  await page.getByRole('button', { name: 'Tôi đã hiểu, bắt đầu' }).click();

  // UI-02
  await capture('UI-02');
  await page.getByRole('button', { name: 'Cho phép camera' }).click();

  // UI-03
  await capture('UI-03');
  await page.getByRole('button', { name: 'Đuối nước (trẻ em)', exact: true }).click();

  // UI-04
  await capture('UI-04');
  await page.getByRole('button', { name: /Đã đặt xong/ }).click();

  // If in portrait or compact, check UI-04b
  if (await page.evaluate(() => window.innerWidth < window.innerHeight)) {
    await capture('UI-04b');
    await page.getByRole('button', { name: 'Đã xoay ngang' }).click();
  }

  // UI-04c (Loading model)
  await capture('UI-04c');
  await page.getByRole('button', { name: 'Tiếp tục vào căn chỉnh' }).click();

  // UI-05 (Căn chỉnh)
  await page.locator('main[data-screen="UI-05"]').waitFor({ timeout: 4000 });
  await capture('UI-05');
  await expect(page.locator('video')).toHaveJSProperty('muted', true);

  // Check shoulders to enter UI-05b (Đang khóa vị trí)
  await page.locator('#mock-shoulders').check();

  await capture('UI-05b');
  await expect(page.locator('.locked-ring')).toBeVisible();

  // Proceed to UI-06
  await page.locator('main[data-screen="UI-05b"] .button-primary').dispatchEvent('click');

  // UI-06
  await capture('UI-06');
  await page.clock.fastForward(3000);
  await expect(page.getByRole('status')).toContainText('Đếm ngược hoàn tất');
  await page.clock.fastForward(10000);

  expect(await page.evaluate(() => window.cameraTest.completions)).toBe(1);
  expect(await page.evaluate(() => window.cameraTest.stopped)).toBe(1);
  await expect(page.locator('main')).toHaveAttribute('data-screen', 'UI-06');
  expect(await page.evaluate(() => window.cameraTest.constraints)).toEqual([
    { audio: false, video: { facingMode: { ideal: 'environment' } } },
  ]);
  expect(errors).toEqual([]);
});

test('permission denial is actionable and retry succeeds without duplicate requests', async ({ page }) => {
  await mockCamera(page, { deny: true });
  await page.goto('/');
  await page.getByRole('button', { name: 'Tôi đã hiểu, bắt đầu' }).click();
  await page.getByRole('button', { name: 'Cho phép camera' }).click();

  // Should transition to UI-02b
  await expect(page.locator('main')).toHaveAttribute('data-screen', 'UI-02b');
  await expect(page.getByRole('status')).toContainText('Quyền camera bị từ chối');

  await page.getByRole('button', { name: 'Thử lại camera' }).click();
  await expect(page.locator('main')).toHaveAttribute('data-screen', 'UI-03');
  expect(await page.evaluate(() => window.cameraTest.requests)).toBe(2);
});

test('late permission response after back is stopped; stale clicks cannot navigate twice', async ({ page }) => {
  await mockCamera(page, { delay: true });
  await page.goto('/');
  await page.getByRole('button', { name: 'Tôi đã hiểu, bắt đầu' }).evaluate((button) => {
    if (button instanceof HTMLButtonElement) {
      button.click();
      button.click();
    }
  });
  await expect(page.locator('main')).toHaveAttribute('data-screen', 'UI-02');

  await page.getByRole('button', { name: 'Cho phép camera' }).evaluate((button) => {
    if (button instanceof HTMLButtonElement) {
      button.click();
      button.click();
    }
  });
  expect(await page.evaluate(() => window.cameraTest.requests)).toBe(1);

  await page.getByRole('button', { name: 'Quay lại', exact: true }).click();
  await page.evaluate(() => window.cameraTest.resolve());
  await expect.poll(() => page.evaluate(() => window.cameraTest.stopped)).toBe(1);
  await expect(page.locator('main')).toHaveAttribute('data-screen', 'UI-01');
});

test('back navigation cleans up preview and cancels an unfinished countdown', async ({ page }) => {
  await mockCamera(page);
  await reachCalibration(page);

  await page.getByRole('button', { name: 'Quay lại', exact: true }).click();
  expect(await page.evaluate(() => window.cameraTest.stopped)).toBe(1);
  await expect(page.locator('main')).toHaveAttribute('data-screen', 'UI-04');

  await page.getByRole('button', { name: /Đã đặt xong/ }).click();
  const rotateBtn = page.getByRole('button', { name: /Đã xoay ngang|Tiếp tục/ });
  if (await rotateBtn.isVisible({ timeout: 500 }).catch(() => false)) {
    await rotateBtn.click();
  }

  await page.clock.install();
  for (const id of ['#mock-shoulders', '#mock-doll', '#mock-lighting']) {
    await page.locator(id).check();
  }

  await page.getByRole('button', { name: /tiếp tục|Bắt đầu đếm ngược/i }).click();
  await page.clock.fastForward(1000);
  await page.getByRole('button', { name: 'Quay lại', exact: true }).click();
  await page.clock.fastForward(10000);
  expect(await page.evaluate(() => window.cameraTest.completions)).toBe(0);

  // Can navigate back all the way to UI-01
  for (const expected of ['UI-04', 'UI-03', 'UI-02', 'UI-01']) {
    await page.getByRole('button', { name: 'Quay lại', exact: true }).click();
    await expect(page.locator('main')).toHaveAttribute('data-screen', expected);
  }
});

test('missing camera API does not pretend camera is ready', async ({ page }) => {
  await mockCamera(page, { unavailable: true });
  await page.goto('/');
  await page.getByRole('button', { name: 'Tôi đã hiểu, bắt đầu' }).click();
  await page.getByRole('button', { name: 'Cho phép camera' }).click();
  await expect(page.locator('main')).toHaveAttribute('data-screen', 'UI-02b');
  await expect(page.getByRole('status')).toContainText('không hỗ trợ camera');
  await expect(page.locator('video')).toHaveCount(0);
});

test('camera ending during preview requires recovery rather than a false ready state', async ({ page }) => {
  await mockCamera(page);
  await reachCalibration(page);
  await page.evaluate(() => window.cameraTest.end());
  await expect(page.getByRole('button', { name: /tiếp tục/i })).toBeDisabled();
});

test('leaving the page releases the camera and invalidates the current screen', async ({ page }) => {
  await mockCamera(page);
  await reachCalibration(page);
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => window.cameraTest.stopped)).toBe(1);
  await expect(page.locator('main')).toHaveAttribute('data-screen', 'UI-02');
  await expect(page.locator('video')).toHaveCount(0);
});

test('blocked video playback can be retried before continuing the mock flow', async ({ page }) => {
  await mockCamera(page, { blockPreview: true });
  await reachCalibration(page);
  const retry = page.getByRole('button', { name: 'Phát camera preview' });
  await expect(retry).toBeVisible();

  for (const id of ['#mock-shoulders', '#mock-doll', '#mock-lighting']) {
    await page.locator(id).check();
  }
  const next = page.getByRole('button', { name: /tiếp tục|Bắt đầu đếm ngược/i });
  await expect(next).toBeDisabled();

  await retry.click();
  await expect(next).toBeEnabled();
  await expect(retry).toHaveCount(0);
});
