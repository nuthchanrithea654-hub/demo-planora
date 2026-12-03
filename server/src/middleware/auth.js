import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
export const isMongoId = value => typeof value === 'string' && /^[0-9a-f]{24}$/i.test(value);
export function authentication(config) {
  return async (req, res, next) => {
    try {
      const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
      const data = jwt.verify(token, config.accessSecret, {
        algorithms: ['HS256'],
        issuer: 'planora',
        audience: 'planora-client',
      });
      if (!isMongoId(data.sub)) throw fail(401, 'Invalid subject.');
      const user = await User.findById(data.sub).select('authVersion');
      if (!user || (data.version || 0) !== (user.authVersion || 0))
        return res.status(401).json({ error: 'Session expired. Please sign in.' });
      req.userId = String(user._id);
      next();
    } catch {
      res.status(401).json({ error: 'Please sign in to continue.' });
    }
  };
}
export function idParam(req, res, next) {
  if (!isMongoId(req.params.id)) return res.status(400).json({ error: 'Invalid identifier.' });
  req.resourceId = req.params.id;
  next();
}
export const fail = (status, message) => Object.assign(new Error(message), { status });
