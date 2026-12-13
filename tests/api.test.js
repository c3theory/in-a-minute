const test=require('node:test'),assert=require('node:assert');
const Stripe=require('stripe');
const lib=require('../api/_lib');
const H={config:require('../api/config'),checkout:require('../api/checkout'),portal:require('../api/portal'),account:require('../api/account'),webhook:require('../api/stripe-webhook')};
const ENV={SUPABASE_URL:'https://x.supabase.co',SUPABASE_ANON_KEY:'anon',SUPABASE_SERVICE_ROLE_KEY:'svc',STRIPE_SECRET_KEY:'sk_test_123',STRIPE_PRICE_ID:'price_1',STRIPE_WEBHOOK_SECRET:'whsec_test',SITE_URL:'https://beta.example.com'};
let calls,realFetch=global.fetch,realFactory=lib.stripeFactory;
test.beforeEach(()=>{ Object.assign(process.env,ENV); delete process.env.ALLOW_LIVE_BILLING; calls=[];
  global.fetch=async(url,o={})=>{ calls.push({url,o}); if(url.endsWith('/auth/v1/user')) return new Response(JSON.stringify(/Bearer good/.test(o.headers.authorization)?{id:'u1',email:'p@example.com'}:{}),{status:/Bearer good/.test(o.headers.authorization)?200:401}); if(url.includes('select=user_id')) return new Response(JSON.stringify([{user_id:'u1'}])); if(url.includes('select=stripe_customer_id')) return new Response(JSON.stringify([{stripe_customer_id:'cus_1'}])); return new Response('[]'); };
  lib.stripeFactory=()=>({checkout:{sessions:{create:async a=>{calls.push({stripe:'checkout',a});return {url:'https://checkout.stripe.com/c/x'}}}},billingPortal:{sessions:{create:async a=>{calls.push({stripe:'portal',a});return {url:'https://billing.stripe.com/p/x'}}}},customers:{del:async id=>{calls.push({stripe:'del',id})}},subscriptions:{retrieve:async id=>({id,status:'active',metadata:{user_id:'u1'},current_period_end:1900000000})},webhooks:Stripe('sk_test_123').webhooks}); });
test.afterEach(()=>{ global.fetch=realFetch; lib.stripeFactory=realFactory; });
const mkRes=()=>{ const r={code:0,body:null,headers:{},setHeader(k,v){this.headers[k]=v},end(b){this.body=b?JSON.parse(b):null}}; Object.defineProperty(r,'statusCode',{set(v){this.code=v},get(){return this.code}}); return r; };
const req=(method,auth,extra={})=>({method,headers:{...(auth?{authorization:'Bearer '+auth}:{}),...(extra.headers||{})},...extra});
test('config: empty when unset, keys when set, billing only in test mode',()=>{
  let r=mkRes();H.config(req('GET'),r);assert.equal(r.body.supabaseUrl,ENV.SUPABASE_URL);assert.equal(r.body.billing,true);assert.ok(!JSON.stringify(r.body).includes('svc'));
  process.env.STRIPE_SECRET_KEY='sk_live_abc';r=mkRes();H.config(req('GET'),r);assert.equal(r.body.billing,false);
  process.env.ALLOW_LIVE_BILLING='true';r=mkRes();H.config(req('GET'),r);assert.equal(r.body.billing,true);
  delete process.env.SUPABASE_URL;r=mkRes();H.config(req('GET'),r);assert.deepEqual(r.body,{publicRelease:false,pricing:{monthly:{label:'Monthly'},trialDays:0}});
});
test('checkout: method, auth, live-key guard, success uses verified user and SITE_URL',async()=>{
  let r=mkRes();await H.checkout(req('GET'),r);assert.equal(r.code,405);
  r=mkRes();await H.checkout(req('POST'),r);assert.equal(r.code,401);
  r=mkRes();await H.checkout(req('POST','bad'),r);assert.equal(r.code,401);
  process.env.STRIPE_SECRET_KEY='sk_live_x';r=mkRes();await H.checkout(req('POST','good'),r);assert.equal(r.code,503);process.env.STRIPE_SECRET_KEY='sk_test_123';
  r=mkRes();await H.checkout(req('POST','good',{headers:{origin:'https://evil.example',authorization:'Bearer good'}}),r);assert.equal(r.code,200);assert.match(r.body.url,/^https:\/\/checkout\.stripe\.com/);
  const a=calls.find(c=>c.stripe==='checkout').a;assert.equal(a.client_reference_id,'u1');assert.equal(a.mode,'subscription');assert.ok(a.success_url.startsWith('https://beta.example.com/'));assert.ok(!JSON.stringify(a).includes('evil'));
});
test('portal requires auth and a customer',async()=>{
  let r=mkRes();await H.portal(req('POST'),r);assert.equal(r.code,401);
  r=mkRes();await H.portal(req('POST','good'),r);assert.equal(r.code,200);assert.equal(calls.find(c=>c.stripe==='portal').a.customer,'cus_1');
});
test('account deletion: auth required; deletes stripe customer then auth user',async()=>{
  let r=mkRes();await H.account(req('DELETE'),r);assert.equal(r.code,401);assert.ok(!calls.some(c=>/admin\/users/.test(c.url||'')));
  r=mkRes();await H.account(req('GET','good'),r);assert.equal(r.code,405);
  r=mkRes();await H.account(req('DELETE','good'),r);assert.equal(r.code,400,'needs explicit confirm');assert.ok(!calls.some(c=>/admin\/users/.test(c.url||'')));
  r=mkRes();await H.account(req('DELETE','good',{body:{confirm:'nope'}}),r);assert.equal(r.code,400);
  r=mkRes();await H.account(req('DELETE','good',{body:{confirm:'DELETE'}}),r);assert.equal(r.code,200);
  assert.ok(calls.some(c=>c.stripe==='del'&&c.id==='cus_1'));const d=calls.find(c=>/\/auth\/v1\/admin\/users\/u1$/.test(c.url||''));assert.equal(d.o.method,'DELETE');assert.equal(d.o.headers.authorization,'Bearer svc');
});
function signed(type,obj){ const payload=JSON.stringify({id:'evt_1',type,data:{object:obj}}); const sig=Stripe.webhooks.generateTestHeaderString({payload,secret:'whsec_test'}); return {method:'POST',headers:{'stripe-signature':sig},body:payload}; }
test('webhook: rejects bad signature, accepts signed events and stores subscription state',async()=>{
  let r=mkRes();await H.webhook({method:'POST',headers:{'stripe-signature':'t=1,v1=bad'},body:'{}'},r);assert.equal(r.code,400);assert.ok(!calls.some(c=>(c.url||'').includes('subscriptions?on_conflict')));
  r=mkRes();await H.webhook(signed('customer.subscription.updated',{id:'sub_1',customer:'cus_1',status:'active',metadata:{user_id:'u1'},current_period_end:1900000000}),r);assert.equal(r.code,200);
  let w=calls.find(c=>(c.url||'').includes('subscriptions?on_conflict'));let row=JSON.parse(w.o.body);assert.equal(row.user_id,'u1');assert.equal(row.status,'active');assert.equal(w.o.headers.authorization,'Bearer svc');
  calls.length=0;r=mkRes();await H.webhook(signed('customer.subscription.deleted',{id:'sub_1',customer:'cus_1',status:'active',metadata:{}}),r);row=JSON.parse(calls.find(c=>(c.url||'').includes('subscriptions?on_conflict')).o.body);assert.equal(row.status,'canceled');assert.equal(row.user_id,'u1');
  calls.length=0;r=mkRes();await H.webhook(signed('checkout.session.completed',{mode:'subscription',subscription:'sub_9',customer:'cus_1',client_reference_id:'u1'}),r);assert.equal(r.code,200);assert.equal(JSON.parse(calls.find(c=>(c.url||'').includes('on_conflict')).o.body).stripe_subscription_id,'sub_9');
});
test('webhook disabled in live mode without explicit opt-in',async()=>{ process.env.STRIPE_SECRET_KEY='sk_live_x'; const r=mkRes(); await H.webhook(signed('customer.subscription.updated',{id:'s',customer:'c',metadata:{user_id:'u1'}}),r); assert.equal(r.code,503); });
test('schema.sql enables RLS and owner-only policies on both tables; no anon grants',()=>{
  const s=require('fs').readFileSync(__dirname+'/../supabase/schema.sql','utf8');
  assert.equal((s.match(/enable row level security/g)||[]).length,2);assert.match(s,/revoke all on public\.family_snapshots, public\.subscriptions from anon/);
  assert.ok(!/policy[^;]*subscriptions[^;]*for (insert|update|delete)/.test(s));assert.equal((s.match(/auth\.uid\(\) = user_id/g)||[]).length>=5,true);
});
test('no secrets or service keys referenced in client code',()=>{
  const fs=require('fs');for(const f of ['src/app.js','src/cloud.js','src/core.js','src/content.js','index.html','sw.js']){const t=fs.readFileSync(__dirname+'/../'+f,'utf8');assert.ok(!/service_role|SERVICE_ROLE|sk_(test|live)_|whsec_/.test(t),f);}
});

test('pricing config: public labels only, price ids stay server-side, trial bounded, plan selection',async()=>{
  Object.assign(process.env,{STRIPE_PRICE_ID_MONTHLY:'price_m',STRIPE_PRICE_ID_ANNUAL:'price_a',PRICE_DISPLAY_MONTHLY:'$X/mo',PRICE_DISPLAY_ANNUAL:'$Y/yr',TRIAL_DAYS:'7'});
  let r=mkRes();H.config(req('GET'),r);assert.deepEqual(r.body.pricing,{monthly:{label:'$X/mo'},annual:{label:'$Y/yr'},trialDays:7});assert.ok(!JSON.stringify(r.body).includes('price_'));
  r=mkRes();await H.checkout(req('POST','good',{body:{plan:'annual'}}),r);assert.equal(r.code,200);let a=calls.filter(c=>c.stripe==='checkout').pop().a;assert.equal(a.line_items[0].price,'price_a');assert.equal(a.subscription_data.trial_period_days,7);assert.equal(a.subscription_data.metadata.plan,'annual');
  r=mkRes();await H.checkout(req('POST','good',{body:JSON.stringify({plan:'bogus'})}),r);a=calls.filter(c=>c.stripe==='checkout').pop().a;assert.equal(a.line_items[0].price,'price_m');
  process.env.TRIAL_DAYS='999';assert.equal(lib.pricing().trialDays,0);delete process.env.STRIPE_PRICE_ID_ANNUAL;r=mkRes();await H.checkout(req('POST','good',{body:{plan:'annual'}}),r);assert.equal(r.code,400);
  delete process.env.STRIPE_PRICE_ID_MONTHLY;delete process.env.PRICE_DISPLAY_MONTHLY;delete process.env.PRICE_DISPLAY_ANNUAL;delete process.env.TRIAL_DAYS;
});
test('config: PUBLIC_RELEASE flag is exposed only when exactly "true"',()=>{
  let r=mkRes();H.config(req('GET'),r);assert.equal(r.body.publicRelease,false);process.env.PUBLIC_RELEASE='yes';r=mkRes();H.config(req('GET'),r);assert.equal(r.body.publicRelease,false);
  process.env.PUBLIC_RELEASE='true';r=mkRes();H.config(req('GET'),r);assert.equal(r.body.publicRelease,true);delete process.env.PUBLIC_RELEASE;
});
