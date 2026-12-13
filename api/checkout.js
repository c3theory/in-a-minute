'use strict';
const lib = require('./_lib');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return lib.send(res, 405, { error: 'Method not allowed' });
  if (!lib.billingEnabled()) return lib.send(res, 503, { error: 'Billing is not enabled' });
  const user = await lib.authUser(req); if (!user) return lib.send(res, 401, { error: 'Sign in required' });
  try {
    const stripe = lib.stripeFactory(), site = lib.siteUrl(); if (!site) return lib.send(res, 500, { error: 'SITE_URL not set' });
    let body = req.body; if (Buffer.isBuffer(body)) body = body.toString(); if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
    const plan = body && body.plan === 'annual' ? 'annual' : 'monthly', price = lib.priceId(plan);
    if (!price) return lib.send(res, 400, { error: 'That plan is not available' });
    const trial = lib.pricing().trialDays;
    const customer = await lib.customerFor(user.id);
    const s = await stripe.checkout.sessions.create({
      mode: 'subscription', line_items: [{ price, quantity: 1 }],
      ...(customer ? { customer } : { customer_email: user.email }),
      client_reference_id: user.id, subscription_data: { metadata: { user_id: user.id, plan }, ...(trial ? { trial_period_days: trial } : {}) }, metadata: { user_id: user.id },
      allow_promotion_codes: true, success_url: site + '/?billing=success', cancel_url: site + '/?billing=cancel'
    });
    lib.send(res, 200, { url: s.url });
  } catch (e) { lib.send(res, 500, { error: 'Could not start checkout' }); }
};
