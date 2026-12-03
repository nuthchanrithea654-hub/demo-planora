import { z } from 'zod';
export { eventInput, rsvpInput } from '../../../shared/eventSchemas.js';
const text = (max) => z.string().trim().min(1).max(max);
export const credentials = z.object({
  email: z
    .email()
    .max(254)
    .transform((v) => v.toLowerCase()),
  password: z
    .string()
    .min(12)
    .max(72)
    .refine((v) => Buffer.byteLength(v, 'utf8') <= 72, 'Password must be at most 72 UTF-8 bytes'),
});
export const registration = credentials.extend({ name: text(80) });
export const forgotPasswordInput = credentials.pick({ email: true });
export const resetPasswordInput = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/),
  password: credentials.shape.password,
});
export const contactInput = z.object({
  name: text(80),
  email: z.email().max(254),
  subject: text(120),
  message: text(4000),
  website: z.string().max(0).optional(),
});
export const taskInput = z.object({ title: text(120), done: z.boolean().optional() });
export function parse(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success)
    throw Object.assign(
      new Error(result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')),
      { status: 400 },
    );
  return result.data;
}
