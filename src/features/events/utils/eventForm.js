import { findTemplate } from '../../../data/templates.js';
import { restoreDraft } from '../../../utils/storedEvents.js';

const DRAFT_KEY = 'planora:draft';
const REQUIRED_FIELDS = ['title', 'date', 'time', 'location', 'host'];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const blankEvent = {
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  rsvpDeadline: '',
  title: '',
  description: '',
  category: 'Social',
  date: '',
  time: '18:00',
  location: '',
  capacity: 50,
  host: 'Your name',
  templateId: 'petal',
  accentColor: '#a56c6e',
  coverStyle: 'default',
  coverImage: '',
  coverImageId: '',
  published: false,
  rsvpSettings: { guestCount: true, dietary: false, message: true },
};

// Drafts are untrusted browser storage: restoreDraft keeps editable, validated fields only.
export function readDraft() {
  try {
    return restoreDraft(JSON.parse(localStorage.getItem(DRAFT_KEY)));
  } catch {
    return {};
  }
}

export function saveDraft(form) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...form, coverPreview: undefined }));
  } catch {
    /* Drafts are a convenience; the editor works without storage. */
  }
}

export function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    /* Nothing to clear when storage is unavailable. */
  }
}

// Editing starts from the saved event. A new event starts from the chosen template; a draft is
// restored only when no template was requested in the URL.
export function initialEventForm(existing, templateParam) {
  if (existing) return { ...blankEvent, ...existing };
  const template = findTemplate(templateParam || 'petal');
  return {
    ...blankEvent,
    templateId: template.id,
    category: template.category,
    accentColor: template.accent,
    ...(templateParam === null ? readDraft() : {}),
  };
}

export function isValidTimeZone(timeZone) {
  if (!timeZone) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function isHttpsUrl(value) {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

const isValidCapacity = (value) => {
  const capacity = Number(value);
  return Number.isInteger(capacity) && capacity >= 1 && capacity <= 100000;
};

// Field-level errors for the details step, keyed by form field.
export function validateEventDetails(form) {
  const errors = {};
  for (const key of REQUIRED_FIELDS)
    if (!String(form[key] || '').trim()) errors[key] = 'This field is required.';
  if (!TIME.test(form.time)) errors.time = 'Enter a valid time.';
  if (!DATE.test(form.date) || Number.isNaN(Date.parse(form.date))) errors.date = 'Enter a valid date.';
  if (!isValidTimeZone(form.timezone))
    errors.timezone = 'Enter a valid time zone, such as Asia/Phnom_Penh.';
  if (!isValidCapacity(form.capacity)) errors.capacity = 'Enter a capacity between 1 and 100,000.';
  return errors;
}

// Problems outside the details fields, with the tab that lets the organizer fix them.
export function findSaveProblem(form) {
  if (form.coverImage && !isHttpsUrl(form.coverImage))
    return { message: 'Use a valid HTTPS cover image URL.', tab: 'design' };
  if (form.rsvpDeadline && Number.isNaN(Date.parse(form.rsvpDeadline)))
    return { message: 'Enter a valid RSVP deadline.', tab: 'details' };
  return null;
}

export function toEventPayload(form, existing, publish) {
  return {
    ...form,
    coverPreview: undefined,
    title: form.title.trim(),
    location: form.location.trim(),
    capacity: Number(form.capacity),
    published: existing?.published || publish,
  };
}

export function saveMessage(existing, publish) {
  if (existing?.published) return 'Event updated.';
  return publish ? 'Your event is published.' : 'Draft saved.';
}
