const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const P=require('../src/parent.js'),C=require('../src/core.js');
const ALLOWED_HOSTS=['211.org','care.com','sittercity.com','childcareaware.org','childcare.gov','feedingamerica.org','fns.usda.gov','nationaldiaperbanknetwork.org','headstart.gov','afterschoolalliance.org','archrespite.org','postpartum.net','zerotothree.org','healthychildren.org','childhelp.org'];
test('directory: every entry is external, https, unique, on the reviewed host allowlist',()=>{
  const ids=new Set();for(const r of P.DIRECTORY){assert.equal(r.external,true);assert.ok(!ids.has(r.id));ids.add(r.id);const u=new URL(r.url);assert.equal(u.protocol,'https:');assert.ok(ALLOWED_HOSTS.includes(P.host(r.url)),r.url);assert.equal(u.search,'');assert.ok(r.name&&r.desc&&r.how);}
});
test('directory: all seven requested categories are covered and required providers present',()=>{
  for(const c of ['childcare','food','diapers','family','respite','parenting','afterschool']) assert.ok(P.forCategory(c).length>=1,c);
  const names=P.CHILDCARE_PROVIDERS.map(r=>r.name).join('|');for(const n of ['Care.com','Sittercity','Child Care Aware','211','ChildCare.gov']) assert.ok(names.includes(n),n);
});
test('directory text makes no verification, vetting, screening or endorsement claims',()=>{
  const txt=P.DIRECTORY.map(r=>r.name+' '+r.desc+' '+r.how).join(' ');assert.doesNotMatch(txt,/verified|vetted|background[- ]check|screened|guarantee|trusted|best|recommended|endorse/i);
  assert.match(P.EXTERNAL_LABEL,/not operated, endorsed or verified/);
});
test('ZIP and URL validation',()=>{
  assert.ok(P.validZip('90210'));for(const z of ['9021','902101','abcde','','9021a',null]) assert.ok(!P.validZip(z));
  assert.ok(P.cleanUrl('https://example.org/x'));for(const u of ['http://example.org','javascript:alert(1)','https://u:p@example.org','ftp://x.org','nope','data:text/html,x']) assert.equal(P.cleanUrl(u),null,u);
  assert.equal(P.validateSaved({title:'a',url:'https://a.org',cat:'food'}).ok,true);assert.equal(P.validateSaved({title:'',url:'https://a.org',cat:'food'}).ok,false);assert.equal(P.validateSaved({title:'a',url:'https://a.org',cat:'zzz'}).ok,false);
});
test('no listings, bookings, geolocation or network code in the parent module',()=>{
  const src=fs.readFileSync(__dirname+'/../src/parent.js','utf8')+fs.readFileSync(__dirname+'/../src/app.js','utf8').split('GIMME A MINUTE, TOO')[1].split('cloud (optional')[0];
  assert.doesNotMatch(src,/geolocation|navigator\.permissions|fetch\(|XMLHttpRequest|sendBeacon|WebSocket/);
  assert.doesNotMatch(src,/book now|hire now|message (the )?caregiver|\bsitters?: *\[/i);
});
test('fair split: deterministic, complete, balanced within one task',()=>{
  const tasks=[3,3,2,2,1,1,1].map((e,i)=>({title:'t'+i,effort:e}));const o=P.splitTasks(tasks,['A','B']);
  assert.deepEqual(P.splitTasks(tasks,['A','B']),o);assert.equal(Object.values(o).flat().length,7);assert.equal(new Set(Object.values(o).flat()).size,7);
  const load=n=>o[n].reduce((s,t)=>s+tasks.find(x=>x.title===t).effort,0);assert.ok(Math.abs(load('A')-load('B'))<=3);assert.deepEqual(P.splitTasks([],[]),{});
});
test('ask list ignores unknown ids; AI provider interface refuses unsafe providers',()=>{
  assert.equal(P.askList(['meals','nope']).length,1);assert.deepEqual(P.runConcierge('ask',{needs:['rest']}).map(x=>x.id),['rest']);
  assert.throws(()=>P.runConcierge('ask',{},'ai'));assert.throws(()=>P.registerProvider({id:'ai',needsNetwork:true,run(){}}));assert.throws(()=>P.registerProvider({}));
});
test('migrate drops invalid saved items and unremembered ZIP; parent data never in cloud payload',()=>{
  const m=P.migrateParent({saved:[{title:'ok',url:'https://a.org',cat:'food'},{title:'bad',url:'http://a.org',cat:'food'},null],zip:'12345',rememberZip:false,tasks:'x'});
  assert.equal(m.saved.length,1);assert.equal(m.zip,'');assert.deepEqual(m.tasks,[]);assert.equal(P.migrateParent({zip:'12345',rememberZip:true}).zip,'12345');assert.equal(P.migrateParent({zip:'1',rememberZip:true}).zip,'');
  const s=C.emptyState();s.parent.zip='12345';s.parent.checkins=[{feeling:'Sad'}];const p=C.cloudPayload(s);assert.equal(p.parent,undefined);assert.ok(!JSON.stringify(p).includes('12345'));
  assert.equal(C.mergeCloud(s,{profiles:[{id:'a',band:6}]}).parent.zip,'12345');
});
