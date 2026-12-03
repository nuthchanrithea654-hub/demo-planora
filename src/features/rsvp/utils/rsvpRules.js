import { attendingGuests, seatsFor } from '../../../utils/rsvps.js';

const EMAIL = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

export const findExistingResponse = (rsvps, eventId, email) =>
  rsvps.find((r) => r.eventId === eventId && r.email.toLowerCase() === email.trim().toLowerCase());

// Seats still open for this guest; a guest's own earlier "going" reply does not count against them.
export const remainingSeats = (event, rsvps, existingResponse) =>
  Number(event.capacity) - attendingGuests(rsvps, event.id) + (existingResponse ? seatsFor(existingResponse) : 0);

export const partySize = (values, event) =>
  values.status === 'going' ? Number(event.rsvpSettings.guestCount ? values.guestCount : 1) : 0;

// Returns the message to show, or '' when the reply may be submitted.
// The API re-validates everything; local checks keep demo mode honest and give fast feedback.
export function rsvpProblem({ values, event, existingResponse, remaining, connected, now = new Date() }) {
  if (!connected && existingResponse) return 'A response already exists. Contact the organizer to change it.';
  const email = values.email.trim();
  if (!values.name.trim() || email.length > 254 || !EMAIL.test(email))
    return 'Please add your name and a valid email address.';
  if (event.rsvpDeadline && new Date(event.rsvpDeadline) < now) return 'The RSVP deadline has passed.';
  const total = partySize(values, event);
  const going = values.status === 'going';
  if (!Number.isInteger(total) || total < 0 || (going && (total < 1 || (!connected && total > remaining))))
    return 'Sorry, this RSVP would exceed the available event capacity.';
  return '';
}
