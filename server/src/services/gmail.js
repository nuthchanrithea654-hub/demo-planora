import { auth, gmail } from '@googleapis/gmail';
import nodemailer from 'nodemailer';
import { createHash } from 'node:crypto';

const mime = nodemailer.createTransport({
  streamTransport: true, buffer: true, newline: 'windows',
  disableFileAccess: true, disableUrlAccess: true,
});

async function sendRaw(config, raw, signal, fetchImplementation) {
  const oauth = new auth.OAuth2({
    clientId: config.googleClientId, clientSecret: config.googleClientSecret,
    transporterOptions: { signal, retry: false, fetchImplementation },
  });
  oauth.setCredentials({ refresh_token: config.googleRefreshToken });
  const { token } = await oauth.getAccessToken();
  signal.throwIfAborted();
  if (!token) throw new Error('No access token');
  // Use the prepared bearer token; never replay an ambiguous send after an auth error.
  return gmail('v1').users.messages.send({ userId: 'me', requestBody: { raw } }, {
    signal, retry: false, fetchImplementation, headers: { Authorization: 'Bearer ' + token },
  });
}

export async function sendGmail(config, to, template, key, timeout, fetchImplementation) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const { message } = await mime.sendMail({
      ...template, from: config.emailFrom, to,
      messageId: '<' + createHash('sha256').update(key).digest('hex') + '@planora.invalid>',
    });
    controller.signal.throwIfAborted();
    const response = await Promise.race([
      sendRaw(config, message.toString('base64url'), controller.signal, fetchImplementation),
      new Promise((_, reject) => controller.signal.addEventListener('abort',
        () => reject(controller.signal.reason), { once: true })),
    ]);
    const id = response.data?.id;
    if (response.status !== 200 || typeof id !== 'string' || !id.trim())
      return { status: 'failed', reason: 'invalid_provider_response' };
    return { status: 'accepted', providerId: id };
  } catch (error) {
    const status = error.response?.status;
    const reason = controller.signal.aborted ? 'timeout'
      : status === 401 || ['invalid_grant', 'invalid_client'].includes(error.response?.data?.error)
        ? 'credentials_rejected' : status === 403 ? 'sender_or_permission_rejected'
          : status === 429 ? 'provider_rate_limited' : 'provider_error';
    return { status: 'failed', reason };
  } finally {
    clearTimeout(timer);
  }
}
