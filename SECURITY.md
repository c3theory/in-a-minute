# Security overview and threat model

**Status:** engineering self-assessment. No independent penetration test or security audit has been performed.

## Reporting a vulnerability
Contact: **[SECURITY EMAIL — owner to set before release]**. Please include steps to reproduce and do not include children's personal information. Intended handling: acknowledge within [N] days, fix, then disclose. Do not test against other people's accounts.

## Assets
Parent accounts (email/password via Supabase Auth), optional synced snapshots (child nicknames, age bands, activity history without notes), subscription state, Stripe customer ids, secrets (service-role key, Stripe secret/webhook keys).

## Trust boundaries and controls
| Threat | Control | Verified by |
|---|---|---|
| Cross-user data access | Row-level security, owner-only policies, no anon grants | `tests/api.test.js` (schema check); manual RLS test **pending** |
| Secrets in the browser | Only anon key is public; service-role and Stripe keys only in serverless env | `tests/api.test.js` scans client code |
| XSS / script injection | Strict CSP (self + backend), no inline scripts, DOM built with `textContent`-based helper, no third-party scripts | e2e run under production CSP |
| Forged billing events | Webhook signature verified; test-mode key guard unless `ALLOW_LIVE_BILLING=true` | `tests/api.test.js` |
| Checkout/portal abuse | Verified Supabase user token; price ids server-side only; plan whitelist | `tests/api.test.js` |
| Accidental account deletion | Requires authenticated caller **and** explicit `{"confirm":"DELETE"}`; UI confirmation + PIN | `tests/api.test.js`, `tests/cloud.e2e.test.js` |
| Child data over-collection | Data minimisation, parent-only accounts, notes/parent corner never uploaded | `tests/core.test.js`, `tests/parent.e2e.test.js` |
| Local device access | PIN is a convenience, **not** security; device lock is the real control | Documented |
| Supply chain | Zero runtime dependencies in the client; dev dependencies limited to test tooling (`stripe`, `playwright`, `axe-core`) | `package.json` |
| Availability | Static offline-first app; service worker cache | `tests/e2e.test.js`, `tests/redesign.e2e.test.js` |
| Clickjacking / sniffing | `frame-ancestors`, `X-Content-Type-Options`, referrer policy headers | `vercel.json` |

## Known gaps
No rate limiting beyond platform defaults; no CAPTCHA on sign-up; no audit logging; no independent pen test; no automated dependency/vulnerability scanning in CI; RLS not tested against a live Supabase project; email verification depends on a Supabase setting the owner must enable; no WAF.

## Incident response (draft)
1. Contain: rotate affected keys (Supabase service role, Stripe, webhook secret); disable sync via config if needed.
2. Assess: what data, which accounts, which period.
3. Notify: affected parents and regulators as counsel advises ([timelines per jurisdiction]).
4. Fix, test, document, and update this file.
