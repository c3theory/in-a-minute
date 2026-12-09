// Update 2: redesigned interface — age themes, reduced motion, larger text, offline assets, header wrap.
const test=require('node:test'),assert=require('node:assert');const H=require('./_helpers');
let env;test.before(async()=>{env=await H.start()});test.after(()=>env.stop());
const ds=(pg,k)=>pg.evaluate(k=>document.body.dataset[k]||'',k);
test('age-specific themes: young / mid / teen change look, not activities',async()=>{
  const pg=await H.mk(env);await H.onboard(env,pg,{kids:[['Tiny','4'],['Mid','9']]});
  const cats={};
  for(const [n,want] of [['Tiny','young'],['Mid','mid']]){
    await pg.locator('button.who').click();await pg.getByRole('dialog').getByRole('button',{name:new RegExp('^'+n)}).click();
    assert.equal(await ds(pg,'age'),want,n);
    cats[n]=await pg.locator('#cat option').allTextContents();
    const r=await pg.evaluate(()=>[getComputedStyle(document.body).getPropertyValue('--r').trim(),!!document.querySelector('.scene svg')]);
    assert.equal(r[1],true,'hero scene present');
    assert.notEqual(r[0],'16px');
  }
  const pt=await H.mk(env);await H.onboard(env,pt,{kids:[['Teen','13']]});assert.equal(await ds(pt,'age'),'teen');cats.Teen=await pt.locator('#cat option').allTextContents();
  assert.equal(await pt.evaluate(()=>getComputedStyle(document.body).getPropertyValue('--r').trim()),'16px');
  assert.deepEqual(cats.Tiny,cats.Teen,'same approved categories for all ages');
  assert.match(await pt.locator('.hello').innerText(),/Take a minute/);
  await H.too(pg);assert.equal(await ds(pg,'area'),'nook');await pg.getByRole('button',{name:'Reset',exact:true}).click();assert.equal(await ds(pg,'area'),'');
  assert.deepEqual(pg.errs,[]);
});
test('reduced motion: setting overrides, system preference honoured, persists',async()=>{
  const pg=await H.mk(env,{reducedMotion:'no-preference'});await H.onboard(env,pg);
  await pg.getByRole('button',{name:'Calm',exact:true}).click();
  const anim=()=>pg.evaluate(()=>getComputedStyle(document.querySelector('.dial')).animationName);
  assert.notEqual(await anim(),'none','animated by default');
  await pg.getByRole('button',{name:'Grown-ups',exact:true}).click();
  await pg.selectOption('#motion','reduce');assert.equal(await ds(pg,'motion'),'reduce');
  await pg.getByRole('button',{name:'Calm',exact:true}).click();assert.equal(await anim(),'none');
  assert.equal((await H.state(pg)).settings.motion,'reduce');
  await pg.reload();await pg.waitForSelector('#view');await pg.getByRole('button',{name:'Calm',exact:true}).click();assert.equal(await anim(),'none','persisted');
  await pg.getByRole('button',{name:'Grown-ups',exact:true}).click();await pg.selectOption('#motion','full');
  await pg.getByRole('button',{name:'Calm',exact:true}).click();assert.notEqual(await anim(),'none');
  const pg2=await H.mk(env,{reducedMotion:'reduce'});await H.onboard(env,pg2);assert.equal(await ds(pg2,'motion'),'reduce','follows device preference');
});
test('larger text setting scales type and persists',async()=>{
  const pg=await H.mk(env);await H.onboard(env,pg);const fs=()=>pg.evaluate(()=>parseFloat(getComputedStyle(document.body).fontSize));
  const base=await fs();await pg.getByRole('button',{name:'Grown-ups',exact:true}).click();await pg.check('#bigtext');
  assert.equal(await ds(pg,'text'),'large');assert.ok(await fs()>base);
  await pg.reload();await pg.waitForSelector('#view');assert.equal(await ds(pg,'text'),'large');
  assert.deepEqual(await H.axe(pg,'large'),[]);
});
test('mobile header: wordmark stays on one line at 320px',async()=>{
  const pg=await H.mk(env,{viewport:{width:320,height:640}});await H.onboard(env,pg);
  const r=await pg.evaluate(()=>{const e=document.querySelector('.wordmark');return [e.getBoundingClientRect().height,parseFloat(getComputedStyle(e).lineHeight)||0,document.documentElement.scrollWidth,innerWidth]});
  assert.ok(r[0]<r[1]*1.6+4,'single line '+r);assert.ok(r[2]<=r[3],'no horizontal scroll');
});
test('offline: redesigned assets (art, wheel, scenes) load from cache',async()=>{
  const ctx=await env.browser.newContext({viewport:{width:390,height:800}});const pg=await ctx.newPage();
  await pg.goto(env.base);await pg.evaluate(()=>navigator.serviceWorker.ready);await pg.waitForTimeout(800);await pg.reload();await pg.waitForTimeout(400);
  const keys=await pg.evaluate(async()=>{const c=await caches.keys();return (await (await caches.open(c[0])).keys()).map(r=>new URL(r.url).pathname)});
  assert.ok(keys.includes('/src/art.js'),'art.js precached');
  await ctx.setOffline(true);await pg.reload();await pg.waitForSelector('text=Let’s set up');
  await H.onboard(env,pg);assert.equal(await pg.locator('.scene svg').count(),1);
  await pg.locator('#approve').click();await pg.getByRole('dialog').getByRole('button',{name:'Approve',exact:true}).click();
  assert.equal(await pg.locator('canvas#wheel').count(),1);await ctx.close();
});
test('redesigned screens pass axe (young + teen, wheel, calm, nook)',async()=>{
  const pg=await H.mk(env);await H.onboard(env,pg,{kids:[['Tiny','4']]});const v=[];
  v.push(...await H.axe(pg,'reset'));await pg.locator('#approve').click();await pg.getByRole('dialog').getByRole('button',{name:'Approve',exact:true}).click();v.push(...await H.axe(pg,'wheel'));
  await pg.getByRole('button',{name:'Calm',exact:true}).click();v.push(...await H.axe(pg,'calm'));
  await H.too(pg);v.push(...await H.axe(pg,'nook'));assert.deepEqual(v,[]);
});
