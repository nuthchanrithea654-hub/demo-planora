// Pure frontend rules extracted from React components during the component refactor.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  blankEvent,
  findSaveProblem,
  initialEventForm,
  isHttpsUrl,
  saveMessage,
  toEventPayload,
  validateEventDetails,
} from '../../src/features/events/utils/eventForm.js';
import { partySize, remainingSeats, rsvpProblem } from '../../src/features/rsvp/utils/rsvpRules.js';
import { isResetToken, recoveryErrorMessage, retryMinutes } from '../../src/features/auth/recoveryRules.js';
import { safeReturnPath } from '../../src/features/auth/authRedirect.js';
import { attendingGuests, seatsFor } from '../../src/utils/rsvps.js';

const validEvent = {
  ...blankEvent, title: 'Garden Party', date: '2027-05-24', time: '18:30', location: 'Rose Garden',
  host: 'Alex', timezone: 'Asia/Phnom_Penh', capacity: '40',
};
const event = { id: 'e1', capacity: 4, rsvpSettings: { guestCount: true }, rsvpDeadline: '' };
const reply = { name: 'Sam Lee', email: 'sam@example.com', status: 'going', guestCount: 2 };

test('event details validation reports each invalid field', () => {
  assert.deepEqual(validateEventDetails(validEvent), {});
  const errors = validateEventDetails({ ...validEvent, title: '  ', time: '25:00', date: '2027-13-45',
    timezone: 'Mars/Base', capacity: '1.5', host: '' });
  assert.deepEqual(Object.keys(errors).sort(), ['capacity', 'date', 'host', 'time', 'timezone', 'title']);
  for (const capacity of [0, 100001, 'many']) assert.ok(validateEventDetails({ ...validEvent, capacity }).capacity);
  assert.ok(validateEventDetails({ ...validEvent, timezone: '' }).timezone);
});

test('save checks route the organizer to the tab that can fix the problem', () => {
  assert.equal(findSaveProblem(validEvent), null);
  assert.deepEqual(findSaveProblem({ ...validEvent, coverImage: 'http://example.com/a.webp' }),
    { message: 'Use a valid HTTPS cover image URL.', tab: 'design' });
  assert.equal(findSaveProblem({ ...validEvent, rsvpDeadline: 'soon' }).tab, 'details');
  assert.equal(isHttpsUrl('javascript:alert(1)'), false);
  assert.equal(isHttpsUrl('https://res.cloudinary.com/x.webp'), true);
});

test('payload trims text, numbers capacity, drops the local preview and never unpublishes', () => {
  const payload = toEventPayload({ ...validEvent, title: ' Party ', coverPreview: 'blob:x' }, { published: true }, false);
  assert.equal(payload.title, 'Party');
  assert.equal(payload.capacity, 40);
  assert.equal(payload.coverPreview, undefined);
  assert.equal(payload.published, true);
  assert.equal(toEventPayload(validEvent, undefined, true).published, true);
  assert.equal(saveMessage({ published: true }, false), 'Event updated.');
  assert.equal(saveMessage(undefined, true), 'Your event is published.');
  assert.equal(saveMessage(undefined, false), 'Draft saved.');
});

test('a requested template is not overwritten by an old draft', () => {
  const original = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => JSON.stringify({ title: 'Old draft', templateId: 'petal' }) };
  try {
    const fromTemplate = initialEventForm(undefined, 'afterdark');
    assert.equal(fromTemplate.templateId, 'afterdark');
    assert.equal(fromTemplate.title, '');
    assert.equal(initialEventForm(undefined, null).title, 'Old draft');
    assert.equal(initialEventForm({ title: 'Saved', templateId: 'confetti' }, 'afterdark').title, 'Saved');
  } finally {
    globalThis.localStorage = original;
  }
});

test('seat counting treats only going replies as occupying seats', () => {
  const rsvps = [{ eventId: 'e1', status: 'going', guestCount: 2 }, { eventId: 'e1', status: 'going' },
    { eventId: 'e1', status: 'maybe', guestCount: 3 }, { eventId: 'e2', status: 'going', guestCount: 5 }];
  assert.equal(seatsFor({ status: 'declined', guestCount: 4 }), 0);
  assert.equal(attendingGuests(rsvps, 'e1'), 3);
  assert.equal(attendingGuests(rsvps), 8);
});

test('RSVP rules enforce identity, deadline and local capacity', () => {
  const base = { values: reply, event, existingResponse: undefined, remaining: 4, connected: false };
  assert.equal(rsvpProblem(base), '');
  assert.match(rsvpProblem({ ...base, values: { ...reply, email: 'not-an-email' } }), /valid email/);
  assert.match(rsvpProblem({ ...base, existingResponse: reply }), /already exists/);
  assert.match(rsvpProblem({ ...base, event: { ...event, rsvpDeadline: '2020-01-01T00:00:00Z' } }), /deadline/);
  assert.match(rsvpProblem({ ...base, remaining: 1 }), /capacity/);
  assert.equal(rsvpProblem({ ...base, remaining: 1, connected: true }), '', 'the API enforces capacity when connected');
  assert.equal(rsvpProblem({ ...base, remaining: 0, values: { ...reply, status: 'declined' } }), '');
  assert.equal(partySize({ ...reply, guestCount: 3 }, { ...event, rsvpSettings: { guestCount: false } }), 1);
  // A guest's own earlier reply is released before checking their new party size.
  assert.equal(remainingSeats(event, [{ eventId: 'e1', status: 'going', guestCount: 4, email: 's' }],
    { status: 'going', guestCount: 4 }), 4);
});

test('recovery errors explain rate limits and outages without inventing waits', () => {
  const now = Date.parse('2026-12-04T10:00:00Z');
  assert.equal(retryMinutes('90', now), 2);
  assert.equal(retryMinutes('Fri, 04 Dec 2026 10:05:00 GMT', now), 5);
  assert.equal(retryMinutes('Fri, 04 Dec 2026 09:00:00 GMT', now), 0);
  assert.equal(retryMinutes(null, now), 0);
  assert.match(recoveryErrorMessage({ status: 429, retryAfter: '120' }, now), /wait 2 minute/);
  assert.match(recoveryErrorMessage({ status: 429 }, now), /reset within an hour/);
  assert.match(recoveryErrorMessage({ status: 503 }), /temporarily unavailable/);
  assert.equal(recoveryErrorMessage({ status: 400, message: 'Bad token' }), 'Bad token');
  assert.equal(isResetToken('a'.repeat(64)), true);
  assert.equal(isResetToken('A'.repeat(64)), false);
});

test('post-login redirects stay on this site', () => {
  assert.equal(safeReturnPath('/studio/events/1'), '/studio/events/1');
  for (const target of ['//evil.example', 'https://evil.example', undefined, ''])
    assert.equal(safeReturnPath(target), '/studio');
});
