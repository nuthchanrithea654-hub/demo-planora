import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
export function authentication(config) {
  return (req, res, next) => {
    try {
      const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
      const data = jwt.verify(token, config.accessSecret, {
        algorithms: ['HS256'],
        issuer: 'planora',
        audience: 'planora-client',
      });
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
