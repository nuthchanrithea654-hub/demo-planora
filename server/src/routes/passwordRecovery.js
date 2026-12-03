import { randomBytes, createHash } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { rateLimit } from 'express-rate-limit';
import { User, Session } from '../models/index.js';
import { parse, forgotPasswordInput, resetPasswordInput } from '../validators/index.js';
import { fail } from '../middleware/auth.js';
import { emailConfigured, emailService, appLink } from '../services/email.js';
import { resetEmail } from '../email/templates.js';
const digest = (value) => createHash('sha256').update(value).digest('hex');
export function passwordRecovery(router, config) {
  const limiter = rateLimit({
    windowMs: 3600000,
    limit: 5,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many recovery attempts. Please try again later.' },
  });
  const byEmail = rateLimit({
    windowMs: 3600000,
    limit: 3,
    keyGenerator: (req) =>
      digest(
        String(req.body?.email || '')
          .trim()
          .toLowerCase(),
      ),
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many recovery attempts. Please try again later.' },
  });
  router.post('/forgot-password', limiter, byEmail, async (req, res) => {
    const { email } = parse(forgotPasswordInput, req.body);
    if (!emailConfigured(config)) {
      console.error(JSON.stringify({ operation: 'password-reset-email', requestId: req.requestId,
        status: 'unavailable', reason: 'configuration' }));
      return res.status(503).json({ error: 'Password recovery email is temporarily unavailable. Please try again later.' });
    }
    const started = Date.now();
    try {
      const token = randomBytes(32).toString('hex');
      const tokenHash = digest(token);
      const user = await User.findOneAndUpdate(
        { email },
        { $set: { resetTokenHash: tokenHash, resetExpiresAt: new Date(Date.now() + 20 * 60000) } },
      );
      if (user) {
        const result = await emailService(config).send(
          email,
          resetEmail(appLink(config, `/reset-password?token=${token}`)),
          `reset/${tokenHash}`,
        );
        if (result.status !== 'accepted') {
          await User.updateOne(
            { _id: user._id, resetTokenHash: tokenHash },
            { $unset: { resetTokenHash: 1, resetExpiresAt: 1 } },
          );
          console.error(
            JSON.stringify({ operation: 'password-reset-email', requestId: req.requestId,
              status: result.status, reason: result.reason, httpStatus: result.httpStatus }),
          );
        }
      }
    } finally {
      // Provider calls are bounded at 5 seconds. Pad both account paths to limit timing disclosure.
      await delay(Math.max(0, 5500 - (Date.now() - started)));
    }
    res.json({
      data: {
        message:
          'If an account matches that email, we will attempt to send a reset link. Check your inbox and spam folder.',
      },
    });
  });
  router.post('/reset-password', limiter, async (req, res) => {
    const { token, password } = parse(resetPasswordInput, req.body);
    const passwordHash = await bcrypt.hash(password, 12);
    await mongoose.connection.transaction(async (session) => {
      const user = await User.findOneAndUpdate(
        { resetTokenHash: digest(token), resetExpiresAt: { $gt: new Date() } },
        {
          $set: { passwordHash },
          $unset: { resetTokenHash: 1, resetExpiresAt: 1 },
          $inc: { authVersion: 1 },
        },
        { session, returnDocument: 'after' },
      );
      if (!user) throw fail(400, 'This reset link is invalid or expired. Request a new link.');
      await Session.deleteMany({ userId: user._id }, { session });
    }, { writeConcern: { w: 'majority' } });
    res.clearCookie('planora_refresh', {
      httpOnly: true,
      secure: config.production,
      sameSite: 'strict',
      path: '/api/auth',
    });
    res.json({ data: { message: 'Password updated. Please sign in with your new password.' } });
  });
}
