# RELEASE GATE

**Current decision: PUBLIC RELEASE NOT APPROVED.** The app may run only as a private beta for known testers. Nothing here is approved by a professional, lawyer or the owner. Status legend used in all Update 2 documents: **Verified** (tested/inspected in this repo, evidence given) · **Unverified** (believed true, no evidence yet) · **Incomplete** (code or content still to do) · **Blocked** (needs an external person, account, decision or payment) · **N/A** (does not apply to this build).

## How the code enforces the gate
| Mechanism | Behaviour | Status |
|---|---|---|
| `Core.BUILD_PUBLIC` (src/core.js) | Compile-time switch. `false` in the repo. Set `true` in the release commit to force the public gate regardless of server config. | Verified (`tests/core.test.js`) |
| `PUBLIC_RELEASE=true` (Vercel env) | `/api/config` returns `publicRelease:true`; the client applies the gate. Only the exact string `true` counts. | Verified (`tests/api.test.js`) |
| `Core.REVIEW.reviewed` | `false` until a signed professional acknowledgment is on file and logged. While false and public: **"Make it right" disabled, custom activities disabled, parent corner replaced by a notice.** Celebrate, Calm, Together, backup, privacy and account tools stay available. | Verified (`tests/commercial.e2e.test.js`) |
| Billing guard | Live Stripe keys are refused unless `ALLOW_LIVE_BILLING=true`. | Verified (`tests/api.test.js`) |

To open the gate **after** review: record the reviewer, scope and version in `Core.REVIEW` (and doc 11), re-run all tests, and obtain the owner's written approval. Do not set `reviewed:true` on anyone's behalf.

## Release checklist
| # | Requirement | Status | Evidence / blocker |
|---|---|---|---|
| 1 | Owner approval to release publicly | **Blocked** | Owner decision |
| 2 | Qualified child-development professional reviews content in scope; signed doc 9 | **Blocked** | External; packet ready in `docs/professional-review/` |
| 3 | Legal review of privacy policy, terms, children's notice, refund policy; COPPA/GDPR/state analysis | **Blocked** | External; drafts in `legal/` |
| 4 | Real support and security contacts replace placeholders (help.html, terms.html, SECURITY.md, legal/) | **Incomplete** | Owner input |
| 5 | Supabase project created, schema applied, RLS tested live, email confirmation on, region chosen | **Blocked** | Owner account/decision; see DEPLOYMENT-REMAINING.md |
| 6 | Vercel project and environment variables set (no secrets in repo) | **Blocked** | Owner account |
| 7 | Stripe: products/prices created in test mode, webhook endpoint registered, test purchase + cancel + portal exercised end-to-end | **Blocked** | Owner account; mocked tests pass only |
| 8 | Decision on live billing (separate explicit approval; `ALLOW_LIVE_BILLING`) | **Blocked** | Owner decision |
| 9 | Resource directory entries and links verified by a person | **Incomplete** | Not link-checked; no credentials claimed |
| 10 | Manual accessibility audit (screen reader, keyboard, zoom, real devices) | **Incomplete** | Automated axe only |
| 11 | Cross-browser/device test (Safari iOS, Android Chrome, Firefox) | **Incomplete** | Chromium only |
| 12 | Independent security review / penetration test | **Incomplete** | None performed |
| 13 | Marketing claims comply with doc 4 | **Unverified** | No marketing copy exists yet |
| 14 | Controlled pilot (optional, after 2 and 3) | **Blocked** | Protocol is a draft |
| 15 | Automated tests green on the release commit | **Verified at last run** | See UPDATE-2-CHANGELOG.md |
| 16 | `Core.BUILD_PUBLIC`/`PUBLIC_RELEASE` set as intended for the target | **Incomplete** | Release-time action |
| 17 | Remove `preview-screenshots/` (24 MB) from the repository if undesired | **Incomplete** | Owner choice; left in place |

## Inapplicable
App-store review (not wrapped), advertising/consent-management platform (no ads or tracking), caregiver marketplace (not built; see docs/FUTURE-MARKETPLACE.md).
