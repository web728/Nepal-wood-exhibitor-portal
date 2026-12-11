# Nepal Wood Exhibitor Portal — updated source

This update is based on the latest TypeScript / Next.js archive, not an earlier portal. Existing business data, event dates, pricing, inventory, report definitions, profile/requirements forms, CSV/XLSX import, settings and operational information remain in the source. The existing palette is retained. The root URL now opens the common sign-in screen (or the appropriate workspace for a valid session).

## Setup (Windows Git Bash)

Use Node.js 22.16+ or Node.js 24, MongoDB and Gmail / Google Workspace SMTP. Back up your existing project and database first. Install this source in a new folder or replace source files only, preserving your private configuration and database directory.

```bash
npm ci
```

Copy your existing `.env.local` to the updated folder. If you do not have one, copy `.env.example` and fill in the values. Keep your existing `MONGODB_URI`, `MONGODB_DB` and `SESSION_SECRET` to use the existing database and existing invitation links. Do not upload secrets or your MongoDB data directory.

```env
PORTAL_BASE_URL="http://localhost:3000"
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="465"
SMTP_SECURE="true"
SMTP_USER="your-workspace-email@example.com"
SMTP_PASS="your-google-app-password"
EMAIL_FROM="Nepal Wood Expo <your-workspace-email@example.com>"
```

`GMAIL_SENDER` / `GMAIL_USER` / `GMAIL_EMAIL` and `GMAIL_APP_PASSWORD` are supported as fallback aliases. SMTP_USER/SMTP_PASS have priority. Old EMAIL_TRANSPORT=outbox is ignored; no fake sending path remains. Gmail must permit app passwords, and the From address must be the authenticated account or an authorized alias. Use your publicly reachable HTTPS portal URL in PORTAL_BASE_URL before inviting external exhibitors. Localhost links are only useful on the same computer.

For the existing local MongoMemory development server only: stop the old process before backing up or moving `.mongo-memory`; keep that directory in the original project or copy it safely to the new folder. Run `node scripts/dev-db.mjs` in the folder holding the data in a separate terminal, then retain `MONGODB_URI=mongodb://127.0.0.1:47017`. This is not intended as a production database. If using an external MongoDB already, do not start another database.

```bash
npm run db:indexes
# Only if creating or deliberately resetting the administrator:
npm run db:init-admin
npm run mail:check
npm run dev
```

Open http://localhost:3000. `mail:check` verifies SMTP credentials without sending mail. To send one test message to your own inbox, use `npm run mail:check -- your-own-email@example.com`.

Place the official logo at `public/logo/logo.png`; the supplied archive contained no logo image, so a text fallback is used until you add it.

## Authentication and email

- One sign-in page for admins and exhibitors. The database role determines the workspace; the client cannot select a role.
- Creating an exhibitor sends an invitation by real Nodemailer SMTP. If SMTP fails, the record stays created; the organizer can resend the invitation.
- The invitation opens a two-step activation screen: view/copy the 24-character temporary password, then paste it and choose/confirm a permanent password (12–256 characters). The temporary password is derived from a high-entropy private link and is not a separate second authentication factor. The server verifies the link and temporary password before establishing a session. The link expires in seven days and cannot be reused after successful setup.
- Existing exhibitors without a password must activate via their invitation or Forgot password. An established exhibitor's ordinary reminders and welcome resend link to normal sign-in without changing their password. Password reset links are issued by Forgot password or the organizer's Send password reset link button. Existing credentials stay valid until a successful reset. Session credential version checking invalidates old sessions. Old sessions from the previous version must sign in again.
- Password hashes use scrypt. Link/session tokens are stored as keyed digests; raw temporary passwords are not saved in the database. The invitation URL is private, not a public share link.
- SMTP accepted means the provider accepted the message, not guaranteed inbox delivery. Historical outbox records are marked Legacy / not sent in the email log. Forgot password shows a generic response to avoid directly exposing whether an account exists; failed deliveries are visible to the organizer in the log when logged successfully.

## UI and performance

Responsive navigation and forms, top-right status notifications for API actions, specific email failure/partial-success feedback, Excel download progress, async password hashing, pooled SMTP, bounded bulk reminder concurrency, parallel initial portal loads and a requirements-save guard. System fonts replace remote font fetching. Existing email template edits and organizer settings are preserved.

SMTP and MongoDB requests still depend on network latency; bulk imports, mail batches, reports and uploads can exceed two seconds. The UI shows progress immediately rather than falsely claiming completion. This package does not claim measured sub-two-second latency.

## Verification

```bash
npm run test:unit
npm run typecheck
npm run lint
npm run build
npm start
```

`npm run test:integration` needs a MongoDB binary and test dependencies. `npm run test:auth:e2e` runs against a locally running app configured with an isolated database ending `_test`; it inserts only temporary test users/links, never sends email, and cleans its test records. The existing `npm run test:e2e` expects a seeded database and admin credentials in the environment.

In the editing environment, all 17 unit tests passed and all 68 TypeScript/TSX source files passed syntax parsing. Full dependency installation failed with DNS/network errors (EAI_AGAIN). Thus the Next.js build, full typecheck, browser layout, MongoDB integration and actual SMTP delivery have not been verified here. See TEST-RESULTS.txt. Before inviting real exhibitors, run the commands above and verify a test account end to end. Existing database business rules should also be checked against organizer-approved 2027 values.

This source archive excludes `.mongo-memory`, build caches, dependencies and credentials. It does not contain your live database or uploaded exhibitor files.
