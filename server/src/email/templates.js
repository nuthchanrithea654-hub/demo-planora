export const escapeHtml = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  );
const frame = (title, paragraphs, url, action) => ({
  subject: title,
  text: `Planora\n\n${title}\n\n${paragraphs.join('\n\n')}\n\n${action}: ${url}`,
  html: `<!doctype html><html><body style="margin:0;background:#f9f8f5;font-family:Arial,sans-serif;color:#302843"><div style="max-width:560px;margin:24px auto;padding:28px"><p style="font-weight:bold">planora.</p><h1 style="font-size:26px">${escapeHtml(title)}</h1>${paragraphs.map((p) => `<p style="line-height:1.7">${escapeHtml(p)}</p>`).join('')}<p><a style="display:inline-block;background:#302843;color:#fff;padding:14px 20px;border-radius:7px" href="${escapeHtml(url)}">${escapeHtml(action)}</a></p></div></body></html>`,
});
export function resetEmail(url) {
  return frame(
    'Reset your Planora password',
    [
      'We received a password reset request. This link expires in 20 minutes and works once.',
      'If you did not request this, you can ignore this email.',
    ],
    url,
    'Reset password',
  );
}
export function rsvpEmail(event, response, url, invitationUrl) {
  // Event date/time are a local wall clock, not UTC. Keep the explicit IANA zone.
  const date = new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(`${event.date}T12:00:00Z`),
  );
  const status = {
    going: "You're on the guest list",
    maybe: 'Your Maybe response is recorded',
    declined: 'Your Not Going response is recorded',
  }[response.status];
  const details = [
    `Hi ${response.name},`,
    `${status} for ${event.title}.`,
    `${date} at ${event.time} (${event.timezone || 'Asia/Phnom_Penh'}).`,
    `Location: ${event.location}`,
  ];
  if (response.status === 'going') details.push(`Guests: ${response.guestCount}`);
  const mail = frame(`RSVP confirmation: ${event.title}`, details, url, 'View your RSVP');
  mail.text += `\n\nView event invitation: ${invitationUrl}`;
  mail.html = mail.html.replace('</div>', () =>
    `<p><a href="${escapeHtml(invitationUrl)}">View event invitation</a></p></div>`);
  return mail;
}
