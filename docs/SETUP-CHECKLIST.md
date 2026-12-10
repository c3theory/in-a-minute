# Consolidated manual setup checklist (private beta)
Everything below needs your accounts or decisions. Nothing has been deployed, purchased or activated. Use free tiers and **Stripe test mode only**.

## A. GitHub
1. Review the pull request; do **not** merge until A–F verified. (Optional: rename repo to `gimme-a-minute`.)

## B. Supabase (free plan)
1. Create a **new project**; choose region deliberately (see PRIVACY-COMPLIANCE §4).
2. SQL editor → run `supabase/schema.sql`. Confirm RLS is enabled on both tables.
3. Authentication → Providers: Email enabled; **Confirm email ON**; minimum password length 8+; (recommended) enable CAPTCHA.
4. Authentication → URL configuration: Site URL = your Vercel URL; add the Vercel preview URL(s) and `http://localhost:8080` as redirect URLs.
5. Copy: Project URL, `anon` public key, `service_role` key (**secret; never commit or put in client code**).

## C. Stripe (TEST mode)
1. Dashboard in **Test mode**. Create product "Gimme a Minute Premium" with a recurring price → copy the `price_...` ID.
2. Settings → Billing → Customer portal: enable cancellation, payment-method update, invoice history.
3. Developers → API keys: copy the **test** secret key `sk_test_...`.
4. After deploying (step D), Developers → Webhooks → add endpoint `https://<your-vercel-url>/api/stripe-webhook` with events `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`; copy signing secret `whsec_...`.
5. Do **not** use live keys. The code refuses non-`sk_test_` keys unless `ALLOW_LIVE_BILLING=true` is set (leave unset).

## D. Vercel (Hobby/free)
1. Import the GitHub repo; Framework preset **Other**; no build command; output directory root.
2. Project → Settings → Environment Variables (Preview and Production as desired):
   `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY` (sk_test_), `STRIPE_PRICE_ID_MONTHLY` (legacy `STRIPE_PRICE_ID` still works), optional `STRIPE_PRICE_ID_ANNUAL`, `PRICE_DISPLAY_MONTHLY`, `PRICE_DISPLAY_ANNUAL`, `TRIAL_DAYS`, `STRIPE_WEBHOOK_SECRET`, `SITE_URL` (exact deployment URL, no trailing slash).
3. Enable **Deployment Protection** (Vercel Authentication/password) so the beta is not publicly reachable. Do not attach a public domain yet.
4. Redeploy after adding the webhook secret.

## E. Smoke test (about 15 minutes)
1. Open the deployed URL → onboard → create parent account → confirm email → sign in → turn on sync → open on a second browser → sign in → confirm data loads.
2. Upgrade with test card `4242 4242 4242 4242` → status shows Premium → Manage or cancel → status updates.
3. Export data; Delete cloud copy; Delete account → confirm user is gone in Supabase Auth and Stripe test customer is removed.
4. Install to home screen on iPhone (Safari) and Android (Chrome); toggle airplane mode; confirm offline use.

## F. Decisions & reviews before any public release
- Counsel review of COPPA/GDPR/state law, privacy notice, terms (docs/PRIVACY-COMPLIANCE.md).
- Child-development professional review of all activities (docs/PROFESSIONAL-REVIEW.md).
- Manual screen-reader pass (VoiceOver, TalkBack) and real-device testing.
- Owner approval for any live Stripe keys, custom domain, or public launch.


> Update 2: see `DEPLOYMENT-REMAINING.md` for the current full list of owner actions, `RELEASE-GATE.md` for the public-release gate (`PUBLIC_RELEASE`), and `docs/BACKUP-RECOVERY.md`.
