'use strict';
// Public (non-secret) client configuration. The anon key is designed to be public; RLS protects data.
// publicRelease=true (env PUBLIC_RELEASE) tells the app to hide features that have not completed professional review.
const lib = require('./_lib');
module.exports = (req, res) => {
  const url = process.env.SUPABASE_URL || '', key = process.env.SUPABASE_ANON_KEY || '';
  const base = { publicRelease: process.env.PUBLIC_RELEASE === 'true', pricing: lib.pricing() };
  lib.send(res, 200, url && key ? { ...base, supabaseUrl: url, supabaseAnonKey: key, billing: lib.billingEnabled() } : base);
};
