import 'dotenv/config';
import mongoose from 'mongoose';
import { configuration } from './config/env.js';
import { createApp } from './app.js';
import {
  User,
  Session,
  Event,
  RSVP,
  Task,
  Notification,
  Contact,
  CoverUpload,
} from './models/index.js';
try {
  const config = configuration();
  await mongoose.connect(config.mongo, { serverSelectionTimeoutMS: 10000 });
  await Promise.all(
    [User, Session, Event, RSVP, Task, Notification, Contact, CoverUpload].map((model) =>
      model.init(),
    ),
  );
  const server = createApp(config).listen(config.port, () =>
    console.info(`Planora API listening on port ${config.port}`),
  );
  for (const signal of ['SIGTERM', 'SIGINT'])
    process.on(signal, () =>
      server.close(async () => {
        await mongoose.disconnect();
        process.exit(0);
      }),
    );
} catch (error) {
  console.error(`Startup failed: ${error.message}`);
  process.exit(1);
}
