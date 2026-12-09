'use strict';
const lib = require('./_lib');
// Deletes the signed-in parent's account: cancels Stripe subscription(s), deletes the Stripe customer,
// then deletes the auth user (cascades to family_snapshots and subscriptions).
module.exports = async (req, res) => {
  if (req.method !== 'DELETE') return lib.send(res, 405, { error: 'Method not allowed' });
  const user = await lib.authUser(req); if (!user) return lib.send(res, 401, { error: 'Sign in required' });
  let body = req.body; if (Buffer.isBuffer(body)) body = body.toString(); if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  if (!body || body.confirm !== 'DELETE') return lib.send(res, 400, { error: 'Confirmation required: send {"confirm":"DELETE"}.' });
  try {
    const customer = await lib.customerFor(user.id);
    if (customer && process.env.STRIPE_SECRET_KEY) { try { await lib.stripeFactory().customers.del(customer); } catch (e) { if (!(e && e.code === 'resource_missing')) throw e; } }
    await lib.sb('/auth/v1/admin/users/' + encodeURIComponent(user.id), { method: 'DELETE' });
    lib.send(res, 200, { deleted: true });
  } catch (e) { lib.send(res, 500, { error: 'Account deletion failed. Nothing further was deleted; please try again or contact support.' }); }
};
