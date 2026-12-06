# Gimme a Minute — progress (v0.3 private beta)
Offline-first PWA (renamed from "In a Minute"). Local-only by default; optional parent accounts + sync via Supabase and Stripe **test-mode** subscriptions are implemented but **not deployed or configured**. Live billing is blocked in code. Nothing has been purchased, deployed or merged.

## Completed (v0.2 baseline, all preserved)
Redesigned UI, wheel, age-adaptive activities, parent approval flow, safety safeguards, calm tools, family profiles, onboarding, local PIN, export/delete, free/premium limits, PWA. See git history for details.

## Completed in v0.3
- Renamed to **Gimme a Minute** (UI, manifest, titles, SW cache, storage key; legacy `inaminute-v1` data auto-migrates).
- **Supabase** (REST client `src/cloud.js`, no SDK/CDN): parent email/password sign-up/in/out/reset, opt-in sync of a minimized snapshot, conflict prompt (use cloud / overwrite / pause), offline-safe debounce + resume on `online`, delete cloud copy, delete account. Schema with RLS owner-only policies in `supabase/schema.sql`.
- **Data minimization**: sync payload excludes PIN hash, free-text notes, meeting notes, subscription cache; sync off by default behind explicit guardian consent; zero cloud requests until the parent opts in (tested).
- **Stripe test mode** (`api/*.js`): checkout, customer portal (self-service cancel), signature-verified webhook, subscription state in Supabase; refuses non-`sk_test_` keys unless `ALLOW_LIVE_BILLING=true`; premium unlocks from active/trialing status.
- **Account deletion** endpoint cancels Stripe (deletes customer) and deletes the auth user (cascades data).
- **Vercel**: `vercel.json` (strict CSP, HSTS, noindex, no-store API), `.vercelignore`; no build step; env vars listed in docs/SETUP-CHECKLIST.md.
- **Privacy**: `privacy.html` (DRAFT), in-app privacy controls, docs/PRIVACY-COMPLIANCE.md, docs/PROFESSIONAL-REVIEW.md.
- **Accessibility** fixes found by axe-core (progress-bar role, label-in-name, contrast on amber/pine/feeling chips).

## Test results (actual, this container, Chromium via Playwright; Node 22)
`npm test` → **50 pass, 0 fail**:
- 14 core unit tests (rules, wheel alignment n=1..12, toddler/safety no-games, screening, limits, migration, cloud payload minimization).
- 8 API tests with mocked fetch/Stripe (auth required, live-key guard, SITE_URL-pinned redirects, webhook signature rejection and subscription upserts, account deletion order, RLS schema assertions, no secrets in client code).
- 17 browser regression tests (carried over from v0.2) run **under the production CSP**.
- 9 cloud/billing browser tests (incl. account-card axe scan) against a mocked Supabase/Stripe (consent gating, minimal upload, second-device load, offline then resume, premium from subscription, Stripe-host-only redirects, delete cloud copy/account/all).
- 2 axe-core suites (390px and 1024px; every onboarding step, reset flow stage, calm tools, together, grown-ups, dialogs, privacy page) plus account-card scan: **0 WCAG 2.x A/AA violations**.

## NOT verified (cannot be from this container)
- **No real Supabase, Stripe or Vercel was contacted.** All cloud behavior is verified against mocks. First real-world run is step E of docs/SETUP-CHECKLIST.md. Supabase email-confirmation, password-reset links and real webhook delivery are unverified.
- Real iOS/Android devices, VoiceOver/TalkBack, and Safari were not tested. Axe covers only automatable WCAG rules.
- Supabase token is held in localStorage (standard for SPA REST usage; XSS-sensitive, mitigated by strict CSP and no third-party scripts).
- Activity content is still unreviewed (docs/PROFESSIONAL-REVIEW.md). COPPA/GDPR determinations pending counsel (docs/PRIVACY-COMPLIANCE.md).
- Sync is whole-snapshot last-writer-wins with a prompt; no field-level merge.

## Remaining
1. Owner completes docs/SETUP-CHECKLIST.md; run its smoke test.
2. Professional + legal reviews; real-device and screen-reader passes.
3. Optional: CAPTCHA at sign-up, retention auto-purge, field-level sync merge.

## Blockers
Only owner-side account configuration (secrets, Supabase project, Stripe test product/webhook, Vercel project).
