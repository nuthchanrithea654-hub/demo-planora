import { fail } from '../middleware/auth.js';
import { z } from 'zod';
import { sendGmail } from './gmail.js';
import nodemailer from 'nodemailer';
import { createHash } from 'node:crypto';
export const EMAIL_SEND_TIMEOUT_MS = 5000;
export const emailAddress = (value) => {
  const match = String(value || '').trim().match(/^(?:[^<>]+<([^<>]+)>|([^<>]+))$/);
  return (match?.[1] || match?.[2] || '').trim().toLowerCase();
};
export function validEmailFrom(value) {
  if (typeof value !== 'string' || /[\r\n]/.test(value)) return false;
  const address = value.trim().match(/^(?:[^<>]+<([^<>]+)>|([^<>]+))$/);
  return Boolean(address && z.email().safeParse((address[1] || address[2]).trim()).success);
}
export const emailConfigured = (config) => {
  if (!validEmailFrom(config.emailFrom) || !config.publicAppUrl) return false;
  if (config.emailProvider === 'gmail-api')
    return Boolean(config.googleClientId && config.googleClientSecret && config.googleRefreshToken);
  if (config.emailProvider === 'smtp')
    return Boolean(config.smtpHost === 'smtp.gmail.com' && config.smtpPort === 465 &&
      config.smtpSecure === true && config.smtpUser && /^[a-z]{16}$/.test(config.smtpAppPassword || '') &&
      emailAddress(config.emailFrom) === config.smtpUser.toLowerCase());
  return (!config.emailProvider || config.emailProvider === 'resend') && Boolean(config.emailKey?.trim());
};
export function smtpOptions(config) {
  return {
    host: config.smtpHost, port: config.smtpPort, secure: true,
    auth: { user: config.smtpUser, pass: config.smtpAppPassword },
    tls: { minVersion: 'TLSv1.2', rejectUnauthorized: true, servername: config.smtpHost },
    connectionTimeout: 2000, greetingTimeout: 2000, socketTimeout: 4000, dnsTimeout: 2000,
    pool: false, logger: false, debug: false,
    disableFileAccess: true, disableUrlAccess: true,
  };
}
export function smtpFailure(error) {
  return error.code === 'EAUTH' ? 'smtp_authentication'
    : error.code === 'ETIMEDOUT' ? 'timeout'
      : ['ECONNECTION', 'ESOCKET', 'EDNS'].includes(error.code) ? 'smtp_connection'
        : error.code === 'EENVELOPE' || error.code === 'EMESSAGE' ? 'smtp_delivery_rejected'
          : 'smtp_error';
}
export function emailService(config, transport = fetch, createSmtp = nodemailer.createTransport) {
  return {
    async send(to, template, key) {
      if (!emailConfigured(config)) return { status: 'unavailable', reason: 'configuration' };
      if (config.emailProvider === 'gmail-api')
        return sendGmail(config, to, template, key, EMAIL_SEND_TIMEOUT_MS, transport);
      if (config.emailProvider === 'smtp') {
        const controller = new AbortController();
        let timer, smtp;
        try {
          smtp = createSmtp(smtpOptions(config));
          // Hash the key so a Message-ID cannot expose the stored reset-token hash.
          const messageId = `<${createHash('sha256').update(key).digest('hex')}@planora.invalid>`;
          const info = await Promise.race([
            smtp.sendMail({ ...template, from: config.emailFrom, to, signal: controller.signal,
              envelope: { from: config.smtpUser, to: [to] }, messageId }),
            new Promise((_, reject) => {
              timer = setTimeout(() => {
                reject(Object.assign(new Error('SMTP deadline exceeded'), { code: 'ETIMEDOUT' }));
                controller.abort();
              }, EMAIL_SEND_TIMEOUT_MS);
            }),
          ]);
          if (!info.accepted?.some((address) => address.toLowerCase() === to.toLowerCase()) ||
            info.rejected?.length || !info.messageId)
            return { status: 'failed', reason: 'smtp_delivery_rejected' };
          return { status: 'accepted', providerId: info.messageId };
        } catch (error) {
          return { status: 'failed', reason: smtpFailure(error) };
        } finally {
          clearTimeout(timer);
          controller.abort();
          smtp?.close();
        }
      }
      try {
        const result = await transport('https://api.resend.com/emails', {
          method: 'POST',
          signal: AbortSignal.timeout(5000),
          headers: {
            Authorization: `Bearer ${config.emailKey}`,
            'Content-Type': 'application/json',
            'Idempotency-Key': key,
          },
          body: JSON.stringify({ from: config.emailFrom, to: [to], ...template }),
        });
        // Never retain provider messages: they may contain recipient addresses or other secrets.
        const data = await result.json().catch(() => null);
        if (!result.ok) {
          const reason = result.status === 401 ? 'credentials_rejected'
            : result.status === 403 ? 'sender_or_permission_rejected'
              : result.status === 422 || result.status === 400 ? 'request_rejected'
                : result.status === 429 ? 'provider_rate_limited' : 'provider_error';
          return { status: 'failed', reason, httpStatus: result.status };
        }
        if (typeof data?.id !== 'string' || !data.id)
          return { status: 'failed', reason: 'invalid_provider_response' };
        return { status: 'accepted', providerId: data.id };
      } catch (error) {
        return { status: 'failed', reason: ['TimeoutError', 'AbortError'].includes(error.name)
          ? 'timeout' : 'network_error' };
      }
    },
  };
}
export function appLink(config, path) {
  if (!config.publicAppUrl) throw fail(503, 'Email is not configured.');
  return new URL(path, config.publicAppUrl).href;
}
