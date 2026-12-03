import { z } from 'zod';
const text = (max) => z.string().trim().min(1).max(max);
export const eventInput = z.object({
  title: text(80),
  description: z.string().max(600).default(''),
  category: z.enum(['Wedding', 'Birthday', 'Professional', 'Social', 'Other']),
  date: z.iso.date(),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  timezone: z
    .string()
    .refine((v) => {
      try {
        new Intl.DateTimeFormat('en', { timeZone: v });
        return true;
      } catch {
        return false;
      }
    })
    .default('Asia/Phnom_Penh'),
  location: text(120),
  capacity: z.number().int().min(1).max(100000),
  host: text(80),
  templateId: z.enum(['petal', 'confetti', 'editorial', 'afterdark']),
  accentColor: z.string().regex(/^#[\da-f]{6}$/i),
  coverStyle: z.enum(['default', 'arches', 'soft', 'graphic']).default('default'),
  coverImage: z
    .union([
      z.literal(''),
      z.url().refine((v) => v.startsWith('https://'), 'Use an HTTPS cover URL'),
    ])
    .default(''),
  coverImageId: z
    .union([z.literal(''), z.string().regex(/^[a-f0-9]{24}$/i)])
    .nullable()
    .optional(),
  published: z.boolean(),
  rsvpDeadline: z.union([z.literal(''), z.iso.datetime()]).default(''),
  rsvpSettings: z.object({ guestCount: z.boolean(), dietary: z.boolean(), message: z.boolean() }),
});
export const rsvpInput = z.object({
  name: text(120),
  email: z
    .email()
    .max(254)
    .transform((v) => v.toLowerCase()),
  status: z.enum(['going', 'maybe', 'declined']),
  guestCount: z.number().int().min(0).max(100),
  dietary: z.string().max(200).default(''),
  message: z.string().max(500).default(''),
});
