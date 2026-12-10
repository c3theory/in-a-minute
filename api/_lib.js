'use strict';
// Shared helpers for Vercel serverless functions. Secrets come only from environment variables.
const env = k => process.env[k] || '';
const lib = {
  stripeFactory() { return require('stripe')(env('STRIPE_SECRET_KEY')); },
  send(res, code, body) { res.statusCode = code; res.setHeader('content-type', 'application/json'); res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify(body)); },
  siteUrl() { return (env('SITE_URL') || (env('VERCEL_URL') ? 'https://' + env('VERCEL_URL') : '')).replace(/\/$/, ''); },
  // Billing is limited to Stripe TEST mode unless the owner explicitly sets ALLOW_LIVE_BILLING=true.
  // Price IDs are server-only. Display strings are public and come from env (never hard-coded here).
  priceId(plan) { return plan === 'annual' ? env('STRIPE_PRICE_ID_ANNUAL') : (env('STRIPE_PRICE_ID_MONTHLY') || env('STRIPE_PRICE_ID')); },
  pricing() { const p = {}; if (lib.priceId('monthly')) p.monthly = { label: env('PRICE_DISPLAY_MONTHLY') || 'Monthly' }; if (env('STRIPE_PRICE_ID_ANNUAL')) p.annual = { label: env('PRICE_DISPLAY_ANNUAL') || 'Annual' }; const t = parseInt(env('TRIAL_DAYS'), 10); p.trialDays = t > 0 && t <= 30 ? t : 0; return p; },
  billingEnabled() { const k = env('STRIPE_SECRET_KEY'); return !!(k && lib.priceId('monthly') && (k.startsWith('sk_test_') || env('ALLOW_LIVE_BILLING') === 'true')); },
  async sb(path, opts = {}) {
    const r = await fetch(env('SUPABASE_URL') + path, { ...opts, headers: { apikey: env('SUPABASE_SERVICE_ROLE_KEY'), authorization: 'Bearer ' + env('SUPABASE_SERVICE_ROLE_KEY'), 'content-type': 'application/json', ...(opts.headers || {}) } });
    const t = await r.text(); let b = null; try { b = t ? JSON.parse(t) : null; } catch (e) {}
    if (!r.ok) { const e = new Error('supabase ' + r.status); e.status = r.status; throw e; }
    return b;
  },
  // Verifies the caller's Supabase access token; returns {id,email} or null.
  async authUser(req) {
    const m = /^Bearer (.+)$/.exec(req.headers.authorization || ''); if (!m) return null;
    try { const r = await fetch(env('SUPABASE_URL') + '/auth/v1/user', { headers: { apikey: env('SUPABASE_ANON_KEY'), authorization: 'Bearer ' + m[1] } }); if (!r.ok) return null; const u = await r.json(); return u && u.id ? { id: u.id, email: u.email } : null; } catch (e) { return null; }
  },
  async rawBody(req) { if (typeof req.body === 'string' || Buffer.isBuffer(req.body)) return Buffer.from(req.body); const c = []; for await (const x of req) c.push(Buffer.from(x)); return Buffer.concat(c); },
  async customerFor(userId) { const r = await lib.sb('/rest/v1/subscriptions?select=stripe_customer_id&user_id=eq.' + encodeURIComponent(userId)); return r && r[0] && r[0].stripe_customer_id || null; },
  async saveSubscription(userId, sub, customerId) {
    const row = { user_id: userId, stripe_customer_id: customerId, stripe_subscription_id: sub.id, status: sub.status, current_period_end: sub.current_period_end ? new Date(sub.current_period_end * 1000).toISOString() : null, cancel_at_period_end: !!sub.cancel_at_period_end, updated_at: new Date().toISOString() };
    await lib.sb('/rest/v1/subscriptions?on_conflict=user_id', { method: 'POST', headers: { prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(row) });
  }
};
module.exports = lib;
