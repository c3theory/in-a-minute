'use strict';
const lib = require('./_lib');
// Stripe customer portal: self-service cancellation, payment method and invoices.
module.exports = async (req, res) => {
  if (req.method !== 'POST') return lib.send(res, 405, { error: 'Method not allowed' });
  if (!lib.billingEnabled()) return lib.send(res, 503, { error: 'Billing is not enabled' });
  const user = await lib.authUser(req); if (!user) return lib.send(res, 401, { error: 'Sign in required' });
  try {
    const customer = await lib.customerFor(user.id); if (!customer) return lib.send(res, 404, { error: 'No subscription found' });
    const s = await lib.stripeFactory().billingPortal.sessions.create({ customer, return_url: lib.siteUrl() + '/' });
    lib.send(res, 200, { url: s.url });
  } catch (e) { lib.send(res, 500, { error: 'Could not open billing portal' }); }
};
