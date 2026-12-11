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

The supplied official logo is used from `public/logo/logo.jpg`.

## Authentication and email

- One sign-in page for admins and exhibitors. The database role determines the workspace; the client cannot select a role.
- Creating an exhibitor sends an invitation by real Nodemailer SMTP. If SMTP fails, the record stays created; the organizer can resend the invitation.
- The invitation opens a two-step activation screen: view/copy the 24-character temporary password, then paste it and choose/confirm a permanent password (6–256 characters). The temporary password is derived from a high-entropy private link and is not a separate second authentication factor. The server verifies the link and temporary password before establishing a session. The link expires in seven days and cannot be reused after successful setup.
- Existing exhibitors without a password can activate via invitation, Forgot password, or manual credentials from the organizer. An established exhibitor's ordinary reminders and welcome resend link to normal sign-in without changing their password. Password reset links are issued by Forgot password or the organizer's Send password reset link button. Existing credentials stay valid until a successful reset. Session credential version checking invalidates old sessions. Old sessions from the previous version must sign in again.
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

## Latest UI and manual account access update

- Brand image: `public/logo/logo.jpg` (included). Desktop sign-in is split into expo information and a single sign-in form; mobile stacks the sections. Reduced-motion preference is respected.
- Admin → Exhibitors → open account → Review & status → Manual account access → Generate temporary password. Copy the credentials and share privately. The generated 24-character password expires in seven days, is stored only as a hash and forces password setup before a session is issued. Issuing it replaces the old password and revokes existing sessions/invitations. Use only when intended.
- To create without email, uncheck Send invitation email; the new account opens so credentials can be generated. Existing SMTP invitations and reset links remain available.
- Minimum permanent password length is six characters for admin initialization and exhibitor setup. A longer unique password is strongly recommended.
- Login rate-limit checks and user lookup now run concurrently. Dashboard branding availability reads no longer write inventory on every request. No measured latency guarantee.
- Next.js dependency and lockfile unchanged. Existing dependency audit warnings are not resolved by this update.
- Run `npm ci`, `npm test`, `npm run build`; optionally run `npm run test:auth:e2e` only against a disposable local `_test` database. No database migration is needed for the optional password fields.

## Final workspace update — Form B, Drive links and badges

- Admin and exhibitor share a responsive workspace shell, with an independently scrollable dark sidebar, Nepal Wood red active states, original `public/logo/logo.jpg`, mobile drawer and top-right notifications. Exhibitor navigation separates profile, fascia (Shell only), extras, Form B, Form C (Bare only), branding, badges, guidelines and order summary; the dashboard includes an actionable checklist. Allocation gating remains in place.
- Form B is rebuilt from the supplied two-page 2025 reference. Company/contact/address/hall/stall data come from the company profile and organizer allocation; designation, telephone and date are editable. Build-up/show power have independent phase selections, kW, INR rates/amounts and explicit USD references. Generator packages, lighting connections, the existing configurable tax and bank details are retained. INR remains the billing currency. Existing 2027 event dates are unchanged. Organizer Review & status includes received/refund amounts and the recorded-by name (not a cryptographic signature or payment processing).
- Design, electrical and artwork PDF/JPEG uploads remain available. Google Drive sharing URLs are alternatives; the exhibitor must grant the organizer viewing access. The server validates the HTTPS Drive hostname/path and never downloads the linked content. Design link changes trigger re-review for previously approved Bare designs. Exports include the new fields.
- Exhibitor badges: staff registration (up to 50 people per exhibitor; name, designation, optional email), save/edit/remove, organizer-only badge directory, individual exhibitor print/Save as PDF page and Excel registration report. Printing requires active status and stall allocation. Badges are printable identification cards, not a QR gate-pass validation system.
- Existing database records are compatible: new fields are optional, legacy power phase is the fallback, and new badge registration uses an owner-only API. No migration or re-seed is needed for existing users. Existing email/manual credentials, login, pricing, allocation, imports, and reports remain in the source. Password limits and dependency lockfile were not changed in this update.
- The supplied Form B reference is stored in `reference/` for internal review. Verify event-year dates, applicable tax and bank details in Settings before distributing to exhibitors. Keep `.env.local` and database backups outside archives and Git.

### Local verification before deployment

```bash
npm ci
npm test
npm run build
npm run dev
```

Check both roles, mobile menu, Form B with different phases, a generator-only request, a Drive-only design, administrator viewing of the link and re-review, badge save/edit/remove, badge print preview, and the badge and power Excel exports. Test existing invitation and manual temporary-password login workflows again before pushing. The sandbox has no cached npm dependencies and could not run the full Next.js build, MongoDB integration, live SMTP or responsive browser tests.
