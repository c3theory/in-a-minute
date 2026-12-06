'use strict';
// Public (non-secret) client configuration. The anon key is designed to be public; RLS protects data.
const lib = require('./_lib');
module.exports = (req, res) => {
  const url = process.env.SUPABASE_URL || '', key = process.env.SUPABASE_ANON_KEY || '';
  lib.send(res, 200, url && key ? { supabaseUrl: url, supabaseAnonKey: key, billing: lib.billingEnabled() } : {});
};
