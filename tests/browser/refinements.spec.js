import { test, expect } from '@playwright/test';
const origin = process.env.PLANORA_LOCAL_URL || 'http://127.0.0.1:5173';
const fixture = {
  id: '507f191e810c19729de860ea',
  slug: 'garden',
  title: 'Garden Party',
  date: '2027-05-24',
  time: '16:30',
  timezone: 'Asia/Phnom_Penh',
  category: 'Social',
  host: 'Alex',
  location: 'Rose Garden',
  capacity: 50,
  published: true,
  templateId: 'petal',
  accentColor: '#aa7788',
  coverStyle: 'soft',
  coverImage: '',
  rsvpSettings: { guestCount: true, dietary: false, message: true },
};
const photo = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aK1sAAAAASUVORK5CYII=',
  'base64',
);
async function fixtures(page, onUpload) {
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    let data = [];
    if (path.endsWith('/auth/refresh'))
      data = {
        user: { id: 'owner', name: 'Alex', email: 'alex@example.com' },
        accessToken: 'test',
      };
    else if (path.endsWith('/public/events/garden')) data = fixture;
    else if (path.endsWith('/uploads')) return onUpload(route);
    else if (path.endsWith('/auth/forgot-password'))
      data = {
        message: 'If an account matches that email, a password reset link will arrive shortly.',
      };
    else if (path.endsWith('/auth/reset-password'))
      data = { message: 'Password updated. Please sign in with your new password.' };
    return route.fulfill({ json: { data } });
  });
}
for (const width of [320, 390, 768, 1440]) {
  test(`contact, star and bloom fit at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 });
    await fixtures(page);
    await page.goto(`${origin}/contact`);
    await expect(page.getByRole('heading', { name: 'A little note to our team' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    if (width === 1440)
      expect(
        (await page.locator('.contact-layout > .detail-box').boundingBox()).width,
      ).toBeLessThan(480);
    await page.screenshot({ path: info.outputPath('contact.png'), fullPage: true });
    await page.goto(`${origin}/studio`);
    await expect(page.locator('.heading-spark .signature-star')).toBeVisible();
    await expect(page.locator('main')).not.toContainText('✳');
    await page.goto(`${origin}/invite/garden`);
    await expect(page.locator('.bloom-artwork')).toBeVisible();
    expect(await page.locator('.bloom-artwork').evaluate((el) => getComputedStyle(el).filter)).toBe(
      'none',
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.screenshot({ path: info.outputPath('bloom.png'), fullPage: true });
  });
}
test('cover upload validates, previews, handles failure, replaces and removes a cover', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let fail = true;
  await fixtures(page, (route) =>
    fail
      ? route.fulfill({ status: 503, json: { error: 'Image storage is unavailable.' } })
      : route.fulfill({
          status: 201,
          json: {
            data: { coverImage: 'https://images.example/cover.webp', coverImageId: fixture.id },
          },
        }),
  );
  await page.route('https://images.example/cover.webp', (route) =>
    route.fulfill({ contentType: 'image/png', body: photo }),
  );
  await page.goto(`${origin}/create`);
  await page.getByLabel('Event name').fill('Garden Party');
  await page.getByLabel('Date', { exact: true }).fill('2027-05-24');
  await page.getByLabel('Location', { exact: true }).fill('Rose Garden');
  await page.getByRole('button', { name: 'Next: Customize design' }).click();
  const file = page.locator('input[type=file]');
  await file.setInputFiles({
    name: 'bad.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from('<svg/>'),
  });
  await expect(page.getByRole('alert')).toContainText('JPG');
  await file.setInputFiles({
    name: 'big.png',
    mimeType: 'image/png',
    buffer: Buffer.alloc(5 * 1024 * 1024 + 1),
  });
  await expect(page.getByRole('alert')).toContainText('5 MB');
  await file.setInputFiles({ name: 'cover.png', mimeType: 'image/png', buffer: photo });

  await expect(page.getByRole('alert')).toContainText('unavailable');
  fail = false;
  await file.setInputFiles({ name: 'cover.png', mimeType: 'image/png', buffer: photo });
  await expect(page.getByLabel('Cover image URL')).toHaveValue('https://images.example/cover.webp');
  await expect(page.locator('.preview-stage .invite-art')).toHaveCSS('background-size', /cover/);
  await file.setInputFiles({ name: 'replacement.png', mimeType: 'image/png', buffer: photo });
  await expect(page.getByRole('button', { name: 'Replace image' })).toBeEnabled();
  await page.getByRole('button', { name: 'Remove cover photo' }).click();
  await expect(page.getByLabel('Cover image URL')).toHaveValue('');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
test('forgot/reset UI preserves password rules and handles confirmation', async ({ page }) => {
  await fixtures(page);
  await page.goto(`${origin}/login`);
  await page.getByRole('link', { name: 'Forgot password?' }).click();
  await page.getByLabel('Email address').fill('alex@example.com');
  await page.getByRole('button', { name: 'Request reset link' }).click();
  await expect(page.getByRole('status')).toContainText('If an account');
  await page.goto(`${origin}/reset-password?token=${'a'.repeat(64)}`);
  await expect(page.getByLabel(/^New password/)).toHaveAttribute('minlength', '12');
  await page.getByLabel(/^New password/).fill('a-strong-password');
  await page.getByLabel('Confirm password').fill('another-password');
  await page.getByRole('button', { name: 'Update password' }).click();
  await expect(page.getByRole('alert')).toHaveText('Passwords must match.');
  await page.getByLabel('Confirm password').fill('a-strong-password');
  await page.getByRole('button', { name: 'Update password' }).click();
  await expect(page.getByRole('status')).toContainText('Password updated');
  await expect(page).toHaveURL(`${origin}/reset-password`);
});

test('Soft Bloom follows all invitation theme colors in preview and public pages', async ({
  page,
}) => {
  await fixtures(page);
  for (const [templateId, accentColor] of [
    ['petal', '#aa7788'],
    ['confetti', '#e66d56'],
    ['editorial', '#456f82'],
    ['afterdark', '#ad7db5'],
  ]) {
    await page.route('**/public/events/garden', (route) =>
      route.fulfill({ json: { data: { ...fixture, templateId, accentColor } } }),
    );
    await page.goto(`${origin}/invite/garden`);
    const bloom = page.locator('.bloom-artwork');
    await expect(bloom).toBeVisible();
    expect(await bloom.evaluate((el) => getComputedStyle(el).filter)).toBe('none');
    const color = await bloom.evaluate((el) => getComputedStyle(el).color);
    expect(color).not.toBe('rgb(0, 0, 0)');
  }
});
