import { test, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createApp } from '../src/app.js';
import { Event, Task, Notification, CoverUpload, User } from '../src/models/index.js';
import { eventInput } from '../src/validators/index.js';

const config = { origin: 'http://localhost:5173', accessSecret: 'a'.repeat(40), refreshSecret: 'b'.repeat(40), production: false };
const owner = '507f1f77bcf86cd799439011', id = '507f191e810c19729de860ea';
const authorization = 'Bearer ' + jwt.sign({}, config.accessSecret,
  { subject: owner, issuer: 'planora', audience: 'planora-client', expiresIn: '15m' });
const event = { title: 'Party', category: 'Birthday', description: 'Cake', date: '2027-01-01', time: '18:00',
  timezone: 'Asia/Phnom_Penh', location: 'Garden', host: 'Alex', capacity: 2, templateId: 'confetti',
  accentColor: '#e66d56', published: true, rsvpSettings: { guestCount: true, dietary: false, message: true } };
const operator = { $ne: null };
const sourceFiles = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
  entry.isDirectory() ? sourceFiles(join(dir, entry.name)) : /\.jsx?$/.test(entry.name) ? [join(dir, entry.name)] : []);

beforeEach(() => mock.method(User, 'findById', () => ({ select: async () => ({ _id: owner, authVersion: 0 }) })));
afterEach(() => mock.restoreAll());

test('login rejects operator payloads before any account lookup', async () => {
  const lookup = mock.method(User, 'findOne', () => { throw new Error('database must not be queried'); });
  const app = createApp(config);
  for (const body of [{ email: operator, password: 'long-enough-password' },
    { email: 'a@example.com', password: { $gt: '' } }, { email: { $regex: '.*' }, password: operator }])
    await request(app).post('/api/auth/login').set('Origin', config.origin).send(body).expect(400);
  assert.equal(lookup.mock.callCount(), 0);
});

test('unknown accounts fail against a generated hash and no bcrypt hash literal ships in server code', async () => {
  mock.method(User, 'findOne', () => ({ select: async () => null }));
  await request(createApp(config)).post('/api/auth/login').set('Origin', config.origin)
    .send({ email: 'nobody@example.com', password: 'long-enough-password' }).expect(401);
  for (const file of sourceFiles(new URL('../src', import.meta.url).pathname))
    assert.doesNotMatch(readFileSync(file, 'utf8'), /\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}/, file);
});

test('event updates write allowlisted fields only and keep the ownership filter', async () => {
  let filter, update;
  mock.method(Event, 'findOneAndUpdate', async (f, u) => { filter = f; update = u; return null; });
  await request(createApp(config)).patch('/api/events/' + id).set('Authorization', authorization)
    .send({ ...event, organizerId: '507f1f77bcf86cd799439099', attending: 0, slug: 'taken', $where: 'sleep(1)' })
    .expect(409);
  assert.deepEqual(Object.keys(update), ['$set']);
  const allowed = new Set(Object.keys(eventInput.shape));
  for (const key of Object.keys(update.$set)) assert.ok(allowed.has(key), key);
  for (const key of ['organizerId', 'attending', 'slug', '$where']) assert.equal(key in update.$set, false, key);
  assert.equal(filter._id, id);
  assert.equal(filter.organizerId, owner);
});

test('operator-shaped identifiers in paths, bodies and query strings never reach MongoDB', async () => {
  const forbidden = () => { throw new Error('database must not be queried'); };
  const calls = [mock.method(Event, 'findOne', forbidden), mock.method(Event, 'findOneAndUpdate', forbidden),
    mock.method(Task, 'findById', forbidden), mock.method(Notification, 'findOneAndUpdate', forbidden),
    mock.method(CoverUpload, 'findOneAndUpdate', forbidden)];
  const app = createApp(config);
  for (const raw of ['{"$ne":null}', '[$ne]', id + 'x', 'ffffffffffffffffffffffg']) {
    const segment = encodeURIComponent(raw);
    await request(app).get('/api/events/' + segment).set('Authorization', authorization).expect(400);
    await request(app).get(`/api/events/${segment}/rsvps`).set('Authorization', authorization).expect(400);
    await request(app).patch('/api/tasks/' + segment).set('Authorization', authorization).send({ title: 'x' }).expect(400);
    await request(app).patch(`/api/notifications/${segment}/read`).set('Authorization', authorization)
      .send({ read: true }).expect(400);
  }
  await request(app).post('/api/events').set('Authorization', authorization)
    .send({ ...event, coverImage: 'https://example.com/a.webp', coverImageId: operator }).expect(400);
  await request(app).patch('/api/events/' + id).set('Authorization', authorization)
    .send({ ...event, capacity: { $gt: 0 } }).expect(400);
  for (const call of calls) assert.equal(call.mock.callCount(), 0);

  let listFilter;
  mock.method(Event, 'find', value => {
    listFilter = value;
    return { sort: () => ({ limit: async () => [] }) };
  });
  await request(app).get('/api/events?organizerId[$ne]=x&organizerId=' + id).set('Authorization', authorization).expect(200);
  assert.deepEqual(listFilter, { organizerId: owner });
});

test('demo record IDs come from a CSPRNG even without crypto.randomUUID', async () => {
  const { randomId } = await import('../../src/utils/format.js');
  mock.method(Math, 'random', () => { throw new Error('Math.random must not be used'); });
  assert.match(randomId(), /^[0-9a-f-]{36}$/);
  Object.defineProperty(globalThis.crypto, 'randomUUID', { value: undefined, configurable: true });
  try {
    const ids = new Set(Array.from({ length: 50 }, randomId));
    assert.equal(ids.size, 50);
    for (const value of ids) assert.match(value, /^[0-9a-f]{32}$/);
  } finally {
    delete globalThis.crypto.randomUUID;
  }
  assert.equal(typeof globalThis.crypto.randomUUID, 'function');
});

test('poisoned theme storage resolves to a supported theme and is never echoed', async () => {
  const { useStoredTheme } = await import('../../src/hooks/useLocalStorage.js');
  const Probe = () => useStoredTheme()[0];
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    for (const [stored, expected] of [['"sage"', 'sage'], ['"warm"', 'warm'], [null, 'warm'], ['not json', 'warm'],
      ['{"url":"javascript:alert(1)"}', 'warm'], ['["sage"]', 'warm'], ['"<img src=x onerror=alert(1)>"', 'warm']]) {
      Object.defineProperty(globalThis, 'localStorage', { configurable: true,
        value: { getItem: () => stored, setItem: () => {} } });
      assert.equal(renderToString(createElement(Probe)), expected, String(stored));
    }
    Object.defineProperty(globalThis, 'localStorage', { configurable: true,
      value: { getItem: () => { throw new Error('storage disabled'); }, setItem: () => {} } });
    assert.equal(renderToString(createElement(Probe)), 'warm');
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  }
});

test('every button declares its type and auth/recovery/contact forms keep an explicit submit', () => {
  const files = sourceFiles(new URL('../../src', import.meta.url).pathname);
  for (const file of files) {
    const source = readFileSync(file, 'utf8');
    for (let start = source.indexOf('<button'); start !== -1; start = source.indexOf('<button', start + 1)) {
      let depth = 0, end = start + 7, attributes = '';
      for (; end < source.length; end++) {
        const char = source[end];
        if (char === '{') depth++;
        if (depth === 0) attributes += char;
        if (char === '}') depth--;
        if (char === '>' && depth === 0) break;
      }
      const line = source.slice(0, start).split('\n').length;
      assert.match(attributes, /\stype="(button|submit|reset)"/, `${file}:${line}`);
    }
  }
  for (const file of ['features/auth/components/AuthForm.jsx', 'features/auth/PasswordRecovery.jsx', 'features/contact/components/ContactForm.jsx'])
    assert.match(readFileSync(new URL('../../src/' + file, import.meta.url), 'utf8'), /<form[^]*type="submit"[^]*<\/form>/, file);
});

test('stored light/dark mode is allowlisted and otherwise follows the system preference', async () => {
  const { useStoredMode } = await import('../../src/hooks/useLocalStorage.js');
  const Probe = () => useStoredMode()[0];
  const descriptors = ['localStorage', 'matchMedia'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]);
  const define = (key, value) => Object.defineProperty(globalThis, key, { configurable: true, value });
  try {
    for (const system of [false, true]) {
      define('matchMedia', () => ({ matches: system, addEventListener() {}, removeEventListener() {} }));
      const fallback = system ? 'dark' : 'light';
      for (const [saved, expected] of [['"dark"', 'dark'], ['"light"', 'light'], [null, fallback], ['"sage"', fallback],
        ['{"mode":"dark"}', fallback], ['not json', fallback], ['"<script>"', fallback]]) {
        define('localStorage', { getItem: () => saved, setItem: () => {} });
        assert.equal(renderToString(createElement(Probe)), expected, `${saved} with system ${fallback}`);
      }
    }
  } finally {
    for (const [key, descriptor] of descriptors)
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
  }
});
