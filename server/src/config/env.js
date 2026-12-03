import { validEmailFrom, emailAddress } from '../services/email.js';
import { isIP } from 'node:net';
export function configuration(source = process.env) {
  for (const key of ['MONGODB_URI', 'CLIENT_URL', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'])
    if (!source[key]) throw new Error(`Missing required environment variable: ${key}`);
  for (const key of ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'])
    if (source[key].length < 32) throw new Error(`${key} must contain at least 32 characters`);
  if (source.JWT_ACCESS_SECRET === source.JWT_REFRESH_SECRET)
    throw new Error('Use distinct JWT secrets');
  const production = source.NODE_ENV === 'production';
  const exactOrigin = (value) => {
    const url = new URL(value);
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.origin !== value ||
      url.username ||
      url.password
    ) {
      throw new Error(
        'Client origins must be exact http(s) origins without a trailing slash or path',
      );
    }
    return url.origin;
  };
  const origin = exactOrigin(source.CLIENT_URL);
  const extra = (source.DEV_CLIENT_ORIGINS || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  if (production && extra.length) throw new Error('DEV_CLIENT_ORIGINS must be empty in production');
  const origins = [...new Set([origin, ...extra.map(exactOrigin)])];
  const emailKey = (source.EMAIL_PROVIDER_API_KEY || '').trim();
  const emailFrom = (source.EMAIL_FROM || '').trim();
  const emailProvider = (source.EMAIL_PROVIDER || 'resend').trim().toLowerCase();
  if (!['smtp', 'resend', 'gmail-api'].includes(emailProvider))
    throw new Error('EMAIL_PROVIDER must be gmail-api, smtp or resend');
  if (emailProvider === 'gmail-api') {
    for (const key of ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REFRESH_TOKEN', 'EMAIL_FROM'])
      if (!source[key]?.trim()) throw new Error(`Missing required environment variable: ${key}`);
  }
  const trustedProxies = (source.TRUSTED_PROXY_CIDRS || '').split(',').map(s => s.trim()).filter(Boolean);
  for (const entry of trustedProxies) {
    const [address, prefix, ...extra] = entry.split('/');
    const version = isIP(address);
    if (!version || extra.length || (prefix !== undefined &&
        (!/^[1-9]\d*$/.test(prefix) || Number(prefix) > (version === 4 ? 32 : 128))))
      throw new Error('TRUSTED_PROXY_CIDRS must contain specific proxy IPs or nonzero CIDRs');
  }
  if (emailProvider === 'resend' && Boolean(emailKey) !== Boolean(emailFrom))
    throw new Error('Set both EMAIL_PROVIDER_API_KEY and EMAIL_FROM');
  if (emailFrom && !validEmailFrom(emailFrom))
    throw new Error('Invalid EMAIL_FROM: use an email address or Name <email address>');
  const smtp = {};
  if (emailProvider === 'smtp') {
    for (const key of [
      'SMTP_HOST',
      'SMTP_PORT',
      'SMTP_SECURE',
      'SMTP_USER',
      'SMTP_APP_PASSWORD',
      'EMAIL_FROM',
      'PUBLIC_APP_URL',
    ])
      if (!source[key]?.trim()) throw new Error(`Missing required environment variable: ${key}`);
    smtp.smtpHost = source.SMTP_HOST.trim().toLowerCase();
    smtp.smtpPort = Number(source.SMTP_PORT);
    smtp.smtpSecure = source.SMTP_SECURE.trim() === 'true';
    smtp.smtpUser = source.SMTP_USER.trim().toLowerCase();
    // Google displays App Passwords in groups; accept those presentation spaces.
    smtp.smtpAppPassword = source.SMTP_APP_PASSWORD.replace(/\s/g, '');
    if (smtp.smtpHost !== 'smtp.gmail.com' || smtp.smtpPort !== 465 || !smtp.smtpSecure)
      throw new Error(
        'Gmail SMTP requires SMTP_HOST=smtp.gmail.com, SMTP_PORT=465, SMTP_SECURE=true',
      );
    if (
      !validEmailFrom(smtp.smtpUser) ||
      emailAddress(smtp.smtpUser) !== smtp.smtpUser ||
      !smtp.smtpUser.endsWith('@gmail.com')
    )
      throw new Error('SMTP_USER must be your Gmail address');
    if (!/^[a-z]{16}$/.test(smtp.smtpAppPassword))
      throw new Error(
        'SMTP_APP_PASSWORD must be a 16-letter Google App Password, not your normal Gmail password',
      );
    if (emailAddress(emailFrom) !== smtp.smtpUser)
      throw new Error('EMAIL_FROM must use the authenticated SMTP_USER Gmail address');
  }
  const publicAppUrl = exactOrigin(source.PUBLIC_APP_URL || origin);
  if (production && new URL(publicAppUrl).protocol !== 'https:')
    throw new Error('PUBLIC_APP_URL must use HTTPS in production');
  const cloud = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];
  if (cloud.some((key) => source[key]?.trim()) && !cloud.every((key) => source[key]?.trim()))
    throw new Error('Set all three CLOUDINARY credentials');
  return {
    emailProvider,
    googleClientId: source.GOOGLE_CLIENT_ID?.trim(),
    googleClientSecret: source.GOOGLE_CLIENT_SECRET?.trim(),
    googleRefreshToken: source.GOOGLE_REFRESH_TOKEN?.trim(),
    trustedProxies,
    ...smtp,
    emailKey,
    emailFrom,
    publicAppUrl,
    cloudName: source.CLOUDINARY_CLOUD_NAME?.trim() || '',
    cloudKey: source.CLOUDINARY_API_KEY?.trim() || '',
    cloudSecret: source.CLOUDINARY_API_SECRET?.trim() || '',
    mongo: source.MONGODB_URI,
    origin,
    origins,
    accessSecret: source.JWT_ACCESS_SECRET,
    refreshSecret: source.JWT_REFRESH_SECRET,
    production,
    port: Number(source.PORT || 5050),
  };
}
