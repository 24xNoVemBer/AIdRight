import { expect, test } from '@playwright/test';
import { mockCamera, reachCalibration } from './camera-mock';

test('branding uses a local vector and keeps the full first-screen warning', async ({ page }) => {
  await page.goto('/');
  const logo = page.locator('.brand-icon img');
  await expect(logo).toBeVisible();
  expect(await logo.evaluate((image) => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0)).toBe(true);
  expect(await logo.getAttribute('src')).toMatch(/\.svg(?:\?|$)/);
  await expect(page.locator('.wordmark span')).toHaveCSS('color', 'rgb(15, 157, 138)');
  await expect(page.getByRole('note', { name: 'Lưu ý an toàn' })).toContainText('Không dùng trong lúc cấp cứu thật');

  await page.getByRole('button', { name: 'Tôi đã hiểu, bắt đầu' }).click();
  await expect(page.getByRole('heading', { name: 'Cho phép dùng camera' })).toBeVisible();
  await expect(page.getByText('App không dùng micro')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cho phép camera' })).toBeVisible();
  await expect(page.getByRole('note', { name: 'Lưu ý an toàn' })).toContainText('115');
});

test('scenario cards preserve hierarchy and unavailable cards cannot navigate', async ({ page }) => {
  await mockCamera(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Tôi đã hiểu, bắt đầu' }).click();
  await page.getByRole('button', { name: 'Cho phép camera' }).click();
  await expect(page.locator('.scenario-card')).toHaveCount(4);
  await expect(page.getByRole('note', { name: 'Lưu ý an toàn' })).toContainText('115');

  const drowning = page.getByRole('button', { name: 'Đuối nước (trẻ em)', exact: true });
  await expect(drowning).toContainText('Sẵn sàng');
  await expect(drowning).toContainText('Búp bê trẻ em');
  await expect(drowning).toContainText('30 ép : 2 thổi');
  await expect(drowning).toHaveCSS('background-color', 'rgb(15, 157, 138)');

  for (const title of ['Co giật', 'Hóc dị vật', 'Chảy máu · Rắn cắn · Tai nạn']) {
    const card = page.getByRole('button', { name: title, exact: true });
    await expect(card).toBeDisabled();
    await card.evaluate((node) => {
      if (node instanceof HTMLButtonElement) node.click();
    });
    await expect(page.locator('main')).toHaveAttribute('data-screen', 'UI-03');
  }
});

test('setup has green numbered chips and a readable distance annotation', async ({ page }) => {
  await mockCamera(page);
  await reachCalibration(page);
  await page.getByRole('button', { name: 'Quay lại', exact: true }).click();

  const chips = page.locator('.position-steps .step-chip');
  await expect(chips).toHaveText(['1', '2', '3', '4']);
  await expect(chips.first()).toHaveCSS('background-color', 'rgb(220, 252, 231)');

  const diagram = page.getByRole('img', { name: /Điện thoại đặt chéo|Sơ đồ/ });
  await expect(diagram).toContainText(/1,5\s*–\s*2,5\s*m/);

  const annotation = diagram.locator('.distance-label');
  const bounds = await annotation.boundingBox();
  expect(bounds!.width).toBeGreaterThan(60);

  await expect(page.locator('.position-steps')).toBeVisible();
  await expect(page.getByRole('button', { name: /Đã đặt xong/ })).toBeEnabled();
});

test('camera target is unobscured and countdown keeps its Figma geometry', async ({ page }, info) => {
  await mockCamera(page);
  await reachCalibration(page);
  await page.clock.install();

  const backButton = page.locator('.back-button');
  await backButton.focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(backButton).toBeFocused();

  if (info.project.name === 'landscape') {
    const target = (await page.locator('.calibration-target-box').boundingBox())!;
    expect(target.width).toBe(300);
    expect(target.height).toBe(140);
    for (const label of await page.getByRole('checkbox').all()) {
      expect((await label.locator('..').boundingBox())!.height).toBeGreaterThanOrEqual(36);
    }
  }

  // Check all conditions to trigger UI-05b then countdown UI-06
  for (const id of ['#mock-shoulders', '#mock-doll', '#mock-lighting']) {
    await page.locator(id).check();
  }

  await page.getByRole('button', { name: /tiếp tục|Bắt đầu đếm ngược/i }).click();

  const circle = (await page.locator('.countdown-ring').boundingBox())!;
  expect(circle.width).toBe(220);
  expect(circle.height).toBe(220);
  await expect(page.locator('.countdown-ring')).toHaveCSS('font-size', '120px');
  await expect(page.getByText('TÌNH HUỐNG', { exact: true })).toBeVisible();

  if (info.project.name === 'landscape') {
    const back = (await page.locator('.back-button').boundingBox())!;
    expect(back.y).toBeGreaterThanOrEqual(0);
    await expect(page.locator('.back-button')).toBeInViewport();
  }
});
