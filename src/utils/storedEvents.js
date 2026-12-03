import { z } from 'zod';
import { eventInput, rsvpInput } from '../../shared/eventSchemas.js';

const localId = z.string().regex(/^[a-z\d_-]+$/i);
const recordIds = { id: localId, eventId: localId };
const safeImage = z.union([z.literal(''), z.url({ protocol: /^https$/ })]);
const event = eventInput.extend({ id: localId, slug: localId, coverImage: safeImage.optional() });
export const demoState = z.object({
  events: z.array(event),
  rsvps: z.array(rsvpInput.extend({ ...recordIds, createdAt: z.iso.datetime() })),
  tasks: z.array(z.object({ ...recordIds, title: z.string(), done: z.boolean() })),
});

// Drafts may be incomplete. Restore editable fields only, not record IDs, preview URLs
// or publication state. Ignore an invalid field without discarding the rest of the draft.
const fields = {
  ...eventInput.omit({ published: true }).shape,
  title: z.string(), host: z.string(), location: z.string(), description: z.string(),
  capacity: z.union([z.number().finite(), z.string().regex(/^\d*$/)]),
  coverImage: safeImage,
};
export function restoreDraft(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const draft = {};
  for (const [key, schema] of Object.entries(fields)) {
    if (!Object.hasOwn(raw, key)) continue;
    const result = schema.safeParse(raw[key]);
    if (result.success) draft[key] = result.data;
  }
  return draft;
}
