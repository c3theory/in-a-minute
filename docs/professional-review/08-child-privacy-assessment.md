# 8. Child privacy assessment checklist

For the owner and qualified privacy counsel. **This is an engineering inventory, not a legal conclusion.** No compliance with COPPA, GDPR, UK Children's Code or any state law is claimed. Complements `docs/PRIVACY-COMPLIANCE.md` and the drafts in `legal/`.

## 1. Data inventory
| Data | Child-identifying? | Collected from | Stored where | Leaves device? | Retention | Deletable by parent |
|---|---|---|---|---|---|---|
| Nickname | Possibly (parent-chosen) | Parent | Device (localStorage) | Only if sync on | Until deleted | Yes |
| Age band | Low | Parent | Device | Only if sync on | Until deleted | Yes |
| Completed activities, feelings, repair choices | Behavioural, linked to nickname | Child/parent | Device | Only if sync on | Until deleted | Yes |
| Optional notes | Potentially sensitive | Parent | Device | **Never** | Until deleted | Yes |
| Family meeting notes | Potentially sensitive | Parent | Device | **Never** | Until deleted | Yes |
| Parent corner (check-ins, journal, tasks, saved links, ZIP) | Parent data | Parent | Device | **Never** | Until deleted | Yes |
| PIN | No | Parent | Device (hash only) | **Never** | Until deleted | Yes |
| Parent email + password | No (adult) | Parent, opt-in | Supabase Auth | Yes (opt-in) | Until account deletion | Yes |
| Snapshot (profiles/history minus notes) | Behavioural | App, opt-in sync | Supabase (RLS owner-only) | Yes (opt-in) | Until deleted | Yes |
| Subscription status, Stripe customer id | No (adult) | Stripe | Supabase + Stripe | Yes | Account life + legal retention | Yes (account deletion) |
Not collected: surnames, birthdates, photos, voice, precise location, device identifiers, contacts, school, health records.

## 2. Checklist (☐ = not yet confirmed by counsel)
- ☐ Is the service "directed to children" under COPPA, or only to parents? (Playful design and ages 2–12 suggest counsel must decide.)
- ☐ Is verifiable parental consent needed for the optional cloud sync? Current design: adult-only accounts, 18+ checkbox, explicit sync consent checkbox. Counsel to judge sufficiency.
- ☐ Are behavioural/emotional entries about children "sensitive" under any applicable state or EU/UK law?
- ☐ Is a DPIA / risk assessment required? (Likely under GDPR for children's behavioural data.)
- ☐ Data processing agreements in place with Supabase, Stripe, Vercel; sub-processor list in the privacy notice.
- ☐ Supabase region chosen deliberately (EU vs US); transfer mechanisms.
- ☐ Retention periods and backup-retention wording in the privacy notice.
- ☐ Parental rights process: access, export, correction, deletion — supported in-product; support playbook written (`docs/SUPPORT-PLAYBOOK.md`); response time set.
- ☐ Breach response plan and named privacy contact (`SECURITY.md` draft).
- ☐ Children's data never used for advertising, profiling or sale (policy + technical: no third-party scripts, CSP).
- ☐ Third-party links in parent corner are labelled external; no data sent to them by the app.
- ☐ Cookie/local-storage notice requirements per region (no tracking cookies are set).
- ☐ App-store privacy labels (only if wrapped later).

## 3. Technical controls (verified by tests in this repo)
No third-party scripts or fonts; CSP limits connections to self + the configured backend; sync payload strips PIN hash, notes, meeting notes, parent corner, subscription and sync metadata; RLS owner-only; account deletion requires explicit confirmation, removes Stripe customer and auth user (cascade); export and restore are local.

## 4. Open items for counsel
Everything marked ☐ above.
