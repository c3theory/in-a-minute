# Professional review packet — Gimme a Minute

**Status: PREPARED FOR REVIEW. NOTHING IN THIS FOLDER IS AN ENDORSEMENT.** No professional has reviewed, approved or endorsed any content, claim or safeguard. Every approval, signature and review-log row below is intentionally blank. Do not fill them in on a reviewer's behalf.

| # | Document | Purpose |
|---|---|---|
| 1 | [01-product-overview.md](01-product-overview.md) | What the product is, who uses it, what it does and does not do |
| 2 | [02-activity-inventory.md](02-activity-inventory.md) | Every activity by age band (generated from source) |
| 3 | [03-behavioral-methodology.md](03-behavioral-methodology.md) | Design rationale and evidence status (claims to substantiate) |
| 4 | [04-unverified-claims-register.md](04-unverified-claims-register.md) | Every claim that lacks verification |
| 5 | [05-safety-and-escalation.md](05-safety-and-escalation.md) | Implemented safeguards (with test references) and gaps |
| 6 | [06-professional-evaluation-questionnaire.md](06-professional-evaluation-questionnaire.md) | Questions for reviewers |
| 7 | [07-activity-approval-checklist.md](07-activity-approval-checklist.md) | Per-activity approve / revise / reject checklist |
| 8 | [08-child-privacy-assessment.md](08-child-privacy-assessment.md) | Data-flow and privacy checklist (for counsel) |
| 9 | [09-professional-acknowledgment-form.md](09-professional-acknowledgment-form.md) | Blank form; signature only by the reviewer |
| 10 | [10-controlled-pilot-protocol.md](10-controlled-pilot-protocol.md) | Draft protocol for a small supervised pilot |
| 11 | [11-review-log.md](11-review-log.md) | Version-controlled log of reviews and content changes |

Regenerate the inventory after any content change: `node scripts/gen-activity-inventory.js`.
Release rule: `Core.REVIEW.reviewed` stays `false` until a qualified reviewer signs (doc 9) and the owner records it in doc 11; see `RELEASE-GATE.md`.
