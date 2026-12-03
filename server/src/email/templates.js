export const escapeHtml = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  );

function message({ subject, heading, paragraphs, details = [], action, url, footer }) {
  const rows = details.map(([label, value]) => `
    <tr><th scope="row" align="left" valign="top" style="padding:6px 12px 6px 0;font-weight:normal;color:#625769">${escapeHtml(label)}</th>
    <td valign="top" style="padding:6px 0;overflow-wrap:anywhere">${escapeHtml(value)}</td></tr>`).join('');
  const text = ['Planora', heading, ...paragraphs, details.map(([k, v]) => k + ': ' + v).join('\n'),
    action + ': ' + url, footer].filter(Boolean).join('\n\n');
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;background:#f8f4ee;color:#302843;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#f8f4ee"><tr><td align="center" style="padding:24px 12px">
<!--[if mso]><table role="presentation" width="560"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#ffffff" style="max-width:560px;border:1px solid #eadedc;border-top:4px solid #c99699;border-radius:16px">
<tr><td align="left" style="padding:26px 24px;font-size:16px;line-height:1.5;color:#302843;word-wrap:break-word">
<p style="margin:0 0 24px;font: bold 26px Georgia,serif;color:#302843">Planora<span style="color:#aa7179">.</span></p>
<h1 style="margin:0 0 16px;font:normal 30px/1.2 Georgia,serif">${escapeHtml(heading)}</h1>
${paragraphs.map(p => `<p style="margin:0 0 14px">${escapeHtml(p)}</p>`).join('')}
${rows ? `<table aria-label="Event details" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #eadedc;font-size:15px;line-height:1.5">${rows}</table>` : ''}
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="padding:18px 0 24px">
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td bgcolor="#302843" style="border-radius:8px;mso-padding-alt:12px 22px">
<a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 22px;color:#ffffff;text-decoration:none;font-weight:bold">${escapeHtml(action)}</a>
</td></tr></table></td></tr></table>
<p style="margin:0;padding-top:14px;border-top:1px solid #eadedc;font-size:13px;color:#625769">${escapeHtml(footer)}</p>
</td></tr></table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>`;
  return { subject, text, html };
}

export function resetEmail(url) {
  const heading = 'Reset your Planora password';
  return message({ subject: heading, heading, url, action: 'Reset password',
    paragraphs: ['We received a request to reset your Planora password.',
      'This link expires in 20 minutes and can be used only once.'],
    footer: 'If you didn’t request a password reset, you can ignore this email.' });
}

const responses = {
  going: ['Going', "You're on the guest list! We look forward to celebrating with you."],
  maybe: ['Maybe', 'Thanks for letting us know. We hope you can join us!'],
  declined: ['Not going', "Thank you for responding. We'll miss you!"],
};

export function rsvpEmail(event, response, url) {
  // These fields already represent local wall time. Do not convert to the server's timezone.
  const date = new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeZone: 'UTC' })
    .format(new Date(event.date + 'T12:00:00Z'));
  const [hour, minute] = event.time.split(':');
  const clock = `${Number(hour) % 12 || 12}:${minute} ${Number(hour) < 12 ? 'AM' : 'PM'}`;
  const [attendance, confirmation] = responses[response.status];
  const details = [['Event', event.title], ['Date', date],
    ['Time', event.timezone ? `${clock} (${event.timezone})` : clock],
    ['Location', event.location], ['Response', attendance]];
  if (response.status === 'going') details.push(['Guests', response.guestCount]);
  return message({ subject: 'Your RSVP confirmation — ' + event.title.replace(/[\r\n]+/g, ' '),
    heading: 'Your RSVP is confirmed', paragraphs: ['Hi ' + response.name + ',', confirmation],
    details, url, action: 'View your RSVP', footer: 'Sent by Planora on behalf of your event organizer.' });
}
