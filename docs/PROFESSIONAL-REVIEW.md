# Professional review protocol (required before commercial release)

All activity text in `src/content.js` is a **draft authored without professional review** (`REVIEW_STATUS = 'draft-unreviewed'`). Age adaptations are templates, not independently vetted interventions.

## Who should review
- A licensed child psychologist / developmental pediatrician or equivalent child-development professional (primary).
- A parenting-education specialist or school counselor (practical wording).
- A pediatric occupational therapist or special-educator for neurodivergent / disability considerations.
- An accessibility specialist for UI review with disabled users.

## What to review (record per activity: id, age band, behavior, reviewer, date, status, notes)
1. **Developmental fit** for each of the six age bands (2–3, 4–5, 6–8, 9–12, 13–15, 16–17), including whether the toddler pathway should be a caregiver-led redirection only (current design: yes; no random choice).
2. **Exclusions**: no physical punishment, isolation, shame, forced apology, deprivation of food, sleep, comfort, toilet, medical or accessibility needs, forced exercise, fear-based or unrelated sanctions. Verify the custom-activity screen (`BLOCKED` in `src/core.js`) and extend it with reviewer input.
3. **Safety routing**: safety and "hurt" incidents bypass games; unmet-needs path; handling of distress, trauma, disability, accidents and abuse indicators (add safeguarding/crisis resource wording appropriate to each launch region).
4. **Language**: non-humiliating, non-diagnostic; "make it right" framing; repair as invitation.
5. **Teen mode**: autonomy, privacy and proportionality.
6. **Target of 20 behavior groups (STATUS.md)**: add only reviewed content; no padding.
7. **Claims**: ensure marketing makes no clinical or outcome claims.

## Gate
Mark each activity `reviewed` with reviewer sign-off before commercial release. Until then the app displays a draft notice (Grown-ups › About) and the beta is limited to known testers.
