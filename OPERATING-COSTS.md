# Operating costs

**No prices in this file are verified.** Vendor pricing and plan limits change; the owner must confirm current figures on each vendor's pricing page before relying on any number. This document gives the **cost structure, drivers and a calculator to fill in**, not invented quotes. Status: all vendor figures **Unverified**; the cost drivers themselves are **Verified** from the architecture.

## What costs money (architecture-derived)
| Item | Cost driver | Needed for | Notes |
|---|---|---|---|
| Static hosting + serverless functions (Vercel) | Plan tier, bandwidth, function invocations | Public site, `/api/*` | The app is static; functions only run for config, checkout, portal, webhook, account deletion. Commercial use may require a paid plan — **confirm vendor terms**. |
| Database + auth (Supabase) | Plan tier, database size, monthly active users, egress, backups/PITR | Optional accounts and sync | Snapshots are small JSON. Backups/PITR may require a paid tier — **confirm**. Free projects may pause when inactive — **confirm**. |
| Payments (Stripe) | Per-transaction percentage + fixed fee, plus extras (tax, international, disputes, billing features) | Subscriptions | **Confirm current fees.** |
| Email delivery | Supabase default is rate-limited; custom SMTP provider for scale | Sign-up confirmation, password reset | Provider cost per volume — **confirm**. |
| Domain name + DNS | Annual registration | Public URL | Pass-through. |
| Legal | One-off + ongoing counsel fees | Privacy policy, terms, COPPA/GDPR analysis | Quote needed. |
| Professional review | Reviewer honoraria/fees (never paid in exchange for endorsement) | Content review and pilot | Quote needed; keep independent. |
| Support | Time or tooling | Support inbox | Owner time or helpdesk subscription. |
| Security | Optional pen test, dependency scanning | Pre-launch | Quote needed. |
| Monitoring | Optional uptime/error monitoring (must remain privacy-preserving: no children's data, no trackers) | Operations | Optional. |

## Zero-cost items (by design)
No analytics, ads, fonts, CDNs, AI APIs or third-party scripts; core features are deterministic and offline.

## Fill-in calculator
Let: **P** = price per subscriber per period, **f%** and **f$** = Stripe percentage and fixed fee per charge, **N** = paying subscribers, **H** = hosting plan per month, **D** = database plan per month, **E** = email per month, **M** = other fixed monthly (domain/12, support, monitoring).
- Net revenue per subscriber per period = P − (P·f% + f$)
- Monthly operating cost = H + D + E + M (+ amortised legal/review/security)
- Break-even subscribers = (H + D + E + M) / (net revenue per subscriber per month)
Optional taxes/VAT handling (e.g. Stripe Tax) add per-transaction cost — **confirm**.

## Spend controls
No purchases have been made. Nothing in this repository enables a paid service. Live billing stays off unless the owner sets `ALLOW_LIVE_BILLING=true` after explicit approval. Set billing/usage alerts at each vendor before launch (**Incomplete**, owner action).
