import { v2 as cloudinary } from 'cloudinary';
import { Writable } from 'node:stream';
import { test, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import sharp from 'sharp';
import bcrypt from 'bcryptjs';
import { createHash } from 'node:crypto';
import { configuration } from '../src/config/env.js';
import { createApp } from '../src/app.js';
import { User, Session, Event, RSVP, Notification, CoverUpload } from '../src/models/index.js';
import { validateImage, imageService } from '../src/services/images.js';
import { emailService } from '../src/services/email.js';
import { resetEmail, rsvpEmail } from '../src/email/templates.js';
const owner = '507f1f77bcf86cd799439011';
const assetId = '507f191e810c19729de860ea';
const config = {
  origin: 'http://localhost:5173',
  accessSecret: 'a'.repeat(40),
  refreshSecret: 'b'.repeat(40),
  production: false,
  publicAppUrl: 'https://planora.example',
  emailKey: 'test',
  emailFrom: 'Planora <hello@example.com>',
  cloudName: 'test',
  cloudKey: 'test',
  cloudSecret: 'test',
};
const token = jwt.sign({}, config.accessSecret, {
  subject: owner,
  issuer: 'planora',
  audience: 'planora-client',
  expiresIn: '15m',
});
const auth = `Bearer ${token}`;
const event = {
  _id: assetId,
  slug: 'party',
  organizerId: owner,
  title: '<Garden & Party>',
  date: '2027-05-24',
  time: '16:30',
  timezone: 'Asia/Phnom_Penh',
  location: 'Rose Garden',
  capacity: 50,
  rsvpSettings: { guestCount: true },
};
const input = { name: '<Alex>', email: 'alex@example.com', status: 'going', guestCount: 2 };
const query = (value) => ({ session: async () => value, select: async () => value });
beforeEach(() => mock.method(User, 'findById', () => query({ _id: owner, authVersion: 0 })));
afterEach(() => mock.restoreAll());

test('image validation decodes JPG, PNG and WebP and normalizes to WebP', async () => {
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
    const normalized = await validateImage(buffer, type);
    assert.equal((await sharp(normalized).metadata()).format, 'webp');
    await assert.rejects(
      validateImage(buffer, type === 'image/png' ? 'image/jpeg' : 'image/png'),
      /corrupt/,
    );
  }
});
test('image validation rejects corrupt, oversized and unsupported content', async () => {
  await assert.rejects(validateImage(Buffer.from('not a photo'), 'image/png'), /corrupt/);
  await assert.rejects(validateImage(Buffer.alloc(5 * 1024 * 1024 + 1), 'image/png'), /5 MB/);
  await assert.rejects(validateImage(Buffer.from('<svg/>'), 'image/svg+xml'), /JPG/);
});
test('Cloudinary SDK streams signed uploads with isolated credentials and verifies responses', async () => {
  let options, bytes;
  const service = imageService(config, {
    upload_stream(opts, callback) {
      options = opts;
      return new Writable({
        write(chunk, encoding, done) {
          bytes = chunk;
          done();
        },
        final(done) {
          callback(null, {
            public_id: 'planora/test',
            secure_url: 'https://res.cloudinary.com/test/image/upload/test.webp',
          });
          done();
        },
      });
    },
  });
  await service.upload(Buffer.from('image'), 'planora/test');
  assert.equal(options.api_secret, config.cloudSecret);
  assert.equal(options.signature_algorithm, 'sha256');
  assert.equal(options.overwrite, false);
  assert.equal(options.resource_type, 'image');
  assert.equal(bytes.toString(), 'image');
  await assert.rejects(
    imageService(config, {
      upload_stream() {
        throw { http_code: 401 };
      },
    }).upload(Buffer.from('image')),
    (error) => error.reason === 'credentials_or_permissions',
  );
  await assert.rejects(
    imageService(config, {
      upload_stream(opts, callback) {
        return new Writable({
          write(chunk, encoding, done) {
            callback(null, { public_id: opts.public_id, secure_url: 'http://evil.example/image' });
            done();
          },
        });
      },
    }).upload(Buffer.from('image')),
    /invalid image/,
  );
});
test('uploads reject anonymous requests and missing provider configuration', async () => {
  await request(createApp(config))
    .post('/api/uploads')
    .set('Content-Type', 'image/png')
    .send(Buffer.from('x'))
    .expect(401);
  await request(createApp({ ...config, cloudSecret: '' }))
    .post('/api/uploads')
    .set('Authorization', auth)
    .set('Content-Type', 'image/png')
    .send(Buffer.from('x'))
    .expect(503);
});
test('authenticated upload stores provider ID and URL only after validation', async () => {
  const buffer = await sharp({
    create: { width: 8, height: 8, channels: 3, background: '#eeaaaa' },
  })
    .png()
    .toBuffer();
  let record;
  mock.method(
    CoverUpload,
    'create',
    async (values) =>
      (record = { ...values, id: assetId, save: async () => {}, deleteOne: async () => {} }),
  );
  mock.method(
    cloudinary.uploader,
    'upload_stream',
    (options, callback) =>
      new Writable({
        write(chunk, encoding, done) {
          done();
        },
        final(done) {
          callback(null, {
            public_id: options.public_id,
            secure_url: 'https://res.cloudinary.com/test/image/upload/cover.webp',
          });
          done();
        },
      }),
  );
  const result = await request(createApp(config))
    .post('/api/uploads')
    .set('Authorization', auth)
    .set('Content-Type', 'image/png')
    .send(buffer)
    .expect(201);
  assert.equal(result.body.data.coverImageId, assetId);
  assert.match(record.publicId, /^planora\/[a-f0-9-]{36}$/);
  assert.equal(record.organizerId, owner);
  await request(createApp(config))
    .post('/api/uploads')
    .set('Authorization', auth)
    .set('Content-Type', 'image/png')
    .send(Buffer.from('bad'))
    .expect(400);
});
test('mail reports acceptance only with a provider ID and never treats failure as success', async () => {
  const template = resetEmail('https://planora.example/reset-password?token=test');
  let sent;
  const result = await emailService(config, async (_url, options) => {
    sent = JSON.parse(options.body);
    return { ok: true, json: async () => ({ id: 'provider-id' }) };
  }).send('alex@example.com', template, 'test-key');
  assert.deepEqual(result, { status: 'accepted', providerId: 'provider-id' });
  assert.deepEqual(sent.to, ['alex@example.com']);
  assert.equal(
    (
      await emailService(config, async () => {
        throw new Error('network');
      }).send('a@example.com', template, 'key')
    ).status,
    'failed',
  );
  assert.equal(
    (await emailService({}).send('a@example.com', template, 'key')).status,
    'unavailable',
  );
});
test('RSVP templates escape content and include the event wall time and zone for each status', () => {
  for (const status of ['going', 'maybe', 'declined']) {
    const email = rsvpEmail(event, { ...input, status }, 'https://planora.example/rsvp/confirmation#abc');
    assert.equal(email.subject, 'Your RSVP confirmation — ' + event.title);
    assert.ok(email.text.includes('Hi ' + input.name + ','));
    assert.ok(email.text.includes('Event: ' + event.title));
    assert.match(email.text, /Monday, May 24, 2027/);
    const expected = { going: "You're on the guest list!", maybe: 'We hope you can join us!',
      declined: "We'll miss you!" }[status];
    assert.ok(email.text.includes(expected));
    assert.equal(email.text.includes("You're on the guest list!"), status === 'going');
    assert.ok(email.html.includes('&lt;Alex&gt;'));
    assert.ok(!email.html.includes('<Garden & Party>'));
    assert.match(email.text, /4:30 PM \(Asia\/Phnom_Penh\)/);
    assert.match(email.text, /Rose Garden/);
    assert.equal(email.text.includes('Guests: 2'), status === 'going');
  }
});
test('password requests are generic, store hashes only and expire within 20 minutes', async () => {
  let stored, sent;
  mock.method(User, 'findOneAndUpdate', async (_filter, update) => {
    stored = update.$set;
    return { _id: owner };
  });
  mock.method(globalThis, 'fetch', async (_url, options) => {
    sent = JSON.parse(options.body);
    return { ok: true, json: async () => ({ id: 'mail-id' }) };
  });
  const result = await request(createApp(config))
    .post('/api/auth/forgot-password')
    .set('Origin', config.origin)
    .send({ email: 'alex@example.com' })
    .expect(200);
  assert.match(result.body.data.message, /If an account/);
  assert.match(stored.resetTokenHash, /^[a-f0-9]{64}$/);
  const raw = sent.text.match(/token=([a-f0-9]{64})/)[1];
  assert.notEqual(raw, stored.resetTokenHash);
  assert.ok(stored.resetExpiresAt > new Date());
  assert.ok(stored.resetExpiresAt <= new Date(Date.now() + 20 * 60000));
  mock.method(User, 'findOneAndUpdate', async () => null);
  mock.method(globalThis, 'fetch', async () => {
    throw new Error('Must not email unknown users');
  });
  const unknown = await request(createApp(config))
    .post('/api/auth/forgot-password')
    .set('Origin', config.origin)
    .send({ email: 'unknown@example.com' })
    .expect(200);
  assert.deepEqual(unknown.body, result.body);
});
test('unconfigured recovery never promises an email', async () => {
  await request(createApp({ ...config, emailKey: '' }))
    .post('/api/auth/forgot-password')
    .set('Origin', config.origin)
    .send({ email: 'a@example.com' })
    .expect(503);
});
test('reset atomically consumes the token, hashes password, revokes sessions and rejects reuse', async () => {
  let used = false,
    saved,
    filter,
    revoked;
  mock.method(mongoose.connection, 'transaction', async (callback) => callback({}));
  mock.method(User, 'findOneAndUpdate', async (where, update) => {
    filter = where;
    saved = update;
    if (used) return null;
    used = true;
    return { _id: owner };
  });
  mock.method(Session, 'deleteMany', async (where) => {
    revoked = where;
  });
  const app = createApp(config);
  const data = { token: 'a'.repeat(64), password: 'a-strong-new-password' };
  await request(app)
    .post('/api/auth/reset-password')
    .set('Origin', config.origin)
    .send(data)
    .expect(200);
  assert.ok(await bcrypt.compare(data.password, saved.$set.passwordHash));
  assert.equal(saved.$inc.authVersion, 1);
  assert.equal(saved.$unset.resetTokenHash, 1);
  assert.ok(filter.resetExpiresAt.$gt instanceof Date);
  assert.equal(revoked.userId, owner);
  await request(app)
    .post('/api/auth/reset-password')
    .set('Origin', config.origin)
    .send(data)
    .expect(400);
  await request(app)
    .post('/api/auth/reset-password')
    .set('Origin', config.origin)
    .send({ ...data, token: 'invalid' })
    .expect(400);
  await request(app)
    .post('/api/auth/reset-password')
    .set('Origin', config.origin)
    .send({ ...data, password: 'short' })
    .expect(400);
});
test('unknown and expired reset tokens are rejected without revoking sessions', async () => {
  mock.method(mongoose.connection, 'transaction', async (callback) => callback({}));
  mock.method(User, 'findOneAndUpdate', async (filter) => {
    assert.ok(filter.resetExpiresAt.$gt instanceof Date);
    return null;
  });
  mock.method(Session, 'deleteMany', async () => {
    assert.fail('No session changes for invalid tokens');
  });
  await request(createApp(config))
    .post('/api/auth/reset-password')
    .set('Origin', config.origin)
    .send({ token: 'f'.repeat(64), password: 'valid-password-here' })
    .expect(400);
});
test('password reset revokes old access tokens while accepting the current version', async () => {
  mock.method(User, 'findById', () => query({ authVersion: 1 }));
  await request(createApp(config)).get('/api/events').set('Authorization', auth).expect(401);
});
for (const status of ['going', 'maybe', 'declined']) {
  test(`RSVP ${status} persists and notifies even when email provider fails`, async () => {
    const effects = {};
    mock.method(mongoose.connection, 'transaction', async (callback) => callback({}));
    mock.method(Event, 'findOne', () => query(event));
    mock.method(RSVP, 'findOne', () => query(null));
    mock.method(Event, 'updateOne', async () => ({ matchedCount: 1 }));
    mock.method(RSVP, 'create', async (values) => {
      effects.saved = true;
      return [{ ...values[0], id: assetId, _id: assetId }];
    });
    mock.method(Notification, 'create', async () => {
      effects.notified = true;
    });
    mock.method(RSVP, 'updateOne', async (_filter, update) => {
      effects.email = update.$set;
    });
    mock.method(globalThis, 'fetch', async () => ({
      ok: false,
      json: async () => ({ message: 'Unavailable' }),
    }));
    const result = await request(createApp(config))
      .post('/api/public/events/party/rsvps')
      .send({ ...input, status })
      .expect(201);
    assert.equal(result.body.data.emailStatus, 'failed');
    assert.ok(effects.saved && effects.notified);
    assert.equal(effects.email.emailStatus, 'failed');
    mock.method(RSVP, 'findOne', () => query(input));
    mock.method(globalThis, 'fetch', async () => assert.fail('Duplicate must not send email'));
    await request(createApp(config))
      .post('/api/public/events/party/rsvps')
      .send({ ...input, status })
      .expect(409);
  });
}

test('event save verifies uploaded asset ownership and supports replacement/removal', async () => {
  const values = {
    ...event,
    category: 'Social',
    host: 'Alex',
    templateId: 'petal',
    accentColor: '#aa7788',
    coverStyle: 'default',
    coverImage: 'https://res.cloudinary.com/test/image/upload/photo.webp',
    coverImageId: assetId,
    published: true,
    rsvpSettings: { guestCount: true, dietary: false, message: true },
  };
  let filter, saved;
  mock.method(CoverUpload, 'findOneAndUpdate', async (value) => {
    filter = value;
    return { url: values.coverImage };
  });
  mock.method(Event, 'findOneAndUpdate', async (_filter, update) => {
    saved = update.$set;
    return { ...update.$set, id: assetId };
  });
  const app = createApp(config);
  await request(app)
    .patch(`/api/events/${assetId}`)
    .set('Authorization', auth)
    .send(values)
    .expect(200);
  assert.equal(filter.organizerId, owner);
  assert.equal(saved.coverImageId, assetId);
  await request(app)
    .patch(`/api/events/${assetId}`)
    .set('Authorization', auth)
    .send({ ...values, coverImage: '', coverImageId: '' })
    .expect(200);
  assert.equal(saved.coverImageId, null);
  mock.method(CoverUpload, 'findOneAndUpdate', async () => null);
  await request(app)
    .patch(`/api/events/${assetId}`)
    .set('Authorization', auth)
    .send(values)
    .expect(400);
});
test('RSVP accepted email stores the provider identifier and returns accepted status', async () => {
  mock.method(mongoose.connection, 'transaction', async (callback) => callback({}));
  mock.method(Event, 'findOne', () => query(event));
  mock.method(RSVP, 'findOne', () => query(null));
  mock.method(Event, 'updateOne', async () => ({ matchedCount: 1 }));
  mock.method(RSVP, 'create', async (values) => [{ ...values[0], id: assetId, _id: assetId }]);
  mock.method(Notification, 'create', async () => {});
  let stored;
  mock.method(RSVP, 'updateOne', async (_where, update) => {
    stored = update.$set;
  });
  mock.method(globalThis, 'fetch', async () => ({
    ok: true,
    json: async () => ({ id: 'resend-accepted' }),
  }));
  const result = await request(createApp(config))
    .post('/api/public/events/party/rsvps')
    .send(input)
    .expect(201);
  assert.equal(result.body.data.emailStatus, 'accepted');
  assert.equal(stored.emailProviderId, 'resend-accepted');
});
test('recovery rate limits both IP and normalized email without account disclosure', async () => {
  const app = createApp({ ...config, emailKey: '' });
  for (let i = 0; i < 3; i++)
    await request(app)
      .post('/api/auth/forgot-password')
      .set('Origin', config.origin)
      .send({ email: 'alex@example.com' })
      .expect(503);
  const limited = await request(app)
    .post('/api/auth/forgot-password')
    .set('Origin', config.origin)
    .send({ email: 'ALEX@example.com' })
    .expect(429);
  assert.ok(Number(limited.headers['retry-after']) > 0);
  assert.ok(Number(limited.headers['retry-after']) <= 3600);
  assert.match(limited.headers['access-control-expose-headers'], /Retry-After/i);
});

test('recovery IP limit counts service failures across different emails', async () => {
  const app = createApp({ ...config, emailKey: '' });
  mock.method(User, 'findOneAndUpdate', () => assert.fail('Missing config must not touch users'));
  mock.method(globalThis, 'fetch', () => assert.fail('Missing config must not send email'));
  for (let i = 0; i < 5; i++) {
    const response = await request(app)
      .post('/api/auth/forgot-password')
      .set('Origin', config.origin)
      .send({ email: `person${i}@example.com` })
      .expect(503);
    assert.match(response.body.error, /temporarily unavailable/);
  }
  const response = await request(app)
    .post('/api/auth/forgot-password')
    .set('Origin', config.origin)
    .send({ email: 'another@example.com' })
    .expect(429);
  assert.ok(Number(response.headers['retry-after']) > 0);
  // The existing recovery IP budget also protects password submissions.
  await request(app)
    .post('/api/auth/reset-password')
    .set('Origin', config.origin)
    .send({ token: 'a'.repeat(64), password: 'a-strong-new-password' })
    .expect(429);
});

test('email diagnostics distinguish provider rejection, invalid responses, and timeouts', async () => {
  for (const [httpStatus, reason] of [
    [401, 'credentials_rejected'],
    [403, 'sender_or_permission_rejected'],
    [422, 'request_rejected'],
    [429, 'provider_rate_limited'],
    [503, 'provider_error'],
  ]) {
    const result = await emailService(config, async () => ({
      ok: false,
      status: httpStatus,
      json: async () => ({ message: 'sensitive provider detail' }),
    })).send('a@example.com', {}, 'key');
    assert.deepEqual(result, { status: 'failed', reason, httpStatus });
  }
  const invalid = await emailService(config, async () => ({
    ok: true,
    json: async () => {
      throw new SyntaxError();
    },
  })).send('a@example.com', {}, 'key');
  assert.equal(invalid.reason, 'invalid_provider_response');
  const timeout = await emailService(config, async () => {
    throw new DOMException('', 'TimeoutError');
  }).send('a@example.com', {}, 'key');
  assert.equal(timeout.reason, 'timeout');
});

test('configuration validates sender syntax and production public link origin', () => {
  const env = {
    MONGODB_URI: 'mongodb://example',
    CLIENT_URL: config.origin,
    JWT_ACCESS_SECRET: config.accessSecret,
    JWT_REFRESH_SECRET: config.refreshSecret,
  };
  assert.throws(() => configuration({ ...env, EMAIL_PROVIDER_API_KEY: 'key' }), /Set both/);
  for (const sender of ['not-an-address', 'Planora <bad>', 'x@example.com\r\nBcc: y@example.com'])
    assert.throws(
      () => configuration({ ...env, EMAIL_PROVIDER_API_KEY: 'key', EMAIL_FROM: sender }),
      /Invalid EMAIL_FROM/,
    );
  assert.throws(() => configuration({ ...env, NODE_ENV: 'production' }), /HTTPS/);
  const parsed = configuration({
    ...env,
    NODE_ENV: 'production',
    PUBLIC_APP_URL: 'https://planora.vercel.app',
    EMAIL_PROVIDER_API_KEY: 'key',
    EMAIL_FROM: config.emailFrom,
  });
  assert.equal(parsed.publicAppUrl, 'https://planora.vercel.app');
});

test('provider failure removes only its own token and preserves the generic response', async () => {
  let stored, cleanup;
  mock.method(User, 'findOneAndUpdate', async (_where, update) => {
    stored = update.$set;
    return { _id: owner };
  });
  mock.method(User, 'updateOne', async (where, update) => {
    cleanup = { where, update };
  });
  mock.method(globalThis, 'fetch', async () => ({
    ok: false,
    status: 403,
    json: async () => ({ message: 'Unverified domain' }),
  }));
  const response = await request(createApp(config))
    .post('/api/auth/forgot-password')
    .set('Origin', config.origin)
    .send({ email: 'alex@example.com' })
    .expect(200);
  assert.match(response.body.data.message, /If an account/);
  assert.equal(cleanup.where.resetTokenHash, stored.resetTokenHash);
  assert.deepEqual(cleanup.update.$unset, { resetTokenHash: 1, resetExpiresAt: 1 });
  assert.ok(!JSON.stringify(response.body).includes('domain'));
});

test('mocked request, emailed URL, reset, login, expiry, and reuse flow', async () => {
  const user = {
    _id: owner,
    name: 'Alex',
    email: 'alex@example.com',
    authVersion: 0,
    passwordHash: await bcrypt.hash('the-original-password', 4),
  };
  let mail;
  mock.method(mongoose.connection, 'transaction', async (callback) => callback({}));
  mock.method(User, 'findOneAndUpdate', async (where, update) => {
    if (where.email) {
      Object.assign(user, update.$set);
      return user;
    }
    if (
      where.resetTokenHash !== user.resetTokenHash ||
      !(user.resetExpiresAt > where.resetExpiresAt.$gt)
    )
      return null;
    Object.assign(user, update.$set);
    delete user.resetTokenHash;
    delete user.resetExpiresAt;
    user.authVersion++;
    return user;
  });
  mock.method(User, 'findOne', () => ({ select: async () => user }));
  mock.method(Session, 'deleteMany', async () => {});
  mock.method(Session, 'create', async () => []);
  mock.method(globalThis, 'fetch', async (_url, options) => {
    mail = JSON.parse(options.body);
    return { ok: true, json: async () => ({ id: 'mock-only' }) };
  });
  const app = createApp(config);
  await request(app)
    .post('/api/auth/forgot-password')
    .set('Origin', config.origin)
    .send({ email: user.email })
    .expect(200);
  const url = new URL(mail.text.match(/Reset password: (\S+)/)[1]);
  assert.equal(url.origin, config.publicAppUrl);
  assert.equal(url.pathname, '/reset-password');
  const raw = url.searchParams.get('token');
  assert.equal(createHash('sha256').update(raw).digest('hex'), user.resetTokenHash);
  const input = { token: raw, password: 'the-new-strong-password' };
  user.resetExpiresAt = new Date(Date.now() - 1);
  await request(app)
    .post('/api/auth/reset-password')
    .set('Origin', config.origin)
    .send(input)
    .expect(400);
  user.resetExpiresAt = new Date(Date.now() + 60000);
  await request(app)
    .post('/api/auth/reset-password')
    .set('Origin', config.origin)
    .send(input)
    .expect(200);
  await request(app)
    .post('/api/auth/reset-password')
    .set('Origin', config.origin)
    .send(input)
    .expect(400);
  await request(app)
    .post('/api/auth/login')
    .set('Origin', config.origin)
    .send({ email: user.email, password: input.password })
    .expect(200);
  await request(app)
    .post('/api/auth/login')
    .set('Origin', config.origin)
    .send({ email: user.email, password: 'the-original-password' })
    .expect(401);
});

test('a pre-reset login racing with reset cannot refresh into the new auth version', async () => {
  mock.method(mongoose.connection, 'transaction', async (callback) => callback({}));
  mock.method(Session, 'findOneAndDelete', async () => ({ userId: owner, authVersion: 0 }));
  mock.method(User, 'findById', () => query({ _id: owner, authVersion: 1 }));
  const refresh = jwt.sign({}, config.refreshSecret, {
    subject: owner,
    issuer: 'planora',
    audience: 'planora-client',
    expiresIn: '7d',
  });
  await request(createApp(config))
    .post('/api/auth/refresh')
    .set('Origin', config.origin)
    .set('Cookie', `planora_refresh=${refresh}`)
    .expect(401);
});

test('current-version access remains usable after recovery', async () => {
  mock.method(User, 'findById', () => query({ authVersion: 1 }));
  mock.method(Event, 'find', () => ({ sort: () => ({ limit: async () => [] }) }));
  const current = jwt.sign({ version: 1 }, config.accessSecret, {
    subject: owner,
    issuer: 'planora',
    audience: 'planora-client',
    expiresIn: '15m',
  });
  await request(createApp(config))
    .get('/api/events')
    .set('Authorization', `Bearer ${current}`)
    .expect(200);
});

test('upload configuration failure is actionable and never exposes credentials', async () => {
  const response = await request(createApp({ ...config, cloudSecret: '' }))
    .post('/api/uploads')
    .set('Authorization', auth)
    .set('Content-Type', 'image/png')
    .send(Buffer.from('image'))
    .expect(503);
  assert.match(response.body.error, /Cloudinary storage configuration/);
  assert.ok(!response.body.error.includes(config.accessSecret));
});

test('upload endpoint rejects oversized and unsupported requests before storage', async () => {
  mock.method(CoverUpload, 'create', () => assert.fail('Invalid files must never reach storage'));
  const app = createApp(config);
  const oversized = await request(app)
    .post('/api/uploads')
    .set('Authorization', auth)
    .set('Content-Type', 'image/png')
    .send(Buffer.alloc(5 * 1024 * 1024 + 1))
    .expect(413);
  assert.match(oversized.body.error, /5 MB/);
  const unsupported = await request(app)
    .post('/api/uploads')
    .set('Authorization', auth)
    .set('Content-Type', 'image/svg+xml')
    .send('<svg/>')
    .expect(415);
  assert.match(unsupported.body.error, /JPG, PNG, or WebP/);
});

test('expired JWT cannot upload and never reaches Cloudinary', async () => {
  mock.method(cloudinary.uploader, 'upload_stream', () =>
    assert.fail('Expired token must not upload'),
  );
  const expired = jwt.sign({}, config.accessSecret, {
    subject: owner,
    issuer: 'planora',
    audience: 'planora-client',
    expiresIn: -1,
  });
  await request(createApp(config))
    .post('/api/uploads')
    .set('Authorization', `Bearer ${expired}`)
    .set('Content-Type', 'image/png')
    .send(Buffer.from('x'))
    .expect(401);
});

test('Cloudinary failure retains the cleanup identifier and returns a safe useful error', async () => {
  let record;
  mock.method(
    CoverUpload,
    'create',
    async (values) =>
      (record = {
        ...values,
        save: () => assert.fail('Failed upload must not be marked successful'),
      }),
  );
  mock.method(cloudinary.uploader, 'upload_stream', () => {
    throw { http_code: 403, message: 'secret-provider-detail' };
  });
  const buffer = await sharp({
    create: { width: 8, height: 8, channels: 3, background: '#eeaaaa' },
  })
    .png()
    .toBuffer();
  const response = await request(createApp(config))
    .post('/api/uploads')
    .set('Authorization', auth)
    .set('Content-Type', 'image/png')
    .send(buffer)
    .expect(502);
  assert.match(record.publicId, /^planora\//);
  assert.match(response.body.error, /credentials or permissions/);
  assert.ok(!JSON.stringify(response.body).includes('secret-provider-detail'));
});

test('SDK deletion invalidates public delivery and requires confirmed deletion', async () => {
  let captured;
  await imageService(config, {
    destroy: async (id, options) => {
      captured = { id, options };
      return { result: 'ok' };
    },
  }).destroy('planora/unused');
  assert.equal(captured.id, 'planora/unused');
  assert.equal(captured.options.invalidate, true);
  await assert.rejects(
    imageService(config, { destroy: async () => ({ result: 'unexpected' }) }).destroy(
      'planora/unused',
    ),
    /not confirmed/,
  );
});
