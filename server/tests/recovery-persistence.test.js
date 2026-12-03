import { v2 as cloudinary } from 'cloudinary';
import { Writable } from 'node:stream';
import sharp from 'sharp';
import { test, before, after, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import nodemailer from 'nodemailer';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { User, Session, Event, RSVP, Task, Notification, CoverUpload } from '../src/models/index.js';

// Always create a fresh local replica set. Never read MONGODB_URI or connect to Atlas.
let replica;
const config = {
  origin: 'http://localhost:5173',
  publicAppUrl: 'https://demo-planora.vercel.app',
  accessSecret: 'a'.repeat(40),
  refreshSecret: 'b'.repeat(40),
  production: false,
  emailProvider: 'smtp',
  smtpHost: 'smtp.gmail.com',
  smtpPort: 465,
  smtpSecure: true,
  smtpUser: 'planora.test@gmail.com',
  smtpAppPassword: 'abcdefghijklmnop',
  emailFrom: 'Planora <planora.test@gmail.com>',
};
const email = 'isolated-test@example.com';
const original = 'the-original-strong-password';
const replacement = 'the-replacement-strong-password';
let mails;
before(async () => {
  replica = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
  await mongoose.connect(
    replica.getUri(`planora_recovery_test_${randomUUID().replaceAll('-', '')}`),
  );
  await Promise.all(
    [User, Session, Event, RSVP, Task, Notification, CoverUpload].map((model) => model.init()),
  );
});
after(async () => {
  await mongoose.disconnect();
  await replica?.stop();
});
beforeEach(async () => {
  await Promise.all(
    [User, Session, Event, RSVP, Task, Notification, CoverUpload].map((model) => model.deleteMany({})),
  );
  mails = [];
  mock.method(nodemailer, 'createTransport', () => ({
    close() {},
    sendMail: async (mail) => {
      mails.push(mail);
      return { accepted: [mail.to], rejected: [], messageId: mail.messageId };
    },
  }));
});
afterEach(() => mock.restoreAll());
const post = (app, path, body) =>
  request(app).post(`/api/auth/${path}`).set('Origin', config.origin).send(body);
async function setup() {
  const app = createApp(config);
  await post(app, 'register', { name: 'Isolated User', email, password: original }).expect(201);
  const login = await post(app, 'login', { email, password: original }).expect(200);
  const before = await User.findOne({ email }).select('+passwordHash');
  await post(app, 'forgot-password', { email }).expect(200);
  const raw = new URL(mails[0].text.match(/Reset password: (\S+)/)[1]).searchParams.get('token');
  const stored = await User.findById(before._id).select('+resetTokenHash +resetExpiresAt');
  assert.equal(createHash('sha256').update(raw).digest('hex'), stored.resetTokenHash);
  assert.notEqual(raw, stored.resetTokenHash);
  assert.equal(
    new URL(mails[0].text.match(/Reset password: (\S+)/)[1]).origin,
    config.publicAppUrl,
  );
  return { app, raw, before, login };
}

test('real MongoDB commit changes hash: new password works, old fails, sessions and token are revoked', async () => {
  const { app, raw, before, login } = await setup();
  const other = await User.create({
    email: 'other-account@example.com',
    passwordHash: before.passwordHash,
  });
  assert.ok((await Session.countDocuments({ userId: before._id })) >= 2);
  await post(app, 'reset-password', { token: raw, password: replacement }).expect(200);
  const saved = await User.findById(before._id).select(
    '+passwordHash +resetTokenHash +resetExpiresAt',
  );
  assert.notEqual(saved.passwordHash, before.passwordHash);
  assert.ok(await bcrypt.compare(replacement, saved.passwordHash));
  assert.equal(await bcrypt.compare(original, saved.passwordHash), false);
  assert.equal(saved.resetTokenHash, undefined);
  assert.equal(saved.resetExpiresAt, undefined);
  assert.equal(saved.authVersion, before.authVersion + 1);
  assert.equal(await Session.countDocuments({ userId: before._id }), 0);
  assert.equal(
    (await User.findById(other._id).select('+passwordHash')).passwordHash,
    before.passwordHash,
  );
  await request(app)
    .get('/api/events')
    .set('Authorization', `Bearer ${login.body.data.accessToken}`)
    .expect(401);
  await post(app, 'refresh', {}).set('Cookie', login.headers['set-cookie']).expect(401);
  await post(app, 'login', { email, password: replacement }).expect(200);
  await post(app, 'login', { email, password: original }).expect(401);
  await post(app, 'reset-password', { token: raw, password: 'another-strong-password' }).expect(
    400,
  );
});

test('transaction failure rolls back the password and token and never returns reset success', async () => {
  const { app, raw, before } = await setup();
  const sessions = await Session.countDocuments({ userId: before._id });
  const transaction = mongoose.connection.transaction;
  mock.method(mongoose.connection, 'transaction', (callback, options) =>
    transaction.call(
      mongoose.connection,
      async (session) => {
        await callback(session);
        throw new Error('Injected test rollback before commit');
      },
      options,
    ),
  );
  await post(app, 'reset-password', { token: raw, password: replacement }).expect(500);
  const saved = await User.findById(before._id).select('+passwordHash +resetTokenHash');
  assert.equal(saved.passwordHash, before.passwordHash);
  assert.ok(saved.resetTokenHash);
  assert.equal(await Session.countDocuments({ userId: before._id }), sessions);
  await post(app, 'login', { email, password: original }).expect(200);
  await post(app, 'login', { email, password: replacement }).expect(401);
});

test('expired token leaves password, reset token and sessions unchanged in MongoDB', async () => {
  const { app, raw, before } = await setup();
  await User.updateOne({ _id: before._id }, { $set: { resetExpiresAt: new Date(Date.now() - 1) } });
  const sessions = await Session.countDocuments({ userId: before._id });
  await post(app, 'reset-password', { token: raw, password: replacement }).expect(400);
  const saved = await User.findById(before._id).select('+passwordHash +resetTokenHash');
  assert.equal(saved.passwordHash, before.passwordHash);
  assert.ok(saved.resetTokenHash);
  assert.equal(await Session.countDocuments({ userId: before._id }), sessions);
});

test('concurrent resets consume one token exactly once against real MongoDB', async () => {
  const { app, raw } = await setup();
  const passwords = [replacement, 'another-strong-password'];
  const results = await Promise.all(
    passwords.map((password) => post(app, 'reset-password', { token: raw, password })),
  );
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 400]);
  const winner = passwords[results.findIndex((r) => r.status === 200)];
  await post(app, 'login', { email, password: winner }).expect(200);
  await post(app, 'login', { email, password: original }).expect(401);
});

test('SMTP failure keeps real RSVP and notification, duplicate request sends no second email', async () => {
  const user = await User.create({
    name: 'Owner',
    email,
    passwordHash: await bcrypt.hash(original, 4),
  });
  const event = await Event.create({
    organizerId: user._id,
    slug: 'isolated-party',
    title: '<Party>',
    date: '2027-05-24',
    time: '16:30',
    timezone: 'Asia/Phnom_Penh',
    location: 'Garden',
    published: true,
    capacity: 10,
    attending: 0,
    rsvpSettings: { guestCount: true },
  });
  let sends = 0;
  mock.method(nodemailer, 'createTransport', () => ({
    close() {},
    sendMail: async () => {
      sends++;
      assert.equal(await RSVP.countDocuments({ eventId: event._id }), 1);
      assert.equal(await Notification.countDocuments({ eventId: event._id }), 1);
      throw Object.assign(new Error('test failure'), { code: 'EAUTH' });
    },
  }));
  const app = createApp(config);
  const body = { name: '<Guest>', email: 'guest@example.com', status: 'going', guestCount: 2 };
  const result = await request(app)
    .post('/api/public/events/isolated-party/rsvps')
    .send(body)
    .expect(201);
  assert.equal(result.body.data.emailStatus, 'failed');
  assert.equal((await RSVP.findOne({ eventId: event._id })).emailStatus, 'failed');
  assert.equal((await Event.findById(event._id)).attending, 2);
  await request(app).post('/api/public/events/isolated-party/rsvps').send(body).expect(409);
  assert.equal(sends, 1);
});

test('real MongoDB persists uploaded covers through draft, publish, guest reads, replacement and removal', async () => {
  const app = createApp({ ...config, cloudName: 'test', cloudKey: 'test', cloudSecret: 'test' });
  const account = await post(app, 'register', {
    name: 'Cover Host',
    email: 'covers@example.com',
    password: original,
  }).expect(201);
  const auth = 'Bearer ' + account.body.data.accessToken;
  let uploads = 0;
  mock.method(
    cloudinary.uploader,
    'upload_stream',
    (options, callback) =>
      new Writable({
        write(chunk, encoding, done) {
          done();
        },
        final(done) {
          uploads++;
          callback(null, {
            public_id: options.public_id,
            secure_url:
              'https://res.cloudinary.com/test/image/upload/' + options.public_id + '.webp',
          });
          done();
        },
      }),
  );
  const images = [];
  for (const [format, type] of [
    ['jpeg', 'image/jpeg'],
    ['png', 'image/png'],
    ['webp', 'image/webp'],
  ]) {
    const buffer = await sharp({
      create: { width: 16, height: 12, channels: 3, background: '#eeaaaa' },
    })
      .toFormat(format)
      .toBuffer();
    const response = await request(app)
      .post('/api/uploads')
      .set('Authorization', auth)
      .set('Content-Type', type)
      .send(buffer)
      .expect(201);
    images.push(response.body.data);
    assert.equal(
      (await CoverUpload.findById(response.body.data.coverImageId)).url,
      response.body.data.coverImage,
    );
  }
  const values = {
    title: 'Photo Gathering',
    description: 'Persistent cover',
    category: 'Social',
    date: '2027-05-24',
    time: '16:30',
    timezone: 'Asia/Phnom_Penh',
    location: 'Rose Garden',
    capacity: 50,
    host: 'Alex',
    templateId: 'petal',
    accentColor: '#aa7788',
    coverStyle: 'default',
    ...images[0],
    published: false,
    rsvpSettings: { guestCount: true, dietary: false, message: true },
  };
  const draft = await request(app)
    .post('/api/events')
    .set('Authorization', auth)
    .send(values)
    .expect(201);
  const { id, slug } = draft.body.data;
  assert.equal((await Event.findById(id)).coverImage, images[0].coverImage);
  await request(app)
    .get('/api/public/events/' + slug)
    .expect(404);
  await request(app)
    .patch('/api/events/' + id)
    .set('Authorization', auth)
    .send({ ...values, published: true })
    .expect(200);
  // Independent anonymous HTTP clients need neither organizer cookies nor browser storage.
  for (let guest = 0; guest < 2; guest++) {
    const response = await request(app)
      .get('/api/public/events/' + slug)
      .expect(200);
    assert.equal(response.body.data.coverImage, images[0].coverImage);
    assert.equal(response.body.data.coverImageId, undefined);
  }
  await request(app)
    .post('/api/public/events/' + slug + '/rsvps')
    .send({ name: 'Guest', email: 'cover-guest@example.com', status: 'going', guestCount: 1 })
    .expect(201);
  assert.equal(await RSVP.countDocuments({ eventId: id }), 1);
  await request(app)
    .patch('/api/events/' + id)
    .set('Authorization', auth)
    .send({ ...values, ...images[1], published: true })
    .expect(200);
  assert.equal((await Event.findById(id)).coverImage, images[1].coverImage);
  assert.ok(await CoverUpload.exists({ _id: images[0].coverImageId }));
  await request(app)
    .patch('/api/events/' + id)
    .set('Authorization', auth)
    .send({ ...values, coverImage: '', coverImageId: '', published: true })
    .expect(200);
  const removed = await request(app)
    .get('/api/public/events/' + slug)
    .expect(200);
  assert.equal(removed.body.data.coverImage, '');
  assert.equal(await Event.countDocuments(), 1);
  assert.equal(uploads, 3);
});

test('emailed receipts read only the matching saved guest, until expiry or revocation', async () => {
  const app = createApp(config);
  const event = await Event.create({
    organizerId: new mongoose.Types.ObjectId(), published: true, slug: 'receipt-party',
    title: 'Party', date: '2027-05-24', time: '16:30', timezone: 'Asia/Phnom_Penh',
    location: 'Garden', capacity: 10, attending: 0, rsvpSettings: { guestCount: true },
  });
  const read = token => request(app).post('/api/public/rsvp/confirmation').send({ token });
  for (const status of ['going', 'maybe', 'declined']) {
    const guest = { name: 'Guest ' + status, email: status + '@example.com', status, guestCount: 2 };
    await request(app).post('/api/public/events/receipt-party/rsvps').send(guest).expect(201);
    const mail = mails.at(-1);
    const url = new URL(mail.text.match(/View your RSVP: (\S+)/)[1]);
    assert.equal(url.origin, config.publicAppUrl);
    assert.equal(url.pathname, '/rsvp/confirmation');
    assert.ok(mail.html.includes('href="' + url.href + '"'));
    for (const part of [mail.text, mail.html]) assert.doesNotMatch(part, /view event invitation|\/invite\//i);
    assert.equal(mail.html.match(/<a\s/gi)?.length, 1);
    const token = url.hash.slice(1);
    const row = await RSVP.findOne({ email: guest.email }).select('+confirmationHash');
    assert.equal(row.confirmationHash, createHash('sha256').update(token).digest('hex'));
    const receipt = await read(token).expect(200).expect('Cache-Control', /no-store/);
    assert.deepEqual(receipt.body.data, {
      name: guest.name, status, guestCount: status === 'going' ? 2 : 0,
      event: { title: 'Party', slug: event.slug, date: event.date, time: event.time,
        timezone: event.timezone, location: event.location },
    });
    await read(token).expect(200);
    await RSVP.updateOne({ _id: row._id }, status === 'maybe'
      ? { $unset: { confirmationHash: 1 } } : { confirmationExpiresAt: new Date(0) });
    await read(token).expect(404);
  }
  await read('invalid').expect(404);
  await read('a'.repeat(64)).expect(404);
  assert.equal(await RSVP.countDocuments(), 3);
  assert.equal(mails.length, 3);
  await request(app).get('/api/public/events/receipt-party').expect(200);
});

test('organizer credentials do not grant access to another organizer’s records', async () => {
  const app = createApp(config);
  const account = await post(app, 'register', { name: 'Organizer', email, password: original }).expect(201);
  const authorization = 'Bearer ' + account.body.data.accessToken;
  const organizerId = new mongoose.Types.ObjectId();
  const event = await Event.create({ organizerId, title: 'Private event', slug: 'private-event' });
  const task = await Task.create({ eventId: event._id, title: 'Private task', done: false });
  const note = await Notification.create({ eventId: event._id, organizerId, message: 'Private notification', read: false });
  for (const suffix of ['', '/tasks', '/rsvps']) {
    await request(app).get('/api/events/' + event.id + suffix).set('Authorization', authorization).expect(404);
  }
  await request(app).patch('/api/tasks/' + task.id).set('Authorization', authorization)
    .send({ title: 'Changed' }).expect(404);
  await request(app).patch('/api/notifications/' + note.id + '/read').set('Authorization', authorization)
    .send({ read: true }).expect(404);
  assert.equal((await Task.findById(task.id)).title, 'Private task');
  assert.equal((await Notification.findById(note.id)).read, false);
});
