# Deployment — what remains

Everything below needs the owner's accounts, decisions or money, or an outside professional. Nothing has been deployed, purchased or enabled. Status legend as in RELEASE-GATE.md. Detailed click-by-click steps: `docs/SETUP-CHECKLIST.md` (update the env var list per section 3 below).

## 1. Externally blocked (owner action)
| # | Task | Why blocked |
|---|---|---|
| 1 | Create Supabase project; run `supabase/schema.sql`; confirm RLS in the dashboard; choose region; enable email confirmation and, if wanted, CAPTCHA | Owner account + data-residency decision |
| 2 | Enable Supabase backups/PITR; run one restore drill (`docs/BACKUP-RECOVERY.md`) | Plan/cost decision |
| 3 | Create Vercel project from the repo (branch deploy only until approved); set env vars; set SITE_URL to the exact URL | Owner account |
| 4 | Stripe (test mode): create monthly and annual prices; register webhook to `/api/stripe-webhook`; configure customer portal (cancellation); run a test purchase, cancel and delete-account | Owner account |
| 5 | Decide trial length and display prices (env only; no code change) | Business decision |
| 6 | Custom domain + DNS; remove `X-Robots-Tag: noindex, nofollow` from `vercel.json` **only** at public launch | Owner decision |
| 7 | Replace `[SUPPORT EMAIL]` / `[SECURITY EMAIL]` placeholders in `help.html`, `terms.html`, `SECURITY.md`, `legal/` | Owner input |
| 8 | Counsel review of `legal/` drafts and `privacy.html`/`terms.html`; DPAs with Supabase, Stripe, Vercel | External professional |
| 9 | Professional content review; record outcome in `Core.REVIEW` + doc 11 | External professional |
| 10 | Live billing decision (`ALLOW_LIVE_BILLING=true`) and live-mode webhook/prices | Separate explicit approval |

## 2. Incomplete (code or content, not blocked)
| Task | Note |
|---|---|
| Subscription reconciliation script (Stripe → Supabase) | Webhook updates state; no manual re-sync tool |
| Server-side rate limiting / abuse protection on `/api/*` | Relies on platform defaults |
| CI workflow running the test suite and `npm audit` on push | Not created (GitHub Actions is free for this use but was not set up without approval) |
| Resource directory link verification | Not link-checked (offline build environment cannot assert external site state) |
| Manual accessibility audit with assistive technology; Safari/Firefox/Android tests | Only Chromium + axe automated |
| Cloud sync conflict handling beyond last-write-wins with prompt | By design for beta |
| Remove `preview-screenshots/` from repo if no longer wanted | Left untouched; owner decision |
| Image/OG assets for sharing; app-store packaging | N/A for beta |

## 3. Environment variables (names only — never commit values)
| Variable | Purpose | Required |
|---|---|---|
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Public client config | For accounts/sync |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only: webhook writes, account deletion | For billing/deletion |
| `STRIPE_SECRET_KEY` (`sk_test_…`) | Server-only | For billing |
| `STRIPE_PRICE_ID_MONTHLY` (falls back to legacy `STRIPE_PRICE_ID`), `STRIPE_PRICE_ID_ANNUAL` | Server-only price ids | For billing |
| `PRICE_DISPLAY_MONTHLY`, `PRICE_DISPLAY_ANNUAL` | Public display strings shown in Plans | Optional |
| `TRIAL_DAYS` | 0–30, applied at checkout | Optional |
| `STRIPE_WEBHOOK_SECRET` | Verify webhook signatures | For billing |
| `SITE_URL` | Exact deployment URL for checkout redirects | For billing |
| `PUBLIC_RELEASE` | `true` applies the review gate | At public launch |
| `ALLOW_LIVE_BILLING` | `true` only after explicit owner approval | Never during beta |

## 4. Pre-launch smoke test (owner, on a Vercel preview)
Sign up → confirm email → sync on → second device pull → export/restore → upgrade (test card) → trial/price labels → cancel in portal → delete account → verify Supabase user, snapshot and Stripe customer are gone → offline reload.

## 5. Not started and not planned in this update
Caregiver marketplace, AI concierge, native apps, analytics.
