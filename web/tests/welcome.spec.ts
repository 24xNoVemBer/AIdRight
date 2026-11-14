import { expect, test } from '@playwright/test';

test('welcome keeps the safety notice visible and starts the permissions screen', async ({ page }, testInfo) => {
  const runtimeErrors: string[] = [];
  page.on('pageerror', (error) => runtimeErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') runtimeErrors.push(message.text());
  });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'First AIde', exact: true })).toBeVisible();
  await expect(page.getByText('Dữ liệu giả lập', { exact: true })).toBeVisible();
  const notice = page.getByRole('note', { name: 'Lưu ý an toàn' });
  await expect(notice).toContainText('Không dùng trong lúc cấp cứu thật');
  await expect(notice).toContainText('gọi 115 ngay');

  const start = page.getByRole('button', { name: 'Tôi đã hiểu, bắt đầu' });
  await expect(start).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
  const screenshot = testInfo.outputPath('ui-01.png');
  await page.screenshot({ path: screenshot, fullPage: true });
  await testInfo.attach('UI-01 before interaction', { path: screenshot, contentType: 'image/png' });

  await start.click();
  await expect(page.getByRole('heading', { name: 'Cho phép dùng camera' })).toBeVisible();
  await expect(notice).toBeVisible();
  await expect(page).toHaveURL('http://127.0.0.1:4173/');
  expect(runtimeErrors).toEqual([]);
});

test('start supports keyboard input without submitting an enclosing form', async ({ page }) => {
  await page.goto('/');
  const start = page.getByRole('button', { name: 'Tôi đã hiểu, bắt đầu' });
  await expect(start).toBeVisible();

  await page.evaluate(() => {
    const form = document.createElement('form');
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      form.dataset.submitted = 'true';
    });
    document.body.append(form);
    form.append(document.querySelector('#app')!);
  });

  await page.keyboard.press('Tab');
  await expect(start).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Cho phép dùng camera' })).toBeVisible();
  await expect(page.locator('form')).not.toHaveAttribute('data-submitted', 'true');
});
