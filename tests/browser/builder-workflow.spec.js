import { test, expect } from '@playwright/test';
const origin = process.env.PLANORA_LOCAL_URL || 'http://127.0.0.1:5173';
const image = 'https://res.cloudinary.com/test/image/upload/cover.webp';
const assetId = '507f191e810c19729de860ea';
const photo = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aK1sAAAAASUVORK5CYII=',
  'base64',
);
async function setup(page) {
  const saved = [];
  let uploads = 0;
  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    let data = [];
    if (path.endsWith('/auth/refresh'))
      data = {
        user: { id: 'owner', name: 'Alex', email: 'alex@example.com' },
        accessToken: 'test',
      };
    else if (path.endsWith('/uploads')) {
      uploads++;
      await new Promise((resolve) => setTimeout(resolve, 250));
      data = { coverImage: image, coverImageId: assetId };
    } else if (path.endsWith('/events') && req.method() === 'POST') {
      data = { ...req.postDataJSON(), id: assetId, slug: 'garden' };
      saved.push(data);
    } else if (path.endsWith('/events')) data = saved;
    else if (path.endsWith(`/events/${assetId}`) && req.method() === 'PATCH') {
      data = { ...saved[0], ...req.postDataJSON() };
      saved[0] = data;
    } else if (path.includes('/public/events/')) data = saved[0];
    return route.fulfill({ json: { data } });
  });
  await page.route(image, (route) => route.fulfill({ contentType: 'image/png', body: photo }));
  return { saved, uploads: () => uploads };
}
async function details(page) {
  await page.getByLabel('Event name').fill('Garden Party');
  await page.getByLabel('Description').fill('A gathering with friends');
  await page.getByLabel('Date', { exact: true }).fill('2027-05-24');
  await page.getByLabel('Location', { exact: true }).fill('Rose Garden');
}
for (const width of [390, 1440]) {
  test(`details, design, upload, publish and refresh at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const state = await setup(page);
    await page.goto(`${origin}/create`);
    await expect(page.getByRole('button', { name: 'Publish event' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Next: Customize design' }).click();
    await expect(page.locator('#title-error')).toBeVisible();
    await details(page);
    await page.getByRole('button', { name: 'Next: Customize design' }).click();
    expect(state.saved).toHaveLength(0);
    await page
      .locator('input[type=file]')
      .setInputFiles({ name: 'cover.png', mimeType: 'image/png', buffer: photo });
    await expect(page.locator('.cover-upload-preview')).toHaveAttribute('src', /^blob:/);
    await expect(page.getByRole('button', { name: 'Publish event' })).toBeDisabled();
    await expect(page.getByLabel('Cover image URL')).toHaveValue(image);
    await page.getByRole('button', { name: 'Back → Event details' }).click();
    await expect(page.getByLabel('Event name')).toHaveValue('Garden Party');
    await page.getByRole('button', { name: 'Next: Customize design' }).click();
    await expect(page.getByLabel('Cover image URL')).toHaveValue(image);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.getByRole('button', { name: 'Publish event' }).dblclick();
    await expect(page).toHaveURL(`${origin}/studio/events/${assetId}`);
    expect(state.saved).toHaveLength(1);
    expect(state.saved[0].published).toBe(true);
    expect(state.saved[0].coverImage).toBe(image);
    expect(state.uploads()).toBe(1);
    await page.goto(`${origin}/invite/garden`);
    await page.reload();
    await expect(page.locator('.invite-art')).toHaveCSS('background-image', /cover.webp/);
    await page.goto(`${origin}/studio/events/${assetId}/edit`);
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page).toHaveURL(`${origin}/studio/events/${assetId}`);
    expect(state.saved[0].published).toBe(true);
    expect(state.uploads()).toBe(1);
  });
}
for (const design of [false, true]) {
  test(`save draft from ${design ? 'design' : 'details'}`, async ({ page }) => {
    const state = await setup(page);
    await page.goto(`${origin}/create`);
    await details(page);
    if (design) await page.getByRole('button', { name: 'Next: Customize design' }).click();
    await page.getByRole('button', { name: 'Save draft' }).click();
    await expect(page).toHaveURL(`${origin}/studio/events/${assetId}`);
    expect(state.saved).toHaveLength(1);
    expect(state.saved[0].published).toBe(false);
  });
}

test('publishing failure preserves the complete form and permits retry', async ({ page }) => {
  const state = await setup(page);
  let attempts = 0;
  await page.route('**/api/events', async (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    attempts++;
    if (attempts === 1)
      return route.fulfill({
        status: 503,
        json: { error: 'Publishing is temporarily unavailable. Please retry.' },
      });
    return route.fallback();
  });
  await page.goto(`${origin}/create`);
  await details(page);
  await page.getByRole('button', { name: 'Next: Customize design' }).click();
  await page.getByLabel('Cover image URL').fill(image);
  await page.getByRole('button', { name: 'Publish event' }).click();
  await expect(page.getByRole('alert')).toContainText('temporarily unavailable');
  await expect(page.getByLabel('Cover image URL')).toHaveValue(image);
  await page.getByRole('button', { name: 'Back → Event details' }).click();
  await expect(page.getByLabel('Event name')).toHaveValue('Garden Party');
  await page.getByRole('button', { name: 'Next: Customize design' }).click();
  await page.getByRole('button', { name: 'Publish event' }).click();
  await expect(page).toHaveURL(`${origin}/studio/events/${assetId}`);
  expect(state.saved).toHaveLength(1);
});
