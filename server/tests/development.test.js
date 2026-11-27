import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { developmentServer } from '../../vite.config.js';
import { configuration } from '../src/config/env.js';
import { createApp } from '../src/app.js';
const source = { NODE_ENV:'development', MONGODB_URI:'mongodb://test', CLIENT_URL:'http://localhost:5173', JWT_ACCESS_SECRET:'a'.repeat(40), JWT_REFRESH_SECRET:'b'.repeat(40) };
const lanOrigin = 'http://192.0.2.10:5173';

test('Vite fixes port 5173 and opts in to LAN without changing its API target', () => {
  const local = developmentServer();
  assert.equal(local.port, 5173);
  assert.equal(local.strictPort, true);
  assert.equal(local.host, '127.0.0.1');
  assert.equal(local.proxy['/api'].target, 'http://127.0.0.1:5050');
  assert.equal(local.proxy['/api'].changeOrigin, false);
  assert.equal(developmentServer({ DEV_HOST:'0.0.0.0' }).host, '0.0.0.0');
});

test('Express defaults to 5050 and permits only explicitly configured development origins', () => {
  const config = configuration({ ...source, DEV_CLIENT_ORIGINS:lanOrigin });
  assert.equal(config.port, 5050);
  assert.deepEqual(config.origins, [source.CLIENT_URL, lanOrigin]);
  assert.throws(() => configuration({ ...source, CLIENT_URL:'http://localhost:5173/path' }), /exact/);
  assert.throws(() => configuration({ ...source, DEV_CLIENT_ORIGINS:'*' }));
  assert.throws(() => configuration({ ...source, NODE_ENV:'production', DEV_CLIENT_ORIGINS:lanOrigin }), /production/);
});

test('CORS allows explicit localhost and LAN origins without wildcard credentials', async () => {
  const app = createApp(configuration({ ...source, DEV_CLIENT_ORIGINS:lanOrigin }));
  for (const origin of [source.CLIENT_URL, lanOrigin]) {
    const response = await request(app).options('/api/auth/refresh').set('Origin', origin).set('Access-Control-Request-Method','POST').expect(204);
    assert.equal(response.headers['access-control-allow-origin'], origin);
    assert.equal(response.headers['access-control-allow-credentials'], 'true');
  }
  const rejected = await request(app).get('/api/health').set('Origin','http://untrusted.example').expect(200);
  assert.equal(rejected.headers['access-control-allow-origin'], undefined);
});

test('CSRF origin validation survives the same-origin proxy strategy', async () => {
  const app = createApp(configuration({ ...source, DEV_CLIENT_ORIGINS:lanOrigin }));
  // Missing refresh cookie: 401 proves the permitted origin passed CSRF validation.
  for (const origin of [source.CLIENT_URL, lanOrigin]) {
    await request(app).post('/api/auth/refresh').set('Origin', origin).expect(401);
  }
  for (const origin of ['http://untrusted.example', 'http://localhost:5174', 'null']) {
    await request(app).post('/api/auth/refresh').set('Origin', origin).expect(403);
  }
  await request(app).post('/api/auth/refresh').expect(403);
});
