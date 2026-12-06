# Future independent caregiver marketplace: requirements (NOT implemented)

**Status: not built, not scheduled, not approved.** "Gimme a Minute, Too" deliberately has **no caregiver listings, no ratings, no bookings, no messaging with caregivers, no payments to caregivers and no collection of caregiver documents**. It links only to established third-party directories and platforms and labels each as external and not operated, endorsed or verified by Gimme a Minute. Do not add any of the below without owner approval and the reviews listed here.

## Principles
- A marketplace creates duties of care that a parent-support app does not. Treat it as a separate regulated product with its own legal entity analysis, privacy review and incident process.
- Never imply that a caregiver is "verified", "vetted", "background-checked" or "safe" unless a documented, current, legally compliant process actually backs the claim, per person, with an expiry.
- Keep it **independent** of the child-behavior app: separate accounts and data store, no child data (names, ages, behavior or feelings history) in marketplace profiles or messages.

## Required before any build
1. **Legal review** (counsel in each launch jurisdiction): marketplace vs. employment-agency vs. childcare-referral regulation; worker classification; liability allocation; terms of service; consumer protection; advertising claims; state licensing rules for childcare referral; tax (1099/W-2, payments); accessibility obligations; age-gating (caregivers 18+; mother's-helper minors are a separate, higher-risk category and should be excluded or specially designed with guardian consent).
2. **Identity verification**: government-ID check plus liveness match through an accredited vendor; re-verification cadence; fraud and duplicate-account detection; no storing ID images in our database beyond what the vendor and law require.
3. **Authorized background screening**: only through a consumer reporting agency using a written, signed authorization and disclosures (US FCRA; state ban-the-box and adverse-action rules; equivalent laws elsewhere: DBS in UK, etc.). Check sex-offender registries, criminal records, driving records where relevant. We must never collect or hold raw screening documents beyond vendor-provided pass/expiry status; define dispute and adverse-action workflow.
4. **Safeguarding program**: written policy, designated safeguarding lead, mandatory reporter training/guidance, child-protection escalation, caregiver code of conduct, parent safe-hiring education (see existing checklist), in-platform messaging only with abuse detection, no sharing of children's photos or location, and a clear emergency (911/988) path.
5. **Insurance**: general liability and, as advised, professional liability; clarify whether and what coverage applies to caregivers and to families; incident and claims process; do not advertise coverage that does not exist.
6. **Privacy and security**: DPIA; COPPA/GDPR/state analysis for caregiver and family data; data minimization and retention limits; encryption; role-based access; audit logs; breach response; vendor DPAs; strict separation from the family/child dataset; no precise location (use coarse area or manually entered ZIP only).
7. **Reporting and enforcement**: easy in-app reporting of concerns, 24/7 urgent-contact process, investigation SLA, suspension/removal and appeals, cooperation procedure with law enforcement, transparency about what we can and cannot do.
8. **Dispute resolution**: parent-caregiver dispute handling, payment disputes/refunds via a licensed payment processor, review-integrity rules (no fake or paid reviews), arbitration/ToS decisions made by counsel.
9. **Operations**: trust-and-safety staffing, customer support, moderation tooling, caregiver onboarding quality bar, geographic launch limits, pilot with a small vetted cohort, and a kill switch.
10. **Product and brand**: the marketplace must be clearly labeled and visually distinct from the free parent-support tools; no ads or sponsored placement mixed into safety-related content.

## Technical extension points already in place
- `Parent.registerProvider` / `runConcierge`: a provider interface so a future **AI concierge** can plug in. Rules for any AI provider: opt-in per parent, off by default, parent-only, **no child names/ages/behavior/feeling data or ZIP codes sent**, server-side proxy with no secrets in the client, content filtering and a crisis-safe fallback to the 911/988 note, logging policy and a privacy-notice update first. The code refuses network providers without `parentOnlyOptIn`.
- Directory data lives in one reviewed list (`DIRECTORY` in `src/parent.js`) with an automated host allowlist test; adding a host forces a review.
- Parent-support data (`state.parent`) is excluded from cloud sync by design; any future sync needs explicit consent text and a schema/RLS review.

## Link and content maintenance for the current directory
- Links are organization home pages. **They were not link-checked in the build environment** (outbound access was restricted). Before beta testers use them, a human must open each link, confirm the organization and the search-by-ZIP path described in its "how" text, and record the date in this file.
- Re-check quarterly; remove anything that has changed ownership or purpose. A sponsored or paid placement is not allowed in the directory.

| Last manually checked | By | Notes |
|---|---|---|
| (not yet) | | |
