const test=require('node:test'),assert=require('node:assert');
const C=require('../src/core.js'),D=require('../src/content.js');
const P=()=>({disabled:{},custom:{}});
test('every band x discipline category yields options; none empty',()=>{
  for(const b of D.BAND_KEYS) for(const c of Object.keys(D.ACTIVITIES).filter(k=>k!=='reward'))
    assert.ok(C.eligibleOptions(P(),b,'discipline',c).length>=2,b+c);
  for(const b of D.BAND_KEYS) assert.equal(C.eligibleOptions(P(),b,'reward','reward').length,8);
});
test('unknown category fails closed',()=>assert.deepEqual(C.eligibleOptions(P(),6,'discipline','nope'),[]));
test('toddler discipline: no games, caregiver-led only, custom ignored',()=>{
  assert.equal(C.gamesAllowed(2,'discipline','listen'),false);
  assert.equal(C.gamesAllowed(2,'reward','reward'),true);
  const p={disabled:{},custom:{listen:[['x','y','y']]}};
  assert.equal(C.allOptions(p,2,'discipline','listen').length,2);
});
test('safety incidents bypass games for all ages',()=>{
  for(const b of D.BAND_KEYS) assert.equal(C.gamesAllowed(b,'discipline','safety'),false);
  assert.ok(C.needsSafetyConfirm('discipline','hurt'));assert.ok(!C.needsSafetyConfirm('reward','reward'));
});
test('disabled options removed',()=>{
  const p={disabled:{listen:[0,1]},custom:{}};
  assert.equal(C.eligibleOptions(p,6,'discipline','listen').length,4);
});
test('wheel pointer alignment for every n and index',()=>{
  for(let n=1;n<=12;n++) for(let i=0;i<n;i++) for(const rot of [0,137,720,1000.5]){
    const t=C.spinTotal(rot,i,n); assert.equal(C.segmentAtPointer(t,n),i,`n${n} i${i} rot${rot}`);
    assert.ok(t>=rot+4*360);
  }
});
test('pickIndex bounds',()=>{assert.equal(C.pickIndex(0),-1);assert.equal(C.pickIndex(5,()=>0.999999),4);assert.equal(C.pickIndex(5,()=>0),0)});
test('instruction adaptation differs by age',()=>{
  const m=['t','young','older'];const s=new Set([2,4,6,9,13,16].map(b=>C.instructionFor(m,b,'reward')));
  assert.equal(s.size,5); // 2 & 4 share the young text
  assert.match(C.instructionFor(m,2,'discipline'),/do not assign punishment/);
});
test('custom activity screening blocks punitive/depriving text',()=>{
  for(const t of ['Go to bed early','Do 20 push-ups','No dinner tonight','Sit alone in a dark room','Hit the pillow hard','Apologize publicly','Skip lunch','Run laps'])
    assert.equal(C.validateCustom('Task',t).ok,false,t);
  for(const t of ['Draw a card for your sister','Help wipe the table','Practice asking for a turn']) assert.ok(C.validateCustom('Task',t).ok,t);
  assert.equal(C.validateCustom('','x').ok,false);
});
test('free/premium boundaries',()=>{
  const s=C.emptyState();s.profiles=[{id:'a',band:6,custom:{}},{id:'b',band:6,custom:{}}];
  assert.equal(C.canAddProfile(s),false);s.settings.tier='premium';assert.equal(C.canAddProfile(s),true);
  s.settings.tier='free';s.profiles[0].custom={x:[1,2,3]};assert.equal(C.canAddCustom(s),false);
});
test('migration is defensive and keeps valid profiles',()=>{
  assert.equal(C.migrate(null).v,1);
  const m=C.migrate({profiles:[{id:'a',band:6},{id:'b',band:99},null],history:'bad'});
  assert.equal(m.profiles.length,1);assert.equal(m.activeId,'a');assert.deepEqual(m.history,[]);
});
test('progress is per profile (isolation) and holds no score',()=>{
  const s=C.emptyState();const now=Date.now();
  s.history=[{pid:'a',mode:'discipline',at:new Date(now).toISOString()},{pid:'b',mode:'reward',at:new Date(now-9*864e5).toISOString()}];
  assert.deepEqual(C.progress(s,'a',now),{repairs:1,celebrations:0,thisWeek:1,checkins:0});
  assert.equal(C.progress(s,'b',now).thisWeek,0);
});
test('content has no punitive base activity text',()=>{
  const bad=/spank|hit them|push-?ups|no dinner|alone in|shame/i;
  for(const v of Object.values(D.ACTIVITIES)) for(const m of v[2]) assert.ok(!bad.test(m.join(' ')),m[0]);
});
test('cloud payload strips PIN, subscription cache, notes and sync metadata; premium via subscription',()=>{
  const s=C.emptyState();s.settings.pinHash='abc';s.sub={status:'active'};s.history=[{pid:'a',note:'secret',mode:'reward',at:new Date().toISOString()}];s.meetings=[{date:'d',notes:'private'}];s.sync.enabled=true;
  const p=C.cloudPayload(s);assert.ok(!JSON.stringify(p).includes('abc')&&!JSON.stringify(p).includes('secret')&&!JSON.stringify(p).includes('private'));assert.equal(p.sub,undefined);assert.equal(p.sync,undefined);
  assert.equal(s.history[0].note,'secret'); // original untouched
  assert.equal(C.isPremium(s),true);s.sub={status:'canceled'};assert.equal(C.isPremium(s),false);
  const m=C.mergeCloud(s,{profiles:[{id:'z',band:6}],settings:{pinHash:'evil'}});assert.equal(m.settings.pinHash,'abc');assert.equal(m.profiles[0].id,'z');
});

test('release gate: private beta open; public builds hide unreviewed features until reviewed',()=>{
  assert.equal(C.BUILD_PUBLIC,false,'repository default is the private beta');
  assert.deepEqual(C.releaseGate(false),{public:false,discipline:true,custom:true,parentModule:true});
  assert.deepEqual(C.releaseGate(true),{public:true,discipline:false,custom:false,parentModule:false});
  assert.equal(C.releaseGate('true').public,false,'only boolean true counts');
  assert.equal(C.REVIEW.reviewed,false,'no professional approval is claimed');
});
test('parseBackup: validates, migrates and rejects bad files',()=>{
  const good=C.emptyState();good.profiles=[{id:'a',name:'Sunny',band:'6',disabled:{},custom:{}}];good.onboarded=true;
  const b=C.parseBackup(JSON.stringify(good));assert.equal(b.profiles[0].name,'Sunny');assert.ok(b.settings.motion);
  for(const bad of ['not json','[]','{}','{"profiles":[],"settings":{}}',JSON.stringify({...good,v:999}),JSON.stringify({...good,profiles:[{id:'x',name:'N',band:'7'}]}),JSON.stringify({...good,profiles:[{id:1,name:'N',band:'6'}]})])
    assert.throws(()=>C.parseBackup(bad),Error,bad.slice(0,30));
});
