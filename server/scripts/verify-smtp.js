import nodemailer from 'nodemailer';
import { configuration } from '../src/config/env.js';
import { smtpOptions, smtpFailure } from '../src/services/email.js';

// Run manually on the actual host. This verifies TLS/authentication, not inbox delivery.
let smtp, deadline;
try {
  const config = configuration();
  if (config.emailProvider !== 'smtp') throw new Error('Set EMAIL_PROVIDER=smtp before this check');
  smtp = nodemailer.createTransport(smtpOptions(config));
  deadline = setTimeout(() => {
    console.error('SMTP verification timed out. Check host egress rules (Render Free blocks port 465).');
    process.exit(1);
  }, 10000);
  await smtp.verify();
  console.info('SMTP TLS connection and authentication verified. No email was sent; inbox delivery is unverified.');
} catch (error) {
  // Configuration messages contain variable names only; SMTP messages can contain PII.
  console.error(smtp ? `SMTP verification failed: ${smtpFailure(error)}` : error.message);
  process.exitCode = 1;
} finally {
  clearTimeout(deadline);
  smtp?.close();
}
