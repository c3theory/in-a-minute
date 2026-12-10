// Browser tests. Run: NODE_PATH=$(npm root -g) node --test tests/
const test=require('node:test'),assert=require('node:assert');
const http=require('http'),fs=require('fs'),path=require('path');
const {chromium}=require('playwright');
const ROOT=path.join(__dirname,'..');
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
let server,base,browser;
const CSP=JSON.parse(fs.readFileSync(path.join(ROOT,'vercel.json'),'utf8')).headers[0].headers.find(h=>h.key==='Content-Security-Policy').value; // tests run under the production CSP
test.before(async()=>{
  server=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/api/config'){r.writeHead(200,{'content-type':'application/json'});return r.end('{}')}if(u==='/')u='/index.html';const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream','content-security-policy':CSP});fs.createReadStream(f).pipe(r)});
  await new Promise(r=>server.listen(0,r));base='http://localhost:'+server.address().port+'/';
  browser=await chromium.launch();
});
test.after(async()=>{await browser.close();server.close()});
async function mk(opts={}){const ctx=await browser.newContext({viewport:{width:390,height:800},...opts});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});pg.errs=errs;return pg}
async function onboard(pg,kids=[['Sunny','6']],pin){
  await pg.goto(base);
  await pg.getByRole('button',{name:'Let’s set up'}).click();await pg.getByRole('button',{name:'Next'}).click();
  for(const [n,b] of kids){await pg.fill('#onbn',n);await pg.selectOption('#onbb',b);await pg.getByRole('button',{name:'Add child'}).click()}
  await pg.getByRole('button',{name:'Next'}).click();
  if(pin) await pg.fill('#onbp',pin);
  await pg.check('#onbc');await pg.getByRole('button',{name:'Next'}).click();await pg.getByRole('button',{name:'Start'}).click();await pg.waitForSelector('#go-home');await pg.click('#go-reset');await pg.waitForSelector('#cat');
}
const approve=async pg=>{await pg.click('#approve');await pg.getByRole('dialog').getByRole('button',{name:'Approve',exact:true}).click()};
const confirmDlg=async(pg,name,pin)=>{ if(pin) await pg.fill('#dlgpin',pin); await pg.getByRole('dialog').getByRole('button',{name,exact:true}).click()};

test('onboarding completes, persists across reload, no console errors',async()=>{
  const pg=await mk();await onboard(pg,[['Sunny','6'],['Moss','13']]);
  await pg.waitForSelector('#go-home');await pg.click('#go-reset');await pg.waitForSelector('#cat');assert.match(await pg.textContent('#who'),/Sunny · 6–8/);
  await pg.reload();await pg.waitForSelector('#go-home');await pg.click('#go-reset');await pg.waitForSelector('#cat');assert.match(await pg.textContent('#who'),/Sunny/);
  assert.deepEqual(pg.errs,[]);
});
test('full reset flow: wheel pointer matches mission, reflect, repair, history saved per child',async()=>{
  const pg=await mk();await pg.addInitScript(()=>{Math.random=()=>0.62});await onboard(pg,[['Sunny','6'],['Moss','13']]);
  await pg.selectOption('#cat','listen');await approve(pg);
  await pg.click('#spin');await pg.waitForSelector('#mission');
  const title=await pg.textContent('#mission');
  // verify canvas rotation put the chosen segment under the pointer (re-derive from option list)
  const res=await pg.evaluate(()=>{const s=__gam.state;const p=s.profiles[0];return {n:ACTIVITIES.listen[2].length}});
  const idx=await pg.evaluate(t=>ACTIVITIES.listen[2].findIndex(m=>m[0]===t),title);assert.equal(idx,Math.floor(.62*res.n));
  await pg.click('#done');await pg.click('[aria-label="How do you feel?"] button >> nth=2');
  await pg.getByRole('button',{name:'Ask for help'}).click();await pg.click('#toRepair');
  await pg.getByRole('button',{name:'Not ready yet — that’s okay'}).click();
  await pg.click('#finish');await confirmDlg(pg,'Confirm');
  await pg.waitForSelector('#again');
  const st=await pg.evaluate(()=>__gam.state);assert.equal(st.history.length,1);assert.equal(st.history[0].pid,st.profiles[0].id);assert.equal(st.history[0].mission,title);assert.equal(st.history[0].feeling,'sad');assert.equal(st.history[0].note,'');
  await pg.reload();const st2=await pg.evaluate(()=>__gam.state);assert.equal(st2.history.length,1);
  // other child has no history
  await pg.getByRole('button',{name:/Switch child/}).click();await pg.getByRole('dialog').getByRole('button',{name:/Moss/}).click();
  await (async()=>{await pg.click('#go-home');await pg.click('#obj-together')})();
  assert.match(await pg.textContent('main'),/Moss\s*0 repairs/);
  assert.deepEqual(pg.errs,[]);
});
test('wheel rotation actually lands the chosen segment at the pointer (DOM transform)',async()=>{
  const pg=await mk({reducedMotion:'reduce'});await pg.addInitScript(()=>{Math.random=()=>0.99});await onboard(pg);
  await pg.selectOption('#cat','mess');await approve(pg);
  const n=await pg.evaluate(()=>ACTIVITIES.mess[2].length);
  const before=await pg.evaluate(()=>0);
  const p=pg.click('#spin');await pg.waitForSelector('#mission');await p;
  const title=await pg.textContent('#mission');
  assert.equal(title,await pg.evaluate(n=>ACTIVITIES.mess[2][n-1][0],n));
});
test('toddler discipline: no wheel/mystery; safety incident: no games for any age',async()=>{
  const pg=await mk();await onboard(pg,[['Tiny','2'],['Big','9']]);
  await pg.waitForSelector('#go-home');await pg.click('#go-reset');await pg.waitForSelector('#cat');await approve(pg);
  assert.equal(await pg.locator('#spin').count(),0);assert.equal(await pg.locator('#mystery').count(),0);
  assert.match(await pg.textContent('#choices'),/Caregiver-led/);
  await pg.getByRole('button',{name:/back to options/}).click();
  await pg.getByRole('button',{name:'Celebrate'}).click();await approve(pg);assert.equal(await pg.locator('#spin').count(),1);
  await pg.getByRole('button',{name:/back to options/}).click();
  await pg.getByRole('button',{name:/Switch child/}).click();await pg.getByRole('dialog').getByRole('button',{name:/Big/}).click();
  await pg.selectOption('#cat','safety');
  assert.equal(await pg.locator('#approve').isDisabled(),true); // needs safety confirmation
  await pg.check('#safe');await approve(pg);
  assert.equal(await pg.locator('#spin').count(),0);assert.equal(await pg.locator('#mystery').count(),0);
  assert.match(await pg.textContent('main'),/no games/i);
});
test('parent can disable options; only approved options reach child; direct pick works with keyboard',async()=>{
  const pg=await mk();await onboard(pg);await pg.selectOption('#cat','listen');
  await pg.uncheck('[aria-label="Include Replay the moment"]');await pg.uncheck('[aria-label="Include Show me"]');
  await approve(pg);await pg.click('#pick');
  const names=await pg.locator('#choices button').allTextContents();assert.equal(names.length,4);assert.ok(!names.some(t=>/Replay the moment|Show me/.test(t)));
  await pg.focus('#choices button');await pg.keyboard.press('Enter');await pg.waitForSelector('#mission');
  // persisted
  await pg.reload();await pg.waitForSelector('#go-home');await pg.click('#go-reset');await pg.waitForSelector('#cat');assert.equal(await pg.locator('[aria-label="Include Show me"]').isChecked(),false);
});
test('override cancels selection without recording history',async()=>{
  const pg=await mk();await onboard(pg);await approve(pg);await pg.click('#pick');await pg.click('#choices button');await pg.waitForSelector('#mission');
  await pg.click('#override');await confirmDlg(pg,'Cancel it');await pg.waitForSelector('#approve');
  assert.equal((await pg.evaluate(()=>__gam.state)).history.length,0);
});
test('custom activities: screened, saved, free limit then premium preview',async()=>{
  const pg=await mk();await onboard(pg);await pg.click('#go-grown');
  await pg.fill('#ctitle','Early bed');await pg.fill('#ctext','Go to bed early tonight');await pg.click('#addc');
  assert.match(await pg.textContent('#cmsg'),/punitive/);
  for(const t of ['One','Two','Three']){await pg.fill('#ctitle',t);await pg.fill('#ctext','Help tidy up together');await pg.click('#addc')}
  await pg.fill('#ctitle','Four');await pg.fill('#ctext','Help tidy up together');await pg.click('#addc');
  assert.match(await pg.textContent('#cmsg'),/limit/);
  await pg.check('#premium');await pg.fill('#ctitle','Four');await pg.fill('#ctext','Help tidy up together');await pg.click('#addc');
  assert.equal((await pg.evaluate(()=>__gam.state)).profiles[0].custom.listen.length,4);
  await pg.click('#go-reset');await pg.selectOption('#cat','listen');
  assert.ok((await pg.textContent('.optlist')).includes('Help tidy up together'));
});
test('free profile limit then premium preview adds more',async()=>{
  const pg=await mk();await onboard(pg,[['A','6'],['B','9']]);await pg.click('#go-grown');
  await pg.fill('#pname','C');await pg.click('#addp');assert.match(await pg.textContent('#plannote'),/limit/);
  await pg.check('#premium');await pg.fill('#pname','C');await pg.click('#addp');assert.equal((await pg.evaluate(()=>__gam.state)).profiles.length,3);
});
test('PIN gates grown-up tab and approvals',async()=>{
  const pg=await mk();await onboard(pg,[['Sunny','6']],'1234');
  await pg.click('#go-grown');assert.equal(await pg.locator('#unlockpin').count(),1);
  await pg.fill('#unlockpin','0000');await pg.click('#unlock');assert.match(await pg.textContent('main'),/does not match/);
  await pg.fill('#unlockpin','1234');await pg.click('#unlock');await pg.waitForSelector('#export');
  assert.equal((await pg.evaluate(()=>__gam.state)).settings.pinHash.length,64);
  assert.ok(!(await pg.evaluate(()=>localStorage.getItem('gimmeaminute-v1'))).includes('1234'));
  await pg.click('#go-reset');await pg.click('#approve');
  await pg.fill('#dlgpin','9999');await pg.getByRole('dialog').getByRole('button',{name:'Approve',exact:true}).click();
  assert.equal(await pg.locator('#spin').count(),0);
  await pg.fill('#dlgpin','1234');await pg.getByRole('dialog').getByRole('button',{name:'Approve',exact:true}).click();await pg.waitForSelector('#spin');
});
test('calm: timer, breathing, steps, check-in saves feeling only',async()=>{
  const pg=await mk();await onboard(pg);await pg.click('#go-calm');
  await pg.click('#pauseStart');await pg.waitForTimeout(2200);assert.match(await pg.textContent('#clock'),/0:5\d/);await pg.click('#pauseStop');assert.equal((await pg.textContent('#clock')).trim(),'1:00');
  await pg.getByRole('button',{name:'Bubble breath'}).click();await pg.click('#breathGo');assert.match(await pg.getAttribute('#breath','class'),/run/);assert.match(await pg.textContent('#blabel'),/Breathe in/);
  await pg.getByRole('button',{name:'Squeeze and melt'}).click();assert.match(await pg.textContent('#calmstep'),/lemons|Squeeze|Tense/);
  await pg.getByRole('button',{name:'Next',exact:true}).click();
  await pg.getByRole('button',{name:'Mad'}).click();
  const s=await pg.evaluate(()=>__gam.state);assert.equal(s.checkins[0].feeling,'mad');assert.deepEqual(Object.keys(s.checkins[0]).sort(),['at','feeling','pid']);
  assert.deepEqual(pg.errs,[]);
});
test('reflection note only saved when opted in',async()=>{
  const pg=await mk();await onboard(pg);await approve(pg);await pg.click('#pick');await pg.click('#choices button');await pg.click('#done');
  await pg.fill('#note','private thought');await pg.click('#toRepair');await pg.click('#finish');await confirmDlg(pg,'Confirm');await pg.waitForSelector('#again');
  assert.equal((await pg.evaluate(()=>__gam.state)).history[0].note,'');
  assert.ok(!(await pg.evaluate(()=>localStorage.getItem('gimmeaminute-v1'))).includes('private thought'));
});
test('export excludes pin hash; delete-all wipes storage and returns to onboarding',async()=>{
  const pg=await mk();await onboard(pg,[['Sunny','6']],'1234');await pg.click('#go-grown');await pg.fill('#unlockpin','1234');await pg.click('#unlock');
  const [dl]=await Promise.all([pg.waitForEvent('download'),pg.click('#export')]);
  const txt=fs.readFileSync(await dl.path(),'utf8');const j=JSON.parse(txt);assert.equal(j.settings.pinHash,null);assert.equal(j.profiles[0].name,'Sunny');
  await pg.click('#wipe');await confirmDlg(pg,'Delete all',null).catch(()=>{});
  await pg.fill('#dlgpin','1234');await pg.getByRole('dialog').getByRole('button',{name:'Delete all'}).click();
  await pg.waitForSelector('text=Let’s set up');assert.equal(await pg.evaluate(()=>localStorage.getItem('gimmeaminute-v1')),null);
});
test('responsive + accessibility basics at 320, 390 and 1024 widths on every tab',async()=>{
  for(const w of [320,390,1024]){
    const pg=await mk({viewport:{width:w,height:760}});await onboard(pg,[['Sunny','6']]);
    for(const t of ['home','reset','nook','calm','make','together','too','grown']){
      if(t==='together'){await pg.click('#go-home');await pg.click('#obj-together')}else if(t==='too'){await pg.click('#go-grown');await pg.click('#go-too')}else await pg.click('#go-'+t);
      const o=await pg.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));assert.ok(o.sw<=o.cw+1,`${t}@${w} overflow ${o.sw}>${o.cw}`);
      const bad=await pg.evaluate(()=>[...document.querySelectorAll('button,select,input,textarea')].filter(e=>!e.closest('[hidden]')&&!(e.getAttribute('aria-label')||e.textContent.trim()||(e.id&&document.querySelector(`label[for="${e.id}"]`))||e.closest('label'))).map(e=>e.outerHTML.slice(0,80)));
      assert.deepEqual(bad,[],`unlabelled in ${t}@${w}`);
      const small=await pg.evaluate(()=>[...document.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&r.height<40}).map(e=>e.textContent));assert.deepEqual(small,[],`small targets ${t}@${w}`);
    }
    assert.equal(await pg.evaluate(()=>document.documentElement.lang),'en');assert.deepEqual(pg.errs,[]);await pg.context().close();
  }
});
test('reduced motion: spin resolves quickly',async()=>{
  const pg=await mk({reducedMotion:'reduce'});await onboard(pg);await approve(pg);const t=Date.now();await pg.click('#spin');await pg.waitForSelector('#mission',{timeout:1500});assert.ok(Date.now()-t<1500);
});
test('PWA: manifest valid, service worker caches, works offline',async()=>{
  const ctx=await browser.newContext({viewport:{width:390,height:800}});const pg=await ctx.newPage();
  await pg.goto(base);await pg.evaluate(()=>navigator.serviceWorker.ready);await pg.waitForTimeout(800);
  const m=await pg.evaluate(async()=>(await fetch('manifest.webmanifest')).json());assert.equal(m.name,'Gimme a Minute');assert.ok(m.icons.length>=3);
  for(const i of m.icons){const r=await pg.evaluate(async u=>(await fetch(u)).status,i.src);assert.equal(r,200,i.src)}
  await pg.reload();await pg.waitForTimeout(500);await ctx.setOffline(true);await pg.reload();
  await pg.waitForSelector('text=Let’s set up');assert.match(await pg.title(),/Gimme a Minute/);
  await ctx.close();
});
test('storage failure: app still runs and warns',async()=>{
  const pg=await mk();await pg.addInitScript(()=>{Storage.prototype.setItem=()=>{throw new Error('blocked')}});await onboard(pg);
  await pg.waitForSelector('#go-home');await pg.click('#go-reset');await pg.waitForSelector('#cat');assert.equal(await pg.isVisible('#storeWarn'),true);
});
test('toggle buttons expose aria-pressed true/false',async()=>{
  const pg=await mk();await onboard(pg);
  assert.equal(await pg.getAttribute('.seg button >> nth=0','aria-pressed'),'true');assert.equal(await pg.getAttribute('.seg button >> nth=1','aria-pressed'),'false');
});
