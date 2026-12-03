import { passwordRecovery } from './passwordRecovery.js';
import { isAllowedOrigin } from '../middleware/origins.js';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID, createHash } from 'node:crypto';
import mongoose from 'mongoose';
import { User, Session } from '../models/index.js';
import { credentials, registration, parse } from '../validators/index.js';
import { authentication, fail, isMongoId } from '../middleware/auth.js';
// Equal-cost comparison for unknown accounts; never assigned to a user.
const dummyHash = bcrypt.hash(randomUUID(), 12);
const hash = (v) => createHash('sha256').update(v).digest('hex');
export function authRoutes(config) {
  const router = Router();
  router.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 30,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { error: 'Too many attempts. Try again later.' },
    }),
  );
  const cookie = {
    httpOnly: true,
    secure: config.production,
    sameSite: 'strict',
    path: '/api/auth',
    maxAge: 7 * 86400000,
  };
  const options = { algorithm: 'HS256', issuer: 'planora', audience: 'planora-client' };
  const issue = async (user, res, dbSession) => {
    const refresh = jwt.sign({}, config.refreshSecret, {
      ...options,
      subject: String(user._id),
      jwtid: randomUUID(),
      expiresIn: '7d',
    });
    await Session.create(
      [
        {
          userId: user._id,
          tokenHash: hash(refresh),
          authVersion: user.authVersion || 0,
          expiresAt: new Date(Date.now() + 7 * 86400000),
        },
      ],
      { session: dbSession },
    );
    res.cookie('planora_refresh', refresh, cookie);
    return {
      user: { id: String(user._id), name: user.name, email: user.email },
      accessToken: jwt.sign({ version: user.authVersion || 0 }, config.accessSecret, {
        ...options,
        subject: String(user._id),
        expiresIn: '15m',
      }),
    };
  };
  // Origin validation protects cookie-authenticated refresh/logout against CSRF.
  router.use((req, res, next) => {
    if (req.method !== 'GET' && !isAllowedOrigin(config, req.get('origin')))
      return res.status(403).json({ error: 'Request origin is not allowed.' });
    next();
  });
  passwordRecovery(router, config);
  router.post('/register', async (req, res) => {
    const data = parse(registration, req.body);
    const passwordHash = await bcrypt.hash(data.password, 12);
    try {
      const user = await User.create({ name: data.name, email: data.email, passwordHash });
      res.status(201).json({ data: await issue(user, res) });
    } catch (error) {
      if (error.code === 11000)
        throw fail(400, 'Unable to create an account with these details. Try signing in.');
      throw error;
    }
  });
  router.post('/login', async (req, res) => {
    const data = parse(credentials, req.body);
    const user = await User.findOne({ email: data.email }).select('+passwordHash');
    const valid = await bcrypt.compare(
      data.password,
      user?.passwordHash || await dummyHash,
    );
    if (!user || !valid) throw fail(401, 'Email or password is incorrect.');
    res.json({ data: await issue(user, res) });
  });
  router.post('/refresh', async (req, res) => {
    const token = req.cookies.planora_refresh;
    let payload;
    try {
      payload = jwt.verify(token, config.refreshSecret, {
        algorithms: ['HS256'],
        issuer: 'planora',
        audience: 'planora-client',
      });
      if (!isMongoId(payload.sub)) throw fail(401, 'Invalid subject.');
    } catch {
      throw fail(401, 'Session expired. Please sign in.');
    }
    let response;
    await mongoose.connection.transaction(async (session) => {
      const old = await Session.findOneAndDelete(
        { tokenHash: hash(token), userId: payload.sub, expiresAt: { $gt: new Date() } },
        { session },
      );
      if (!old) throw fail(401, 'Session expired. Please sign in.');
      const user = await User.findById(payload.sub).session(session);
      if (!user || (old.authVersion || 0) !== (user.authVersion || 0))
        throw fail(401, 'Session expired.');
      response = await issue(user, res, session);
    });
    res.json({ data: response });
  });
  router.post('/logout', async (req, res) => {
    if (req.cookies.planora_refresh)
      await Session.deleteOne({ tokenHash: hash(req.cookies.planora_refresh) });
    res.clearCookie('planora_refresh', cookie);
    res.status(204).end();
  });
  router.get('/me', authentication(config), async (req, res) => {
    const user = await User.findById(req.userId);
    if (!user) throw fail(401, 'Session expired.');
    res.json({ data: { id: user.id, name: user.name, email: user.email } });
  });
  return router;
}
