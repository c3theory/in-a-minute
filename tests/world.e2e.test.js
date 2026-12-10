// Connected-rooms world: six rooms x three age environments, hub hotspots, needs basket, Together, check-in, navigation, a11y.
const test=require('node:test'),assert=require('node:assert');const H=require('./_helpers');
let env;test.before(async()=>{env=await H.start()});test.after(()=>env.stop());
const AGES={young:['Pip','4'],mid:['Sunny','9'],teen:['Moss','13']};
const ROOMS=['home','reset','nook','calm','make','grown'];
const start=async(age,vp={width:390,height:800},opts={})=>{const pg=await H.mk(env,{viewport:vp,...opts});await H.onboard(env,pg,{kids:[AGES[age]],home:true});return pg};

test('every age lands in the Gathering Room with a six-room dock and every room opens',async()=>{
  for(const age of Object.keys(AGES)){
    const pg=await start(age);
    assert.equal(await pg.evaluate(()=>document.body.dataset.age),age);assert.equal(await pg.evaluate(()=>document.body.dataset.room),'gathering');
    assert.equal(await pg.locator('#tabs button').count(),6);assert.equal(await pg.locator('#art svg').count(),1);
    assert.equal(await pg.locator('#hots .hot').count(),7,'five doors + Together + needs basket');
    assert.equal(await pg.isVisible('#view'),false,'hub shows the world, not a page');
    for(const r of ROOMS.slice(1)){await pg.click('#go-'+r);assert.equal(await pg.getAttribute('#go-'+r,'aria-current'),'page');assert.ok((await pg.locator('#view').innerText()).length>20,r+' has content');assert.equal(await pg.locator('#art svg').count(),1,r+' backdrop')}
    assert.deepEqual(pg.errs,[],age);await pg.context().close();
  }
});
test('hub hotspots are real buttons that lead to the right rooms; Together and the needs basket live in the hub',async()=>{
  const pg=await start('mid');
  for(const [id,room] of [['door-make','make'],['door-nook','nook'],['door-calm','calm'],['door-reset','reset'],['door-grown','grown']]){
    await pg.click('#go-home');await pg.click('#'+id);assert.equal(await pg.evaluate(()=>document.body.dataset.room),room);}
  await pg.click('#go-home');await pg.click('#obj-together');assert.ok((await pg.locator('#view').innerText()).includes('Our family rules'));assert.ok((await pg.locator('#view').innerText()).includes('Family meeting')||(await pg.locator('#view').innerText()).includes('Premium preview'));
  await pg.click('#go-home');await pg.click('#obj-needs');assert.equal(await pg.isVisible('#view'),true);assert.match(await pg.locator('#view').innerText(),/I need something/);
  await pg.getByRole('button',{name:'Hungry or thirsty'}).click();assert.match(await pg.textContent('#needhelp'),/water or a snack/);
  assert.equal((await H.state(pg)).history.length,0,'needs record nothing');
  await pg.keyboard.press('Escape');assert.equal(await pg.isVisible('#view'),false);
  assert.deepEqual(pg.errs,[]);
});
test('check-in: faces/words save only the feeling name, answer kindly, and the garden is offered for big feelings',async()=>{
  for(const age of Object.keys(AGES)){
    const pg=await start(age);assert.equal(await pg.locator('#feel .fb').count(),8);
    await pg.click('#fb-mad');assert.match(await pg.textContent('#toast'),/Mad is a real feeling/);assert.equal(await pg.getAttribute('#fb-mad','aria-pressed'),'true');
    const st=await H.state(pg);assert.equal(st.checkins.length,1);assert.deepEqual(Object.keys(st.checkins[0]).sort(),['at','feeling','pid']);assert.equal(st.checkins[0].feeling,'mad');
    await pg.click('#toGarden');assert.equal(await pg.evaluate(()=>document.body.dataset.room),'calm');
    await pg.click('#go-home');await pg.click('#fb-happy');assert.equal(await pg.locator('#toGarden').count(),0);
    assert.doesNotMatch(await pg.locator('#feel').innerText(),/[\u{1F300}-\u{1FAFF}]/u,'no emoji');
    await pg.context().close();
  }
});
test('keyboard and alternative navigation: Escape goes home; Places lists every room',async()=>{
  const pg=await start('young');await pg.click('#go-calm');await pg.keyboard.press('Escape');assert.equal(await pg.evaluate(()=>document.body.dataset.room),'gathering');
  await pg.click('#places');assert.equal(await pg.locator('#dlg [id^=place-]').count(),8);await pg.click('#place-nook');assert.equal(await pg.evaluate(()=>document.body.dataset.room),'nook');
  await pg.click('#places');await pg.click('#place-needs');assert.match(await pg.locator('#view').innerText(),/I need something/);
  await pg.keyboard.press('Escape');await pg.click('#go-home');await pg.focus('#door-make');await pg.keyboard.press('Enter');assert.equal(await pg.evaluate(()=>document.body.dataset.room),'make');
  assert.deepEqual(pg.errs,[]);
});
test('flow steps move through the rooms: reflect in the Nook, repair in the Making Room, finish back in the Activity Room',async()=>{
  const pg=await start('mid');await pg.click('#go-reset');await pg.click('#approve');await pg.getByRole('dialog').getByRole('button',{name:'Approve',exact:true}).click();
  await pg.click('#pick');await pg.locator('#choices button.wide').first().click();await pg.click('#done');
  assert.equal(await pg.evaluate(()=>document.body.dataset.room),'nook');assert.equal(await pg.getAttribute('#go-nook','aria-current'),'page');
  await pg.click('#toRepair');assert.equal(await pg.evaluate(()=>document.body.dataset.room),'make');
  await pg.click('#finish');await pg.getByRole('dialog').getByRole('button',{name:'Confirm',exact:true}).click();
  assert.equal(await pg.evaluate(()=>document.body.dataset.room),'reset');assert.equal((await H.state(pg)).history.length,1);assert.deepEqual(pg.errs,[]);
});
test('no horizontal overflow and no small touch targets in any room at 320, 390 and 1024',async()=>{
  for(const w of [320,390,1024]) for(const age of Object.keys(AGES)){
    const pg=await start(age,{width:w,height:w>700?720:760});
    const check=async label=>{
      const o=await pg.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,small:[...document.querySelectorAll('button,a.btn')].filter(e=>{if(e.closest('[hidden]'))return false;const r=e.getBoundingClientRect();return r.width&&r.height&&(r.height<43||r.width<43)}).map(e=>e.id||e.textContent.slice(0,20)),tabs:[...document.querySelectorAll('#tabs button')].map(b=>b.getBoundingClientRect().right)}));
      assert.ok(o.sw<=o.cw+1,`${label}@${w}/${age} overflow`);assert.deepEqual(o.small,[],`${label}@${w}/${age} small targets`);assert.ok(o.tabs.every(r=>r<=w),`${label}@${w} dock fits`)};
    await check('home');for(const r of ROOMS.slice(1)){await pg.click('#go-'+r);await check(r)}
    await pg.click('#go-home');await pg.click('#obj-needs');await check('needs');await pg.context().close();
  }
});
test('the art is replaceable: a registered pack overrides generated scenes without app changes',async()=>{
  const pg=await start('young');
  await pg.evaluate(()=>World.register('testpack',{'gathering.young.portrait':{svg:'<rect width="390" height="760" fill="#abcdef"/>',w:390,h:760,hot:[{id:'door-calm',go:'calm',label:'Quiet Garden',x:10,y:10,w:200,h:200}],feel:null}}));
  await pg.click('#go-calm');await pg.click('#go-home');
  assert.equal(await pg.locator('#hots .hot').count(),1);assert.equal(await pg.locator('#art rect[fill="#abcdef"]').count(),1);await pg.click('#door-calm');assert.equal(await pg.evaluate(()=>document.body.dataset.room),'calm');
});
test('reduced motion removes the room transition',async()=>{
  const pg=await start('mid',{width:390,height:800},{reducedMotion:'reduce'});await pg.click('#go-nook');
  assert.equal(await pg.evaluate(()=>getComputedStyle(document.getElementById('stage')).animationName),'none');
});
test('axe: hub and rooms for every age (teen studio included) have no WCAG A/AA violations',async()=>{
  for(const age of Object.keys(AGES)) for(const vp of [{width:390,height:800},{width:1024,height:720}]){
    const pg=await start(age,vp,{bypassCSP:true});
    assert.deepEqual(await H.axe(pg,age+' home'),[],age+' home');
    await pg.click('#obj-needs');assert.deepEqual(await H.axe(pg,age+' needs'),[],age+' needs');await pg.keyboard.press('Escape');
    for(const r of ['reset','nook','calm','make','grown']){await pg.click('#go-'+r);assert.deepEqual(await H.axe(pg,age+' '+r),[],age+' '+r)}
    await pg.context().close();
  }
});
