import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import mongoose from 'mongoose';
export function authentication(config) {
  return async (req, res, next) => {
    try {
      const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
      const data = jwt.verify(token, config.accessSecret, {
        algorithms: ['HS256'],
        issuer: 'planora',
        audience: 'planora-client',
      });
      const user = await User.findById(data.sub).select('authVersion');
      if (!user || (data.version || 0) !== (user.authVersion || 0))
        return res.status(401).json({ error: 'Session expired. Please sign in.' });
      req.userId = data.sub;
      next();
    } catch {
      res.status(401).json({ error: 'Please sign in to continue.' });
    }
  };
}
export function idParam(req, res, next) {
  for (const key of ['id'])
    if (req.params[key] && !mongoose.isObjectIdOrHexString(req.params[key]))
      return res.status(400).json({ error: 'Invalid identifier.' });
  next();
}
export const fail = (status, message) => Object.assign(new Error(message), { status });
