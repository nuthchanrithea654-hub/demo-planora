import { test, expect } from '@playwright/test';

const origin = process.env.PLANORA_LOCAL_URL || 'http://127.0.0.1:5173';
const sizes = [[1280, 800], [1440, 900], [1600, 900], [320, 568], [375, 812], [390, 844], [430, 932], [768, 1024]];

for (const [width, height] of sizes) {
  test(`hero fits ${width} × ${height}`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    await page.route('**/api/auth/refresh', route => route.fulfill({ status: 401, json: { error: 'Session expired' } }));
    await page.goto(origin);
    await expect(page.locator('.device-rsvp')).toBeVisible();
    const metrics = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      dpr: devicePixelRatio,
      zoom: visualViewport.scale,
      phones: [...document.querySelectorAll('.device')].map(el => {
        const rect = el.getBoundingClientRect();
        return { left: rect.left, right: rect.right };
      }),
    }));
    expect(metrics.width).toBe(width);
    expect(metrics.zoom).toBe(1);
    for (const phone of metrics.phones) {
      expect(phone.left).toBeGreaterThanOrEqual(0);
      expect(phone.right).toBeLessThanOrEqual(width);
    }
    await expect(page.locator('main')).not.toContainText('✳');
    await page.screenshot({ path: info.outputPath('homepage.png'), fullPage: true });
    if (width <= 1024) {
      const toggle = page.getByRole('button', { name: 'Toggle menu' });
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
      await expect(page.locator('#mobile-navigation a').first()).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(toggle).toBeFocused();
      await expect(page.locator('.mobile-menu-shell')).toBeHidden();
    }
  });
}

test('RSVP options stay aligned and support keyboard selection', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.route('**/api/auth/refresh', route => route.fulfill({ status: 401, json: { error: 'Session expired' } }));
  await page.route('**/public/events/ui-fixture', route => route.fulfill({ json: { data: {
    id: 'ui-fixture', slug: 'ui-fixture', title: 'The Garden Party',
    date: '2027-05-24', time: '16:30', location: 'The Rose Garden',
    templateId: 'petal', capacity: 50, rsvpSettings: {},
  } } }));
  await page.goto(`${origin}/invite/ui-fixture`);
  const radios = page.getByRole('radio');
  await expect(radios).toHaveCount(3);
  for (const radio of await radios.all()) {
    const box = await radio.boundingBox();
    expect(box.width).toBe(18);
    expect(box.height).toBe(18);
  }
  await radios.nth(1).check();
  await expect(radios.nth(1)).toBeChecked();
  await page.keyboard.press('ArrowDown');
  await expect(radios.nth(2)).toBeChecked();
  await expect(page.locator('.public-attribution')).toHaveText('Created with Planora');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
