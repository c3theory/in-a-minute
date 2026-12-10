// Cloud/billing UI tests against a mocked Supabase + API (no real network, no real accounts).
const test=require('node:test'),assert=require('node:assert');
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.join(__dirname,'..');const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const CSP=JSON.parse(fs.readFileSync(path.join(ROOT,'vercel.json'),'utf8')).headers[0].headers.find(h=>h.key==='Content-Security-Policy').value;
let server,base,browser;
test.before(async()=>{server=http.createServer((q,r)=>{let u=q.url.split('?')[0];if(u==='/')u='/index.html';const f=path.join(ROOT,u);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'x','content-security-policy':CSP});fs.createReadStream(f).pipe(r)});await new Promise(r=>server.listen(0,r));base='http://localhost:'+server.address().port+'/';browser=await chromium.launch()});
test.after(async()=>{await browser.close();server.close()});
const SB='https://test.supabase.co';
function backend(opts={}){ const db={snap:null,sub:opts.sub||null,deleted:false,hits:[],users:{'p@example.com':{pw:'longpassword',id:'u1'}}};
  const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
  const json=(route,b,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(b),headers:cors});
  async function install(ctx){
    await ctx.route('**/api/config',r=>json(r,{supabaseUrl:SB,supabaseAnonKey:'anon',billing:true}));
    await ctx.route('**/api/checkout',r=>json(r,{url:'https://checkout.stripe.com/c/test'}));
    await ctx.route('**/api/portal',r=>json(r,{url:'https://billing.stripe.com/p/test'}));
    await ctx.route('https://checkout.stripe.com/**',r=>r.fulfill({status:200,contentType:'text/html',body:'<h1>stripe test</h1>'}));
    await ctx.route('**/api/account',r=>{db.deleted=true;db.snap=null;json(r,{deleted:true})});
    await ctx.route(SB+'/**',async r=>{ const q=r.request(),u=new URL(q.url());db.hits.push(q.method()+' '+u.pathname);
      if(q.method()==='OPTIONS') return r.fulfill({status:204,headers:cors});
      if(u.pathname==='/auth/v1/signup') return json(r,{id:'u2',email:JSON.parse(q.postData()).email});
      if(u.pathname==='/auth/v1/token'){ const b=JSON.parse(q.postData()),usr=db.users[b.email]; if(!usr||usr.pw!==b.password) return json(r,{error_description:'Invalid login credentials'},400); return json(r,{access_token:'tok',refresh_token:'ref',expires_in:3600,user:{id:usr.id,email:b.email}}); }
      if(u.pathname==='/auth/v1/logout') return json(r,{});
      if(u.pathname==='/rest/v1/family_snapshots'){ if(q.method()==='GET') return json(r,db.snap?[db.snap]:[]); if(q.method()==='DELETE'){db.snap=null;return json(r,[])} const b=JSON.parse(q.postData()); db.snap={data:b.data,updated_at:new Date().toISOString()+Math.random()}; return json(r,[db.snap],201); }
      if(u.pathname==='/rest/v1/subscriptions') return json(r,db.sub?[db.sub]:[]);
      return json(r,{},404); }); }
  return {db,install}; }
async function mk(b,opts={}){const ctx=await browser.newContext({viewport:{width:390,height:800},...opts});await b.install(ctx);const pg=await ctx.newPage();pg.errs=[];pg.on('pageerror',e=>pg.errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/status of 40[04]/.test(m.text()))pg.errs.push(m.text())});return pg}
async function onboard(pg,kids=[['Sunny','6']]){await pg.goto(base);await pg.getByRole('button',{name:'Let’s set up'}).click();await pg.getByRole('button',{name:'Next'}).click();for(const [n,bd] of kids){await pg.fill('#onbn',n);await pg.selectOption('#onbb',bd);await pg.getByRole('button',{name:'Add child'}).click()}await pg.getByRole('button',{name:'Next'}).click();await pg.check('#onbc');await pg.getByRole('button',{name:'Next'}).click();await pg.getByRole('button',{name:'Start'}).click();await pg.waitForSelector('#go-home');await pg.click('#go-reset');await pg.waitForSelector('#go-home');await g.click('#go-reset');await g.waitForSelector('#cat')}
const signin=async(pg,pw='longpassword')=>{await pg.click('#go-grown');await pg.fill('#acct-email','p@example.com');await pg.fill('#acct-pw',pw);await pg.click('#signin')};
const syncOn=async pg=>{await pg.waitForSelector('#syncon');await pg.check('#sync-ok');await pg.click('#syncon');await pg.waitForFunction(()=>__gam.state.sync.lastSyncAt)};
test('no cloud traffic before the parent opts in',async()=>{
  const b=backend();const pg=await mk(b);await onboard(pg);await pg.waitForTimeout(500);assert.deepEqual(b.db.hits,[]);
  await pg.click('#go-grown');assert.equal(await pg.locator('#acct-email').count(),1);assert.deepEqual(b.db.hits,[]);assert.deepEqual(pg.errs,[]);
});
test('sign-up needs guardian confirmation and password length; wrong password rejected',async()=>{
  const b=backend();const pg=await mk(b);await onboard(pg);await pg.click('#go-grown');
  await pg.fill('#acct-email','new@example.com');await pg.fill('#acct-pw','short');await pg.click('#signup');assert.match(await pg.textContent('#cloudmsg'),/at least 8/);
  await pg.fill('#acct-pw','longpassword');await pg.click('#signup');assert.match(await pg.textContent('#cloudmsg'),/guardian/);
  await pg.check('#acct-ok');await pg.click('#signup');await pg.waitForFunction(()=>/confirm your account/.test(document.getElementById('cloudmsg').textContent));
  await pg.fill('#acct-email','p@example.com');await pg.fill('#acct-pw','wrongpassword');await pg.click('#signin');await pg.waitForFunction(()=>/Invalid login/.test(document.getElementById('cloudmsg').textContent));
});
test('consent-gated sync uploads minimal payload (no notes/PIN); a fresh second device loads it',async()=>{
  const b=backend();const pg=await mk(b);await onboard(pg,[['Sunny','6'],['Moss','13']]);
  await pg.click('#approve');await pg.getByRole('dialog').getByRole('button',{name:'Approve',exact:true}).click();await pg.click('#pick');await pg.click('#choices button');await pg.click('#done');
  await pg.fill('#note','private thought');await pg.check('#savenote');await pg.click('#toRepair');await pg.click('#finish');await pg.getByRole('dialog').getByRole('button',{name:'Confirm',exact:true}).click();await pg.waitForSelector('#again');
  await signin(pg);await pg.waitForSelector('#syncon');
  await pg.click('#syncon');assert.match(await pg.textContent('#cloudmsg'),/consent/);assert.equal(b.db.snap,null);
  await pg.check('#sync-ok');await pg.click('#syncon');await pg.waitForFunction(()=>__gam.state.sync.lastSyncAt);
  const s=JSON.stringify(b.db.snap.data);assert.ok(b.db.snap.data.profiles.length===2&&b.db.snap.data.history.length===1);assert.ok(!s.includes('private thought')&&!s.includes('pinHash')&&!s.includes('"sub"'));
  assert.equal(await pg.evaluate(()=>__gam.state.history[0].note),'private thought');
  // second device: signed in, sync enabled, nothing local
  const pg2=await mk(b);await pg2.goto(base);
  await pg2.evaluate(()=>{localStorage.setItem('gimmeaminute-auth',JSON.stringify({access:'tok',refresh:'ref',exp:Date.now()+3.6e6,user:{id:'u1',email:'p@example.com'}}));localStorage.setItem('gimmeaminute-v1',JSON.stringify({v:1,onboarded:false,profiles:[],sync:{enabled:true,lastRemoteAt:null,lastSyncAt:null}}))});
  await pg2.reload();await pg2.waitForSelector('#go-home');await pg2.click('#go-reset');await pg2.waitForSelector('#cat',{timeout:8000});assert.match(await pg2.textContent('#who'),/Sunny/);assert.equal(await pg2.evaluate(()=>__gam.state.history.length),1);
  assert.deepEqual(pg.errs,[]);assert.deepEqual(pg2.errs,[]);
});
test('offline edits stay local without errors; sync resumes when back online',async()=>{
  const b=backend();const pg=await mk(b);await onboard(pg);await signin(pg);await syncOn(pg);
  const first=b.db.snap.updated_at;await pg.context().setOffline(true);
  await (async()=>{await pg.click('#go-home');await pg.click('#obj-together')})();await pg.fill('#newrule','Be kind');await pg.click('#addrule');await pg.waitForTimeout(2600);
  assert.ok((await pg.evaluate(()=>__gam.state.rules)).includes('Be kind'));assert.equal(b.db.snap.updated_at,first);
  await pg.context().setOffline(false);await pg.evaluate(()=>dispatchEvent(new Event('online')));await pg.waitForTimeout(3200);
  assert.ok(b.db.snap.data.rules.includes('Be kind'));
});
test('Stripe test mode: active subscription unlocks premium limits; upgrade redirects to a Stripe host',async()=>{
  const b=backend({sub:{status:'active',current_period_end:'2030-01-01T00:00:00Z',cancel_at_period_end:false}});const pg=await mk(b);await onboard(pg,[['A','6'],['B','9']]);
  await signin(pg);await pg.waitForSelector('#upgrade');assert.match(await pg.textContent('#account'),/Subscription: Premium · active/);
  await pg.fill('#pname','C');await pg.click('#addp');assert.equal(await pg.evaluate(()=>__gam.state.profiles.length),3);
  await Promise.all([pg.waitForURL(/checkout\.stripe\.com/),pg.click('#upgrade')]);assert.match(pg.url(),/checkout\.stripe\.com\/c\/test/);
});
test('free account: limit applies and status says Free',async()=>{
  const b=backend();const pg=await mk(b);await onboard(pg,[['A','6'],['B','9']]);await signin(pg);await pg.waitForSelector('#upgrade');
  assert.match(await pg.textContent('#account'),/Subscription: Free/);await pg.fill('#pname','C');await pg.click('#addp');assert.equal(await pg.evaluate(()=>__gam.state.profiles.length),2);
});
test('delete account calls API, signs out, keeps local data; delete-all signs out and wipes',async()=>{
  const b=backend();const pg=await mk(b);await onboard(pg);await signin(pg);await pg.waitForSelector('#delacct');
  await pg.click('#delacct');await pg.getByRole('dialog').getByRole('button',{name:'Delete account'}).click();await pg.waitForSelector('#acct-email');
  assert.equal(b.db.deleted,true);assert.equal(await pg.evaluate(()=>localStorage.getItem('gimmeaminute-auth')),null);assert.equal(await pg.evaluate(()=>__gam.state.profiles.length),1);
  await signin(pg);await pg.waitForSelector('#signout');await pg.click('#wipe');await pg.getByRole('dialog').getByRole('button',{name:'Delete all'}).click();await pg.waitForSelector('text=Let’s set up');
  assert.equal(await pg.evaluate(()=>localStorage.getItem('gimmeaminute-auth')),null);assert.equal(await pg.evaluate(()=>localStorage.getItem('gimmeaminute-v1')),null);
});
test('delete cloud copy removes the remote snapshot',async()=>{
  const b=backend();const pg=await mk(b);await onboard(pg);await signin(pg);await syncOn(pg);
  assert.ok(b.db.snap);await pg.click('#delcloud');await pg.getByRole('dialog').getByRole('button',{name:'Delete cloud copy'}).click();await pg.waitForSelector('#syncon');assert.equal(b.db.snap,null);
});
test('axe: account card signed-out, signed-in (sync off/on, billing) has no WCAG A/AA violations',async()=>{
  const AXE=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
  const scan=async l=>{await pg.waitForTimeout(500);await pg.evaluate(AXE);const r=await pg.evaluate(()=>axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}));assert.deepEqual(r.violations.map(v=>v.id+': '+v.nodes.slice(0,2).map(n=>n.target.join(' ')+' '+n.any[0].message).join('|')),[],l)};
  const b=backend();const pg=await mk(b);await onboard(pg);await pg.click('#go-grown');await scan('signed out');
  await pg.fill('#acct-email','p@example.com');await pg.fill('#acct-pw','longpassword');await pg.click('#signin');await pg.waitForSelector('#syncon');await scan('signed in, sync off');
  await pg.check('#sync-ok');await pg.click('#syncon');await pg.waitForFunction(()=>__gam.state.sync.lastSyncAt);await pg.waitForSelector('#syncnow');await scan('signed in, sync on');
});
