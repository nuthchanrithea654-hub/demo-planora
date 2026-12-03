import { test, expect } from '@playwright/test';
const origin = process.env.PLANORA_LOCAL_URL || 'http://127.0.0.1:5173';
const raw = 'a'.repeat(64);

test('reset clears revoked session state and returns to an actual login form', async ({ page }) => {
  let resetBody, loginBody;
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    let data = [];
    if (path.endsWith('/auth/refresh')) data = { user: { id: 'owner', name: 'Alex', email: 'alex@example.com' }, accessToken: 'old-access' };
    if (path.endsWith('/auth/reset-password')) {
      resetBody = route.request().postDataJSON();
      data = { message: 'Password updated. Please sign in with your new password.' };
    }
    if (path.endsWith('/auth/login')) {
      loginBody = route.request().postDataJSON();
      data = { user: { id: 'owner', name: 'Alex', email: 'alex@example.com' }, accessToken: 'new-access' };
    }
    await route.fulfill({ json: { data } });
  });
  await page.goto(`${origin}/reset-password?token=${raw}`);
  await page.getByLabel(/^New password/).fill('the-new-strong-password');
  await page.getByLabel('Confirm password', { exact: true }).fill('the-new-strong-password');
  await page.getByRole('button', { name: 'Update password' }).click();
  await expect(page.getByRole('status')).toContainText('Password updated');
  await expect(page).toHaveURL(`${origin}/reset-password`);
  expect(resetBody).toEqual({ token: raw, password: 'the-new-strong-password' });
  await expect(page.locator('.header-workspace')).toHaveText('Login');
  await page.getByRole('link', { name: 'Back to sign in' }).click();
  await page.getByLabel('Email', { exact: true }).fill('alex@example.com');
  await page.getByLabel(/^Password/).fill('the-new-strong-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(`${origin}/studio`);
  expect(loginBody.password).toBe('the-new-strong-password');
});

test('failed reset displays error and never claims a password change', async ({ page }) => {
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/reset-password')) return route.fulfill({ status: 400,
      json: { error: 'This reset link is invalid or expired. Request a new link.' } });
    await route.fulfill({ status: 401, json: { error: 'Session expired.' } });
  });
  await page.goto(`${origin}/reset-password?token=${raw}`);
  await page.getByLabel(/^New password/).fill('the-new-strong-password');
  await page.getByLabel('Confirm password', { exact: true }).fill('the-new-strong-password');
  await page.getByRole('button', { name: 'Update password' }).click();
  await expect(page.getByRole('alert')).toContainText('invalid or expired');
  await expect(page.getByRole('status')).toHaveCount(0);
  await expect(page).toHaveURL(`${origin}/reset-password?token=${raw}`);
});

test('untrusted theme storage is normalized and login requires an explicit submit', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('planora:theme', '{"url":"untrusted"}'));
  await page.route('**/api/auth/refresh', route => route.fulfill({ status: 401, json: { error: 'Signed out' } }));
  await page.goto(origin + '/login');
  await expect(page.getByRole('button', { name: 'Sign in' })).toHaveAttribute('type', 'submit');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'warm');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('planora:theme'))).toBe('"warm"');
  await page.goto(origin + '/forgot-password');
  await expect(page.getByRole('button', { name: 'Request reset link' })).toHaveAttribute('type', 'submit');
});
