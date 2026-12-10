'use strict';
const lib = require('./_lib');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return lib.send(res, 405, { error: 'Method not allowed' });
  if (!lib.billingEnabled() || !process.env.STRIPE_WEBHOOK_SECRET) return lib.send(res, 503, { error: 'Billing is not enabled' });
  let event;
  try { event = lib.stripeFactory().webhooks.constructEvent(await lib.rawBody(req), req.headers['stripe-signature'] || '', process.env.STRIPE_WEBHOOK_SECRET); }
  catch (e) { return lib.send(res, 400, { error: 'Invalid signature' }); }
  try {
    const t = event.type, o = event.data.object;
    if (t === 'checkout.session.completed' && o.mode === 'subscription' && o.subscription) {
      const sub = await lib.stripeFactory().subscriptions.retrieve(typeof o.subscription === 'string' ? o.subscription : o.subscription.id);
      const uid = o.client_reference_id || (o.metadata && o.metadata.user_id) || (sub.metadata && sub.metadata.user_id);
      if (uid) await lib.saveSubscription(uid, sub, typeof o.customer === 'string' ? o.customer : o.customer && o.customer.id);
    } else if (/^customer\.subscription\.(created|updated|deleted)$/.test(t)) {
      let uid = o.metadata && o.metadata.user_id; const cust = typeof o.customer === 'string' ? o.customer : o.customer.id;
      if (!uid) { const r = await lib.sb('/rest/v1/subscriptions?select=user_id&stripe_customer_id=eq.' + encodeURIComponent(cust)); uid = r && r[0] && r[0].user_id; }
      if (uid) await lib.saveSubscription(uid, t.endsWith('deleted') ? { ...o, status: 'canceled' } : o, cust);
    }
    lib.send(res, 200, { received: true });
  } catch (e) { lib.send(res, 500, { error: 'Handler error' }); }  // Stripe will retry
};
module.exports.config = { api: { bodyParser: false } };
