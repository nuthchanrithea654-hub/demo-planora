# Architecture

## Audit and decisions

The original app had eight views, four configuration-driven templates, an invitation design shared by preview and public pages, calendar and task CRUD, and a reducer persisted under `planora:v1:app-data`. Weak points were a non-sticky header, anchor-only marketing navigation, artificial loading timers, no cross-device sharing, and business data coupled to local storage.

The existing Vite client remains at the repository root to preserve deployment configuration, asset paths and a single npm install. Pages have moved into `src/features/`; shared invitation rendering, template configuration, layout and CSS are preserved. This is a small client/server repository rather than two independently versioned workspaces. No empty scaffold folders are required.

- `src/App.jsx`: lazy route composition and protected organizer routes.
- `src/features/`: marketing, invitations, events, dashboard, RSVP, calendar, tasks, auth, contact.
- `src/context/`: local reducer, remote data provider, persisted atmosphere preference.
- `src/services/apiClient.js`: in-memory access token, credentials, timeout, cancellation, single-flight refresh and error handling.
- `src/components/`: shared invitation design, dual-phone presentation, layout and feedback primitives.
- `src/hooks/`: cancellable public invitation fetch and local preference persistence.
- `server/src/config/`: startup configuration validation.
- `server/src/models/`: Mongoose users, sessions, events, RSVPs, tasks, notifications and private contact messages.
- `server/src/routes/`: account/session, organizer and public operations.
- `server/src/validators/`: Zod allowlists; client-supplied ownership and unknown fields are stripped.
- `server/tests/`: HTTP-level regression tests with isolated model doubles.

## Data modes and preservation

Without `VITE_API_BASE_URL`, the original browser demo remains usable. Its original storage key is unchanged. Invalid legacy data is copied to a `:backup` key before falling back to seed data, when storage allows it. Connected mode never overwrites the legacy store and never uploads it automatically. Existing local events do not automatically become account-owned events: create them in the connected editor to publish across devices. This prevents accidentally uploading private guest data or assigning it to the wrong account.

Non-sensitive new-event drafts use `planora:draft`, and atmosphere preferences use `planora:theme`. In connected mode, accounts, events, guest responses, tasks and notifications live in MongoDB. Credentials and tokens are never written to localStorage. The pre-existing demo may contain guest details; it stays explicitly labeled as a local demonstration.

## Authentication and authorization

Passwords use bcrypt cost 12 with 12-character minimum and 72 UTF-8-byte maximum. Access JWTs expire after 15 minutes and stay in memory. Refresh JWTs expire after seven days and use HttpOnly, SameSite=Strict cookies, Secure in production. Their SHA-256 hashes are persisted in sessions with TTL indexes. Refresh atomically consumes the old session and inserts its replacement in a transaction. Logout deletes the current refresh session and clears its cookie. Already issued access tokens expire naturally within 15 minutes.

Cookie-authenticated mutations and CORS share an exact origin allowlist: CLIENT_URL plus explicitly configured DEV_CLIENT_ORIGINS in development. Extra development origins are rejected in production. Vite preserves the browser Origin through its same-origin `/api` proxy to Express on 5050; cookie flags and paths remain unchanged. Deploy the frontend and API on the same site (for example app.example.com and api.example.com), using HTTPS. Cross-site hosts require a reviewed cookie/CSRF strategy; the default intentionally does not enable third-party cookies. Organizer APIs filter ownership using the verified JWT subject. Public invitation projection omits organizer identity and all guest response data. Auth, public RSVP and contact routes are rate limited. Contact messages have no public or organizer retrieval endpoint.

## RSVP correctness

Published event lookup, deadline validation, duplicate check, conditional capacity reservation, RSVP insert and organizer notification creation run inside one MongoDB transaction. Concurrent writes to the event document conflict and retry under MongoDB transaction semantics. A unique event/email index prevents duplicate responses. RSVP retries cannot increase attendance twice. Updates using email alone are rejected: guests contact the organizer to correct a response rather than overwrite someone else's data. Maybe and declined consume no capacity. Disabled optional fields are discarded. Event capacity edits cannot fall below confirmed attendance.

Atlas or a MongoDB replica set is required. A standalone local mongod cannot execute these transactions. Index initialization completes before the API begins accepting requests. No mail delivery is claimed or configured.

## UX and performance

Native IntersectionObserver and the Web Animations API provide restrained one-time reveal and 200ms route entrance effects without another runtime dependency. Reduced-motion preferences disable motion. Routes load on demand through Suspense. Network operations use genuine pending states; no synthetic save or RSVP delays remain. The initial fallback includes a spinner and card placeholders. Organizer polling schedules its next run after the previous request finishes and aborts on logout/unmount.

The builder and public invitation reuse InvitationDesign, including timezone and theme settings. Connected covers use external HTTPS image URLs; large base64 uploads remain restricted to the legacy demo. The default theme is warm ivory; soft sage is a persisted appearance choice.

## Known limits

The remote provider fetches per-event guest lists and tasks. Lists have protective caps (500 events, 5,000 replies per event, 1,000 tasks per event, 100 recent notifications); pagination, batching and unread totals beyond that window are future work. Polling failures keep the last good data. The API is single-process; a shared rate-limit store is needed before multi-instance scaling. Account recovery, email verification, authenticated guest response changes, organizer guest editing, admin contact inbox, file hosting and email notifications are not implemented. Browser drafts do not synchronize across accounts. A complex modal component was not added because no new modal workflow requires one; deletion retains the native accessible confirmation.

Live MongoDB persistence, concurrent transaction stress and deployed HTTPS cookies remain unverified without Atlas credentials. This implementation should not be represented as 90% of the entire aspirational brief or as a deployed production service.

## Cover photo storage

`CoverImageField` and `Builder` retain the two-step editor and shared invitation
state. Temporary object URLs only drive the immediate preview; drafts and event
requests contain the persistent HTTPS URL and upload identifier, never file bytes
or base64. The API client sends the selected File as raw bytes with its MIME type
and the existing JWT/refresh behavior.

`POST /api/uploads` authenticates before accepting up to 5 MiB of JPG/PNG/WebP.
Sharp verifies actual decoded format, rejects animated/corrupt/excessive-pixel
images, strips metadata and emits a bounded WebP. The image service passes explicit
server-only credentials to Cloudinary SDK `upload_stream` with signed SHA-256
requests, generated public IDs, public image delivery, no overwrite and an 8-second
provider timeout. No global SDK configuration, unsigned preset, local upload
directory or schema migration is needed.

A pending `CoverUpload` record is created before sending bytes so ambiguous failures
remain traceable for cleanup. A successful result must contain the requested
identifier and a public Cloudinary HTTPS URL. Event writes verify asset ownership
and URL equality. Public event reads expose the persisted image URL but omit the
private upload identifier. Replacements/removals only change references on save;
the existing cleanup script claims old unused records, checks all event references
by URL and identifier, and uses SDK deletion with CDN invalidation. Saved drafts
also count as references. Configure the cleanup script on a scheduled worker; it
is not run automatically by the web process.

The three `CLOUDINARY_*` values are backend-only; see the README for exact Render
configuration. All absent means uploads are unavailable; partial configuration
fails startup. Values are trimmed to avoid copied whitespace. Provider diagnostics
expose only safe categories and HTTP status, while unexpected server failures
remain sanitized. Credentials are never returned in API responses or frontend code.

Cover regression tests mock the SDK and exercise real isolated MongoDB persistence
for uploads in all three formats, server drafts, publication, independent anonymous
invitation reads, RSVP, replacement and removal. Anonymous reads model separate
clients but do not prove real CDN availability or physical-device delivery.
