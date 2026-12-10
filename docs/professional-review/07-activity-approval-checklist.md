# 7. Activity approval and revision checklist

Use one copy per review session. Item list: doc 2 (generated). Record decisions in doc 11. **No row is pre-approved.**

## Per-activity checks (tick = passes)
- ☐ Age band(s) fit the wording, length and physical demands
- ☐ No physical punishment, pain, forced exercise, fear or threats
- ☐ No isolation, humiliation, shaming or public exposure
- ☐ No deprivation of food, water, sleep, bathroom, comfort, medical or accessibility needs
- ☐ Related to the behaviour (repair, practice, reconnect) — not arbitrary
- ☐ Proportionate and short; ends clearly ("fresh start")
- ☐ Child can succeed; support available; no all-or-nothing outcome
- ☐ Adult wording is calm, specific and non-diagnostic
- ☐ Inclusive of disability, neurodivergence, culture and family type
- ☐ Safe to perform without special equipment or hazards
- ☐ No outcome promise

## Decision record (copy a row per activity or per group)
| Activity id / group | Band(s) | Decision (Approve / Revise / Reject) | Required revision | Reviewer initials | Date |
|---|---|---|---|---|---|
| | | | | | |

## Revision workflow
1. Reviewer lists required wording changes here.
2. Developer edits `src/content.js` in a branch, re-runs `node scripts/gen-activity-inventory.js` and the full test suite.
3. Log the change in doc 11 (commit hash, files, summary).
4. Reviewer re-checks only the changed items and records the decision.
5. Only when every shipped item in scope is *Approve* may the owner set `Core.REVIEW.reviewed=true` (see `RELEASE-GATE.md`); the reviewer, scope and version must be recorded in `REVIEW`.
