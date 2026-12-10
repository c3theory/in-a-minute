# Commercial readiness audit (Update 2)

Legend: **Verified** (tested/inspected, evidence cited) · **Unverified** · **Incomplete** · **Blocked** (external) · **N/A**. Nothing is live, purchased or publicly released. No legal compliance and no professional approval is claimed anywhere.

| Area | Status | What exists | Evidence | What's missing |
|---|---|---|---|---|
| Secure production deployment config | Verified (config) / Blocked (deploy) | `vercel.json` strict CSP + security headers; functions in `api/`; no secrets in repo | `tests/security.test.js`, `tests/api.test.js` | Vercel project, env vars, domain; `noindex` header must be removed at launch |
| Parent-controlled accounts | Verified (mocked backend) / Blocked (live) | Adult-only Supabase accounts, optional, explicit sync consent, sign-out, recovery | `tests/cloud.e2e.test.js` | Live Supabase project, email confirmation, CAPTCHA, rate limits |
| Privacy-preserving data architecture | Verified | Nickname + age band; notes/parent corner/PIN never leave device; no trackers | `tests/core.test.js`, `tests/parent.e2e.test.js`, `tests/security.test.js` | Counsel review (doc 8) |
| Subscription checkout & cancellation | Verified (mocked) / Blocked (live) | Monthly/annual checkout, optional trial, Stripe portal for cancel, webhook-driven state, test-mode guard | `tests/api.test.js`, `tests/cloud.e2e.test.js` | Real Stripe test-mode run; reconciliation tool |
| Customer onboarding | Verified | 5-step onboarding, getting-started checklist, help center | `tests/e2e.test.js`, `tests/commercial.e2e.test.js` | Copy review by professional |
| Pricing configuration | Verified | Env-driven price IDs/display/trial; shown in Plans; ids never reach client | `tests/api.test.js`, `tests/commercial.e2e.test.js` | Owner decides actual prices (Blocked) |
| Support & help documentation | Incomplete | `help.html` (FAQ + safety), `docs/SUPPORT-PLAYBOOK.md` | `tests/commercial.e2e.test.js` (page loads, accessible, offline) | Real support contact/hours |
| Account deletion & data export | Verified | Export JSON, restore, clear/delete, delete account (explicit `DELETE` confirm; removes Stripe customer + auth user) | `tests/api.test.js`, `tests/commercial.e2e.test.js`, `tests/e2e.test.js` | Backup-retention window in policy |
| Error handling & recovery | Verified | Global recovery screen (reload/backup/erase), render guard, storage-failure warning, offline sync resume | `tests/commercial.e2e.test.js`, `tests/e2e.test.js`, `tests/cloud.e2e.test.js` | Remote error reporting intentionally absent (privacy) |
| Accessibility & reduced motion | Verified (automated) / Incomplete (manual) | Reduced-motion setting + OS preference, larger text, 44 px targets, axe WCAG 2.2 AA on all key screens | `tests/a11y.test.js`, `tests/redesign.e2e.test.js` | Screen-reader/keyboard manual audit |
| Security & authorization | Verified (static/mocked) / Incomplete (live) | RLS owner-only, verified tokens, webhook signatures, CSP, no dangerous sinks | `tests/security.test.js`, `tests/api.test.js`; `npm audit`: 0 vulnerabilities | Live RLS test, pen test, rate limiting, CI |
| Backup & recovery | Verified (client) / Incomplete (cloud) | Export/restore with validation; recovery screen; `docs/BACKUP-RECOVERY.md` | `tests/commercial.e2e.test.js`, `tests/core.test.js` | Supabase PITR, restore drill |
| Draft legal documents | Incomplete | Six drafts in `legal/` with bracketed decisions; `terms.html` stub; `privacy.html` | Files exist | Counsel review (Blocked) |
| Child safety / professional review | Incomplete | Full packet `docs/professional-review/`; generated inventory (400 entries) | Packet files, `scripts/gen-activity-inventory.js` | Qualified review + signature (Blocked) |
| Public-release safeguards | Verified | `Core.releaseGate`, `PUBLIC_RELEASE`, `BUILD_PUBLIC`; unreviewed features hidden | `tests/core.test.js`, `tests/api.test.js`, `tests/commercial.e2e.test.js` | Opening the gate requires review + owner |
| No advertising / behavioural tracking | Verified | No analytics, ads, third-party scripts; CSP | `tests/security.test.js`, `tests/e2e.test.js` | — |
| Offline operation | Verified (Chromium) | Service worker precache incl. new pages/art; offline reload and flows | `tests/e2e.test.js`, `tests/redesign.e2e.test.js`, `tests/commercial.e2e.test.js` | Safari/Firefox/Android |
| Responsive design | Verified (Chromium 320–1280 px) | Mobile header, no horizontal scroll at 320 px, age themes | `tests/redesign.e2e.test.js`, screenshots | Real devices |
| Live billing | N/A (disabled) | Guarded by `ALLOW_LIVE_BILLING` | `tests/api.test.js` | Owner approval |
| Ads, app stores, marketplace, AI runtime | N/A | Not built / not wanted | — | — |

## Honest summary
Code-level commercial infrastructure is built and tested against mocks. The product is **not** ready for public release: professional review, legal review, live-service setup and manual accessibility/device testing are outstanding and external. See `RELEASE-GATE.md` and `DEPLOYMENT-REMAINING.md`.
