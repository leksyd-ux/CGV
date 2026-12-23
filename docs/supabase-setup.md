# Supabase Setup and Verification

This is the operational checklist for connecting the app to Supabase and making
verification work. It does not contain secret values.

## 1. Why the Schema Visualizer was empty

The app was pointed at local PostgreSQL (`household_dev` at `127.0.0.1:5432`),
not the Supabase project. `prisma migrate status` proves which database the app
uses. The Supabase Database view (Tables, Functions, Triggers, Enumerated Types,
Extensions, Indexes, Publications) and the **Schema Visualizer** only show the
project the app is actually connected to.

The Schema Visualizer is under **Database** in the Supabase dashboard (or the
Table Editor's schema view). Once the migrations below run against Supabase, the
`public` tables appear there.

## 2a. Find the two connection strings (click path)

1. Go to `https://supabase.com/dashboard` and open the project.
2. Click the green **Connect** button at the top of the project page.
3. In the Connect modal, open the **ORM** tab (or the **Prisma** option).
4. Copy the two values it shows:
   - **`DATABASE_URL`** — transaction pooler, port **6543**, with
     `?pgbouncer=true&connection_limit=1` already appended.
   - **`DIRECT_URL`** — direct connection, port **5432**.
5. If the values contain `[YOUR-PASSWORD]`, replace it with the database
   password. If you do not know it: **Project Settings (gear) → Database →
   Reset database password**. Resetting changes the password, so update both
   values after.
6. Open `.env.local` in the project root (not `.env.example`) and set exactly:

   ```bash
   DATABASE_URL="<transaction pooler URI>"
   DIRECT_URL="<direct URI>"
   ```

7. Save the file, stop the dev server, and run `npm run dev` again.
8. Run `npm run db:check`. It must print `supabase=yes` for both URLs and
   `pooled=yes` for `DATABASE_URL`. It never prints passwords.

If the Connect button is not visible: **Project Settings (gear) → Database →
Connection string → Connection pooling (transaction)** for `DATABASE_URL`, and
**Direct connection** for `DIRECT_URL`.

## 2b. Environment variables (names only)

Set these in `.env.local` for local development and in Vercel for deployed
environments:

| Name | What it is | Where to get it |
|---|---|---|
| `DATABASE_URL` | Supabase **transaction pooler** URL, port `6543`, with `?pgbouncer=true&connection_limit=1` | Supabase → Project Settings → Database → Connection string → Transaction pooler |
| `DIRECT_URL` | Supabase **direct** or session connection, port `5432`; used by Prisma migrations | Supabase → Database → Connection string → Direct/session |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase API URL (`https://<project-ref>.supabase.co`) | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon key (browser-safe) | Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only service role key. Never expose it to the browser. | Supabase → Project Settings → API |
| `NEXT_PUBLIC_APP_URL` | Public app origin used in auth callback links | Your deployment URL (use `http://127.0.0.1:3000` locally) |
| `FLUTTERWAVE_SECRET_KEY` | Server-only Flutterwave secret | Flutterwave dashboard |
| `FLUTTERWAVE_WEBHOOK_HASH` | Flutterwave webhook signature hash | Flutterwave dashboard |

Email and SMS providers are configured in **Supabase Auth**, not in app code.
The local CLI reads SMTP values from env-var names in `supabase/config.toml`;
hosted projects use the Auth SMTP settings in the Supabase dashboard. The app
never sends OTP codes or confirmation emails itself (R32).

## 3. Apply the schema to Supabase

Use the committed migrations; do not run `prisma migrate dev` against a shared
database.

```bash
# .env.local must point DATABASE_URL and DIRECT_URL at Supabase first
npm run db:validate
npm run db:deploy
npm run db:seed
npm run db:grant-super-admin -- owner@example.com
```

- `db:deploy` applies every committed migration, including
  `20261213090000_enable_rls_deny_public`.
- `db:seed` inserts the six PRD-approved tags (vegetarian, vegan, contains nuts,
  contains gluten, contains dairy, contains egg).
- `db:grant-super-admin` promotes an existing signed-up user to `SUPER_ADMIN` and
  writes an `AuditLog` row. That user can then grant `ADMIN` (R31).
- There is no demo catalog seed: MON-14/DS-20 forbid publishing placeholder
  prices, and Q4 prices are not approved.

## 4. Row-level security (RLS)

The migration `20261213090000_enable_rls_deny_public`:

1. Enables RLS on every `public` app table.
2. Revokes `anon` and `authenticated` table privileges on Supabase.
3. Revokes default privileges for future tables.

The app reads through Prisma with the server database role, which bypasses RLS.
The browser never reads app tables directly (R35, SEC-10). Verify after deploy:

- In the Supabase SQL editor, `select tablename, rowsecurity from pg_tables where schemaname = 'public';` should show `rowsecurity = true`.
- Using the anon key from a script, selecting `User`, `Order`, or `Payment` must
  return an error or no rows. Never use the service role key in a browser.

## 5. Email verification (one-time link)

Supabase Auth handles the one-time link and the 6-digit phone OTP. Do not add a
custom OTP table, generator, or hasher (R32/SEC-06), and never store an OTP code
in the app database.

In Supabase:

1. **Authentication → Providers → Email:** enable email sign-in and
   **Confirm email**.
2. **Authentication → URL Configuration:**
   - Site URL: `NEXT_PUBLIC_APP_URL`
   - Redirect URLs: add `${NEXT_PUBLIC_APP_URL}/auth/callback`
   - The callback already handles `code` and `token_hash` links.
3. **Authentication → Email Templates:** the local config uses
   `supabase/templates/confirmation.html` with subject "Verify your email".
   Keep the one-time `{{ .ConfirmationURL }}`; the link is single-use and
   expires. Configure the same copy in the hosted project's Confirm signup
   template.
4. **Authentication → SMTP:** use Resend SMTP. Host: `smtp.resend.com`, port
   `465`, user `resend`, password is the Resend API key, and the From address
   must be on a verified domain. These are Supabase settings, not an npm
   dependency. The built-in sender is rate-limited and intended for testing.
5. **Local CLI:** `supabase/config.toml` enables confirmations and reads
   `RESEND_API_KEY` and `RESEND_FROM_EMAIL` from `.env.local`. Put the real
   values only in `.env.local`, then run `supabase stop` and `supabase start`.
   With custom SMTP enabled, local Auth sends real mail through Resend instead
   of the local testing inbox.

App behavior:

- Sign-up returns `needsEmailConfirmation` and shows a resend panel.
- An unverified signed-in user can use customer screens, but order creation is
  rejected on the server until Supabase reports `email_confirmed_at` (FR-001).
- Resend is limited to 3 per email per hour in `RateLimit`.
- The callback syncs the app user, writes `AUTH_EMAIL_VERIFIED` to `AuditLog`,
  queues one `WELCOME_SIGNUP` email, and redirects to onboarding or the dashboard.
- The scheduled job sends queued email notifications through Resend REST with an
  idempotency key. Failed sends retry up to three times, then alert admin.
- Email status is derived live from Supabase `email_confirmed_at`; the account
  page shows Verified/Not verified.
- No OTP code or one-time token is stored in the app database. Initiation,
  success, failure, and attempt counts are recorded in `AuditLog`/`RateLimit`
  without PII.

## 6. Phone OTP

- Enable the phone provider in Supabase Auth once Q8 (Nigerian SMS provider) is
  chosen. Do not configure a provider in code.
- The app calls `updateUser({ phone })` to request the code and
  `verifyOtp({ phone, token, type: "phone_change" })` to verify it; Supabase owns
  the code.
- Attempts are stored in `RateLimit`: 5 failures in 15 minutes lock the number
  for 30 minutes; 3 sends per number per hour.
- The verification form shows the attempt count and the lockout state.
- On success, `User.phone` and `User.phoneVerifiedAt` are persisted, and
  `AUTH_PHONE_VERIFIED` is written to `AuditLog`.

## 7. Deleting or resetting test accounts

Never delete a user row directly in the Supabase dashboard (`Authentication →
Users`) to reset a test account. That removes the Supabase Auth identity but
leaves the app's Prisma `User` row with the old `supabaseUid` and unique email or
phone. The next signup gets a new Auth ID, which the app correctly rejects as an
identity conflict.

Use one of these instead:

- **Customer-initiated deletion:** use Account → Delete account in the app. It
  deletes the Supabase Auth user, then runs the FR-049 erasure transaction.
- **Auth user already deleted in the dashboard:** run the scheduled
  reconciliation job (`GET /api/jobs/run` with `Authorization: Bearer
  $CRON_SECRET`) or call `eraseUserData` for the stale Prisma user. The job
  erases local data and retains only records required by R40/FR-049.
- **Full test reset:** erase the stale Prisma user through the FR-049 path, then
  delete any remaining Supabase Auth users for that email through the Supabase
  Admin API, so the next signup starts cleanly.

Both account deletion and reconciliation require `SUPABASE_SERVICE_ROLE_KEY` on
the server. Never expose that key to the browser or commit it to the repository.

## 8. Remaining go-live requirements

- Delivery zones, windows, and per-date capacity (admin data).
- Catalog rows with approved prices (Q4) and approved tags.
- Flutterwave keys and the public webhook URL.
- Background job scheduler that runs at least once a minute (A-28).
- Private storage bucket for claim photos (Phase 1 claims).
- AI provider decision (Q11/Q28) before live tagging or claims.
- Error tracking (PRD 7.7).
