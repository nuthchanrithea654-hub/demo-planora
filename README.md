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

| Location | Variable | Purpose |
|---|---|---|
| .env.local | VITE_API_BASE_URL | `/api` for the Vite development proxy; omit to use browser demo |
| .env.local | VITE_APP_NAME | Public app name reserved for deployment configuration |
| .env.local | VITE_CONTACT_EMAIL / VITE_CONTACT_PHONE | Optional real public contact details; otherwise clearly labeled coming soon |
| server/.env | MONGODB_URI | MongoDB Atlas connection string |
| server/.env | CLIENT_URL | Exact frontend origin, e.g. `http://localhost:5173` |
| server/.env | JWT_ACCESS_SECRET | Unique random secret, minimum 32 characters |
| server/.env | JWT_REFRESH_SECRET | Different random secret, minimum 32 characters |
| server/.env | DEV_CLIENT_ORIGINS | Optional comma-separated exact LAN origins, development only |
| .env.local | DEV_HOST | `127.0.0.1` by default; `0.0.0.0` opts in to LAN |
| .env.local | DEV_API_TARGET | Vite proxy target, defaults to `http://127.0.0.1:5050` |
| server/.env | PORT | Defaults to 5050 |
| server/.env | NODE_ENV | `development` locally, `production` on HTTPS |

Never put database credentials or JWT secrets into VITE variables. All real environment files are ignored by Git. Tokens expire after 15 minutes / seven days; those lifetimes are fixed in the auth module.

Create an Atlas cluster, a least-privilege database user and a network access rule for the API host. Set the URI with a dedicated database name. Atlas supports the transactions required by RSVP reservation and refresh-token rotation. A local alternative must be a replica set. Startup validates configuration, connects to MongoDB and initializes unique indexes before accepting requests. No live database connection is claimed without configuration.

## Routes and workflow

Public: `/`, `/templates`, `/features`, `/contact`, `/login`, `/register`, `/invite/:slug`.

Organizer: `/studio`, `/create`, `/studio/events/:id`, `/studio/events/:id/edit`, `/calendar`, `/tasks`. Connected mode protects these routes with a real account; demo mode leaves local examples available.

Register, choose a template, set event details and timezone, customize the invitation, then publish and copy the invitation URL. Guests can choose Going, Maybe or Not Going without signing in. MongoDB stores their response and creates a persistent notification for the event owner. The organizer workspace polls every 20 seconds without overlapping poll cycles. Notifications can be marked read/unread. Duplicate emails return an explicit conflict; guests contact the organizer to correct a reply. Capacity reservation, RSVP and notification writes share one transaction.

The frontend keeps access tokens in memory. Refresh tokens are hashed server-side and transmitted only in HttpOnly cookies with rotation and revocation. Passwords use bcrypt. Every organizer operation checks ownership. Contact messages are stored privately; there is no public retrieval route and no configured email delivery.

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

No deployment, Atlas credentials, live concurrency test, email verification/recovery, mail delivery, object-storage upload service or admin contact inbox is included. Connected image covers use external HTTPS URLs. Local data is preserved without automatic upload to any account; existing demo events must be recreated in connected mode to share them. Large organizations need pagination/batched dashboard requests. Native confirmation remains for event deletion. Guest response editing with authenticated response tokens is future work.

This is an implemented and tested frontend/API slice of the larger brief; no unsupported claim of 90% overall completion or production readiness is made.

Further detail: [Architecture](docs/architecture.md), [API contract](docs/api.md), [Testing checklist](docs/testing-checklist.md).
