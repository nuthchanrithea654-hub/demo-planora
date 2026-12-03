import { test, expect } from '@playwright/test';
const origin = process.env.PLANORA_LOCAL_URL || 'http://127.0.0.1:5173';
const event = {
  id: '507f191e810c19729de860ea', slug: 'garden', title: 'Garden Party', category: 'Social',
  description: 'Music among the roses.', date: '2027-05-24', time: '18:30', timezone: 'Asia/Phnom_Penh',
  location: 'Rose Garden', host: 'Alex', capacity: 40, templateId: 'afterdark', accentColor: '#b36e8b',
  coverStyle: 'default', coverImage: '', published: true, rsvpDeadline: '',
  rsvpSettings: { guestCount: true, dietary: true, message: true },
};
const signedOut = page => page.route('**/api/**', route => {
  const path = new URL(route.request().url()).pathname;
  if (path.endsWith('/auth/refresh')) return route.fulfill({ status: 401, json: { error: 'Session expired' } });
  return route.fulfill({ json: { data: path.includes('/public/events/') ? event : [] } });
});
const mode = page => page.evaluate(() => document.documentElement.dataset.mode);
const stored = page => page.evaluate(() => localStorage.getItem('planora:mode'));

for (const scheme of ['light', 'dark']) {
  test(`first visit follows the system ${scheme} preference without saving a choice`, async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: scheme });
    const page = await context.newPage();
    await signedOut(page);
    await page.goto(origin + '/');
    await expect.poll(() => mode(page)).toBe(scheme);
    await expect(page.getByRole('button', { name: 'Dark mode' }).first())
      .toHaveAttribute('aria-pressed', String(scheme === 'dark'));
    expect(await stored(page)).toBeNull();
    await context.close();
  });
}

test('toggle switches modes, persists after refresh and outranks the system preference', async ({ browser }) => {
  const context = await browser.newContext({ colorScheme: 'dark', viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  await signedOut(page);
  await page.goto(origin + '/templates');
  const toggle = page.getByRole('button', { name: 'Dark mode' });
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  expect(await mode(page)).toBe('light');
  expect(await stored(page)).toBe('"light"');
  const lightBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.reload();
  expect(await mode(page)).toBe('light');
  await page.getByRole('link', { name: 'Features' }).first().click();
  await expect(page).toHaveURL(/\/features$/);
  expect(await mode(page)).toBe('light');
  await page.getByRole('button', { name: 'Dark mode' }).click();
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor)).not.toBe(lightBg);
  expect(await stored(page)).toBe('"dark"');
  await context.close();
});

test('the saved mode is applied before the application script runs', async ({ browser }) => {
  const context = await browser.newContext({ colorScheme: 'light' });
  await context.addInitScript(() => localStorage.setItem('planora:mode', '"dark"'));
  const page = await context.newPage();
  await signedOut(page);
  // Block the React bundle: only the pre-paint script can set the mode.
  await page.route('**/src/main.jsx', route => route.abort());
  await page.goto(origin + '/login');
  expect(await mode(page)).toBe('dark');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe('dark');
  await context.close();
});

test('untrusted mode storage falls back to the system preference', async ({ browser }) => {
  const context = await browser.newContext({ colorScheme: 'dark' });
  await context.addInitScript(() => localStorage.setItem('planora:mode', '{"mode":"javascript:alert(1)"}'));
  const page = await context.newPage();
  await signedOut(page);
  await page.goto(origin + '/');
  expect(await mode(page)).toBe('dark');
  await expect(page.locator('html')).not.toHaveAttribute('data-mode', /javascript/);
  await context.close();
});

test('toggle is keyboard operable and named on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signedOut(page);
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(origin + '/');
  const toggle = page.getByRole('button', { name: 'Dark mode' });
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Space');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(toggle).toHaveAttribute('title', 'Switch to dark mode');
  const box = await toggle.boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(32);
});

test('mobile menu offers the same appearance control', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await signedOut(page);
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(origin + '/');
  await page.getByRole('button', { name: 'Toggle menu' }).click();
  const menuToggle = page.locator('#mobile-navigation').getByRole('button', { name: 'Dark mode' });
  await expect(menuToggle).toBeVisible();
  await menuToggle.click();
  expect(await mode(page)).toBe('dark');
  await expect(page.locator('.header-actions .theme-toggle')).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});

test('footer atmosphere shares the same appearance state', async ({ page }) => {
  await signedOut(page);
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(origin + '/contact');
  const select = page.getByLabel('Atmosphere');
  await select.selectOption('dark');
  expect(await mode(page)).toBe('dark');
  await expect(page.getByRole('button', { name: 'Dark mode' }).first()).toHaveAttribute('aria-pressed', 'true');
  await select.selectOption('sage');
  expect(await mode(page)).toBe('light');
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('sage');
  await page.getByRole('button', { name: 'Dark mode' }).first().click();
  await expect(select).toHaveValue('dark');
});

test('theme cross-fade is skipped for reduced motion and brief otherwise', async ({ page }) => {
  await signedOut(page);
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await page.goto(origin + '/');
  const fading = () => page.evaluate(() => document.documentElement.classList.contains('theme-transition'));
  await page.getByRole('button', { name: 'Dark mode' }).first().click();
  expect(await fading()).toBe(false);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.getByRole('button', { name: 'Dark mode' }).first().click();
  expect(await fading()).toBe(true);
  await expect.poll(fading).toBe(false);
});

test('dark mode never changes invitation palettes or artwork', async ({ browser }) => {
  const snapshot = async scheme => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    await context.addInitScript(value => localStorage.setItem('planora:mode', JSON.stringify(value)), scheme);
    const page = await context.newPage();
    await signedOut(page);
    await page.goto(origin + '/invite/garden');
    const invitation = page.locator('.invitation');
    await expect(invitation).toBeVisible();
    const styles = await invitation.evaluate(root => [root, ...root.querySelectorAll('*')].map(el => {
      const s = getComputedStyle(el);
      return [el.className.baseVal ?? el.className, s.color, s.backgroundColor, s.backgroundImage, s.borderColor, s.fill].join('|');
    }));
    const pageBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await context.close();
    return { styles, pageBg };
  };
  const light = await snapshot('light');
  const dark = await snapshot('dark');
  expect(dark.pageBg).not.toBe(light.pageBg);
  expect(dark.styles).toEqual(light.styles);
});

for (const width of [375, 390, 430, 768, 1440]) {
  test(`password recovery stays compact with a small centered back link at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await signedOut(page);
    for (const path of ['/forgot-password', '/reset-password?token=' + 'a'.repeat(64)]) {
      await page.goto(origin + path);
      const card = page.locator('.recovery-card');
      const button = card.getByRole('button', { name: /Request reset link|Update password/ });
      const link = card.getByRole('link', { name: 'Back to sign in' });
      const [cardBox, buttonBox, linkBox] = await Promise.all([card, button, link].map(l => l.boundingBox()));
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      expect(cardBox.x).toBeGreaterThanOrEqual(12);
      expect(cardBox.x + cardBox.width).toBeLessThanOrEqual(width - 12);
      const fontSize = await link.evaluate(el => Number.parseFloat(getComputedStyle(el).fontSize));
      expect(fontSize).toBeGreaterThanOrEqual(14);
      expect(fontSize).toBeLessThanOrEqual(15);
      const gap = linkBox.y - (buttonBox.y + buttonBox.height);
      expect(gap).toBeGreaterThanOrEqual(18);
      expect(gap).toBeLessThanOrEqual(28);
      expect(Math.abs(linkBox.x + linkBox.width / 2 - (buttonBox.x + buttonBox.width / 2))).toBeLessThanOrEqual(2);
      expect(await link.evaluate(el => getComputedStyle(el).textDecorationLine)).toContain('underline');
    }
  });
}

for (const width of [375, 1440]) {
  test('phone artwork keeps its light palette during a theme switch at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' });
    await signedOut(page);
    await page.goto(origin);
    const heading = page.locator('.confirmation-screen h3');
    const styles = () => page.locator('.device, .device *').evaluateAll(nodes =>
      nodes.map(node => {
        const style = getComputedStyle(node);
        return [style.color, style.backgroundColor, style.backgroundImage, style.fill];
      }));
    await expect(heading).toHaveCSS('color', 'rgb(48, 44, 54)');
    const before = await styles();
    const toggle = page.locator('.header-actions .theme-toggle');
    const box = await toggle.boundingBox();
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(toggle.locator('.theme-moon')).toHaveCSS('opacity', '1');
    await expect(toggle.locator('.theme-sun')).toHaveCSS('opacity', '0');
    await expect.poll(() => page.locator('html.theme-transition').count()).toBe(0);
    expect(await styles()).toEqual(before);
    expect(await toggle.boundingBox()).toEqual(box);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}
