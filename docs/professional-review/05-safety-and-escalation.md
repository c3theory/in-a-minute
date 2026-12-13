# 5. Safety and escalation safeguards

Part A is what the code does today (each has an automated test unless marked). Part B lists known gaps for reviewers.

## A. Implemented safeguards
| # | Safeguard | Implementation | Verification |
|---|---|---|---|
| S1 | Toddlers (2–3): discipline has no wheel, no random choice, adult-led instructions only; custom activities ignored | `Core.gamesAllowed`, `eligibleOptions` | `tests/core.test.js` |
| S2 | Safety category (`safety`) never uses games, for any age | `GAMES_BLOCKED_CATEGORIES` | `tests/core.test.js` |
| S3 | Safety and "hurt" incidents require the adult to confirm everyone is safe and calm before options appear | `needsSafetyConfirm`, Safety first card | `tests/e2e.test.js` |
| S4 | "Check for a need first" path records nothing and assigns nothing | Reset flow "support" step | e2e |
| S5 | Adult must preview, can untick options, and must approve (PIN optional) before the child sees anything | Setup/Approve steps | e2e |
| S6 | Custom activities are screened against punitive, physical, isolating, depriving and shaming language; length-limited | `Core.validateCustom` (`BLOCKED`) | `tests/core.test.js` |
| S7 | Repair is an invitation; "Not ready yet — that's okay" always available | Repair step | e2e |
| S8 | Adult override / cancel at any step | Mission step | e2e |
| S9 | Public-release gate hides "Make it right", custom activities and the parent corner until review is recorded | `Core.releaseGate` | `tests/core.test.js`, `tests/commercial.e2e.test.js` |
| S10 | Help page lists emergency / child-safety / crisis guidance (US examples) | `help.html` | `tests/commercial.e2e.test.js` (present, accessible) |
| S11 | No contact with others, chat, photos, location or open web for children | Architecture; CSP | `tests/e2e.test.js`, `tests/api.test.js` |
| S12 | Parent-only areas gated for adults (PIN or adult confirmation) | PIN, parent-corner gate | `tests/parent.e2e.test.js` |
| S13 | Disclaimer: not for unsupervised use; not medical/crisis advice | Onboarding, About, help, terms | e2e |

## B. Known gaps for reviewer attention (not yet addressed)
1. **Abuse / safeguarding indicators.** The app does not detect or respond to disclosures; it has no free-text analysis by design. Reviewers should say whether more in-app guidance is needed (e.g. "if a child tells you they are being hurt…").
2. **Escalation text** is a short help-page list with US examples; region-specific numbers and wording need professional confirmation.
3. **Breathing instructions** include breath-holding for some bands; reviewers should confirm suitability (e.g. for anxiety, asthma, young children).
4. **Neurodivergence, disability, trauma:** no adaptation or screening; reviewers to advise whether to add guidance or restrict claims.
5. **PIN is not security** (local convenience); a child who knows the PIN can approve options.
6. **Resource directory** content is not verified and not link-checked.
7. **Teen privacy:** teens could see notes entered on a shared device; reviewers to advise on defaults.
8. **No manual accessibility audit** with assistive technology.
