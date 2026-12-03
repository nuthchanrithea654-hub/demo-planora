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
      authVersion: { type: Number, default: 0 },
      resetTokenHash: { type: String, select: false, index: true },
      resetExpiresAt: { type: Date, select: false },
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
      authVersion: { type: Number, default: 0 },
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
      coverImageId: { type: Schema.Types.ObjectId, ref: 'CoverUpload' },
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
    confirmationHash: { type: String, select: false, unique: true, sparse: true },
    confirmationExpiresAt: { type: Date, select: false },
    emailStatus: {
      type: String,
      enum: ['pending', 'accepted', 'failed', 'unavailable'],
      default: 'unavailable',
    },
    emailProviderId: String,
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

// Retain pending/orphan records until storage cleanup succeeds; never TTL-delete identifiers.
export const CoverUpload = model(
  'CoverUpload',
  new Schema(
    {
      organizerId: ref,
      publicId: { type: String, unique: true },
      url: String,
      lastUsedAt: { type: Date, default: Date.now },
      deleting: { type: Boolean, default: false },
    },
    options,
  ),
);
