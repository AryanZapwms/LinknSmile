# LinknSmile — Handover

## Start here

**What this is.** LinknSmile is an online marketplace. Many small sellers sell local and
handmade products, and some offer services. Customers buy online or pay cash on delivery.
Admins approve sellers and products. The same code runs as a separate website for each
country: India (linknsmile.com, live) and UAE (ae.linknsmile.com, not taking payments yet).
It is one Next.js app with a MongoDB database, running on one server.

**Do these 5 things first.**

1. **Change all leaked passwords and keys.** Real database, login, Gmail, Razorpay and
   Cloudinary secrets are in the public git history, and so is India's `CRON_SECRET`.
   Change each one at its provider, then update the server's `shared/.env` files (§8, items 1–2).
2. **Check that India can take online payments.** Make sure the server uses **live** Razorpay
   keys, not test keys, and that the Razorpay webhook is set up (§8, item 3; `Deployment.md`).
3. **Check that seller earnings are released.** `/api/cron/clear-pending-funds` must run
   once a day. If nothing calls it, sellers can never withdraw their money (§7, Cron jobs).
4. **Get access to every account in your own name.** This includes GitHub, the server,
   CyberPanel, the domain, MongoDB, Razorpay, Gmail and Cloudinary (§9). Do this before the
   previous owner leaves.
5. **Set up backups.** No backups of the databases or images are documented (§8, item 26).

**Be careful:** every merge to `main` deploys to India **and** UAE at once (§6).

**What to read next, in this order.**

1. This file, §2 (what works and what doesn't) and §8 (problems).
2. `LINKNSMILE_SYSTEM_DESIGN_AND_DEPLOYMENT.md`, before you touch the server.
3. `Deployment.md`, for how deploys and rollbacks work.
4. `README.md`, the best overview of the code. §3 below lists the parts that are out of date.
5. `docs/runbooks/razorpay-payment-alerts.md`, for when a payment goes wrong.

Use `PROJECT_SOURCE_OF_TRUTH.md` as a reference only, not to read end to end. Where any document
and the code disagree, trust the code.

---

Prepared: 2026-12-24, from the `main` branch at commit `b228569` (last commit 2026-10-16).
Repository: https://github.com/AryanZapwms/LinknSmile

**How this was written.** Everything here comes from reading the repository: the code, the
config, every document in it and the full git history of all branches. Nothing was checked on the
live servers, the hosting panel, MongoDB or any third-party dashboard. Where something could not
be checked from the repository, it says **Not confirmed**. Tests and the build were **not run**
for this handover, because they need dependencies installed and the brief was to create only
this file.

No passwords, keys or tokens are written here, only their names and where they are set.

---

## 1. Project summary

LinknSmile is an online marketplace where many small sellers ("vendors") sell local and
handmade products, and, since October 2026, list services too.

- **Customers** browse products and shops, add to cart, pay online or by cash on delivery,
  track orders, review products and save favourites.
- **Vendors** apply, sign an MOU, get approved by an admin and pay a yearly subscription.
  They then list products (each product is approved by an admin), fulfil orders, run discount
  coupons, write posts for their shop page and withdraw their earnings from a wallet.
- **Admins** approve vendors and products and manage categories, banners, blogs, reviews,
  payments, tax, payouts and the Services page.

The same code runs as **separate copies per country**. Each copy has its own website, database
and server process.

| Country | Website | State |
|---|---|---|
| India | https://linknsmile.com | Live, the main market (Razorpay payments, INR, English + Hindi) |
| UAE | https://ae.linknsmile.com | Deployed. Tap payments not live yet (see §8). |
| Qatar / Saudi Arabia | qa./sa.linknsmile.com | Not started (only planned in docs) |

There is also a **mobile app (Expo/React Native)**. Its backend API lives in this repo
(`app/api/mobile-auth/*`, `app/api/app-config`, `lib/contracts/`, documented in
`docs/mobile-api.md`). **The app's own source code is not in this repo.** Where it lives is Not
confirmed.

---

## 2. Current status

### Completed (code is on `main`, with proof)

| Feature | Proof in code |
|---|---|
| Storefront, cart, checkout, orders | `app/products`, `app/cart`, `app/checkout`, `app/api/orders`, `lib/pricing.ts` |
| Login with email/password + Google, OTP sign-up, password reset | `lib/auth-options.ts`, `app/api/auth/*` |
| Razorpay payments incl. **webhook** for closed tabs | `app/api/razorpay/{create-order,verify-payment,webhook}`, `lib/razorpay-fulfillment.ts`, runbook in `docs/runbooks/` |
| Cash on delivery with idempotency key | `app/api/orders/route.ts` |
| Vendor onboarding, MOU acceptance + admin reminders | `app/vendor-apply`, `app/vendor/mou`, `lib/vendor-mou-tracking.ts` |
| Vendor yearly subscription, grace period, hiding expired shops after 30 days | `lib/vendor-subscription-status.ts`, `app/api/cron/vendor-subscription-sweep`, `lib/storefront-visibility.ts` |
| Wallet / double-entry ledger / payouts | `lib/services/ledger-service.ts`, `lib/models/{wallet,ledger,payout}.ts`, `app/api/cron/clear-pending-funds` |
| Admin read-only vendor finance tab | `lib/vendor-finance.ts`, `app/admin/vendors/[id]/FinancePanel.tsx` |
| Vendor coupons, bulk CSV upload, reviews and replies | `app/vendor/coupons`, `app/api/vendor/products/bulk-upload`, `public/templates/product-bulk-upload-template.csv` |
| Shop page: store type, logo/banner, posts grid | `lib/shop-*.ts`, `components/shop/*` |
| Services page with categories and featured vendors (last feature, PR #87) | `app/services`, `lib/services-page.ts`, `app/admin/services` |
| Order status history | `lib/order-status-tracking.ts` |
| Tax/VAT computation (flat rate per country) | `lib/pricing.ts`, `PlatformSettings.taxRatePercent` |
| Translation: English + Hindi/Arabic, right-to-left layout | `messages/{en,hi,ar}.json` (2,268 lines each), `lib/i18n-config.ts` |
| Mobile API (token login/refresh, contracts, push via Expo) | `app/api/mobile-auth/*`, `lib/contracts/`, `lib/services/push-notification.ts` |
| Automated deploy + rollback per country | `.github/workflows/*`, `scripts/deploy/*`, `ecosystem.config.js` |
| Integration tests | 34 files in `tests/` (Vitest + in-memory MongoDB), run in CI |

### Partly done

| Item | What exists | What is missing |
|---|---|---|
| Tap Payments (UAE/Qatar/Saudi) | Code complete: `lib/payments/tap.ts`, `app/api/tap/*`, `app/api/vendor/subscription/tap/*` | Never tested end to end. No real Tap account: sign-up needs a GCC phone number (`MULTI_COUNTRY_REQUIREMENTS.md` §1). |
| UAE deployment | Server, DB, SSL, PM2 process, workflows (`deploy-ae.yml`) | Real Tap key, UAE analytics IDs, UAE image storage, UAE cron jobs, UAE-specific content (`LINKNSMILE_SYSTEM_DESIGN_AND_DEPLOYMENT.md` §10) |
| Category pages `/categories/[slug]` | Page shows a title only | `app/categories/[slug]/page.tsx:24` has `TODO: fetch and render products`. The four footer links (`components/footer.tsx:86-89`) lead to these empty pages. |
| Translation of the admin panel | — | `app/admin/**` is English only, on purpose. Hindi/Arabic files never had a native-speaker review. |
| Tax for GCC | Rate is charged | No VAT numbers, invoices or e-invoicing; legal status not confirmed (`MULTI_COUNTRY_REQUIREMENTS.md` §2) |
| Push notifications | Code present | Off unless `PUSH_NOTIFICATIONS_ENABLED=true`; whether it is on in production is Not confirmed |
| End-to-end tests | 3 Playwright smoke tests in `e2e/` | Not run in CI; no checkout/admin/vendor coverage |

### Not started

- Qatar and Saudi Arabia deployments.
- Address book `country` field (`lib/models/address.ts` has none), needed for non-India customers.
- Merging the two email modules and the two mobile-login schemes (see §8).
- Local bank-format validation for GCC vendor payouts (`MULTI_COUNTRY_REQUIREMENTS.md` §4).

### Open branches (on GitHub, not merged into `main`)

| Branch | State |
|---|---|
| 9 × `dependabot/*` | Dependency update PRs, not merged. One upgrades React 18→19 (`react-dom-19.2.8`), so test it before merging. |
| `chore/local-ui-updates` (2026-06-09) | 1 commit of UI changes to header/footer/cart. Probably superseded; Not confirmed. |
| `feat/inventory-reservation` (2026-06-05) | The feature itself is already on `main` (`03778d4`); this branch looks stale. |
| `fix/cart-guest-merge` (2026-06-06) | Guest-cart merge fix, 2 commits, not merged. Whether it is still needed is Not confirmed. |
| ~25 other branches | Already merged; safe to delete after checking. |

No stashes, uncommitted changes or unpushed commits were found **in this checkout**. It is a
fresh clone, so anything left only on the previous owner's own computer would not appear here
(see §10).

---

## 3. List of all documents

| Path | What it covers | State |
|---|---|---|
| `README.md` | Full overview: stack, structure, env vars, auth, API list, models, admin/vendor portals, payments, tax, i18n, deployment, known issues | **Mostly up to date** (last edit 2026-10-16), but some parts are outdated: it says there is **no Razorpay webhook** (§12, §18; there is one); it says the **UAE data bug is unresolved** (§15, §18; it was fixed, see below); it says debug logging is live in `middleware.ts` and the NextAuth route (it is gone); it says testing is Playwright only (there are 34 Vitest tests in CI); it lists `/admin/payment-settings` and `/admin/promo-bar` (actual: `/admin/settings`, `/admin/promos`) and `app/product/[id]` (actual: `app/products/[id]`). Its footer still says "as of 2026-09-11". |
| `PROJECT_SOURCE_OF_TRUTH.md` (262 KB) | The most detailed architecture and decision log: modules, models, flows, security findings, known issues, change-impact map | **Partly outdated.** Last full check 2026-08-13, partial re-checks up to 2026-08-31. Says "No Razorpay webhook" (§16 item 19) and lists only Playwright tests (§13), both now wrong. Does not cover anything from September–October (webhook, mobile API, MOU tracking, finance tab, posts, Services page). Contains a few broken (non-UTF-8) characters. |
| `DOCUMENTATION.md` | An older copy of the README (June 2026) | **Outdated.** Wrong routes, Razorpay-only, lists `MIGRATION_SECRET` which no code uses. |
| `LinknSmile_Documentation.docx` | Project documentation in Word, "Version 1.0, June 2026" | **Outdated**: before multi-country, Tap, posts, services. |
| `LinknSmile_API_Reference.docx` | API reference in Word, "Version 1.0, June 2026" | **Outdated**: many routes added since; no mobile, Tap, services or posts APIs. |
| `Deployment.md` | How CI/CD deploy and rollback work, one-time server setup, Razorpay webhook setup, GitHub secrets | **Up to date for India**; it does not describe UAE (see the next two docs). Contains the SSH host/port/user. |
| `LINKNSMILE_SYSTEM_DESIGN_AND_DEPLOYMENT.md` | Server layout (nginx + OpenLiteSpeed + PM2), onboarding a new country, infra gotchas, debugging playbook, open infra items | **Up to date** as of Sept 2026. Read before touching the server. |
| `LINKNSMILE_UAE_DEPLOYMENT.md` | Session log of the UAE setup (Aug 27–28), SSL, `.env`, the UAE data bug | **Outdated** on the bug: §7/§8 say "unresolved"; it was fixed afterwards. |
| `00_LINKNSMILE_SYSTEM_DESIGN_AND_DEPLOYMENT.md` | Investigation report of the UAE data-leak bug (despite its file name) | **Contradicts itself**: the header says "UNRESOLVED", the last section says "✅ RESOLVED". The resolution is the current truth: an OpenLiteSpeed `extprocessor` name collision. |
| `MULTI_COUNTRY_REQUIREMENTS.md` | Business blockers for UAE/Qatar/Saudi: Tap, VAT, i18n, support contacts, bank formats | **Partly outdated** (2026-08-31): still lists the UAE bug as the top blocker. Tap/VAT open items still valid. |
| `SECURITY_FIXES_SUMMARY.md` | Plain-English summary of 8 security fixes and a wallet data correction (Aug 2026) | **Historical**, marked superseded in its own header. |
| `CRON_SETUP_REMINDER.md` | How to schedule the daily vendor fund-release job | **Possibly outdated**: whether the job has been scheduled since is Not confirmed. Mentions a deleted route `cron/clear-funds`. |
| `CLAUDE_CODE_RULES.md` | Rules for AI-assisted changes (one fix per session, no secrets, money-code care) | **Current** as process guidance. Points to `SECURITY_VERIFICATION_REPORT.md`, which was never committed. |
| `WEBSITE_FEATURES_REFERENCE.md` | Feature list of the **Nezal** website (a different project) | **Belongs to another project.** It never mentions LinknSmile. Probably committed here by mistake. |
| `docs/mobile-api.md` | API guide for the mobile app developers: auth, tokens, errors, endpoints | **Up to date** (2026-10-06). Backed by `tests/contracts.test.ts`. |
| `docs/runbooks/razorpay-payment-alerts.md` | What each payment alert log line means and what to do | **Up to date** (2026-10-05). |
| `.env.example` | India env template | **Incomplete**: missing `TAP_SECRET_KEY`/`PAYMENT_GATEWAY`, `PUSH_NOTIFICATIONS_ENABLED`, `EXPO_ACCESS_TOKEN`, `MOBILE_*`, `ADMIN_EMAIL`, currency/locale/tracking vars; still lists unused `MIGRATION_SECRET`. |
| `.env.ae.example` | UAE env template, commented | **Mostly up to date**; missing the push/mobile vars. |
| `nginx/ae.linknsmile.com.conf` | Template nginx block for UAE | **Outdated**: the real setup is nginx SNI passthrough → OpenLiteSpeed (see system design doc §3). |
| `Dockerfile`, `vercel.json` | Docker image (pnpm-based) and Vercel cron schedule | **Not used** by the live setup. `vercel.json` schedules never run. |
| Code comments | Many files start with a long header comment explaining the why (e.g. `ecosystem.config.js`, `lib/env.ts`, `app/api/razorpay/webhook/route.ts`, `lib/services/push-notification.ts`) | Current; often more reliable than the docs. |
| No Postman or Swagger collection, and no diagram files, exist in the repo. | | |

**Junk files at the repo root** (accidental, safe to delete after a look): `how HEAD --name-only`
(saved output of a git command), `npx` and `~cls` (saved terminal output).

---

## 4. Missing documentation

1. **A single, current "where everything is hosted" page**: which accounts (MongoDB Atlas,
   Cloudinary, Razorpay, Google OAuth, Gmail, Sentry, GTM, Meta Pixel, Google Ads, Expo, domain
   registrar, VPS provider) exist, and who owns the login for each.
2. **Live crontab contents.** Which jobs are actually scheduled, for India and for UAE.
3. **India's web-server (OpenLiteSpeed/CyberPanel) config.** UAE's is described in the docs; India's
   was set up by hand and is not in the repo.
4. **Backups and restore**: none described anywhere (MongoDB backups, uploaded images, `shared/.env`).
5. **The mobile app**: where its code is, how it is built and published (Expo/EAS, store accounts).
6. **Admin how-to for non-developers**: approving vendors, payouts, subscription extensions.
7. **API collection** (Postman/OpenAPI) for the web API; only the mobile part is documented.
8. **Data model diagram**: models are only listed in text.
9. **A changelog or release notes** since September (the README tracks features but not dates).
10. **`SECURITY_VERIFICATION_REPORT.md`**, which `CLAUDE_CODE_RULES.md` refers to and which was never committed.

---

## 5. Tech stack and folder structure

| Layer | Technology (from `package.json`) |
|---|---|
| Framework | Next.js 15 (App Router), React 18, TypeScript 5 |
| UI | Tailwind CSS 4, shadcn/ui (Radix), lucide icons, framer-motion |
| Database | MongoDB via Mongoose 8 (32 models in `lib/models/`) |
| Auth | NextAuth v4 (credentials + Google, JWT), plus mobile access/refresh tokens (`lib/mobile-tokens.ts`) |
| Payments | Razorpay (India), Tap (GCC), cash on delivery: behind `lib/payments/` |
| Images | Cloudinary or Bunny.net (`lib/storage/`), chosen by `IMAGE_PROVIDER` |
| Email | Nodemailer over Gmail SMTP (`lib/email.tsx`, `lib/EmailOtp.ts`) |
| i18n | next-intl, cookie-based (no `/en/` in URLs) |
| Client state | Zustand (cart) |
| Monitoring | Sentry, Vercel Analytics, GTM, Meta Pixel, Google Ads |
| Tests | Vitest + mongodb-memory-server (`tests/`), Playwright (`e2e/`) |
| Hosting | One VPS with CyberPanel, nginx + OpenLiteSpeed in front of PM2 (cluster, 2 workers per country) |
| CI/CD | GitHub Actions → SSH deploy script |

```
app/                 Pages and the whole backend (app/api/** — about 140 route files)
  admin/             Admin panel
  vendor/            Vendor portal
  api/cron/          The two scheduled jobs (called by an outside cron)
components/          UI components (ui/ = shadcn primitives, shop/, services/, auth/, admin/)
lib/                 Business logic: models/, payments/, storage/, services/, contracts/ (mobile API types)
messages/            Translations en/hi/ar
tests/               Vitest integration tests     e2e/   Playwright smoke tests
scripts/deploy/      deploy.sh, rollback.sh, health-check.sh (run on the server)
scripts/, lib/scripts/  Manual maintenance scripts (audit-fake-paid, reconcile, seed-products)
docs/                Mobile API guide and payment runbook
.github/workflows/   ci, deploy (India), deploy-ae (UAE), rollback, rollback-ae
ecosystem.config.js  PM2 process definition (one app per country, set by PM2_* env vars)
middleware.ts        Only rejects malformed Host headers (not an auth gate)
```

---

## 6. How to set up, run, test and deploy

**Local setup**
```bash
git clone https://github.com/AryanZapwms/LinknSmile.git
cd LinknSmile
npm install                 # npm only; .npmrc sets legacy-peer-deps=true
cp .env.example .env.local  # then fill in values (see §7); add any vars missing from the example
npm run dev                 # http://localhost:3004
```
The app refuses to start if a required variable is missing (`lib/env.ts`). Use a test database
and Razorpay **test** keys locally.

**Checks**
```bash
npm run typecheck   # the real gate: the build itself ignores TS/ESLint errors (next.config.mjs)
npm test            # Vitest; downloads a MongoDB binary the first time; no network/real services
npm run lint        # advisory only in CI
npx playwright test # optional e2e smoke tests, starts the dev server itself
```

**Deploy** (from `Deployment.md`, matches the workflows)
- Merge to `main` → **CI** (`ci.yml`: install, lint, typecheck, tests, build) → on success,
  **both** `deploy.yml` (India) and `deploy-ae.yml` (UAE) run automatically.
- The deploy SSHes into the VPS, clones the commit into `/home/<domain>/releases/<timestamp>`,
  links `shared/.env`, builds, health-checks `/api/health` on a temporary port, then switches
  the `current` symlink and reloads PM2. The last 5 releases are kept.
- **Rollback:** GitHub → Actions → "Rollback" (India) or "Rollback AE" → Run workflow
  (optionally give a release timestamp). This switches the symlink only, with no rebuild.
- Server paths, ports (India 3004, UAE 3005) and the Node path are hardcoded in the workflow files.
- The server clones the repo over plain HTTPS without credentials, so **if the repo is made
  private, deploys break** until a deploy key is added (`Deployment.md`, last section).

---

## 7. Database, third-party services, cron jobs, environment variables

**Database.** MongoDB (Atlas per `README.md`; Not confirmed for each country), one database per
country. The UAE database is named `linknsmile_ae` with its own user; the India database name
is Not confirmed. Abandoned Razorpay checkouts are removed by a TTL index after 7 days. There
are no migrations; schema changes are additive.

**Third-party services**

| Service | Used for | Configured by |
|---|---|---|
| MongoDB | All data | `MONGODB_URI` |
| Razorpay | India payments + vendor renewals + webhook | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_WEBHOOK_SECRET`; webhook URL set in the Razorpay dashboard |
| Tap Payments | GCC payments (not live) | `TAP_SECRET_KEY`, `PAYMENT_GATEWAY=tap`, `NEXT_PUBLIC_PAYMENT_GATEWAY=tap` |
| Cloudinary / Bunny.net | Image storage | `IMAGE_PROVIDER`, `CLOUDINARY_*` or `BUNNY_*` |
| Gmail SMTP | All email | `GMAIL_EMAIL`, `GMAIL_APP_PASSWORD`, `EMAIL_FROM`, `ADMIN_EMAIL` |
| Google OAuth | "Sign in with Google" | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
| Sentry | Error tracking | `NEXT_PUBLIC_SENTRY_DSN` (falls back to India's DSN, which is hardcoded in `lib/env.ts`/`lib/site-config.ts`) |
| GTM / Meta Pixel / Google Ads | Marketing tracking | `NEXT_PUBLIC_GTM_ID`, `NEXT_PUBLIC_FB_PIXEL_ID`, `NEXT_PUBLIC_GOOGLE_ADS_ID`, `NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL` (fall back to India's IDs) |
| Expo push | Mobile notifications | `PUSH_NOTIFICATIONS_ENABLED`, `EXPO_ACCESS_TOKEN` |
| GitHub Actions | CI/CD | Repo secrets (below) |

**Cron jobs.** No job runner inside the app; an outside scheduler must call these URLs with
`Authorization: Bearer <CRON_SECRET>`:

| Route | Does | Intended schedule | Actually scheduled? |
|---|---|---|---|
| `/api/cron/clear-pending-funds` | Releases vendor earnings 7 days after a sale | daily 20:30 | **Not confirmed.** It was not scheduled on 2026-08-18 (`CRON_SETUP_REMINDER.md`). Without it, vendor money stays "pending" forever. |
| `/api/cron/vendor-subscription-sweep` | Reminder emails; hides shops >30 days expired | daily 03:00 | India: added 2026-08-18 per `PROJECT_SOURCE_OF_TRUTH.md` §11. UAE: not set up (per UAE doc). |

The cron routes are **open to anyone if `CRON_SECRET` is empty** (`if (cronSecret && …)` in both
files). It was confirmed set on India in August.

**Environment variables.** Real values live only on the server in
`/home/linknsmile.com/shared/.env` (India) and `/home/ae.linknsmile.com/shared/.env` (UAE),
linked into each release as `.env.local`.

- Always required: `MONGODB_URI`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `GMAIL_EMAIL`, `GMAIL_APP_PASSWORD`
- Per gateway: Razorpay vars above, or `TAP_SECRET_KEY`
- Per image provider: `CLOUDINARY_CLOUD_NAME/_API_KEY/_API_SECRET` or `BUNNY_STORAGE_ZONE/_STORAGE_API_KEY/_PULL_ZONE_HOSTNAME`
- Optional: `PAYMENT_GATEWAY`, `NEXT_PUBLIC_PAYMENT_GATEWAY`, `IMAGE_PROVIDER`, `BUNNY_STORAGE_ENDPOINT`,
  `EMAIL_FROM`, `ADMIN_EMAIL`, `CRON_SECRET` (required in practice), `RAZORPAY_WEBHOOK_SECRET`,
  `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_OTHER_COUNTRY_SITE_URL`, `NEXT_PUBLIC_CURRENCY_CODE`,
  `NEXT_PUBLIC_LOCALE`, `NEXT_PUBLIC_SECONDARY_LOCALE`, `NEXT_PUBLIC_DEFAULT_COUNTRY`,
  `NEXT_PUBLIC_IMAGE_HOSTNAMES`, the tracking IDs above, `PUSH_NOTIFICATIONS_ENABLED`,
  `EXPO_ACCESS_TOKEN`, `MOBILE_MIN_SUPPORTED_VERSION`, `MOBILE_MIN_SUPPORTED_VERSION_IOS`,
  `MOBILE_MIN_SUPPORTED_VERSION_ANDROID`, `MOBILE_LATEST_VERSION`
- Set by the deploy workflow, not `.env`: `PM2_APP_NAME`, `PM2_APP_ROOT`, `PM2_PORT`, `PM2_INSTANCES`
- Listed in docs but unused by code: `MIGRATION_SECRET`, `CLOUDINARY_URL`

**GitHub repository secrets** (Settings → Secrets → Actions): `SSH_HOST`, `SSH_USERNAME`,
`SSH_PORT`, `SSH_PRIVATE_KEY` (deploy), plus build-time copies used by `ci.yml`: `MONGODB_URI`,
`NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `GMAIL_EMAIL`, `GMAIL_APP_PASSWORD`, `RAZORPAY_KEY_ID`,
`RAZORPAY_KEY_SECRET`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `CLOUDINARY_CLOUD_NAME`,
`CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.

---

## 8. Known bugs, TODOs, risks and pending work

**Most urgent**
1. **Production secrets are in public git history.** Commit `0c8ccda` (2026-08-13) put real
   values in `.env.example` for `MONGODB_URI`, `NEXTAUTH_SECRET`, `GMAIL_EMAIL`,
   `GMAIL_APP_PASSWORD`, `EMAIL_FROM`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`,
   `NEXT_PUBLIC_RAZORPAY_KEY_ID`, all `CLOUDINARY_*` and `MIGRATION_SECRET`. They were removed
   in `962d66e` (2026-08-21) but stay in history. A deleted file `audit_products.js` (removed in
   `e784d27`) also held a MongoDB connection string. `Deployment.md` says the repo is public.
   `PROJECT_SOURCE_OF_TRUTH.md` §16 item 17 says "Not yet rotated". **Rotate all of them**
   unless that has been done (Not confirmed).
2. **India's `CRON_SECRET` was exposed** during UAE debugging and is marked "not yet rotated"
   (system design doc §8, §10).
3. **Razorpay test keys in production** were reported on 2026-08-18
   (`PROJECT_SOURCE_OF_TRUTH.md` §16 item 18): in that state no online payment can succeed.
   Whether live keys are in place now is **Not confirmed**.
4. **Fund-release cron may not be scheduled** (§7), which leaves vendor earnings stuck as pending.

**Bugs found in code**
5. Footer category links open empty pages (`app/categories/[slug]/page.tsx:24` TODO).
6. Profile pictures are saved inside the release folder (`app/api/users/profile/route.ts:82`),
   and `deploy.sh` does not link `public/uploads` to `shared/`. **Avatars are lost on each deploy.**
7. `toast()` from `sonner` is used in 17 files, but sonner's `<Toaster>` is never mounted
   (`app/layout.tsx` mounts the shadcn one), so those messages never show.
8. Legacy brand "Instapeels": `care@instapeels.com` in `app/privacy-policy/page.tsx:112` and
   `app/termsofservice/page.tsx:107`; fallback name in `app/api/products/reviews/all/route.ts:40`;
   seed data in `app/api/setup/*`.
9. `app/auth/forgot-password/page.tsx:92,151` loads `/companylogo.jpg`, which doesn't exist.
10. Some routes call `getServerSession()` without `authOptions` (`app/api/admin/orders`,
    `admin/payment-settings`, `blogs`, `blogs/[slug]`, `categories`, `categories/[id]`). That is
    risky if the session shape is needed; review them.
11. The Razorpay payment signature uses a plain `!==` comparison (`lib/payments/razorpay.ts:63`); the webhook and Tap use constant-time.
12. Cron routes fail open if `CRON_SECRET` is unset.
13. Build ignores TypeScript/ESLint errors (`next.config.mjs:28,31`); the deploy script runs only `npm run build`.
14. Stock is handled differently for COD (reserved before the order) and online payment
    (decremented after payment), so a paid order can oversell (`PROJECT_SOURCE_OF_TRUTH.md` §16 item 3).
15. Two email modules and two mobile-login schemes (`app/api/auth/login`/`me` with the old
    token vs `mobile-auth/*`); `docs/mobile-api.md` marks the old `token` deprecated.
16. In-memory rate limiter and product cache are per PM2 worker (2 workers).
17. Meta Pixel `hashEmail()` does not actually hash (`lib/facebook-pixel.ts`).
18. Sentry has `sendDefaultPii: true` and full trace sampling, which affects cost and privacy.
19. A duplicate `idempotencyKey` index warning appears in logs.
20. Dead components: `components/FAQ.tsx`, `testimonials.tsx`, `brand-filters.tsx`, `coming-soon.tsx` (no imports).
21. `public/uploads/` in git contains user avatar files with a customer's email address in the
    file name, which is personal data in a public repo.

**Infrastructure risks**
22. One VPS runs India, UAE **and another unrelated site** (`backmovc.movementcreations.in`)
    behind a shared nginx + OpenLiteSpeed setup. A wrong `extprocessor` name once sent UAE
    traffic to India. India's handler is still named `nextapp`; renaming it to
    `nextapp_india` is pending (system design doc §7.1, §10).
23. nginx `worker_rlimit_nofile` is still 1024 (pending).
24. Every merge to `main` deploys to **both** countries at once.
25. Node on the server is pinned to v20.20.2 in the workflows, while CI uses Node 24.
26. No backup process is documented.

**Pending business work** (`MULTI_COUNTRY_REQUIREMENTS.md`): Tap account (needs GCC phone
number), VAT compliance advice, per-country support contacts and tracking accounts, UAE
image storage, Address `country` field, GCC bank formats, native-speaker review of Hindi/Arabic.

---

## 9. Access the new owner will need

| Access | Where it is referenced | Holder today |
|---|---|---|
| GitHub repo `AryanZapwms/LinknSmile` (admin, to manage Actions secrets, branches, Dependabot) | remote URL | Personal account `AryanZapwms`. **Transfer to an organisation account** or add the new owner as admin. |
| VPS SSH (root) | `Deployment.md` (host, port, user), GitHub secret `SSH_*` | Not confirmed |
| CyberPanel admin (websites, SSL, cron) | system design doc §3 | Not confirmed |
| VPS hosting provider account (billing, console, reinstall) | — | Not confirmed |
| Domain registrar + DNS for `linknsmile.com` (incl. `ae.` subdomain) | — | Not confirmed |
| MongoDB (Atlas) project with India and UAE databases | `MONGODB_URI` | Not confirmed |
| Razorpay dashboard (keys, webhook, settlements) | `Deployment.md` | Not confirmed |
| Tap Payments account (not yet created) | `MULTI_COUNTRY_REQUIREMENTS.md` §1 | — |
| Cloudinary (and Bunny.net, if used) | `IMAGE_PROVIDER` | Not confirmed |
| Gmail account used for sending + its App Password | `GMAIL_EMAIL` | Not confirmed |
| Google Cloud project for OAuth client | `GOOGLE_CLIENT_ID` | Not confirmed |
| Sentry, Google Tag Manager, Meta Pixel / Business Manager, Google Ads | tracking IDs | Not confirmed |
| Expo / EAS project, Apple App Store and Google Play accounts | push notifications, mobile app | Not confirmed |
| Business mailboxes `support@`, `care@`, `sellers@`, `info@linknsmile.com` | used in code | Not confirmed |
| Admin login on each site (`role: admin`) | — | Not confirmed |
| Any external cron service (e.g. cron-job.org) if used instead of crontab | `CRON_SETUP_REMINDER.md` | Not confirmed |

---

## 10. Questions only the previous owner can answer

1. Have the secrets leaked in git history (MongoDB, NextAuth, Gmail, Razorpay, Cloudinary) and
   India's `CRON_SECRET` been rotated? Is the GitHub repo still public?
2. Does India production use **live** Razorpay keys now, and is the Razorpay webhook set up
   with `RAZORPAY_WEBHOOK_SECRET`?
3. Is `/api/cron/clear-pending-funds` scheduled now? Where (crontab, CyberPanel, cron-job.org)?
   Is anything scheduled for UAE?
4. Who owns each account in §9? Are they company accounts or personal ones, and how will
   logins be handed over (password manager, transfer of ownership)?
5. Where is the mobile app's code, and has it been published to the stores?
6. Is the UAE site meant to be open to real customers now, or kept hidden until Tap is ready?
   Has the UAE fix been checked in a browser (the docs only confirmed it via the API)?
7. Are there backups of the databases and uploaded images? Where?
8. Should the branches `fix/cart-guest-merge` and `chore/local-ui-updates` be merged or deleted?
9. Is there any work on your own computer that never reached GitHub (stashes, branches,
   `.env.local` notes)?
10. Who is the business owner ("boss" in `MULTI_COUNTRY_REQUIREMENTS.md`) to contact about Tap,
    VAT and GCC decisions?
11. Was `WEBSITE_FEATURES_REFERENCE.md` (Nezal) meant to be in this repo? Is the separate
    `new-nezal` project part of this handover too?
12. What else runs on the VPS (e.g. `backmovc.movementcreations.in`), and who is responsible for it?
13. Is India's database on MongoDB Atlas or on the VPS, and what is its name?
