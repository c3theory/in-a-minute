# Child privacy & compliance requirements (private beta → public)

**Not legal advice.** This is an engineering checklist of what must be confirmed by qualified counsel before any public release or marketing to families. Owner approval is required for each item marked ☐.

## Current design (data minimization)
- Accounts are for **parents/guardians only** (18+ confirmation at sign-up). Children have no account, email, login, photo, birthdate, surname, location or device ID.
- Child profile = **nickname + age band**. Parents are told to use a nickname.
- Free-text notes are **opt-in per entry**, stored locally, and **never uploaded**. Meeting notes are never uploaded.
- Cloud sync is **opt-in with an explicit parental-consent checkbox**; local-only use needs no account. Offline works fully.
- No analytics, ads, trackers, third-party scripts or fonts (all assets self-hosted; CSP restricts connections to self and Supabase).
- Rights supported in-product: export (JSON), delete child, delete cloud copy, delete account (also removes Stripe customer), cancel subscription via portal.
- PIN is a local convenience only (hashed locally, never uploaded) and is **not** authentication.

## Regulatory questions for counsel ☐
1. **US COPPA** (under-13): Is the service "directed to children" (playful design, age bands 2–12 suggest yes) even though parents operate it? If children use the device, are we collecting personal information *from* children? Nickname + behavior/feeling data about a child collected from a parent may still be personal information about a child. Determine whether verifiable parental consent is required, and which method (a card transaction in test/live mode is one recognized method; a checkbox alone is likely insufficient for under-13 data collected from children directly). Until resolved, cloud sync is private-beta only, among known adult testers.
2. **State laws** (e.g. California CCPA/CPRA & Age-Appropriate Design Code status, state children's privacy and health-data laws): behavioral/emotional data about children may be treated as sensitive.
3. **UK/EU GDPR + Article 8, UK Children's Code / AADC**: lawful basis, DPIA (likely required: children + behavioral data), data-processing agreements with Supabase, Stripe and Vercel, transfer mechanisms (SCCs), age-appropriate transparency, default high privacy settings (satisfied: sync off by default).
4. **Data residency**: choose the Supabase region deliberately (EU vs US) before collecting real data.
5. **Retention**: account deletion is immediate; define backup retention window and state it in the privacy notice. Consider auto-deleting history older than N months.
6. **Security review/pen test**: RLS policies (`supabase/schema.sql`) tested; add independent test before launch. Consider server-side encryption of snapshot payload for sensitive fields.
7. **Breach response plan and contact**: designate a privacy contact; fill in `privacy.html`.
8. **Terms of Service, refund policy, tax** (Stripe Tax) and app-store rules if wrapped later.
9. **Marketing claims**: no promised behavioral outcomes; not a medical or therapeutic product.

## Controls not yet built ☐
- Email re-verification flow for parent consent (double opt-in is available via Supabase email confirmation — enable it).
- Server-side rate limiting beyond Supabase/Vercel defaults; CAPTCHA on sign-up (Supabase supports Turnstile/hCaptcha).
- Retention auto-purge, admin audit tooling and a data-subject request process.
- Formal accessibility audit (WCAG 2.2 AA) with assistive technology.
