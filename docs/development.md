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
