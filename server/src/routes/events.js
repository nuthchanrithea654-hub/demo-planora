import { emailService, emailConfigured, appLink } from '../services/email.js';
import { rsvpEmail } from '../email/templates.js';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import mongoose from 'mongoose';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
const confirmationHash = (token) => createHash('sha256').update(token).digest('hex');
import { Event, RSVP, Task, Notification, CoverUpload } from '../models/index.js';
import { eventInput, rsvpInput, taskInput, parse } from '../validators/index.js';
import { authentication, idParam, fail } from '../middleware/auth.js';
const owned = async (req, id = req.params.id) => {
  const event = await Event.findOne({ _id: id, organizerId: req.userId });
  if (!event) throw fail(404, 'Event not found.');
  return event;
};
async function coverData(req, data) {
  if (!data.coverImageId) return { ...data, coverImageId: null };
  const upload = await CoverUpload.findOneAndUpdate(
    {
      _id: data.coverImageId,
      organizerId: req.userId,
      deleting: { $ne: true },
      url: data.coverImage,
    },
    { $set: { lastUsedAt: new Date() } },
    { new: true },
  );
  if (!upload || !upload.url || upload.url !== data.coverImage)
    throw fail(400, 'Choose an uploaded image owned by your account.');
  return data;
}
export function eventRoutes(config) {
  const router = Router();
  router.use(authentication(config));
  router.param('id', (req, res, next) => idParam(req, res, next));
  router.get('/', async (req, res) =>
    res.json({
      data: await Event.find({ organizerId: req.userId }).sort({ createdAt: -1 }).limit(500),
    }),
  );
  router.post('/', async (req, res) => {
    const data = await coverData(req, parse(eventInput, req.body));
    res
      .status(201)
      .json({ data: await Event.create({ ...data, organizerId: req.userId, slug: randomUUID() }) });
  });
  router.get('/:id', async (req, res) => res.json({ data: await owned(req) }));
  router.patch('/:id', async (req, res) => {
    const data = await coverData(req, parse(eventInput, req.body));
    const event = await Event.findOneAndUpdate(
      { _id: req.params.id, organizerId: req.userId, attending: { $lte: data.capacity } },
      { $set: data },
      { new: true },
    );
    if (!event) throw fail(409, 'Event not found or capacity is below confirmed attendance.');
    res.json({ data: event });
  });
  router.delete('/:id', async (req, res) => {
    await mongoose.connection.transaction(async (session) => {
      const event = await Event.findOneAndDelete(
        { _id: req.params.id, organizerId: req.userId },
        { session },
      );
      if (!event) throw fail(404, 'Event not found.');
      await RSVP.deleteMany({ eventId: event._id }, { session });
      await Task.deleteMany({ eventId: event._id }, { session });
      await Notification.deleteMany({ eventId: event._id }, { session });
    });
    res.status(204).end();
  });
  router.get('/:id/rsvps', async (req, res) => {
    await owned(req);
    res.json({
      data: await RSVP.find({ eventId: req.params.id }).sort({ createdAt: -1 }).limit(5000),
    });
  });
  router.get('/:id/tasks', async (req, res) => {
    await owned(req);
    res.json({ data: await Task.find({ eventId: req.params.id }).limit(1000) });
  });
  router.post('/:id/tasks', async (req, res) => {
    await owned(req);
    res
      .status(201)
      .json({ data: await Task.create({ ...parse(taskInput, req.body), eventId: req.params.id }) });
  });
  return router;
}
export function taskRoutes(config) {
  const router = Router();
  router.use(authentication(config));
  router.param('id', (req, res, next) => idParam(req, res, next));
  router.use('/:id', async (req, res, next) => {
    req.task = await Task.findById(req.params.id);
    if (!req.task) throw fail(404, 'Task not found.');
    await owned(req, req.task.eventId);
    next();
  });
  router.patch('/:id', async (req, res) => {
    Object.assign(req.task, parse(taskInput, req.body));
    await req.task.save();
    res.json({ data: req.task });
  });
  router.delete('/:id', async (req, res) => {
    await req.task.deleteOne();
    res.status(204).end();
  });
  return router;
}
export function publicRoutes(config = {}) {
  const router = Router();
  router.use('/rsvp/confirmation', (_req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    next();
  });
  router.use(
    rateLimit({
      windowMs: 60000,
      limit: 60,
      legacyHeaders: false,
      standardHeaders: 'draft-8',
      message: { error: 'Too many requests. Please try again shortly.' },
    }),
  );
  const projection = '-organizerId -attending -coverImageId';
  router.post('/rsvp/confirmation', async (req, res) => {
    const token = req.body?.token;
    const unavailable = () => fail(404, 'This confirmation link is invalid or has expired.');
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) throw unavailable();
    const response = await RSVP.findOne({
      confirmationHash: confirmationHash(token),
      confirmationExpiresAt: { $gt: new Date() },
    }).select('eventId name status guestCount').lean();
    if (!response) throw unavailable();
    const event = await Event.findOne({ _id: response.eventId, published: true })
      .select('title slug date time timezone location -_id').lean();
    if (!event) throw unavailable();
    const { name, status, guestCount } = response;
    res.json({ data: { name, status, guestCount, event } });
  });
  router.get('/events/:slug', async (req, res) => {
    const event = await Event.findOne({ slug: req.params.slug, published: true }).select(
      projection,
    );
    if (!event) throw fail(404, 'Invitation not found.');
    res.json({ data: event });
  });
  router.post(
    '/events/:slug/rsvps',
    rateLimit({
      windowMs: 3600000,
      limit: 10,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { error: 'RSVP limit reached. Please try again later.' },
    }),
    async (req, res) => {
      const input = parse(rsvpInput, req.body);
      const token = randomBytes(32).toString('hex');
      let response;
      let confirmedEvent;
      await mongoose.connection.transaction(async (session) => {
        const event = await Event.findOne({ slug: req.params.slug, published: true }).session(
          session,
        );
        if (!event) throw fail(404, 'Invitation not found.');
        confirmedEvent = event;
        if (event.rsvpDeadline && new Date(event.rsvpDeadline) < new Date())
          throw fail(409, 'The RSVP deadline has passed.');
        // A duplicate cannot overwrite another guest's response using only their email address.
        const duplicate = await RSVP.findOne({ eventId: event._id, email: input.email }).session(
          session,
        );
        if (duplicate)
          throw fail(
            409,
            'A response for this email already exists. Please contact the organizer to change it.',
          );
        const count =
          input.status === 'going' ? (event.rsvpSettings.guestCount ? input.guestCount : 1) : 0;
        if (input.status === 'going' && count < 1)
          throw fail(400, 'At least one guest is required.');
        const updated = await Event.updateOne(
          { _id: event._id, published: true, attending: { $lte: event.capacity - count } },
          { $inc: { attending: count } },
          { session },
        );
        if (!updated.matchedCount) throw fail(409, 'There are not enough spaces remaining.');
        [response] = await RSVP.create(
          [
            {
              ...input,
              confirmationHash: confirmationHash(token),
              confirmationExpiresAt: new Date(Date.now() + 90 * 86400000),
              emailStatus: emailConfigured(config) ? 'pending' : 'unavailable',
              eventId: event._id,
              guestCount: count,
              dietary: event.rsvpSettings.dietary ? input.dietary : '',
              message: event.rsvpSettings.message ? input.message : '',
            },
          ],
          { session },
        );
        await Notification.create(
          [
            {
              organizerId: event.organizerId,
              eventId: event._id,
              message: `${input.name} responded ${input.status} for ${event.title}${count ? ` (${count} guests)` : ''}.`,
            },
          ],
          { session },
        );
      });
      let email = { status: 'unavailable' };
      if (emailConfigured(config)) {
        email = { status: 'failed' };
        try {
          email = await emailService(config).send(
            input.email,
            rsvpEmail(
              confirmedEvent,
              response,
              appLink(config, '/rsvp/confirmation#' + token),
              appLink(config, '/invite/' + encodeURIComponent(confirmedEvent.slug)),
            ),
            'rsvp/' + response.id,
          );
          if (email.status !== 'accepted')
            console.error(JSON.stringify({ operation: 'rsvp-email', requestId: req.requestId,
              status: email.status, reason: email.reason }));
          await RSVP.updateOne(
            { _id: response._id },
            { $set: { emailStatus: email.status, emailProviderId: email.providerId || '' } },
          );
        } catch {
          // Persistence/notification transaction is already committed. Keep pending if status storage failed.
          console.error(
            JSON.stringify({
              operation: 'rsvp-email',
              responseId: response.id,
              status: email.status,
            }),
          );
        }
      }
      res
        .status(201)
        .json({ data: { id: response.id, status: response.status, emailStatus: email.status } });
    },
  );
  return router;
}
export function notificationRoutes(config) {
  const router = Router();
  router.use(authentication(config));
  router.param('id', (req, res, next) => idParam(req, res, next));
  router.get('/', async (req, res) =>
    res.json({
      data: await Notification.find({ organizerId: req.userId }).sort({ createdAt: -1 }).limit(100),
    }),
  );
  router.patch('/:id/read', async (req, res) => {
    if (typeof req.body.read !== 'boolean') throw fail(400, 'read must be a boolean.');
    const item = await Notification.findOneAndUpdate(
      { _id: req.params.id, organizerId: req.userId },
      { $set: { read: req.body.read } },
      { new: true },
    );
    if (!item) throw fail(404, 'Notification not found.');
    res.json({ data: item });
  });
  return router;
}
