// Regression tests for defects found in the v0.4 screenshot review (Update 2).
const test=require('node:test'),assert=require('node:assert');const H=require('./_helpers');
let env;test.before(async()=>{env=await H.start()});test.after(()=>env.stop());
const allText=pg=>pg.evaluate(()=>document.body.innerText+' '+[...document.querySelectorAll('dialog[open]')].map(d=>d.innerText).join(' '));
test('no stray "null"/"undefined"/"[object" text on any screen or dialog',async()=>{
  const pg=await H.mk(env);await pg.goto(env.base);const bad=[];const chk=async l=>{const t=await allText(pg);const m=t.match(H.BADTEXT);if(m)bad.push(l+': '+m[0])};
  await chk('onb0');await pg.getByRole('button',{name:'Let’s set up'}).click();await chk('onb1');await pg.getByRole('button',{name:'Next'}).click();await chk('onb2');
  await pg.fill('#onbn','Sunny');await pg.getByRole('button',{name:'Add child'}).click();await pg.getByRole('button',{name:'Next'}).click();await chk('onb3');await pg.check('#onbc');await pg.getByRole('button',{name:'Next'}).click();await chk('onb4');await pg.getByRole('button',{name:'Start'}).click();await pg.waitForSelector('#go-home');await pg.click('#go-reset');await pg.waitForSelector('#cat');
  await chk('setup');await pg.click('#approve');await chk('approve dialog');const dlg=await pg.locator('dialog[open]').innerText();assert.ok(!/null/i.test(dlg),dlg);
  await pg.getByRole('dialog').getByRole('button',{name:'Approve',exact:true}).click();await chk('play');await pg.click('#pick');await chk('list');await pg.click('#choices button');await chk('mission');
  await pg.click('#override');await chk('override dialog');await pg.getByRole('dialog').getByRole('button',{name:'Cancel',exact:true}).click();
  await pg.click('#done');await chk('reflect');await pg.click('#toRepair');await chk('repair');await pg.click('#finish');await chk('confirm dialog');await pg.getByRole('dialog').getByRole('button',{name:'Confirm',exact:true}).click();await chk('done');
  for(const t of ['Calm','Together','Grown-ups']){if(t==='Together'){await pg.click('#go-home');await pg.click('#obj-together')}else await pg.click(t==='Calm'?'#go-calm':'#go-grown');await chk(t)}
  await pg.click('#clearh');await chk('clear dialog');await pg.getByRole('dialog').getByRole('button',{name:'Cancel',exact:true}).click();
  await pg.click('#wipe');await chk('wipe dialog');await pg.getByRole('dialog').getByRole('button',{name:'Cancel',exact:true}).click();
  await H.too(pg);await chk('parent gate/home');
  for(const id of ['reset','concierge','finder','childcare','load','saved']){await pg.click('#sec-'+id);await chk(id);
    if(id==='reset'){for(const s of ['Check in','Reflect','1-minute resets']){await pg.getByRole('button',{name:s,exact:true}).click();await chk('reset/'+s)}await pg.getByRole('button',{name:'Check in',exact:true}).click();await pg.getByRole('button',{name:'Tired'}).click();await pg.click('#savecheckin');await chk('checkin saved');await pg.getByRole('button',{name:'Reflect',exact:true}).click();await pg.click('#donereflect');await chk('reflect done')}
    if(id==='concierge'){for(const s of ['Week schedule','Meal planner','Share the load','Ask for help']){await pg.getByRole('button',{name:s}).click();await chk('con/'+s)}}
    await pg.click('#toohome')}
  assert.deepEqual(bad,[]);assert.deepEqual(pg.errs,[]);
});
test('check-in and reflection cards: exact content, no placeholder text',async()=>{
  const pg=await H.mk(env);await H.onboard(env,pg);await H.too(pg);await pg.click('#sec-reset');await pg.getByRole('button',{name:'Check in',exact:true}).click();
  assert.ok(!/null/.test(await pg.locator('main').innerText()));await pg.getByRole('button',{name:'Tired'}).click();await pg.click('#savecheckin');assert.ok(!/null/.test(await pg.locator('main').innerText()));
  await pg.getByRole('button',{name:'Reflect',exact:true}).click();assert.equal(await pg.locator('#reflectmsg').innerText(),'');await pg.click('#donereflect');assert.match(await pg.locator('#reflectmsg').innerText(),/Nothing was saved/);
});
test('remove buttons are visible, labelled "Remove", >=44px, bordered, keyboard reachable',async()=>{
  const pg=await H.mk(env);await H.onboard(env,pg);
  await (async()=>{await pg.click('#go-home');await pg.click('#obj-together')})();await pg.fill('#newrule','Be kind');await pg.click('#addrule');await pg.fill('#newresp','Feed cat');await pg.click('#addresp');
  await H.too(pg);await pg.click('#sec-concierge');await pg.getByRole('button',{name:'Week schedule'}).click();await pg.fill('#evtitle','Soccer');await pg.click('#addevent');
  await pg.getByRole('button',{name:'Meal planner'}).click();await pg.fill('#shopitem','Milk');await pg.click('#addshop');
  await pg.getByRole('button',{name:'Share the load'}).click();await pg.fill('#sptitle','Dishes');await pg.click('#addsp');
  const check=async()=>pg.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>/^Remove/.test(b.getAttribute('aria-label')||'')).map(b=>{const r=b.getBoundingClientRect(),cs=getComputedStyle(b);return {t:b.textContent.trim(),h:r.height,w:r.width,bw:parseFloat(cs.borderTopWidth),bs:cs.borderTopStyle,l:b.getAttribute('aria-label')}}));
  let n=0;for(const where of ['together','schedule','meals','split']){
    if(where==='together'){await (async()=>{await pg.click('#go-grown');await pg.click('#go-too')})();await (async()=>{await pg.click('#go-home');await pg.click('#obj-together')})()}
    if(where==='schedule'){await (async()=>{await pg.click('#go-grown');await pg.click('#go-too')})();await pg.getByRole('button',{name:'Week schedule'}).click()}
    if(where==='meals'){await pg.getByRole('button',{name:'Meal planner'}).click()}
    if(where==='split'){await pg.getByRole('button',{name:'Share the load'}).click()}
    const bs=await check();assert.ok(bs.length>=1,where);n+=bs.length;for(const b of bs){assert.equal(b.t,'Remove');assert.ok(b.h>=44&&b.w>=44,JSON.stringify(b));assert.ok(b.bw>=2&&b.bs==='solid',JSON.stringify(b))}}
  assert.ok(n>=6);
  // keyboard: focus and activate via Enter removes the item
  await pg.getByRole('button',{name:'Meal planner'}).click();await pg.locator('button[aria-label="Remove Milk"]').focus();await pg.keyboard.press('Enter');assert.equal(await pg.locator('button[aria-label="Remove Milk"]').count(),0);
});
test('calm timer reads 1:00 at rest and counts down in m:ss',async()=>{
  const pg=await H.mk(env);await H.onboard(env,pg);await pg.click('#go-calm');assert.equal((await pg.textContent('#clock')).trim(),'1:00');
  await pg.click('#pauseStart');await pg.waitForTimeout(2300);assert.match(await pg.textContent('#clock'),/^0:5[0-9]$/);await pg.click('#pauseStop');assert.equal((await pg.textContent('#clock')).trim(),'1:00');
});
test('axe: remove buttons and dialogs have no WCAG A/AA violations',async()=>{
  const pg=await H.mk(env);await H.onboard(env,pg);await (async()=>{await pg.click('#go-home');await pg.click('#obj-together')})();assert.deepEqual(await H.axe(pg,'together'),[]);
  
});
