import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const ref = { type: Schema.Types.ObjectId, required: true, index: true };
const options = {
  timestamps: true,
  toJSON: {
    transform: (_doc, obj) => {
      obj.id = String(obj._id);
      delete obj._id;
      delete obj.__v;
      return obj;
    },
  },
};
export const User = model(
  'User',
  new Schema(
    {
      name: String,
      email: { type: String, unique: true, required: true },
      passwordHash: { type: String, select: false },
    },
    options,
  ),
);
export const Session = model(
  'Session',
  new Schema(
    {
      userId: ref,
      tokenHash: { type: String, unique: true },
      expiresAt: { type: Date, index: { expires: 0 } },
    },
    options,
  ),
);
export const Event = model(
  'Event',
  new Schema(
    {
      organizerId: ref,
      slug: { type: String, unique: true },
      title: String,
      description: String,
      category: String,
      date: String,
      time: String,
      timezone: String,
      location: String,
      capacity: Number,
      attending: { type: Number, default: 0 },
      host: String,
      templateId: String,
      accentColor: String,
      coverStyle: String,
      coverImage: String,
      published: Boolean,
      rsvpDeadline: String,
      rsvpSettings: { guestCount: Boolean, dietary: Boolean, message: Boolean },
    },
    options,
  ),
);
const rsvpSchema = new Schema(
  {
    eventId: ref,
    name: String,
    email: String,
    status: { type: String, enum: ['going', 'maybe', 'declined'] },
    guestCount: Number,
    dietary: String,
    message: String,
  },
  options,
);
rsvpSchema.index({ eventId: 1, email: 1 }, { unique: true });
export const RSVP = model('RSVP', rsvpSchema);
export const Task = model(
  'Task',
  new Schema({ eventId: ref, title: String, done: { type: Boolean, default: false } }, options),
);
export const Notification = model(
  'Notification',
  new Schema(
    { organizerId: ref, eventId: ref, message: String, read: { type: Boolean, default: false } },
    options,
  ),
);
export const Contact = model(
  'Contact',
  new Schema({ name: String, email: String, subject: String, message: String }, options),
);
