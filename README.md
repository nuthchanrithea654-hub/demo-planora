# Planora — thoughtful events, beautifully organized

A React + JSX event-planning application with original ivory, plum and coral styling, four configurable invitation templates, a responsive live editor, guest RSVPs, calendar, tasks and an organizer dashboard. The upgrade adds sticky accessible navigation, a two-phone invitation presentation, Features and Contact pages, account forms, route splitting, network feedback, persisted appearance preferences and a supporting Express/MongoDB API.

## Run locally

Use Node.js **22.12+** and npm. Install once from the root:

```bash
npm ci
npm run dev
```

Without frontend environment configuration, the original **browser demo** remains available. Existing `planora:v1:app-data` is preserved. Demo invitation links do not synchronize between devices.

For connected accounts and shared invitations:

```bash
cp .env.example .env.local
cp server/.env.example server/.env
```

Edit both files, then run in separate terminals:

```bash
npm run server:dev
npm run dev
```

Vite is fixed to port **5173** with `strictPort: true`; it fails if the port is occupied instead of switching to 5174. Express uses **5050**. Start only one frontend terminal. Restart Vite after changing frontend variables. See [Development networking](docs/development.md) for localhost/LAN setup and browser comparisons.

## Required configuration

| Location    | Variable                                | Purpose                                                                     |
| ----------- | --------------------------------------- | --------------------------------------------------------------------------- |
| .env.local  | VITE_API_BASE_URL                       | `/api` for the Vite development proxy; omit to use browser demo             |
| .env.local  | VITE_APP_NAME                           | Public app name reserved for deployment configuration                       |
| .env.local  | VITE_CONTACT_EMAIL / VITE_CONTACT_PHONE | Optional real public contact details; otherwise clearly labeled coming soon |
| server/.env | MONGODB_URI                             | MongoDB Atlas connection string                                             |
| server/.env | CLIENT_URL                              | Exact frontend origin, e.g. `http://localhost:5173`                         |
| server/.env | JWT_ACCESS_SECRET                       | Unique random secret, minimum 32 characters                                 |
| server/.env | JWT_REFRESH_SECRET                      | Different random secret, minimum 32 characters                              |
| server/.env | DEV_CLIENT_ORIGINS                      | Optional comma-separated exact LAN origins, development only                |
| .env.local  | DEV_HOST                                | `127.0.0.1` by default; `0.0.0.0` opts in to LAN                            |
| .env.local  | DEV_API_TARGET                          | Vite proxy target, defaults to `http://127.0.0.1:5050`                      |
| server/.env | PORT                                    | Defaults to 5050                                                            |
| server/.env | NODE_ENV                                | `development` locally, `production` on HTTPS                                |

Never put database credentials or JWT secrets into VITE variables. All real environment files are ignored by Git. Tokens expire after 15 minutes / seven days; those lifetimes are fixed in the auth module.

Create an Atlas cluster, a least-privilege database user and a network access rule for the API host. Set the URI with a dedicated database name. Atlas supports the transactions required by RSVP reservation and refresh-token rotation. A local alternative must be a replica set. Startup validates configuration, connects to MongoDB and initializes unique indexes before accepting requests. No live database connection is claimed without configuration.

## Routes and workflow

Public: `/`, `/templates`, `/features`, `/contact`, `/login`, `/register`, `/invite/:slug`.

Organizer: `/studio`, `/create`, `/studio/events/:id`, `/studio/events/:id/edit`, `/calendar`, `/tasks`. Connected mode protects these routes with a real account; demo mode leaves local examples available.

Register, choose a template, set event details and timezone, customize the invitation, then publish and copy the invitation URL. Guests can choose Going, Maybe or Not Going without signing in. MongoDB stores their response and creates a persistent notification for the event owner. The organizer workspace polls every 20 seconds without overlapping poll cycles. Notifications can be marked read/unread. Duplicate emails return an explicit conflict; guests contact the organizer to correct a reply. Capacity reservation, RSVP and notification writes share one transaction.

The frontend keeps access tokens in memory. Refresh tokens are hashed server-side and transmitted only in HttpOnly cookies with rotation and revocation. Passwords use bcrypt. Every organizer operation checks ownership. Contact messages are stored privately; there is no public retrieval route and no configured email delivery.

## Gmail SMTP and password recovery

The shared backend mail service supports Gmail SMTP through Nodemailer for reset links and RSVP confirmations. No custom domain is needed. Enable Google 2-Step Verification and create an **App Password** for Planora; never use your normal Gmail password. Organization restrictions or Advanced Protection may prevent App Password creation. See [Google's instructions](https://support.google.com/accounts/answer/185833).

Set these in the ignored backend environment locally and separately in **Render's backend environment**:

```dotenv
EMAIL_PROVIDER=smtp
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-email@gmail.com
SMTP_APP_PASSWORD=your-16-letter-google-app-password
EMAIL_FROM=Planora <your-email@gmail.com>
PUBLIC_APP_URL=http://localhost:5173
```

Replace the descriptive App Password placeholder with the real 16-letter Google-generated value; display spaces are accepted. `EMAIL_FROM` must match the authenticated Gmail account. On Render use **`PUBLIC_APP_URL=https://demo-planora.vercel.app`** and **`CLIENT_URL=https://demo-planora.vercel.app`**, with `NODE_ENV=production`. Preserve existing MongoDB/JWT variables. Origins must have no trailing slash or path. Keep frontend `VITE_API_BASE_URL=/api` with the existing Vercel rewrite; never put SMTP credentials in frontend variables. Apply environment changes and restart services manually. See [server/.env.example](server/.env.example).

**Render Free blocks outbound SMTP on ports 465 and 587.** Gmail SMTP requires a paid Render instance permitting outbound 465. Switching to 587 will not bypass this block. See [Render's SMTP policy](https://render.com/articles/can-i-send-email-over-smtp-from-render). The service uses implicit TLS on 465, certificate verification, TLS 1.2 minimum, connection/greeting/socket timeouts, and a five-second total send deadline. Only confirmed recipient acceptance returns `accepted`; that still does not prove inbox delivery.

Run `node --env-file=server/.env server/scripts/verify-smtp.js` locally, or `node server/scripts/verify-smtp.js` in a Render shell, to check actual host connectivity and authentication without sending email. Then request a reset for a test account, confirm inbox receipt, change its password, and verify **new password succeeds and old password fails**. Reuse must fail; a separate link must fail after 20 minutes. Submit an RSVP for an address you control and confirm it arrives once.

Resend remains optional for compatibility: `EMAIL_PROVIDER=resend`, `EMAIL_PROVIDER_API_KEY`, and a verified-domain `EMAIL_FROM`. If `EMAIL_PROVIDER` is absent, existing Resend setups keep working. There is no automatic fallback or resend. SMTP has no provider idempotency guarantee; stable Message-IDs are for correlation. Existing transactional RSVP uniqueness prevents duplicate submissions from sending twice. A send timeout can be ambiguous; check delivery before manually requesting another email.

The reset route retains bcrypt and existing password rules, hashed expiring single-use tokens, refresh-session deletion, and JWT version invalidation. It awaits transaction commit with majority acknowledgement. The frontend clears revoked auth state after success. See the [recovery report](docs/password-recovery.md) for the deployed-build mismatch and investigation limits.

`npm test` includes an actual isolated local MongoDB replica set via `mongodb-memory-server`; first use may download a test binary. It never reads the Atlas URI. Tests register a disposable user, compare persisted hashes and old/new logins, and verify expiry/reuse/concurrency, session revocation, and RSVP failures/duplicates. Email transport is mocked. Focused browser regressions run against one existing Vite server with `PLAYWRIGHT_CHANNEL=chrome npm run test:browser -- tests/browser/password-recovery.spec.js`.

## Structure

```text
src/
  App.jsx                  lazy route composition
  features/                marketing, auth, contact, events, invitations,
                           dashboard, RSVP, calendar, tasks
  components/              shared invitation, layout, feedback and hero
  context/                 local/remote events and appearance preferences
  services/                API transport and in-memory token handling
  hooks/                   public loading and browser persistence
  data/ utils/ styles/     preserved templates, formatting and design system
server/
  src/config/ models/ routes/ middleware/ validators/
  src/app.js               testable Express application
  src/server.js            validated startup, MongoDB and shutdown
  tests/                   API/security regression tests
public/                    original assets
```

The client stays at the root to preserve existing Vite/Vercel paths; a single package manifest installs frontend, API and test dependencies. Existing pages were moved into feature modules rather than replaced. The original layout remains a shared compatibility entry point.

Runtime additions: Express, Mongoose, bcryptjs, jsonwebtoken, cookie-parser, cors, helmet, express-rate-limit, Zod and dotenv. Development additions: Supertest, ESLint, @eslint/js, globals and eslint-plugin-react-hooks. Existing React, Vite, Router and Lucide versions were retained.

## Validation

```bash
npm run lint
npm test
npm run check
npm run build
npm run preview
npm run test:browser # requires one running Vite + API; see development docs
```

API tests use Node's test runner, Supertest and isolated Mongoose model doubles; they exercise request validation, password hashing, cookie attributes, refresh/replay/logout, route authorization, event ownership/customization, RSVP deadline/capacity/duplicates/notification behavior, task authorization, contact validation and error sanitization. They do **not** prove real MongoDB transactions, concurrency or Atlas persistence. See the testing checklist for browser verification and the required live acceptance pass.

## Deployment

Build with `npm run build`; deploy `dist/` to Vercel or Netlify using the existing SPA fallback configuration. Deploy the API to a Node host with `npm run server`, supplying server environment variables (or create the ignored server/.env file on the host). Use HTTPS and same-site frontend/API domains, e.g. app.example.com and api.example.com, for the strict refresh cookie. Set VITE_API_BASE_URL before building: use `/api` only when the production host provides an API reverse proxy; otherwise use the deployed HTTPS API URL. Vite’s development proxy does not exist in the static production build. Do not expose API secrets in the static frontend.

Configure a single API process with the current in-memory rate limiter. Review trusted proxy settings for your host before enabling forwarded IP handling. Multi-instance deployment needs a shared rate-limit store. CI runs install, lint, tests and the production build.

## Limits and remaining work

No deployment, live Atlas acceptance pass, verified real inbox delivery, or admin contact inbox is included. Password recovery and provider integrations require backend credentials and appropriate hosting. Local data is preserved without automatic upload to any account; existing demo events must be recreated in connected mode to share them. Large organizations need pagination/batched dashboard requests. Native confirmation remains for event deletion. Guest response editing with authenticated response tokens is future work.

This is an implemented and tested frontend/API slice of the larger brief; no unsupported claim of 90% overall completion or production readiness is made.

Further detail: [Architecture](docs/architecture.md), [API contract](docs/api.md), [Testing checklist](docs/testing-checklist.md).

## Cloudinary cover photos

Cover uploads use the existing authenticated Express API and MongoDB event data.
The backend uses the official Cloudinary Node SDK for signed, public image uploads;
no unsigned upload preset or browser-side storage credentials are needed. See
[Cloudinary's Node upload documentation](https://cloudinary.com/documentation/node_image_and_video_upload).

Set **all three** values from the same Cloudinary product environment in the
ignored `server/.env` locally:

```dotenv
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

For Render, open the **existing backend service → Environment**, add these exact
three variables, save, and manually restart/redeploy that backend when ready.
Use a key authorized for signed image uploads and deletion. Do not replace existing
MongoDB/JWT/email settings. Keep the existing Vercel `/api` rewrite and
`VITE_API_BASE_URL` configuration; never add the Cloudinary secret to Vercel's
frontend environment or any `VITE_` variable. No credentials are committed here.
Cloudinary uses outbound HTTPS, and no permanent files are stored on Render.

Choose a JPG, PNG or WebP up to 5 MiB in Customize design. The photo appears
immediately while the backend validates, strips metadata, resizes to a maximum of
2400 × 2400 and encodes WebP. The SDK streams those bytes to Cloudinary. The returned
public HTTPS URL and owned upload identifier are saved with the event when you
save a draft or publish. The public invitation API returns the URL to guests
without requiring organizer authentication, cookies or local storage. Uploading
and switching steps never publish an event; publishing never uploads a second time.

Replacement creates a new asset. Removal clears the event reference when saved;
neither operation deletes a photo still used by another saved draft or event.
The existing cleanup job waits 24 hours and checks references by both identifier
and URL before deleting unused assets. Schedule
`node server/scripts/cleanup-images.js` as a Render cron job with the same server
configuration (locally use `node --env-file=server/.env server/scripts/cleanup-images.js`).
Unsaved browser drafts older than the grace period may need their image reselected
if cleanup has removed an unused asset. Save a server draft to keep it referenced.

With missing credentials, upload returns HTTP 503 with a configuration explanation.
Credential/permission rejection, provider throttling, corrupt files, oversized
files and unsupported formats have safe, helpful responses. Server logs include
request IDs and failure categories, never Cloudinary credentials or provider bodies.

Acceptance after configuring Render: sign in, upload a real photo, confirm HTTP
201 and a `https://res.cloudinary.com/` URL, save/publish, then open the invitation
in a private browser and on a second device. Refresh, replace and remove the photo,
and confirm RSVP still works. Automated tests mock Cloudinary; they cannot prove
real cloud delivery or second-device image retrieval. Live upload remains
unverified until credentials are configured and this acceptance pass is performed.

### Render: Gmail over HTTPS

Use this instead of SMTP on Render Free. No purchased sending domain is required when sending as your own Gmail mailbox. Leave local SMTP settings unchanged.

1. In Google Cloud Console select a project, open **APIs & Services → Library → Gmail API → Enable**. Under **Google Auth Platform**, configure Branding (app name, support and contact emails), Audience (External for personal Gmail), and Data Access. Add only `https://www.googleapis.com/auth/gmail.send`. In Testing, add the sending Google account as a test user. Planora guests do not authorize Google.
2. Under Clients create a **Web application** OAuth client. Add exactly `https://developers.google.com/oauthplayground` as an authorized redirect URI. In the official [OAuth Playground](https://developers.google.com/oauthplayground/), open settings, select **Use your own OAuth credentials**, enter that client's ID and secret, choose **Offline** access and force **Consent**. Authorize only the send scope, signing in as the sender; exchange the authorization code for tokens. Copy the **refresh token**, not the access token. Never paste credentials into chat, screenshots, source control or frontend settings. Remove the Playground redirect URI after bootstrap; restore it temporarily for future reauthorization.
3. In **Render → backend web service → Environment**, set `EMAIL_PROVIDER=gmail-api`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, and `EMAIL_FROM` (e.g. a display name and the consenting Gmail address). Keep `PUBLIC_APP_URL` and `CLIENT_URL` set to the exact frontend origin. Apply changes when ready to restart. SMTP variables are ignored in this mode. No fallback or resend on ambiguous timeout.
4. External **Testing** refresh tokens with Gmail scopes expire after seven days. For ongoing use move the consent project to **In production** and authorize again. Publishing is not verification: gmail.send is sensitive; external unverified apps can encounter consent warnings and user caps, and wider distribution can require Google verification. Revocation or a mailbox password change can invalidate the grant; reauthorize and replace the Render secret. See [scope classifications](https://developers.google.com/workspace/gmail/api/auth/scopes) and [token expiration](https://developers.google.com/identity/protocols/oauth2#expiration).
5. After deployment request a reset and submit an RSVP with a mailbox you control. Verify both inbox messages and their links. Provider acceptance means Gmail returned a message ID, not guaranteed inbox delivery. A saved RSVP still returns 201 if email fails.

### Render: verify the proxy boundary

The configured browser path is Vercel's /api rewrite → public Render ingress → Express. Clients can also connect to the Render URL without Vercel. Render describes [Cloudflare and its load balancer](https://render.com/articles/how-render-handles-ddos-attacks); neither the repository nor a hop count proves which addresses are trusted in a particular deployment.

Leave `TRUSTED_PROXY_CIDRS` blank locally. Before setting it on Render, compare a controlled request via each public path from two known client IPs against ingress telemetry (socket peer and ordered X-Forwarded-For hops only; never log tokens, bodies or full headers). Confirm with the hosting provider which peer IPs/ranges are exclusive to trusted ingress, and that every trusted hop appends its observed peer or overwrites untrusted forwarding data. Configure only those verified addresses/ranges, comma separated. Never use all private networks, shared customer egress ranges or a fixed hop count simply to reach the leftmost entry. If Vercel cannot be reliably distinguished from other tenants, leave its egress untrusted: visitors may share a limiter bucket. Without verified ranges limits still apply by socket peer, potentially grouping many users. Do not rely on per-visitor limits until verified on both paths.

Express ignores Forwarded and discards X-Forwarded-For from untrusted socket peers; otherwise it walks XFF from the nearest proxy to the first untrusted address. Verify the resulting req.ip against the known addresses in private staging telemetry, then remove that telemetry. Recheck if routing changes. Existing per-process limiter quotas remain unchanged.
