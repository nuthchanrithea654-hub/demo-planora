# Planora refinements and integrations

Implemented locally on 2026-11-27. No push, deployment, production database operation, or live provider request was performed. The supplied attachment was read without editing it. No screenshot attachment was available for an exact reference comparison.

## Changes and causes

The literal Unicode `✳` could be rendered as a colored emoji by platform fonts. Remaining dashboard, calendar, task, and builder decorations now use a shared eight-point [SignatureStar](../src/components/SignatureStar.jsx) SVG with `currentColor`, proportional sizing, and decorative accessibility attributes. Existing functional icons/logos remain intact. Invitation attribution remains “Created with Planora” without a symbol.

Soft Bloom previously applied `filter: blur(14px)` to cover shapes. A reusable [BloomArtwork](../src/components/BloomArtwork.jsx) SVG replaces that path, with crisp petals/leaves and theme-derived color. Both preview and public invitations use the same [InvitationDesign](../src/components/InvitationDesign.jsx). The contact form has a narrower column, smaller padding and textarea, a 1120px maximum container, and a stacked mobile layout; contact submission is unchanged.

Cover uploads now offer JPG/PNG/WebP selection, a local object URL preview, explicit upload/loading feedback, errors, replacement/removal, and the existing HTTPS URL alternative. The authenticated server decodes and validates the actual image with Sharp (5 MiB / 25-megapixel limits), normalizes to WebP without metadata, and uses signed Cloudinary requests. MongoDB stores URLs and owned upload references. A durable upload record precedes the provider request so even ambiguous failures retain a cleanup identifier. A separate cleanup script removes unused assets after a grace period; it must be scheduled before enabling uploads in production.

Recovery adds login → forgot-password → emailed reset link → new password confirmation → sign-in. The server stores only a token hash with a 20-minute expiry, atomically consumes the token in a transaction, keeps the existing password rules, revokes refresh sessions, and increments a version checked by access tokens and refresh sessions. This prevents a pre-reset login/refresh race from reviving an old session. IP/email rate limits, generic responses, bounded provider calls, response timing padding, and a frontend no-referrer policy are included.

RSVP submission still commits the RSVP/capacity/organizer notification transaction first. An awaited, bounded shared email service then requests a status-specific HTML/text confirmation. Templates escape supplied text and show the event wall-clock time with its IANA timezone. Duplicate submissions cannot send again. Provider acceptance, failure, and unavailability are distinguished; accepted is not a claim of inbox delivery. RSVP success survives email/provider/status-storage failures.

## Configuration and deployment preparation

See [development setup and operational details](./development.md#cover-photos-recovery-and-rsvp-email) and the [backend environment example](../server/.env.example).

- Render backend only: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
- Render backend only: `EMAIL_PROVIDER_API_KEY` (Resend), `EMAIL_FROM` (verified sending domain), `PUBLIC_APP_URL` (exact HTTPS frontend origin).
- No new Vercel frontend variables; never put these secrets in `VITE_*` variables.
- Before enabling uploads, schedule the documented cleanup job in a backend worker/cron. It is provided locally, not provisioned automatically.
- Verify the Resend domain and Cloudinary permissions. Test actual provider acceptance/delivery, image upload/replacement/cleanup, reset expiry/replay/concurrency, and existing auth/publish/RSVP flows in staging with an Atlas replica set.
- Review the local changes and deploy manually when ready. Existing Vercel proxy, Render settings, ownership rules, password minimum, and production records were not changed.

## Validation and limits

- ESLint, production build, and backend syntax checks passed.
- 54 unit/API tests passed using mocked database/provider interactions. Coverage includes file decoding/type/size, upload authorization and asset ownership, token hashing/expiry query/reuse rejection, password hashing and session invalidation, existing login/registration/refresh flows, email acceptance/failure, all RSVP statuses, duplicate prevention, and organizer notifications.
- 18 Chrome browser checks passed; six existing LAN-dependent checks were skipped. The live Express proxy check was excluded because no backend was running.
- Browser coverage includes all eight original responsive viewport sizes, mobile menu/focus, RSVP radios, SVG stars, all four Bloom theme colors, contact proportions, photo preview/validation/replacement/removal/provider-error UI, and password recovery confirmation.
- Screenshots were captured; desktop Contact and mobile Bloom/RSVP were visually reviewed. No physical iPhone, Safari, actual email delivery, live Cloudinary upload, or real MongoDB transaction/concurrency validation is claimed.
- Provider credentials are not configured locally. Uploads explicitly report unavailable; password recovery reports unavailable; ordinary RSVP storage remains enabled with email unavailable.
- Email delivery webhooks and automatic retries are not implemented. Interrupted requests can leave `pending`; a timeout may be ambiguous. Review provider logs before a manual retry and preserve the idempotency key. Configured acceptance is tracked, not inbox delivery.

## Files changed or created in this refinement round

| File | Change |
| --- | --- |
| [SignatureStar.jsx](../src/components/SignatureStar.jsx) | New reusable SVG signature |
| [BloomArtwork.jsx](../src/components/BloomArtwork.jsx) | New theme-colored floral SVG |
| [CoverImageField.jsx](../src/components/CoverImageField.jsx) | New photo selection/upload UI |
| [InvitationDesign.jsx](../src/components/InvitationDesign.jsx) | Shared Bloom rendering |
| [Studio.jsx](../src/features/dashboard/Studio.jsx) | SVG signature decorations |
| [Calendar.jsx](../src/features/calendar/Calendar.jsx) | SVG signature decoration |
| [Tasks.jsx](../src/features/tasks/Tasks.jsx) | SVG signature decoration |
| [Builder.jsx](../src/features/events/pages/Builder.jsx) | Upload integration and SVG choice |
| [AuthPage.jsx](../src/features/auth/AuthPage.jsx) | Forgot-password link |
| [PasswordRecovery.jsx](../src/features/auth/PasswordRecovery.jsx) | New recovery/reset forms |
| [Contact.jsx](../src/features/contact/Contact.jsx) | Shorter message field |
| [App.jsx](../src/App.jsx) | Recovery routes |
| [apiClient.js](../src/services/apiClient.js) | Binary image bodies; existing JSON/auth flow preserved |
| [main.css](../src/styles/main.css) | SVG, contact, upload, and recovery styles |
| [index.html](../index.html) | No-referrer policy |
| [env.js](../server/src/config/env.js) | Optional provider configuration validation |
| [models/index.js](../server/src/models/index.js) | Reset/version, upload reference, and email status fields |
| [middleware/auth.js](../server/src/middleware/auth.js) | Reset-related access version checks |
| [routes/auth.js](../server/src/routes/auth.js) | Recovery registration and session version checks |
| [routes/passwordRecovery.js](../server/src/routes/passwordRecovery.js) | New secure recovery endpoints |
| [routes/events.js](../server/src/routes/events.js) | Owned upload references and post-save email |
| [routes/uploads.js](../server/src/routes/uploads.js) | New authenticated upload endpoint |
| [services/images.js](../server/src/services/images.js) | Image decoding and Cloudinary integration |
| [services/email.js](../server/src/services/email.js) | Shared bounded Resend integration |
| [email/templates.js](../server/src/email/templates.js) | Separate HTML/text templates |
| [server.js](../server/src/server.js) | Upload model initialization |
| [validators/index.js](../server/src/validators/index.js) | Recovery and upload-reference validation |
| [cleanup-images.js](../server/scripts/cleanup-images.js) | Durable orphan cleanup script |
| [api.test.js](../server/tests/api.test.js) | Auth-version lookup fixtures |
| [integrations.test.js](../server/tests/integrations.test.js) | New integration/security regressions |
| [refinements.spec.js](../tests/browser/refinements.spec.js) | New browser regressions |
| [server/.env.example](../server/.env.example) | Documented placeholders only |
| [package.json](../package.json) | Sharp runtime dependency |
| [package-lock.json](../package-lock.json) | Dependency lock update |
| [development.md](./development.md) | Configuration and operational documentation |
| [implementation-report.md](./implementation-report.md) | This implementation report |
