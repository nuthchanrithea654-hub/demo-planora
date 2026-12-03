import { uploadRoutes } from './routes/uploads.js';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { randomUUID } from 'node:crypto';
import { isAllowedOrigin } from './middleware/origins.js';
import { authRoutes } from './routes/auth.js';
import { eventRoutes, taskRoutes, publicRoutes, notificationRoutes } from './routes/events.js';
import { parse, contactInput } from './validators/index.js';
import { Contact } from './models/index.js';
export function configureProxy(app, config) {
  app.set('trust proxy', config.trustedProxies?.length ? config.trustedProxies : false);
  app.use((req, _res, next) => {
    // Express resolves XFF right-to-left. Never use RFC Forwarded as a second identity.
    delete req.headers.forwarded;
    if (!app.get('trust proxy fn')(req.socket.remoteAddress, 0))
      delete req.headers['x-forwarded-for'];
    next();
  });
}
export function createApp(config) {
  const app = express();
  configureProxy(app, config);
  app.disable('x-powered-by');
  app.use(helmet());
  app.use((req, res, next) => {
    req.requestId = randomUUID();
    res.set('X-Request-Id', req.requestId);
    const start = Date.now();
    res.on('finish', () => {
      if (process.env.NODE_ENV !== 'test')
        console.info(
          JSON.stringify({
            requestId: req.requestId,
            method: req.method,
            status: res.statusCode,
            ms: Date.now() - start,
          }),
        );
    });
    next();
  });
  app.use(
    cors({
      origin: (origin, callback) => callback(null, isAllowedOrigin(config, origin)),
      credentials: true,
      exposedHeaders: ['Retry-After'],
    }),
  );
  app.use(express.json({ limit: '64kb' }));
  app.use(cookieParser());
  app.use(
    '/api',
    rateLimit({
      windowMs: 60000,
      limit: 300,
      legacyHeaders: false,
      standardHeaders: 'draft-8',
      message: { error: 'Too many requests.' },
    }),
  );
  app.get('/api/health', (req, res) => res.json({ data: { status: 'ok' } }));
  app.use('/api/auth', authRoutes(config));
  app.use('/api/events', eventRoutes(config));
  app.use('/api/tasks', taskRoutes(config));
  app.use('/api/public', publicRoutes(config));
  app.use('/api/uploads', uploadRoutes(config));
  app.use('/api/notifications', notificationRoutes(config));
  app.post(
    '/api/contact',
    rateLimit({
      windowMs: 3600000,
      limit: 5,
      legacyHeaders: false,
      standardHeaders: 'draft-8',
      message: { error: 'Message limit reached. Please try again later.' },
    }),
    async (req, res) => {
      const data = parse(contactInput, req.body);
      await Contact.create(data);
      res.status(201).json({
        data: { message: 'Your message has been saved. Thank you for getting in touch.' },
      });
    },
  );
  app.use((req, res) => res.status(404).json({ error: 'Endpoint not found.' }));
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    const status = error.status || (error.code === 11000 ? 409 : 500);
    if (status >= 500)
      console.error(JSON.stringify({ requestId: req.requestId, error: error.name }));
    res.status(status).json({
      error:
        error.type === 'entity.too.large' && req.originalUrl.split('?')[0] === '/api/uploads'
          ? 'Choose an image up to 5 MB.'
          : status >= 500
            ? 'Something went wrong. Please try again.'
            : error.code === 11000
              ? 'This response already exists.'
              : error.message,
    });
  });
  return app;
}
