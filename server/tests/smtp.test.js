import { test, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { configuration } from '../src/config/env.js';
import { emailService, emailConfigured } from '../src/services/email.js';
import { resetEmail, rsvpEmail } from '../src/email/templates.js';

const env = {
  MONGODB_URI: 'mongodb://unused', CLIENT_URL: 'http://localhost:5173',
  JWT_ACCESS_SECRET: 'a'.repeat(40), JWT_REFRESH_SECRET: 'b'.repeat(40),
  EMAIL_PROVIDER: 'smtp', SMTP_HOST: 'smtp.gmail.com', SMTP_PORT: '465', SMTP_SECURE: 'true',
  SMTP_USER: 'planora.test@gmail.com', SMTP_APP_PASSWORD: 'abcd efgh ijkl mnop',
  EMAIL_FROM: 'Planora <planora.test@gmail.com>', PUBLIC_APP_URL: 'http://localhost:5173',
};
const config = configuration(env);
afterEach(() => mock.restoreAll());

test('SMTP configuration requires all variables, App Password shape, sender identity, and TLS', () => {
  assert.equal(config.smtpAppPassword, 'abcdefghijklmnop');
  assert.ok(emailConfigured(config));
  for (const key of ['SMTP_HOST', 'SMTP_PORT', 'SMTP_SECURE', 'SMTP_USER', 'SMTP_APP_PASSWORD', 'EMAIL_FROM', 'PUBLIC_APP_URL']) {
    assert.throws(() => configuration({ ...env, [key]: '' }), new RegExp(key));
  }
  for (const [key, value] of [['SMTP_PORT', '587'], ['SMTP_SECURE', 'false'], ['SMTP_HOST', 'other.example'],
    ['SMTP_APP_PASSWORD', 'normal-password'], ['SMTP_USER', 'not-an-email'], ['EMAIL_FROM', 'other@gmail.com']]) {
    assert.throws(() => configuration({ ...env, [key]: value }));
  }
  assert.throws(() => configuration({ ...env, EMAIL_PROVIDER: 'unknown' }), /EMAIL_PROVIDER/);
  assert.equal(emailConfigured({ ...config, smtpAppPassword: '' }), false);
});

test('SMTP sends the HTML and text template over verified TLS as the authenticated account', async () => {
  let options, mail, closed = false;
  const template = resetEmail('https://demo-planora.vercel.app/reset-password?token=test');
  const service = emailService(config, undefined, (values) => {
    options = values;
    return { close: () => { closed = true; }, sendMail: async (message) => {
      mail = message;
      return { accepted: ['friend@example.com'], rejected: [], messageId: message.messageId };
    } };
  });
  const result = await service.send('friend@example.com', template, 'reset/secret-hash');
  assert.equal(result.status, 'accepted');
  assert.equal(options.secure, true);
  assert.equal(options.port, 465);
  assert.equal(options.tls.rejectUnauthorized, true);
  assert.equal(options.tls.minVersion, 'TLSv1.2');
  assert.ok(options.connectionTimeout > 0 && options.socketTimeout > 0);
  assert.equal(options.logger, false);
  assert.equal(mail.from, env.EMAIL_FROM);
  assert.equal(mail.envelope.from, env.SMTP_USER);
  assert.equal(mail.html, template.html);
  assert.equal(mail.text, template.text);
  assert.ok(!mail.messageId.includes('secret-hash'));
  assert.ok(closed);
});

test('SMTP authentication, connection, timeout, and delivery failures return safe categories', async () => {
  for (const [code, reason] of [['EAUTH', 'smtp_authentication'], ['ECONNECTION', 'smtp_connection'],
    ['ETIMEDOUT', 'timeout'], ['EENVELOPE', 'smtp_delivery_rejected']]) {
    const result = await emailService(config, undefined, () => ({ close() {},
      sendMail: async () => { throw Object.assign(new Error('sensitive'), { code }); },
    })).send('friend@example.com', {}, 'key');
    assert.deepEqual(result, { status: 'failed', reason });
  }
  const refused = await emailService(config, undefined, () => ({ close() {},
    sendMail: async () => ({ accepted: [], rejected: ['friend@example.com'], messageId: 'id' }),
  })).send('friend@example.com', {}, 'key');
  assert.equal(refused.status, 'failed');
});

test('SMTP total deadline aborts a stalled send without retrying', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let signal, count = 0;
  const pending = emailService(config, undefined, () => ({ close() {}, sendMail: (mail) => {
    count++;
    signal = mail.signal;
    return new Promise(() => {});
  } })).send('friend@example.com', {}, 'key');
  t.mock.timers.tick(5001);
  assert.deepEqual(await pending, { status: 'failed', reason: 'timeout' });
  assert.ok(signal.aborted);
  assert.equal(count, 1);
});

test('SMTP RSVP templates preserve every response, timezone, guest count, and escaped content', async () => {
  for (const status of ['going', 'maybe', 'declined']) {
    const template = rsvpEmail({ title: '<Party>', date: '2027-05-24', time: '16:30',
      timezone: 'Asia/Phnom_Penh', location: 'Garden' },
    { name: '<Guest>', status, guestCount: 2 }, 'https://demo-planora.vercel.app/rsvp/confirmation#abc');
    assert.match(template.html, /&lt;Guest&gt;/);
    assert.match(template.html, /&lt;Party&gt;/);
    assert.match(template.text, /4:30 PM \(Asia\/Phnom_Penh\)/);
    assert.equal(template.text.includes('Guests: 2'), status === 'going');
    const result = await emailService(config, undefined, () => ({ close() {},
      sendMail: async () => ({ accepted: ['friend@example.com'], rejected: [], messageId: 'mock' }),
    })).send('friend@example.com', template, `rsvp/${status}`);
    assert.equal(result.status, 'accepted');
  }
});
