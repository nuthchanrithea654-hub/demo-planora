// Seats a response occupies: only "going" replies count, and a missing count means one guest.
export const seatsFor = (response) =>
  response.status === 'going' ? Number(response.guestCount || 1) : 0;

export const attendingGuests = (rsvps, eventId) =>
  rsvps
    .filter((response) => eventId === undefined || response.eventId === eventId)
    .reduce((sum, response) => sum + seatsFor(response), 0);
