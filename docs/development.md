# Localhost and LAN development

## One frontend and one API

| Service | Address |
|---|---|
| React/Vite | http://localhost:5173 |
| Express | http://localhost:5050 |
| Database | Existing MongoDB Atlas configuration |

Run each once, in separate terminals:

```bash
npm run dev
npm run server:dev
```

Vite sets port 5173 and strictPort in its configuration. A second launch reports **Port 5173 is already in use** and exits; it does not open 5174. `npm run preview` serves the production build separately on localhost:4173 and has no development API proxy. It is not the development server.

Identify occupied ports on macOS before stopping anything:

```bash
lsof -nP -iTCP:5173 -iTCP:5174 -iTCP:5050 -sTCP:LISTEN
ps -p PID -o pid,ppid,lstart,command
lsof -a -p PID -d cwd -Fn
```

Check the command and working directory. Stop an identified Planora terminal with Ctrl+C. Do not terminate unknown processes. Do not add a `--port 5174` workaround.

## Same-origin API proxy

Frontend `.env.local`:

```dotenv
VITE_API_BASE_URL=/api
DEV_API_TARGET=http://127.0.0.1:5050
DEV_HOST=127.0.0.1
```

The browser sends requests to its current frontend origin, for example `http://localhost:5173/api/events`. Vite forwards the unchanged `/api` path to Express on the Mac. It preserves the original Origin header. Express independently checks its explicit origin allowlist; the proxy does not rewrite an untrusted Origin into a trusted one.

The API remains on 5050. The browser must not use `http://localhost:5050` when accessing the frontend from another device: localhost would mean that other device. Relative `/api` avoids embedding the Mac IP in application code and keeps HMR on the browser's current Vite host.

The current workspace opts in to LAN with `DEV_HOST=0.0.0.0`. To return to localhost-only access, set `DEV_HOST=127.0.0.1` and restart Vite. Alternatively keep the localhost default and use `npm run dev:lan` **instead of**, not alongside, `npm run dev`. Bind to all interfaces only on a trusted network.

## Explicit LAN origin permission

In `server/.env`, keep the primary origin and add the exact LAN frontend origin:

```dotenv
PORT=5050
CLIENT_URL=http://localhost:5173
DEV_CLIENT_ORIGINS=http://YOUR_MAC_LAN_IP:5173
```

Multiple additional development origins may be comma-separated. Use exact scheme, host and port, with no path or trailing slash. No wildcard origins or credential exceptions are allowed. The current workspace's ignored server environment contains the requested Mac LAN origin. If the Mac IP changes, update this one environment value and restart Express. Application source does not contain the LAN IP.

Open `http://YOUR_MAC_LAN_IP:5173` on devices on the same trusted network. Firewall or Wi-Fi client isolation can still prevent another device from reaching the Mac. The same-origin proxy means those devices need only reach Vite; they do not need a direct connection to 5050.

Refresh cookies remain HttpOnly, host-only, SameSite=Strict, `/api/auth`, and Secure in production. A proxied cookie is stored for the frontend hostname that the browser visited. Localhost and LAN therefore have separate sessions; login on one does not log the other in. Their localStorage preferences and drafts are also separate. This is intended browser isolation; never copy cookies or erase browser data to make screenshots match. Production requires HTTPS and its own reverse proxy/deployed API address. DEV_CLIENT_ORIGINS must be empty in production.

## Consistent UI comparisons

There is one router, one header, one homepage and one global stylesheet. Application layout does not branch on hostname or port. `window.location.origin` is used only to build invitation share links. Intentional differences include:

- Navigation collapses to a keyboard-accessible menu at 1024px and below.
- Login becomes Sign out when authenticated.
- Hero and phone sizes respond to viewport width.
- Atmosphere preference is stored independently for each origin.

The prior CSS hid the desktop Login/Sign out control below 1260px independently of the menu breakpoint. That gap is fixed. Tablet hero stacking and narrow-mobile phone offsets now keep both devices inside the viewport. The logo, palette, templates, original phone artwork and animations are retained.

For Safari versus VS Code's integrated browser, set zoom to 100%, use matching **CSS viewport dimensions**, the same route/theme/login state, and allow styling/animations to finish. Different window chrome and sidebar sizes mean equal outer window dimensions do not imply equal viewports. DevTools can inspect `innerWidth`, `innerHeight` and `devicePixelRatio`.

A browser tab does not reserve a server port. An old preview can retain a `:5174` URL after that server stops. Close or navigate that tab explicitly to `http://localhost:5173`, then reload. No service worker is installed by this app. Do not clear localStorage, cookies or event drafts as a cache workaround. Actual open VS Code preview tabs could not be inspected from this tool session; verify that URL manually.

## Repeatable checks

```bash
npm run lint
npm test
npm run build
# Install a Playwright browser once, or use an installed Chrome with the variable below.
npx playwright install chromium
PLANORA_LAN_URL=http://YOUR_MAC_LAN_IP:5173 npm run test:browser
# On this Mac, using installed Chrome:
PLAYWRIGHT_CHANNEL=chrome PLANORA_LAN_URL=http://YOUR_MAC_LAN_IP:5173 npm run test:browser
```

Browser tests reuse the already running server; they never start another Vite process. They use isolated contexts, matching 100% zoom/device scale, reduced motion and controlled anonymous state for deterministic screenshots. They wait for styles and fonts. Paired full-page images are captured at 375×812, 768×1024, 1280×800, 1440×900 and 1600×900 and compared by pixels. Additional checks cover phone bounds, overflow, navigation/Escape focus, authenticated header behavior with session doubles, public forms/gallery layouts and **real** API health through both origins. Session doubles prevent screenshot runs from exhausting the live auth rate limiter; real authentication security is covered separately by API tests and explicit anonymous origin probes.

Inspect paired images and diffs in the ignored `test-results/` output, or open the ignored HTML report:

```bash
npx playwright show-report
```

Without PLANORA_LAN_URL the comparison tests explicitly skip; they do not silently claim LAN coverage. Chrome checks do not replace a manual Safari/iPhone or physical second-device acceptance pass.

## Files changed for this fix

- Development configuration: [vite.config.js](../vite.config.js), [package.json](../package.json), [package-lock.json](../package-lock.json), [.env.example](../.env.example), ignored `.env.local`, [server/.env.example](../server/.env.example), and the ignored `server/.env` (only its development origin allowlist was added; existing secrets were preserved).
- API origin configuration only: [env.js](../server/src/config/env.js), new [origins.js](../server/src/middleware/origins.js), [app.js](../server/src/app.js), and the origin guard in [auth.js](../server/src/routes/auth.js). JWT operations, cookie flags, schemas, event/RSVP routes and database logic were preserved.
- Responsive fixes: [main.css](../src/styles/main.css). Shared React navigation and hero components remain in use.
- Verification: [eslint.config.js](../eslint.config.js), new [playwright.config.js](../playwright.config.js), new [origin-parity.spec.js](../tests/browser/origin-parity.spec.js), and new [development.test.js](../server/tests/development.test.js). Added development packages: @playwright/test, pngjs and pixelmatch.
- Documentation: [README](../README.md), [architecture](architecture.md), [API](api.md), [testing checklist](testing-checklist.md), and this development guide.

## Cover photos, recovery, and RSVP email

For the current Gmail SMTP configuration and real MongoDB recovery regression tests, see the [Gmail setup](../README.md#gmail-smtp-and-password-recovery) and [recovery report](password-recovery.md). Resend-specific text below describes the optional legacy provider; SMTP uses the same templates and RSVP persistence flow. Gmail SMTP requires a paid Render instance allowing outbound port 465.

All provider secrets belong in Render's backend environment, never in Vercel's `VITE_*` variables. Existing proxy, JWT secrets, origin settings, and password requirements stay unchanged. No additional frontend environment variables are required.

Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` together for cover uploads. The API accepts authenticated raw JPG/PNG/WebP bodies at `POST /api/uploads`, up to 5 MiB. Sharp decodes the actual file, rejects mismatched/corrupt/animated images and images above 25 megapixels, strips metadata, and stores a normalized WebP through Cloudinary's signed server-side API. MongoDB stores the URL and a `CoverUpload` reference, never base64. Organizers can preview, upload, replace, remove, or use an HTTPS image URL. Selecting built-in artwork clears the photo reference. The same persisted URL renders in the builder and public invitation. Without credentials, uploading returns an explicit unavailable error.

Schedule `node --env-file=server/.env server/scripts/cleanup-images.js` in a suitable backend cron/worker environment after testing with a nonproduction account. It removes unreferenced assets after a 24-hour grace period (including abandoned selections, replaced covers, and covers on deleted events). It checks both event references and URL use, coordinates with asset attachment, and retains records when Cloudinary deletion fails so the next run can retry. Do not TTL-delete upload records: their provider identifiers are necessary for cleanup. Cloudinary may retain cached images briefly after invalidation. This change does not create a Render cron service automatically.

Set `EMAIL_PROVIDER_API_KEY` to a Resend API key and `EMAIL_FROM` to an address on a verified sending domain, for example `Planora <invites@your-domain.example>`. Set `PUBLIC_APP_URL` to the exact Vercel/custom-domain origin, with HTTPS in production and no trailing slash. Partial provider configuration fails validation. If email is absent, normal RSVP persistence continues with `emailStatus: unavailable`; recovery returns 503 and does not promise delivery.

The login link opens `/forgot-password`. Recovery accepts a normalized email and always gives the same generic success response for existing/unknown accounts when configured. Requests are limited by IP and normalized email; responses are padded to 5.5 seconds to reduce provider-timing disclosure. A 32-byte random token is emailed; only its SHA-256 hash and 20-minute expiration are stored. `/reset-password?token=…` accepts a matching password confirmation in the UI; the server reuses the existing 12–72-character / 72 UTF-8-byte password validator. The reset consumes the token and updates the bcrypt hash in a MongoDB transaction, deletes refresh sessions, and increments an authentication version. Protected requests check this version, immediately rejecting pre-reset access JWTs. Existing users/tokens default to version zero; ordinary login and refresh behavior is preserved. The frontend sets a no-referrer policy to avoid leaking reset links to linked resources. Never log reset request bodies or full reset URLs in external monitoring.

After an RSVP transaction commits, a bounded, awaited Resend request sends a status-specific HTML and text confirmation only to the submitted guest address. It includes local event date/time with the event's IANA zone (no accidental UTC conversion), location, invitation URL, and guest count for Going. User text is HTML-escaped. Existing duplicate RSVP rejection prevents repeat sends; Resend also receives an idempotency key per RSVP. IP limits restrict public RSVP submissions. `RSVP.emailStatus` records `pending`, `accepted`, `failed`, or `unavailable`, and `emailProviderId` records provider acceptance. Accepted means the provider accepted the request, not inbox delivery. Sending failure does not roll back RSVP or organizer notifications. There is no automatic email retry: interrupted requests can retain `pending`, and ambiguous provider timeouts can be recorded as failed even if acceptance later occurred. Review provider logs before any manual retry; use the same idempotency key and do not resend to unrelated recipients.

Before deployment: run `npm test`, `npm run lint`, `npm run build`, and the browser suite against a running Vite instance. Use a staging Atlas replica set (transactions are required) to exercise reset expiry/replay/concurrency, upload ownership/cleanup, and persistence across restarts. Configure provider credentials, verify the Resend domain, and test actual delivery and cloud storage with test accounts. Then verify existing login/register/publish/RSVP flows through the deployed proxy. Neither production data nor deployment settings are changed by these local changes. Provider calls in automated tests are mocked; no live delivery or cloud upload is implied.

Provider API references: [Cloudinary signed uploads and deletion](https://cloudinary.com/documentation/image_upload_api_reference), [Resend idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys). Provider integration uses native server-side `fetch`; Sharp is the only added runtime dependency.
