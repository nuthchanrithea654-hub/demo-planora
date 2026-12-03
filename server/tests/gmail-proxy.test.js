import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import express from 'express';
import { configureProxy, createApp } from '../src/app.js';
import { sendGmail } from '../src/services/gmail.js';
import { resetEmail, rsvpEmail } from '../src/email/templates.js';
import { configuration } from '../src/config/env.js';

const env = { MONGODB_URI: 'mongodb://unused', CLIENT_URL: 'http://localhost:5173',
  JWT_ACCESS_SECRET: 'a'.repeat(40), JWT_REFRESH_SECRET: 'b'.repeat(40),
  EMAIL_PROVIDER: 'gmail-api', GOOGLE_CLIENT_ID: 'id', GOOGLE_CLIENT_SECRET: 'secret',
  GOOGLE_REFRESH_TOKEN: 'refresh', EMAIL_FROM: 'Planora <sender@example.com>' };
const config = configuration(env);
const to = 'guest@example.com';
const reset = resetEmail('https://example.com/reset-password?token=test');
const receipt = rsvpEmail({ title: 'Party', date: '2027-07-24', time: '12:00' },
  { name: 'Guest', status: 'going', guestCount: 1 }, 'https://example.com/rsvp/confirmation#abc');

test('Gmail requires OAuth configuration and a confirmed message ID', async () => {
  for (const key of ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REFRESH_TOKEN', 'EMAIL_FROM'])
    assert.throws(() => configuration({ ...env, [key]: '' }), new RegExp(key));
  for (const template of [reset, receipt]) {
    const result = await sendGmail(config, to, template, 'key', 5000, async (url, options) => {
      if (String(url) === 'https://oauth2.googleapis.com/token')
        return Response.json({ access_token: 'test-access', expires_in: 3600 });
      assert.equal(new URL(url).pathname, '/gmail/v1/users/me/messages/send');
      assert.equal(options.headers.get('authorization'), 'Bearer test-access');
      const { raw } = JSON.parse(options.body);
      const message = Buffer.from(raw, 'base64url').toString();
      assert.match(message, /multipart\/alternative/);
      assert.match(message, /^Subject: .+/m); // Unicode subjects may use RFC 2047 encoding.
      assert.match(message, /Content-Type: text\/plain/);
      assert.match(message, /Content-Type: text\/html/);
      assert.ok(message.includes('To: ' + to));
      return Response.json({ id: 'accepted-id' });
    });
    assert.deepEqual(result, { status: 'accepted', providerId: 'accepted-id' });
  }
  assert.deepEqual(await sendGmail(config, to, reset, 'key', 5000,
    async url => Response.json(String(url).includes('oauth2') ? { access_token: 'access' } : {})),
  { status: 'failed', reason: 'invalid_provider_response' });
});

test('Gmail rejects revoked credentials safely and bounds stalled sends', async () => {
  const rejected = await sendGmail(config, to, reset, 'key', 5000, async () => {
    return Response.json({ error: 'invalid_grant' }, { status: 400 });
  });
  assert.deepEqual(rejected, { status: 'failed', reason: 'credentials_rejected' });
  const timeout = await sendGmail(config, to, reset, 'key', 50, () => new Promise(() => {}));
  assert.deepEqual(timeout, { status: 'failed', reason: 'timeout' });
});

test('only verified peers supply IPs; stop at first untrusted hop', async () => {
  for (const trusted of [false, true]) {
    const app = express();
    configureProxy(app, { trustedProxies: trusted ? ['127.0.0.1', '192.0.2.15'] : [] });
    app.get('/test-ip', (req, res) => res.json({ ip: req.ip, forwarded: req.headers.forwarded }));
    const response = await request(app).get('/test-ip').set('Forwarded', 'for=203.0.113.9')
      .set('X-Forwarded-For', '203.0.113.9, 198.51.100.2, 192.0.2.15').expect(200);
    assert.equal(response.body.forwarded, undefined);
    if (trusted) assert.equal(response.body.ip, '198.51.100.2');
    else assert.match(response.body.ip, /127\.0\.0\.1$/);
  }
});

test('recovery limit follows verified client rather than caller-provided XFF prefix', async () => {
  const app = createApp({ ...config, trustedProxies: ['127.0.0.1'] });
  const attempt = (n, client) => request(app).post('/api/auth/forgot-password')
    .set('Origin', config.origin)
    .set('X-Forwarded-For', '203.0.113.' + n + ', ' + client).send({ email: 'invalid' + n });
  for (let n = 1; n <= 5; n++) await attempt(n, '198.51.100.1').expect(400);
  await attempt(6, '198.51.100.1').expect(429);
  await attempt(7, '198.51.100.2').expect(400);
});
