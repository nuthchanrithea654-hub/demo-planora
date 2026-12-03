# Planora API

Direct API: `http://localhost:5050/api`. Development browser base: same-origin `/api`, forwarded by Vite on port 5173 to Express. Success: `{ "data": ... }`. Error: `{ "error": "message" }`. Delete/logout: 204 with no body. Protected calls require `Authorization: Bearer <accessToken>`. IDs are MongoDB ObjectIds; public slugs are random UUIDs. JSON bodies are limited to 64 KB.

| Method | Path                       | Access                       | Behavior                                                           |
| ------ | -------------------------- | ---------------------------- | ------------------------------------------------------------------ |
| GET    | /health                    | Public                       | API process health (DB connects before startup)                    |
| POST   | /auth/register             | Public, exact Origin         | name, email, password; creates user/session                        |
| POST   | /auth/login                | Public, exact Origin         | email, password; returns user and accessToken, sets refresh cookie |
| POST   | /auth/refresh              | Refresh cookie, exact Origin | Rotates refresh token and returns new session                      |
| POST   | /auth/logout               | Refresh cookie, exact Origin | Revokes current session, clears cookie                             |
| GET    | /auth/me                   | Bearer                       | Current account profile                                            |
| GET    | /events                    | Bearer                       | Own events only                                                    |
| POST   | /events                    | Bearer                       | Create an event                                                    |
| GET    | /events/:id                | Owner                        | Private event details                                              |
| PATCH  | /events/:id                | Owner                        | Replace editable event settings; full validated event body         |
| DELETE | /events/:id                | Owner                        | Transactionally remove event, responses, tasks and notifications   |
| GET    | /public/events/:slug       | Public                       | Published invitation only; no organizer ID or guest list           |
| POST   | /public/events/:slug/rsvps | Public                       | Submit one response per normalized email                           |
| GET    | /events/:id/rsvps          | Owner                        | Guest responses and optional answers                               |
| GET    | /events/:id/tasks          | Owner                        | Event checklist                                                    |
| POST   | /events/:id/tasks          | Owner                        | title, optional done                                               |
| PATCH  | /tasks/:id                 | Owner                        | title, optional done                                               |
| DELETE | /tasks/:id                 | Owner                        | Delete task                                                        |
| GET    | /notifications             | Bearer                       | Latest 100 own notifications                                       |
| PATCH  | /notifications/:id/read    | Owner                        | `{ "read": true }` or false                                        |
| POST   | /contact                   | Public, rate limited         | name, email, subject, message, optional empty website honeypot     |

Event body example:

```json
{
  "title": "A Night in Bloom",
  "description": "An evening together.",
  "category": "Wedding",
  "date": "2027-06-12",
  "time": "18:00",
  "timezone": "Asia/Phnom_Penh",
  "location": "Rose Garden",
  "capacity": 60,
  "host": "Alex",
  "templateId": "petal",
  "accentColor": "#a56c6e",
  "coverStyle": "default",
  "coverImage": "",
  "published": true,
  "rsvpDeadline": "2027-06-10T12:00:00.000Z",
  "rsvpSettings": { "guestCount": true, "dietary": true, "message": true }
}
```

Template IDs: petal, confetti, editorial, afterdark. Category: Wedding, Birthday, Professional, Social, Other. Cover: default, arches, soft, graphic. Cover images must be HTTPS URLs, or empty. Deadline can be empty or an ISO UTC timestamp. Time zones must be valid IANA names.

RSVP example:

```json
{
  "name": "John",
  "email": "john@example.com",
  "status": "going",
  "guestCount": 2,
  "dietary": "Vegetarian",
  "message": "Looking forward to it!"
}
```

Statuses: going, maybe, declined. Guest count includes the respondent (1–100 when going). Server ignores optional fields not enabled by the organizer. When plus-ones are disabled, going reserves exactly one seat. Public success returns only response ID and status. Duplicate email, closed deadline and full capacity return 409. Email-only response changes are not allowed. Server transaction failure returns an error and does not claim success.

400: validation/malformed ID; 401: expired/missing session; 403: disallowed origin; 404: missing or unowned resource; 409: conflicts; 413: oversized body; 429: rate limit; 500: sanitized internal error. A request ID appears in the X-Request-Id response header and structured server logs. No passwords, request bodies, tokens, emails, invitation slugs or connection strings are logged by the request logger.

### Event builder and cover storage

The builder now uses **Event details → Customize design → Publish event**. Next and
Back only change the editor step; they never call the event API. RSVP settings
remain available within Customize design. Both steps save through the existing
create/update endpoints. Saving an already published event preserves its published
status. Incomplete details remain recoverable in the browser draft; server draft
saves retain the existing event validation contract.

Cover selection automatically sends the file once to the authenticated
`POST /api/uploads` endpoint as raw bytes with its image MIME type (not JSON or
multipart). JPG, PNG, and WebP are limited to 5 MiB. The server checks the decoded
image and re-encodes it before sending it to Cloudinary using a server-generated
signed request. MongoDB records the upload owner and persistent URL; event saves
verify ownership. Publishing never uploads again. Object URLs are temporary
previews only and are revoked; they are excluded from saved event data and drafts.
Replaced/removed images use the existing unused-upload cleanup lifecycle.

Configure these **server-only** variables together in `server/.env` locally and
in the Render service environment in production:

- `CLOUDINARY_CLOUD_NAME`: Cloudinary product environment cloud name.
- `CLOUDINARY_API_KEY`: API key for that same Cloudinary environment.
- `CLOUDINARY_API_SECRET`: matching API secret.

Use credentials with permission for signed image upload and deletion. The current
integration needs no unsigned upload preset. Render must be able to reach
`https://api.cloudinary.com`; clients load images from `https://res.cloudinary.com`.
Restart the backend after changing environment variables. Never use a `VITE_`
prefix for these credentials or put them in the React environment. Keep
`VITE_API_BASE_URL` pointing to the existing API and retain the existing client
origin/authentication settings. No files are written to Render's filesystem.

Diagnosis on this checkout: all three Cloudinary variables in the supplied server
environment are missing. The route's intended HTTP 503 configuration explanation
was masked by the generic server error handler, producing “Something went wrong.”
The upload route now returns an actionable configuration response and sanitized
provider failure responses; oversized and unsupported files have specific errors.
The raw-byte frontend request already matched the backend contract.

Automated tests exercise signed storage using a simulated provider and cover
ownership/persistence contracts, plus browser workflow and upload scenarios using
mock API responses. These do not verify real Cloudinary credentials or deployed
Render logs. After configuring storage, upload a photo while signed in, publish,
refresh the public invitation, replace/remove the photo and save again. Confirm
HTTP 201 from uploads and the persistent Cloudinary URL after refreshing.
