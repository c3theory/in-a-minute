// Update 2 Phase 3: release gate, pricing display, error recovery, backup/restore, getting-started, help/terms pages.
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),os=require('os'),path=require('path');const H=require('./_helpers');
let open,gated,priced;
test.before(async()=>{open=await H.start({});gated=await H.start({publicRelease:true});priced=await H.start({supabaseUrl:'https://x.supabase.co',supabaseAnonKey:'a',billing:true,pricing:{monthly:{label:'$4/mo'},annual:{label:'$40/yr'},trialDays:7}})});
test.after(async()=>{await open.stop();await gated.stop();await priced.stop()});
test('public-release gate hides unreviewed features but keeps safe ones',async()=>{
  const pg=await H.mk(gated);await H.onboard(gated,pg);await pg.waitForSelector('#gatenote');
  assert.equal(await pg.getByRole('button',{name:'Make it right'}).isDisabled(),true);
  assert.equal(await pg.evaluate(()=>__gam.state.profiles.length),2,'data untouched');
  await pg.getByRole('button',{name:'Celebrate'}).click();await pg.locator('#approve').click();await pg.getByRole('dialog').getByRole('button',{name:'Approve',exact:true}).click();assert.equal(await pg.locator('canvas#wheel').count(),1,'celebrate still works');
  await pg.getByRole('button',{name:'For me',exact:true}).click();await pg.waitForSelector('#gatecard');assert.equal(await pg.locator('#sec-reset').count(),0);
  for(const t of ['Calm','Together']){await pg.getByRole('button',{name:t,exact:true}).click();assert.ok((await pg.locator('main').innerText()).length>50)}
  await pg.getByRole('button',{name:'Grown-ups',exact:true}).click();assert.equal(await pg.locator('#addc').isDisabled(),true);
  assert.deepEqual(await H.axe(pg,'gated'),[]);assert.deepEqual(pg.errs,[]);
});
test('private beta (no flag) keeps everything available',async()=>{
  const pg=await H.mk(open);await H.onboard(open,pg);assert.equal(await pg.getByRole('button',{name:'Make it right'}).isDisabled(),false);assert.equal(await pg.locator('#gatenote').count(),0);
  await H.too(pg);assert.equal(await pg.locator('#gatecard').count(),0);
});
test('pricing from config is shown in Plans; no price ids reach the page',async()=>{
  const pg=await H.mk(priced);await H.onboard(priced,pg);await pg.getByRole('button',{name:'Grown-ups',exact:true}).click();await pg.waitForSelector('#pricing');
  const t=await pg.locator('#pricing').innerText();assert.match(t,/\$4\/mo/);assert.match(t,/\$40\/yr/);assert.match(t,/7-day free trial/);assert.match(t,/Cancel any time/);
  assert.ok(!(await pg.content()).includes('price_'));
});
test('error recovery screen: shown on app error, offers reload/backup, keeps data, accessible',async()=>{
  const pg=await H.mk(open,{acceptDownloads:true});await H.onboard(open,pg);
  await pg.evaluate(()=>dispatchEvent(new ErrorEvent('error',{filename:location.origin+'/src/app.js',message:'boom',error:new Error('boom')})));
  await pg.waitForSelector('#crash');assert.match(await pg.locator('#crash').innerText(),/Something went wrong/);
  assert.equal(await pg.evaluate(()=>document.activeElement.id),'crash-reload');
  const [dl]=await Promise.all([pg.waitForEvent('download'),pg.click('#crash-backup')]);const f=await dl.path();const d=JSON.parse(fs.readFileSync(f,'utf8'));assert.equal(d.profiles.length,2);
  assert.deepEqual((await H.axe(pg,'crash')).filter(x=>!/^crash (region|landmark)/.test(x)),[]);
  await pg.click('#crash-reload');await pg.waitForSelector('#cat');assert.equal((await H.state(pg)).profiles.length,2,'data survived reload');
  await pg.evaluate(()=>dispatchEvent(new ErrorEvent('error',{filename:'chrome-extension://x/inject.js',message:'ext'})));assert.equal(await pg.locator('#crash').count(),0,'third-party errors ignored');
});
test('render failure shows recovery instead of a blank page',async()=>{
  const pg=await H.mk(open);await H.onboard(open,pg);await pg.evaluate(()=>{Element.prototype.replaceChildren=function(){throw new Error('render boom')}});
  await pg.getByRole('button',{name:'Calm',exact:true}).click();await pg.waitForSelector('#crash');assert.match(await pg.locator('#crash').innerText(),/Something went wrong/);
});
test('backup export → damage → restore round trip; bad files rejected; PIN and plan kept',async()=>{
  const pg=await H.mk(open,{acceptDownloads:true});await H.onboard(open,pg,{pin:'4321'});
  await pg.getByRole('button',{name:'Grown-ups',exact:true}).click();await pg.fill('#unlockpin,#pin,input[type=password]','4321').catch(()=>{});
  const unlock=pg.getByRole('button',{name:/Unlock|Open/});if(await unlock.count())await unlock.first().click();
  await pg.waitForSelector('#export');const [dl]=await Promise.all([pg.waitForEvent('download'),pg.click('#export')]);const file=await dl.path();
  assert.ok((await H.state(pg)).settings.lastBackup>0,'backup time recorded');const orig=JSON.parse(fs.readFileSync(file,'utf8'));assert.equal(orig.settings.pinHash,null,'PIN hash never exported');
  // damage: delete a profile
  await pg.evaluate(()=>{const s=__gam.state;s.profiles.pop();});await pg.evaluate(()=>0);
  const bad=path.join(os.tmpdir(),'bad.json');fs.writeFileSync(bad,'{"hello":1}');await pg.setInputFiles('#restorefile',bad);await pg.waitForFunction(()=>/does not look like/.test(document.getElementById('restoremsg').textContent));
  const before=await pg.evaluate(()=>__gam.state.profiles.length);assert.equal(before,1,'damaged');await pg.setInputFiles('#restorefile',file);await pg.getByRole('dialog').waitFor();
  await pg.getByRole('dialog').getByLabel('Grown-up PIN').fill('4321');await pg.getByRole('dialog').getByRole('button',{name:'Restore',exact:true}).click();
  await pg.waitForFunction(n=>__gam.state.profiles.length!==n,before);const st=await H.state(pg);assert.equal(st.profiles.length,orig.profiles.length);assert.ok(st.settings.pinHash,'local PIN kept');assert.equal(st.onboarded,true);
  assert.deepEqual(pg.errs,[]);
});
test('getting-started card reflects progress and can be hidden',async()=>{
  const pg=await H.mk(open);await H.onboard(open,pg);await pg.getByRole('button',{name:'Grown-ups',exact:true}).click();
  const t=await pg.locator('#start').innerText();assert.match(t,/○ Set a grown-up PIN/);assert.match(t,/Help & safety guide/);
  await pg.click('#hidestart');assert.equal(await pg.locator('#start').count(),0);await pg.reload();await pg.getByRole('button',{name:'Grown-ups',exact:true}).click();assert.equal(await pg.locator('#start').count(),0);
});
test('help and terms pages: load, safety guidance present, accessible, cached offline',async()=>{
  const ctx=await open.browser.newContext();const pg=await ctx.newPage();pg.errs=[];pg.on('pageerror',e=>pg.errs.push(e.message));
  await pg.goto(open.base);await pg.evaluate(()=>navigator.serviceWorker.ready);await pg.waitForTimeout(800);
  for(const [u,re] of [['help.html',/If someone may be in danger/],['terms.html',/DRAFT/]]){await pg.goto(open.base+u);assert.match(await pg.locator('main').innerText(),re);assert.ok(!H.BADTEXT.test(await pg.locator('main').innerText()));assert.deepEqual(await H.axe(pg,u),[])}
  await ctx.setOffline(true);await pg.goto(open.base+'help.html');assert.match(await pg.locator('h1').innerText(),/Help/);assert.deepEqual(pg.errs,[]);await ctx.close();
});
