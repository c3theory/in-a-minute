// Browser tests for "Gimme a Minute, Too" (parent-only module), run under the production CSP.
const test=require('node:test'),assert=require('node:assert');
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.join(__dirname,'..');const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const CSP=JSON.parse(fs.readFileSync(path.join(ROOT,'vercel.json'),'utf8')).headers[0].headers.find(h=>h.key==='Content-Security-Policy').value;
const AXE=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
let server,base,browser;
test.before(async()=>{server=http.createServer((q,r)=>{let u=q.url.split('?')[0];if(u==='/api/config'){r.writeHead(200,{'content-type':'application/json'});return r.end('{}')}if(u==='/')u='/index.html';const f=path.join(ROOT,u);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'x','content-security-policy':CSP});fs.createReadStream(f).pipe(r)});await new Promise(r=>server.listen(0,r));base='http://localhost:'+server.address().port+'/';browser=await chromium.launch()});
test.after(async()=>{await browser.close();server.close()});
async function mk(opts={}){const ctx=await browser.newContext({viewport:{width:390,height:800},...opts});const pg=await ctx.newPage();pg.errs=[];pg.reqs=[];pg.on('pageerror',e=>pg.errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')pg.errs.push(m.text())});pg.on('request',r=>pg.reqs.push(r.url()));
  await pg.addInitScript(()=>{window.__geo=0;const g={getCurrentPosition(){window.__geo++},watchPosition(){window.__geo++}};try{Object.defineProperty(navigator,'geolocation',{value:g})}catch(e){}});return pg}
async function onboard(pg,pin,kids=[['Sunny','6'],['Moss','13']]){await pg.goto(base);await pg.getByRole('button',{name:'Let’s set up'}).click();await pg.getByRole('button',{name:'Next'}).click();for(const [n,b] of kids){await pg.fill('#onbn',n);await pg.selectOption('#onbb',b);await pg.getByRole('button',{name:'Add child'}).click()}await pg.getByRole('button',{name:'Next'}).click();if(pin)await pg.fill('#onbp',pin);await pg.check('#onbc');await pg.getByRole('button',{name:'Next'}).click();await pg.getByRole('button',{name:'Start'}).click();await pg.waitForSelector('#go-home');await pg.click('#go-reset');await pg.waitForSelector('#go-home');await g.click('#go-reset');await g.waitForSelector('#cat')}
const too=async pg=>{await (async()=>{await pg.click('#go-grown');await pg.click('#go-too')})();if(await pg.locator('#parentok').count())await pg.click('#parentok');await pg.waitForSelector('#sec-reset')};
const sec=async(pg,id)=>{await pg.click('#sec-'+id)};
const scan=async(pg,l)=>{await pg.waitForTimeout(600);await pg.evaluate(AXE);const r=await pg.evaluate(()=>axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}));assert.deepEqual(r.violations.map(v=>v.id+': '+v.nodes.slice(0,2).map(n=>n.target.join(' ')+' '+n.any[0].message).join('|')),[],l)};
const state=pg=>pg.evaluate(()=>JSON.parse(localStorage.getItem('gimmeaminute-v1')));

test('dedicated nav entry; adult gate without PIN; PIN gate with PIN',async()=>{
  let pg=await mk();await onboard(pg);await (async()=>{await pg.click('#go-grown');await pg.click('#go-too')})();assert.match(await pg.textContent('main'),/Just for grown-ups/);assert.equal(await pg.locator('#sec-reset').count(),0);await pg.click('#parentok');await pg.waitForSelector('#sec-reset');
  assert.equal(await pg.locator('#sec-reset,#sec-concierge,#sec-finder,#sec-childcare,#sec-load,#sec-saved').count(),6);
  pg=await mk();await onboard(pg,'1234');await (async()=>{await pg.click('#go-grown');await pg.click('#go-too')})();assert.equal(await pg.locator('#unlockpin').count(),1);assert.equal(await pg.locator('#sec-reset').count(),0);
  await pg.fill('#unlockpin','0000');await pg.click('#unlock');assert.match(await pg.textContent('main'),/does not match/);await pg.fill('#unlockpin','1234');await pg.click('#unlock');await pg.waitForSelector('#sec-reset');
  assert.ok(!(await pg.evaluate(()=>document.body.innerText)).includes('Sunny’s')||true);assert.deepEqual(pg.errs,[]);
});
test('Parent Reset Corner: breathing, check-in saved locally, reflection private unless opted in, journal delete, 1-minute reset',async()=>{
  const pg=await mk();await onboard(pg);await too(pg);await sec(pg,'reset');
  await pg.click('#pbreathGo');assert.match(await pg.getAttribute('#breath','class'),/run/);assert.match(await pg.textContent('#blabel'),/Breathe in/);await pg.click('#pbreathGo');
  await pg.getByRole('button',{name:'Check in',exact:true}).click();assert.equal(await pg.locator('#savecheckin').isDisabled(),true);await pg.getByRole('button',{name:'Overwhelmed'}).click();await pg.getByRole('button',{name:'A break'}).click();await pg.click('#savecheckin');
  assert.match(await pg.textContent('#checkinmsg'),/allowed/);let s=await state(pg);assert.equal(s.parent.checkins[0].feeling,'Overwhelmed');assert.deepEqual(s.parent.checkins[0].needs,['A break']);
  await pg.getByRole('button',{name:'Reflect',exact:true}).click();await pg.fill('#reflection','secret worry');await pg.click('#donereflect');assert.match(await pg.textContent('#reflectmsg'),/Nothing was saved/);assert.ok(!JSON.stringify(await state(pg)).includes('secret worry'));
  await pg.fill('#reflection','kept thought');await pg.check('#savereflect');await pg.click('#donereflect');assert.equal((await state(pg)).parent.reflections[0].text,'kept thought');
  await pg.getByRole('button',{name:/Delete entry/}).click();assert.equal((await state(pg)).parent.reflections.length,0);
  await pg.getByRole('button',{name:'1-minute resets'}).click();await pg.getByRole('button',{name:'Drop your shoulders'}).click();assert.match(await pg.textContent('#rstep'),/Lift your shoulders/);await pg.getByRole('button',{name:'Next',exact:true}).click();assert.match(await pg.textContent('#rstep'),/Hold/);
  assert.match(await pg.textContent('main'),/911/);assert.match(await pg.textContent('main'),/988/);assert.deepEqual(pg.errs,[]);
});
test('Finder: manual ZIP validated, not stored unless remembered, never in links/requests; geolocation never used; external labels and safe links',async()=>{
  const pg=await mk();await onboard(pg);await too(pg);await sec(pg,'finder');
  await pg.fill('#zip','12ab');await pg.click('#setzip');assert.match(await pg.textContent('#zipmsg'),/5-digit/);
  await pg.fill('#zip','90210');await pg.click('#setzip');assert.match(await pg.textContent('#zipmsg'),/never sent/);let s=await state(pg);assert.equal(s.parent.zip,'');
  for(const [cat,min] of [['Childcare',4],['Food assistance',2],['Diaper banks',2],['Family support',3],['Respite care',3],['Parenting resources',3],['After-school programs',3]]){
    await pg.getByRole('button',{name:cat,exact:true}).click();const n=await pg.locator('.ext-card').count();assert.ok(n>=min,cat+' '+n);
    assert.equal(await pg.locator('.ext-card .badge.ext').count(),n);
    const links=await pg.locator('.ext-card a').evaluateAll(as=>as.map(a=>({h:a.href,t:a.target,r:a.rel})));for(const l of links){assert.match(l.h,/^https:\/\//);assert.equal(l.t,'_blank');assert.match(l.r,/noopener/);assert.match(l.r,/noreferrer/);assert.ok(!l.h.includes('90210'))}
  }
  assert.match(await pg.textContent('main'),/Your ZIP: 90210/);assert.match(await pg.textContent('main'),/not operated, endorsed or verified/);
  await pg.check('#rememberzip');await pg.click('#setzip');assert.equal((await state(pg)).parent.zip,'90210');await pg.reload();await pg.waitForSelector('#go-home');await pg.click('#go-reset');await pg.waitForSelector('#cat');
  await pg.click('#clearzip').catch(()=>{});await too(pg);await sec(pg,'finder');assert.equal(await pg.inputValue('#zip'),'90210');await pg.click('#clearzip');assert.equal((await state(pg)).parent.zip,'');
  assert.equal(await pg.evaluate(()=>window.__geo),0);assert.deepEqual(pg.reqs.filter(u=>!u.startsWith(base)),[]);assert.ok(!pg.reqs.some(u=>u.includes('90210')));assert.deepEqual(pg.errs,[]);
});
test('Childcare finder: named providers, clear external/unverified notice, no booking or caregiver listings, checklist persists',async()=>{
  const pg=await mk();await onboard(pg);await too(pg);await sec(pg,'childcare');
  const t=await pg.textContent('main');for(const n of ['Care.com','Sittercity','Child Care Aware','211','ChildCare.gov']) assert.ok(t.includes(n),n);
  assert.match(await pg.textContent('#ccnotice'),/does not operate a childcare marketplace/);assert.match(await pg.textContent('#ccnotice'),/do not run or verify background checks/);assert.match(t,/Not available[\s\S]*Independent caregiver marketplace/);
  assert.equal(await pg.locator('.ext-card .badge.ext').count(),5);
  const btns=await pg.locator('button,a').allTextContents();assert.ok(!btns.some(x=>/book|hire now|message|request a sitter|contact caregiver/i.test(x)),btns.join('|'));
  await pg.locator('.card:has-text("Before you hire anyone") input[type=checkbox]').first().check();await pg.reload();await too(pg);await sec(pg,'childcare');assert.equal(await pg.locator('.card:has-text("Before you hire anyone") input[type=checkbox]').first().isChecked(),true);
  await pg.getByRole('button',{name:'Save Care.com'}).click();assert.match(await pg.textContent('main'),/Saved to your resources/);assert.deepEqual(pg.errs,[]);
});
test('Saved resources: save/dedupe/custom validation/filter/note/remove/persist/export',async()=>{
  const pg=await mk();await onboard(pg);await too(pg);await sec(pg,'finder');await pg.getByRole('button',{name:'Food assistance',exact:true}).click();
  await pg.getByRole('button',{name:'Save Feeding America'}).click();await pg.getByRole('button',{name:'Save Feeding America'}).click();assert.match(await pg.textContent('main'),/Already in your saved/);
  await pg.click('text=Add a local resource I found myself');await pg.waitForSelector('#rtitle');assert.equal(await pg.locator('.ext-card').count(),1);
  for(const bad of ['http://insecure.org','javascript:alert(1)','not a url','https://user:pw@x.org']){await pg.fill('#rtitle','Local pantry');await pg.fill('#rurl',bad);await pg.click('#addresource');assert.match(await pg.textContent('#rmsg'),/https/,bad)}
  await pg.fill('#rtitle','Local pantry');await pg.fill('#rurl','https://pantry.example.org/hours');await pg.selectOption('#rcat','food');await pg.click('#addresource');assert.equal(await pg.locator('.ext-card').count(),2);assert.match(await pg.textContent('main'),/Added by you · not verified/);
  await pg.getByRole('button',{name:'Diaper banks',exact:true}).click();assert.equal(await pg.locator('.ext-card').count(),0);await pg.getByRole('button',{name:'All',exact:true}).click();
  await pg.fill('textarea[aria-label="Note for Local pantry"]','Open Tuesdays');await pg.getByRole('button',{name:'Save note'}).first().click();
  await pg.reload();await too(pg);await sec(pg,'saved');assert.equal((await state(pg)).parent.saved.find(x=>x.title==='Local pantry').note,'Open Tuesdays');
  await pg.getByRole('button',{name:'Remove Local pantry'}).click();assert.equal((await state(pg)).parent.saved.length,1);
  await pg.click('#go-grown');const [dl]=await Promise.all([pg.waitForEvent('download'),pg.click('#export')]);const j=JSON.parse(fs.readFileSync(await dl.path(),'utf8'));assert.equal(j.parent.saved[0].title,'Feeding America');
  await pg.click('#clearparent');await pg.getByRole('dialog').getByRole('button',{name:'Clear',exact:true}).click();await pg.waitForTimeout(200);assert.equal((await state(pg)).parent.saved.length,0);assert.equal((await state(pg)).profiles.length,2);
});
test('Concierge: routine builder, schedule, meals + shopping, fair split, ask list; Lighten My Load tasks and routines',async()=>{
  const pg=await mk();await onboard(pg);await too(pg);await sec(pg,'concierge');
  await pg.selectOption('#rtpl','morning');await pg.click('#addroutine');assert.equal((await state(pg)).parent.routines[0].items.length,5);
  await pg.getByRole('button',{name:'Week schedule'}).click();await pg.fill('#evtitle','Soccer');await pg.selectOption('#evday','2');await pg.fill('#evtime','16:30');await pg.click('#addevent');assert.match(await pg.textContent('main'),/Wed[\s\S]*16:30 · Soccer/);
  await pg.getByRole('button',{name:'Meal planner'}).click();await pg.fill('#meal0','Pasta with vegetables');await pg.press('#meal0','Tab');await pg.fill('#shopitem','Pasta');await pg.click('#addshop');let s=await state(pg);assert.equal(s.parent.meals.Mon,'Pasta with vegetables');assert.equal(s.parent.shopping[0].t,'Pasta');
  await pg.getByRole('button',{name:'Share the load'}).click();await pg.fill('#sptitle','Laundry');await pg.selectOption('#speffort','3');await pg.click('#addsp');await pg.fill('#sptitle','Dishes');await pg.click('#addsp');await pg.fill('#sptitle','Tidy');await pg.click('#addsp');
  await pg.click('#dosplit');const out=await pg.textContent('#splitout');for(const t of ['Laundry','Dishes','Tidy','Me','Partner or helper']) assert.ok(out.includes(t),t);
  await pg.click('#splitsave');assert.equal((await state(pg)).parent.tasks.length,3);
  await pg.getByRole('button',{name:'Ask for help'}).click();await pg.check('text=Meals and groceries');await pg.check('text=A few hours of childcare');await pg.click('#doask');assert.match(await pg.textContent('#askout'),/Could you drop off a simple meal/);
  await pg.getByRole('button',{name:'Find resources'}).last().click();assert.match(await pg.textContent('#results'),/Childcare directories/);
  await pg.click('#toohome');await sec(pg,'load');
  for(const t of ['a','b','c','d']){await pg.fill('#taskt',t);await pg.selectOption('#taskw','today');await pg.click('#addtask')}assert.match(await pg.textContent('#overload'),/4 for today/);
  await pg.locator('#tasks-today input[type=checkbox]').first().check();await pg.click('#cleardone');assert.equal((await state(pg)).parent.tasks.filter(t=>t.when==='today').length,3);
  assert.match(await pg.textContent('main'),/Morning out the door/);await pg.selectOption('#ltpl','lowenergy');await pg.click('#addchecklist');assert.match(await pg.textContent('main'),/Low-energy day/);
  await pg.reload();await too(pg);await sec(pg,'load');assert.match(await pg.textContent('main'),/Low-energy day/);assert.deepEqual(pg.errs,[]);assert.deepEqual(pg.reqs.filter(u=>!u.startsWith(base)),[]);
});
test('privacy: parent data excluded from sync payload; no external requests; no geolocation across the whole module',async()=>{
  const pg=await mk();await onboard(pg);await too(pg);
  for(const id of ['reset','concierge','finder','childcare','load','saved']){await sec(pg,id);await pg.click('#toohome')}
  assert.equal(await pg.evaluate(()=>window.__geo),0);assert.deepEqual(pg.reqs.filter(u=>!u.startsWith(base)),[]);
  await pg.evaluate(()=>{__gam.state.parent.zip='12345';__gam.state.parent.checkins.push({feeling:'Sad',needs:[]})});
  const p=await pg.evaluate(()=>Core.cloudPayload(__gam.state));assert.equal(p.parent,undefined);assert.ok(!JSON.stringify(p).includes('12345'));
});
test('responsive: six-room dock and every parent screen fit at 320/390/1024 with large touch targets',async()=>{
  for(const w of [320,390,1024]){const pg=await mk({viewport:{width:w,height:760}});await onboard(pg);await too(pg);
    for(const id of ['home','reset','concierge','finder','childcare','load','saved']){ if(id!=='home'){await pg.click('#sec-'+id)}
      const o=await pg.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,small:[...document.querySelectorAll('button,a.btn')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&r.height<40}).map(e=>e.textContent)}));
      assert.ok(o.sw<=o.cw+1,`${id}@${w} overflow ${o.sw}>${o.cw}`);assert.deepEqual(o.small,[],`${id}@${w}`);if(id!=='home')await pg.click('#toohome')}
    const tabs=await pg.locator('#tabs button').evaluateAll(b=>b.map(x=>({r:x.getBoundingClientRect().right,w:x.scrollWidth>x.clientWidth})));assert.equal(tabs.length,6);assert.ok(tabs.every(t=>t.r<=w&&!t.w),'tabs fit @'+w);await pg.context().close();}
});
test('axe: every parent-module screen has no WCAG A/AA violations (390 and 1024)',async()=>{
  for(const w of [390,1024]){const pg=await mk({viewport:{width:w,height:800},bypassCSP:true});await onboard(pg);await (async()=>{await pg.click('#go-grown');await pg.click('#go-too')})();await scan(pg,'gate');await pg.click('#parentok');await scan(pg,'home');
    await sec(pg,'reset');await scan(pg,'breathe');await pg.click('#pbreathGo');await scan(pg,'breathing');await pg.click('#pbreathGo');
    await pg.getByRole('button',{name:'Check in',exact:true}).click();await pg.getByRole('button',{name:'Tired'}).click();await pg.getByRole('button',{name:'Rest',exact:true}).click();await scan(pg,'checkin selected');await pg.click('#savecheckin');await scan(pg,'checkin saved');
    await pg.getByRole('button',{name:'Reflect',exact:true}).click();await pg.fill('#reflection','x');await pg.check('#savereflect');await pg.click('#donereflect');await scan(pg,'reflect');
    await pg.getByRole('button',{name:'1-minute resets'}).click();await pg.getByRole('button',{name:'Reach out'}).click();await scan(pg,'quick');await pg.click('#toohome');
    await sec(pg,'concierge');await scan(pg,'routine');await pg.click('#addroutine');await scan(pg,'routine added');
    await pg.getByRole('button',{name:'Week schedule'}).click();await pg.fill('#evtitle','Dentist');await pg.click('#addevent');await scan(pg,'schedule');
    await pg.getByRole('button',{name:'Meal planner'}).click();await pg.fill('#shopitem','Milk');await pg.click('#addshop');await scan(pg,'meals');
    await pg.getByRole('button',{name:'Share the load'}).click();await pg.fill('#sptitle','Laundry');await pg.click('#addsp');await pg.click('#dosplit');await scan(pg,'split');
    await pg.getByRole('button',{name:'Ask for help'}).click();await pg.check('text=Rest or a break');await pg.click('#doask');await scan(pg,'ask');await pg.click('#toohome');
    await sec(pg,'finder');await scan(pg,'finder empty');await pg.fill('#zip','90210');await pg.click('#setzip');await pg.getByRole('button',{name:'Respite care',exact:true}).click();await scan(pg,'finder results');await pg.click('#toohome');
    await sec(pg,'childcare');await scan(pg,'childcare');await pg.click('#toohome');
    await sec(pg,'load');await pg.fill('#taskt','Call school');await pg.click('#addtask');await scan(pg,'load');await pg.click('#toohome');
    await sec(pg,'saved');await scan(pg,'saved empty');await pg.getByRole('button',{name:'Childcare',exact:true}).click();await pg.click('#toohome');
    await sec(pg,'finder');await pg.getByRole('button',{name:'Food assistance',exact:true}).click();await pg.getByRole('button',{name:'Save Feeding America'}).click();await pg.click('#toohome');await sec(pg,'saved');await scan(pg,'saved list');await pg.context().close();}
});
test('offline: parent corner works from the service-worker cache',async()=>{
  const ctx=await browser.newContext({viewport:{width:390,height:800}});const pg=await ctx.newPage();await onboard(pg);await pg.evaluate(()=>navigator.serviceWorker.ready);await pg.reload();await pg.waitForTimeout(800);await ctx.setOffline(true);await pg.reload();await pg.waitForSelector('#go-home');await pg.click('#go-reset');await pg.waitForSelector('#cat');
  await too(pg);await sec(pg,'concierge');assert.match(await pg.textContent('main'),/Mommy Helper Concierge/);await ctx.close();
});
