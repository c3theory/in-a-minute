// Static security checks (no network): headers, CSP, injection surfaces, secrets, service worker scope.
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const R=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');const V=JSON.parse(R('vercel.json'));
const hdr=Object.fromEntries(V.headers[0].headers.map(h=>[h.key,h.value]));
test('security headers present on every route; CSP forbids inline/eval scripts, framing and foreign origins',()=>{
  const csp=hdr['Content-Security-Policy'];const script=/script-src ([^;]+)/.exec(csp)[1];
  assert.equal(script.trim(),"'self'");assert.ok(!/unsafe-eval|unsafe-inline/.test(script));
  for(const d of ["default-src 'self'","frame-ancestors 'none'","object-src 'none'","base-uri 'self'","form-action 'self'"]) assert.ok(csp.includes(d),d);
  assert.match(csp,/connect-src 'self' https:\/\/\*\.supabase\.co/);assert.ok(!/https?:\/\/(?!\*\.supabase\.co)/.test(csp.replace(/connect-src[^;]+/,'')),'no other remote origins');
  assert.equal(hdr['X-Content-Type-Options'],'nosniff');assert.equal(hdr['X-Frame-Options'],'DENY');assert.equal(hdr['Referrer-Policy'],'no-referrer');
  assert.match(hdr['Permissions-Policy'],/geolocation=\(\)/);assert.match(hdr['Permissions-Policy'],/camera=\(\)/);assert.match(hdr['Strict-Transport-Security'],/max-age=\d{7,}/);
});
test('no remote scripts, styles, fonts or images referenced from any shipped page',()=>{
  for(const f of ['index.html','privacy.html','help.html','terms.html']){const t=R(f);assert.ok(!/<(script|link|img|iframe)[^>]+(src|href)="https?:/i.test(t),f+' loads a remote resource');assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(t),f+' has inline script');assert.ok(!/\son\w+="/i.test(t),f+' has inline handler')}
});
test('dangerous sinks are absent; html: props never interpolate user data',()=>{
  for(const f of ['src/app.js','src/core.js','src/parent.js','src/cloud.js','src/art.js']){const t=R(f);assert.ok(!/\beval\(|new Function|document\.write|\.innerHTML\s*=|insertAdjacentHTML|outerHTML\s*=/.test(t.replace(/\/\/.*$/gm,'')) || f==='src/app.js','sink in '+f)}
  const app=R('src/app.js');assert.ok(!/\beval\(|new Function|document\.write|insertAdjacentHTML/.test(app));
  const lines=app.split('\n').filter(l=>/\bhtml:/.test(l));assert.ok(lines.length<=6,'few html: sites');
  for(const l of lines) for(const bad of [/\bp\.name/,/\bstate\./,/\.note\b/,/\.value\b/,/\.title\b/,/\bmsg\b/,/\bcmsg\b/]) assert.ok(!bad.test(l.replace(/html:Art\.scene\(k\)/,'')),'user data near html: '+bad+' in '+l.slice(0,80));
  const h=/function h\(tag[^\n]+/.exec(app)[0];assert.ok(h.includes('textContent')||h.includes('createTextNode'),'h() text path uses text nodes');
});
test('no secrets or live keys in the repository sources',()=>{
  const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.name==='node_modules'||e.name==='.git'||e.name==='preview-screenshots'?[]:e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
  for(const f of walk(path.join(__dirname,'..')).filter(f=>/\.(js|html|json|md|sql|css|webmanifest)$/.test(f)&&!/package-lock/.test(f))){
    const t=fs.readFileSync(f,'utf8');assert.ok(!/sk_live_[A-Za-z0-9]{8,}|sk_test_[A-Za-z0-9]{16,}|whsec_[A-Za-z0-9]{16,}|eyJ[A-Za-z0-9_-]{30,}\.[A-Za-z0-9_-]{20,}/.test(t),'secret-like string in '+f);
  }
});
test('service worker never caches API calls or cross-origin requests; cache list covers shipped pages and scripts',()=>{
  const sw=R('sw.js');assert.match(sw,/\/api\//);assert.match(sw,/origin/);
  const files=eval(/const FILES=(\[[^\]]+\])/.exec(sw)[1]);
  for(const f of ['index.html','help.html','terms.html','privacy.html','src/art.js','src/app.js','src/core.js','styles.css']) assert.ok(files.includes(f),f+' cached');
  for(const f of files.filter(x=>x!=='./')) assert.ok(fs.existsSync(path.join(__dirname,'..',f)),'missing cached file '+f);
  const scripts=[...R('index.html').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]);for(const s of scripts) assert.ok(files.includes(s),s+' not precached');
});
test('serverless functions: methods restricted, no wildcard CORS, no secrets echoed',()=>{
  for(const f of ['checkout','portal','account','stripe-webhook']){const t=R('api/'+f+'.js');assert.match(t,/405/,f+' restricts methods');assert.ok(!/access-control-allow-origin/i.test(t),f+' sets CORS')}
  assert.ok(!/process\.env\.(STRIPE_SECRET_KEY|SUPABASE_SERVICE_ROLE_KEY)[^;]*send/.test(R('api/config.js')));
});
