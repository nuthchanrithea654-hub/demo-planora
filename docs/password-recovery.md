# Password recovery diagnosis and setup

## Current Gmail SMTP and persistence investigation

The current implementation uses Nodemailer when `EMAIL_PROVIDER=smtp`; Resend remains optional for existing configurations. For exact local and Render variables, Google App Password setup, and the manual connectivity check, see [README Gmail setup](../README.md#gmail-smtp-and-password-recovery) and [backend environment example](../server/.env.example). The local real environment was not edited: SMTP variables were absent at inspection, while existing Resend settings were present. No Gmail email was sent or claimed delivered.

The inspected reset route already hashes the new password once with bcrypt, updates `User.passwordHash` (the same field login reads), consumes the matching unexpired token, deletes sessions, and increments `authVersion` in one awaited transaction. The User model has no password-hashing middleware to be bypassed or double-applied. Login compares against the selected stored hash. No confirmed wrong-field or premature-success bug was found in this version.

An isolated local MongoDB replica-set regression now registers a test user, logs in with the original password, generates the emailed token through mocked SMTP, completes reset, reads back the changed stored hash, logs in with the new password and rejects the old one. It verifies correct-account updates, refresh/access invalidation, token reuse/expiry, rollback on transaction failure, and concurrent consumption. It never uses an Atlas URI or production account. The route now explicitly requests majority commit acknowledgement and uses `returnDocument: 'after'`; success remains after transaction completion.

Two frontend issues were addressed: reset success now clears revoked in-memory authentication/refresh bootstrap state, and forgot/reset route elements have distinct keys so success state from the request form cannot carry into the new-password form during SPA navigation. Neither issue by itself proves the reported old-password acceptance in production.

Read-only inspection of the public frontend on 2026-11-28 found a deployment mismatch: the module asset `/assets/index-CQxgh5-h.js` served by `https://demo-planora.vercel.app` listed login/register routes but **no forgot-password or reset-password route**. Its API health endpoint returned 200. Thus that deployed frontend lacks the current workspace recovery UI. This explains why the workspace's reset flow cannot be exercised through that deployed build; it does not establish the cause of a success message seen on some other build. No production account or database was modified, and Render's private configuration/logs were not inspected. The exact cause of the reported production password persistence symptom remains unconfirmed.

For a failing live reset, record the frontend URL, reset request's API origin and `X-Request-Id`, time and status (never the token/password), and compare the backend deployment and MongoDB database selected by reset and login. Local frontend `/api` proxies to local Express, whereas Vercel `/api` rewrites to Render; both can legitimately point to different databases. Local `PUBLIC_APP_URL=http://localhost:5173` is correct locally; Render needs `https://demo-planora.vercel.app`. Do not copy local database assumptions into production. A stale signed-in header is not evidence a password works: test explicit fresh login with old/new credentials.

RSVPs continue to commit before sending; the same SMTP service then sends HTML/text confirmations for Going/Maybe/Not Going. Delivery is awaited and bounded. A real local-MongoDB test verifies RSVP and notification survive SMTP authentication failure and a duplicate POST does not send again. SMTP does not support Resend-style idempotency: stable Message-IDs alone do not prevent duplicates after arbitrary manual retries. No automatic retry or provider fallback was introduced. A five-second send timeout aborts the transport; acceptance can still be ambiguous if Gmail accepted just before a connection failure.

Render's [official policy](https://render.com/articles/can-i-send-email-over-smtp-from-render) blocks SMTP 465/587 on Free web services and allows them on paid services. The current Render plan and actual outbound connection were not verified from a Render shell. Run the manual SMTP verification command on that host, then perform the inbox/password test described in README. A local network test cannot prove Render connectivity. Real Gmail acceptance and inbox delivery remain unverified until App Password credentials are supplied.

## Previous Resend investigation (historical)

The remaining sections record the earlier missing-Resend-credentials diagnosis and are not a description of the current local credential presence or required Gmail setup.

## Confirmed local cause

The inspected local backend environment has no `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM`, or `PUBLIC_APP_URL`. The public URL defaults to `CLIENT_URL`; missing Resend credentials make `emailConfigured` false. The forgot-password route returns HTTP 503 before querying MongoDB or calling Resend. This is a configuration failure, not evidence of provider rejection. Previously the shared error handler replaced the useful recovery error with a generic server error, and request logs recorded only `Error`.

No retained backend log files were found in the project. Render environment values and historical production logs were not accessed. The reported production status sequence is consistent with this code path, but local configuration does not prove Render has identical settings. In the existing implementation a rejected provider request returns a generic HTTP 200 and removes its token; it does not produce HTTP 503. MongoDB errors normally become HTTP 500. The Vite proxy reports connection failure as HTTP 502.

Recovery now logs a request ID and a safe configuration/provider failure category without logging credentials, recipients, provider error messages, or reset tokens. A 403 category identifies sender/permission rejection; consult Resend's dashboard to distinguish an unverified domain from insufficient permission. Syntactically invalid senders and partial credentials fail startup validation. Only Resend can confirm sender/domain authorization or key validity.

## Required external setup

1. Create a Resend account. Add a sending domain in its Domains dashboard, publish the DNS records Resend supplies, and wait for verification. Use an address belonging to that verified domain. Resend's sandbox/test sender is restricted and is not a substitute for a production sending domain.
2. Create an API key with sending permission for that domain. Put the key only in the backend environment.
3. Configure the following in the local backend environment and separately in Render's service environment:

| Variable | Local | Render |
| --- | --- | --- |
| `EMAIL_PROVIDER_API_KEY` | Your Resend API key | Your production Resend API key |
| `EMAIL_FROM` | `Planora <recovery@your-verified-domain.com>` | An address on your verified sending domain |
| `PUBLIC_APP_URL` | `http://localhost:5173` | Your exact `https://your-app.vercel.app` or custom frontend origin |
| `CLIENT_URL` | `http://localhost:5173` | The same frontend origin allowed by CORS |

Use actual values for your domain. Origins must have no trailing slash or path. Production public URLs require HTTPS. Preserve existing `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and other unrelated settings. MongoDB must support transactions (Atlas does).

4. Restart the local backend after editing its environment; apply Render environment settings and restart/redeploy the backend manually when ready. No credentials or deployment settings were changed by this fix.
5. Keep the frontend's existing `VITE_API_BASE_URL=/api` when using the configured Vercel API rewrite. Never expose email credentials in `VITE_*` variables. The existing [Vercel rewrites](../vercel.json) forward API calls to Render and serve the React application for `/reset-password?token=…`; [Vite configuration](../vite.config.js) handles only local API proxying. Reset emails use `PUBLIC_APP_URL`, not the request Host header.

## Rate limits and retry guidance

Limits were preserved: 3 forgot-password requests per normalized email per hour; 5 combined forgot/reset requests per IP per hour; additionally all auth requests share 30 per IP per 15 minutes, and the API shares 300 per IP per minute. The limiters run before email configuration checks, so failed HTTP 503 requests count. A fourth same-email request produces HTTP 429, or the sixth IP recovery request can do so first. Changing email casing does not bypass the email limit.

The limiter supplies `Retry-After` in seconds for the blocking window. CORS now exposes that header for direct cross-origin frontend calls, and the recovery UI displays rounded-up minutes. Wait for the indicated window; repeatedly submitting cannot repair absent credentials. Existing counters are in process memory, so multiple backend instances do not share counters. Express currently does not trust forwarded IP headers, so proxied requests can share a proxy IP budget. This fix does not change global proxy trust or weaken limits. Validate the actual Render/Vercel proxy topology before any future proxy-trust configuration; blindly trusting forwarded headers permits spoofing.

## Security and verification

The flow retains 32 cryptographically random bytes, stores only SHA-256 token hashes, expires tokens after 20 minutes, and atomically consumes them while changing the bcrypt password hash in a MongoDB transaction. It revokes refresh sessions and increments the authentication version. A failed provider send removes only the token belonging to that request. Configured existing/unknown accounts receive identical messages with the existing 5.5-second response padding. Provider acceptance does not establish inbox delivery. A timeout can be ambiguous; do not automatically resend.

Automated tests mock MongoDB operations and provider transport. They cover configuration absence, invalid senders, provider rejection/network/timeout/invalid responses, token cleanup, IP/email limits and `Retry-After`, configured URL generation, hashing and expiry, invalid/expired/reused tokens, new-password login, old-password rejection, session revocation, and existing auth/RSVP behavior. They are not a live Atlas or real inbox end-to-end verification.

With credentials configured, use a test account to request a link, confirm the message arrives (check spam and the Resend dashboard), open the link on the deployed frontend, change the password, log in with the new password, verify the old password fails, and verify reusing the link fails. Request another link and verify it fails after 20 minutes. Also verify two simultaneous reset submissions permit only one password change against a staging Atlas database. Do not claim real recovery is verified until this manual delivery and database exercise succeeds.
