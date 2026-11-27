# Verification and acceptance

## Executed in this upgrade

- Production Vite build: passed after feature module moves and lazy routes.
- ESLint: passed.
- 30 Node/Supertest regression tests: passed with isolated Mongoose doubles.
- Editor diagnostics: no errors at the validation checkpoint.
- Browser demo at 320px: create and publish customized birthday event, open public invitation, submit guest RSVP, return to organizer guest list, create task, reload and verify persistence. Passed with no page errors and document width 320px.
- Connected mode with browser API doubles: protected route redirects to Login, successful login renders dashboard and notifications, public RSVP conflict shows an error without false success. No authentication tokens were written to localStorage.
- Responsive route sweep: 10 routes at 320, 768, 1280 and 1600 pixels (40 checks), no document horizontal overflow.
- Mobile navigation: open menu, follow Features link and check sticky header; passed without horizontal overflow at 320px.

Model doubles verify application conditions and operations, not a real database's transaction implementation. API tests deliberately include sanitized internal-error handling, so an expected structured error log appears once in test output.

## Required before production acceptance

1. Configure a dedicated Atlas test database and distinct server JWT secrets.
2. Register two different organizer accounts. Create and edit an event under account A, and verify B cannot read/edit/delete it or access its tasks, guests or notifications.
3. Publish, open the guest invitation from a second device and submit Going, Maybe and Not Going responses. Verify owner-only notification, unread/read controls and statistics after the next poll.
4. Send duplicate responses and concurrent Going requests near capacity. Confirm attendance never exceeds capacity, each accepted response creates one notification, and failed transactions create neither RSVP nor notification.
5. Set an expired RSVP deadline and verify a 409 response. Disable optional questions and ensure crafted extra answers are discarded.
6. Test login, refresh rotation, old refresh token replay, logout, expired access token and HTTPS cookie behavior on the final same-site domains.
7. Disconnect the API during save, login, RSVP and contact submission. Verify no false success, loading clears, errors are useful and retry is possible.
8. Submit a real contact message and verify it is private in MongoDB. There is no administrator retrieval UI yet.
9. At 320, 375, 768, 1280 and 1600 pixels, inspect every route for overflow and legibility; inspect both editor preview sizes and the calendar.
10. Use keyboard-only navigation, skip link, menu Escape/focus behavior, browser back/forward and reduced-motion settings.
11. Verify fresh load and refresh of nested routes on the deployed static host.
12. Confirm invalid legacy local data is backed up when storage is writable. Confirm switching connected mode on/off does not overwrite the legacy store.

## Development-network fix verification

- Fixed Vite 5173 with strictPort and configurable LAN binding; tested an attempted listen while 5173 was occupied. It failed explicitly, with no 5174 fallback.
- Final listener inspection: one Vite process on 5173, one Express process on 5050, no 5174 listener.
- Real `/api/health` through localhost and LAN Vite URLs: HTTP 200 from Express.
- Real anonymous refresh through both permitted origins: HTTP 401 (session required), not CORS/CSRF failure. Untrusted and localhost:5174 origins: HTTP 403.
- 34 API/configuration tests passed, including new exact-origin CORS/CSRF and strict-port configuration regressions.
- Nine Chrome browser checks passed: paired screenshots at all five requested viewports, mobile menu/Escape focus, real same-origin API connectivity, responsive public pages, and intentional authenticated navigation using session doubles. Screenshot pixel differences: zero after style/font readiness; screenshots use reduced motion and matching isolated state.
- First comparison attempt found test readiness timing and device clipping; readiness checks and targeted responsive CSS corrected those issues before the final pass.
- Repeated anonymous live refresh attempts initially triggered the existing auth rate limit. Browser UI tests now use controlled session doubles; the rate limit remains unchanged. Only the verification backend instance was restarted to clear its temporary in-memory limiter state.
- No application data or user browser storage was cleared; schemas and JWT operations were unchanged.
- Manual checks still required: the user's actual Safari/VS Code preview zoom/session/URL, and another physical device on the Wi-Fi network. LAN browser automation ran on this Mac against its LAN IP.
