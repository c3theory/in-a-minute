// Pure, testable rules for Gimme a Minute. No DOM access.
(function(root){
const C = (typeof module!=='undefined') ? require('./content.js') : root;
const PA = (typeof module!=='undefined') ? require('./parent.js') : root.Parent;
const SCHEMA_VERSION = 1;
const ageGroup = b => +b<=4 ? 'young' : +b<=12 ? 'mid' : 'teen';
// Games (wheel / mystery cards) are never used for toddlers' discipline or safety incidents.
const GAMES_BLOCKED_CATEGORIES = ['safety'];
function gamesAllowed(band, mode, category){
  if(mode==='discipline' && +band===2) return false;
  if(mode==='discipline' && GAMES_BLOCKED_CATEGORIES.includes(category)) return false;
  return true;
}
function needsSafetyConfirm(mode, category){ return mode==='discipline' && (category==='safety'||category==='hurt'); }
function baseOptions(band, mode, category){
  if(+band===2 && mode==='discipline') return [['Caregiver-led reset','Model a safe alternative.','Model a safe alternative.'],['Caregiver-led repair','Help with one tiny repair.','Help with one tiny repair.']];
  const cat = C.ACTIVITIES[category]; if(!cat) return []; // fail closed
  return cat[2];
}
// profile: {disabled:{catKey:[idx]}, custom:{catKey:[[t,a,b]]}}
function allOptions(profile, band, mode, category){
  const k = category;
  return [...baseOptions(band,mode,category), ...(+band===2&&mode==='discipline'?[]:((profile.custom||{})[k]||[]))];
}
function eligibleOptions(profile, band, mode, category){
  const off = (profile.disabled||{})[category]||[];
  return allOptions(profile,band,mode,category).map((m,i)=>({m,i})).filter(x=>!off.includes(x.i));
}
function instructionFor(m, band, mode){
  const a=+band;
  if(a===2&&mode==='discipline') return 'Caregiver: stop unsafe behavior, name the feeling, model a safe alternative and help with one tiny repair if appropriate. Redirect; do not assign punishment.';
  if(a<=4) return m[1];
  if(a===6) return m[2];
  if(a===9) return m[2]+' Agree on one specific action and a fair completion point.';
  if(a===13) return m[2]+' Discuss the impact privately and agree on a proportionate repair and return of any relevant privilege.';
  return m[2]+' Collaboratively agree on a realistic repair, timing and a way to prevent recurrence; respect autonomy and essential access.';
}
function pickIndex(n, rng){ return n>0 ? Math.min(n-1, Math.floor((rng||Math.random)()*n)) : -1; }
// Wheel: segment i is centered at the top (pointer) when the wheel is rotated by the returned total.
function spinTotal(rot, i, n, spins=4){ const target=(360 - i*360/n)%360; return rot + spins*360 + (target - (rot%360) + 360)%360; }
function segmentAtPointer(rot, n){ const a=((-rot%360)+360)%360; return Math.round(a/(360/n))%n; }
// Safety screening of custom parent-written activities. Fails closed.
const BLOCKED = /\b(spank|smack|slap|hit(ting)?|beat|hurt|pinch|shake|whip|belt|isolat\w*|lock(ed)?|alone in|dark room|closet|shame|humiliat\w*|embarrass\w*|publicly|push[- ]?ups?|run (laps|around)|laps|squats?|wall sit|exercise|skip(ping)? (a )?(meal|dinner|lunch|breakfast)|no (food|dinner|lunch|breakfast|snack|sleep|bed|bathroom|water)|go to bed|hungry|withhold\w*|cold shower|kneel\w*|corner|stupid|bad (boy|girl|kid)|scare|threat\w*|ground(ed)? for|take away (the )?(hug|comfort|glasses|medicine))\b/i;
function validateCustom(title, text){
  title=(title||'').trim(); text=(text||'').trim();
  if(!title||!text) return {ok:false,error:'Enter both a name and an instruction.'};
  if(title.length>30||text.length>250) return {ok:false,error:'Too long.'};
  if(BLOCKED.test(title+' '+text)) return {ok:false,error:'This sounds punitive, physical, isolating or deprives something essential. Try a repair, practice or reconnect action instead.'};
  return {ok:true};
}
function isPremium(state){ return state.settings.tier==='premium' || !!(state.sub && ['active','trialing'].includes(state.sub.status)); }
function can(state, feature){ return C.PLAN[isPremium(state)?'premium':'free'][feature]; }
function customCount(state){ return state.profiles.reduce((n,p)=>n+Object.values(p.custom||{}).reduce((a,b)=>a+b.length,0),0); }
function canAddProfile(state){ return state.profiles.length < can(state,'profiles'); }
function canAddCustom(state){ return customCount(state) < can(state,'customActivities'); }
function emptyState(){ return {v:SCHEMA_VERSION,onboarded:false,profiles:[],activeId:null,history:[],checkins:[],rules:C.DEFAULT_RULES.slice(),responsibilities:[],meetings:[],settings:{tier:'free',pinHash:null,reducedSound:false,motion:'auto',textSize:'normal'},parent:PA.emptyParent(),sub:null,sync:{enabled:false,lastRemoteAt:null,lastSyncAt:null},updatedAt:0}; }
// Versioned migration; unknown newer versions fail closed (reset-proof: kept untouched by caller).
function migrate(d){
  if(!d||typeof d!=='object') return emptyState();
  const e=emptyState(); const out=Object.assign(emptyState(),d);
  out.settings=Object.assign(emptyState().settings,d.settings||{});
  ['profiles','history','checkins','rules','responsibilities','meetings'].forEach(k=>{ if(!Array.isArray(out[k])) out[k]=e[k]; });
  out.profiles=out.profiles.filter(p=>p&&p.id&&C.BANDS[p.band]).map(p=>Object.assign({disabled:{},custom:{}},p));
  if(!out.profiles.find(p=>p.id===out.activeId)) out.activeId=out.profiles[0]?out.profiles[0].id:null;
  out.parent=PA.migrateParent(d.parent);
  out.sync=Object.assign(emptyState().sync,(d.sync&&typeof d.sync==='object')?d.sync:{});
  out.v=SCHEMA_VERSION; return out;
}
function progress(state, profileId, now){
  const h=state.history.filter(x=>x.pid===profileId); const week=(now||Date.now())-7*864e5;
  return {repairs:h.filter(x=>x.mode==='discipline').length,celebrations:h.filter(x=>x.mode==='reward').length,
    thisWeek:h.filter(x=>+new Date(x.at)>=week).length,checkins:state.checkins.filter(x=>x.pid===profileId).length};
}
// Data that may leave the device: no PIN hash, no subscription cache, no free-text notes, no sync metadata.
function cloudPayload(state){ const o=JSON.parse(JSON.stringify(state)); delete o.sub; delete o.sync; delete o.parent; /* parent-support data never leaves the device */ delete o.settings.pinHash; o.history.forEach(x=>{ x.note=''; }); o.meetings.forEach(x=>{ x.notes=''; }); return o; }
function mergeCloud(local, cloud){ const m=migrate(cloud); m.settings.pinHash=local.settings.pinHash; m.settings.tier=local.settings.tier; m.sub=local.sub; m.sync=local.sync; m.parent=local.parent; return m; }
// Public-release safeguards. BUILD_PUBLIC is flipped only in the release commit; the server can also force it (PUBLIC_RELEASE=true).
// Until a qualified professional reviews the content (REVIEW.reviewed), public builds hide unreviewed features.
const BUILD_PUBLIC=false, REVIEW={reviewed:false,reviewer:null,version:null};
function releaseGate(serverPublic){ const pub=BUILD_PUBLIC||serverPublic===true, ok=!pub||REVIEW.reviewed; return {public:pub,discipline:ok,custom:ok,parentModule:ok}; }
// Validates and migrates an exported backup; throws a readable Error when it is not a Gimme a Minute export.
function parseBackup(text){
  let d; try{ d=JSON.parse(text); }catch(e){ throw new Error('That file is not valid JSON.'); }
  if(!d||typeof d!=='object'||Array.isArray(d)||!Array.isArray(d.profiles)||!d.settings||typeof d.settings!=='object') throw new Error('That file does not look like a Gimme a Minute export.');
  if(+d.v>SCHEMA_VERSION) throw new Error('This export is from a newer version of the app. Update the app and try again.');
  if(d.profiles.length<1||d.profiles.length>50||d.profiles.some(p=>!p||typeof p.id!=='string'||typeof p.name!=='string'||!(String(p.band) in {2:1,4:1,6:1,9:1,13:1,16:1}))) throw new Error('The profiles in that file are not valid.');
  return migrate(d);
}
const api={releaseGate,parseBackup,BUILD_PUBLIC,REVIEW,isPremium,cloudPayload,mergeCloud,SCHEMA_VERSION,ageGroup,gamesAllowed,needsSafetyConfirm,baseOptions,allOptions,eligibleOptions,instructionFor,pickIndex,spinTotal,segmentAtPointer,validateCustom,can,customCount,canAddProfile,canAddCustom,emptyState,migrate,progress};
if(typeof module!=='undefined') module.exports=api; else root.Core=api;
})(typeof window!=='undefined'?window:globalThis);
