import { test, expect } from '@playwright/test';

for (const width of [375, 1280]) {
  test('anonymous RSVP receipt at width ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.route('**/api/public/rsvp/confirmation', route => route.fulfill({
      json: { data: { name: 'Alex', status: 'maybe', guestCount: 0, event: {
        title: 'Garden party', slug: 'garden', date: '2027-05-24', time: '16:30',
        timezone: 'Asia/Phnom_Penh', location: 'Garden',
      } } },
    }));
    await page.goto((process.env.PLANORA_LOCAL_URL || 'http://127.0.0.1:5173') + '/rsvp/confirmation#' + 'a'.repeat(64));
    await expect(page.getByRole('heading', { name: 'Garden party' })).toBeVisible();
    await expect(page.getByText('Alex · Maybe · Guests: 0')).toBeVisible();
    await page.route('**/api/public/events/garden', route => route.fulfill({
      json: { data: { id: 'garden', title: 'Garden party', slug: 'garden', host: 'Sam',
        description: 'Dinner outdoors', date: '2027-05-24', time: '16:30',
        location: 'Garden', timezone: 'Asia/Phnom_Penh', capacity: 10, rsvpSettings: {} } },
    }));
    await page.reload();
    await page.getByRole('link', { name: 'View event details' }).click();
    await expect(page).toHaveURL(/\/invite\/garden\?view=details$/);
    for (const refresh of [false, true]) {
      if (refresh) await page.reload();
      await expect(page.getByText('Hosted by Sam')).toBeVisible();
      await expect(page.getByText('Dinner outdoors')).toBeVisible();
      await expect(page.locator('main form, .invite-button, main input')).toHaveCount(0);
      await expect(page.locator('main')).not.toContainText('Alex');
    }
    await page.goto(new URL('/invite/garden', page.url()).href);
    await page.getByPlaceholder('Your name').fill('New Guest');
    await page.getByPlaceholder('you@example.com').fill('new@example.com');
    await page.route('**/api/public/events/garden/rsvps', route => route.fulfill({
      status: 201, json: { data: { status: 'going' } },
    }));
    await page.getByRole('button', { name: 'Send my RSVP' }).click();
    await expect(page.getByText('Thank you, New!')).toBeVisible();
    await page.route('**/api/public/events/missing', route => route.fulfill({
      status: 404, json: { error: 'Invitation not found.' },
    }));
    await page.goto(new URL('/invite/missing?view=details', page.url()).href);
    await expect(page.getByRole('alert')).toContainText('Invitation not found.');
  });
}
