(function(){
'use strict';
// Children that are null/undefined/false are skipped and arrays are flattened, so optional UI never renders stray "null" or "[object ...]" text.
(function(){ const clean=a=>a.flat(9).filter(x=>x!=null&&x!==false); ['append','prepend','replaceChildren'].forEach(k=>{ const o=Element.prototype[k]; Element.prototype[k]=function(...a){ return o.apply(this,clean(a)); }; }); })();
const $=id=>document.getElementById(id);
const KEY='gimmeaminute-v1';
let memOnly=false, state, tab='home', unlocked=false, flow=null, calm={}, onb={step:0,kids:[]};

// ---------- storage ----------
function load(){ try{ let r=localStorage.getItem(KEY); if(!r){ r=localStorage.getItem('inaminute-v1'); if(r){ localStorage.setItem(KEY,r); localStorage.removeItem('inaminute-v1'); } } return Core.migrate(r?JSON.parse(r):null);}catch(e){ memOnly=true; return Core.emptyState(); } }
function persist(){ try{ localStorage.setItem(KEY,JSON.stringify(state)); $('storeWarn').hidden=true; }catch(e){ $('storeWarn').hidden=false; } }
function save(){ state.updatedAt=Date.now(); persist(); scheduleSync(); }
async function restoreBackup(e){
  const f=e.target.files&&e.target.files[0], msg=$('restoremsg'); if(!f) return;
  try{
    if(f.size>5e6) throw new Error('That file is too large to be a backup.');
    const b=Core.parseBackup(await f.text());
    if(!await ask('Restore this backup?','This replaces the '+state.profiles.length+' profile(s) and history on this device with '+b.profiles.length+' profile(s) from the file. Export first if you want to keep the current data.',{confirm:'Restore',pin:true})){ e.target.value=''; return; }
    b.settings.pinHash=state.settings.pinHash; b.settings.tier=state.settings.tier; b.sub=state.sub; b.sync=state.sync; b.parent=b.parent&&b.parent.v?b.parent:state.parent; b.onboarded=true; b.activeId=b.profiles.some(p=>p.id===b.activeId)?b.activeId:b.profiles[0].id;
    state=b; flow=null; save(); render(); say('Backup restored.');
  }catch(err){ if(msg) msg.textContent=err.message; say(err.message); e.target.value=''; }
}
async function hashPin(p){ const s='iam:'+p; if(window.crypto&&crypto.subtle){ const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''); } let h=5381; for(const c of s) h=((h<<5)+h+c.charCodeAt(0))|0; return 'x'+h; }

// ---------- dom helpers ----------
function h(tag,props,...kids){ const e=document.createElement(tag); for(const [k,v] of Object.entries(props||{})){ if(v==null) continue; if(k.startsWith('aria-')&&typeof v==='boolean'){ e.setAttribute(k,String(v)); continue; } if(v===false) continue; if(k==='class') e.className=v; else if(k.startsWith('on')) e.addEventListener(k.slice(2),v); else if(k==='html') e.innerHTML=v; else if(v===true) e.setAttribute(k,''); else e.setAttribute(k,v); } kids.flat(9).forEach(c=>{ if(c==null||c===false) return; e.append(c.nodeType?c:document.createTextNode(c)); }); return e; }
const say=t=>{ $('live').textContent=''; setTimeout(()=>$('live').textContent=t,30); };
let seq=0;const uid=()=>(window.crypto&&crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2)+Date.now().toString(36))+'-'+(seq++);
const today=()=>{ const d=new Date(); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); };
const active=()=>state.profiles.find(p=>p.id===state.activeId)||state.profiles[0];
const grp=()=>Core.ageGroup(active().band);
const mmss=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
const reduced=()=>state.settings.motion==='reduce'||(state.settings.motion!=='full'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
const gate=()=>Core.releaseGate(window.Cloud&&Cloud.publicRelease&&Cloud.publicRelease());
const lockedCard=(what)=>h('div',{class:'card sky',id:'gatecard'},h('h3',{},what+' is coming after review'),h('p',{},'This part of Gimme a Minute is being reviewed by qualified professionals before it is available in the public release.'),h('p',{class:'note'},'Calm tools, celebrations, Together and your family data are not affected.'));
// ---------- error recovery ----------
let crashed=false;
function crash(err){
  if(crashed) return; crashed=true; try{ console.error(err); }catch(e){}
  const o=document.createElement('div'); o.id='crash'; o.setAttribute('role','alertdialog'); o.setAttribute('aria-modal','true'); o.setAttribute('aria-labelledby','crashT'); o.className='crash';
  const box=document.createElement('div'); box.className='card';
  const add=(tag,txt,fn,cls,id)=>{ const e=document.createElement(tag); e.textContent=txt; if(cls) e.className=cls; if(id) e.id=id; if(fn) e.onclick=fn; box.append(e); return e; };
  add('h2','Something went wrong').id='crashT'; add('p','Your saved data is still on this device. You can reload, or download a backup first.');
  add('button','Reload the app',()=>location.reload(),'primary wide','crash-reload');
  add('button','Download a backup',()=>{ try{ const raw=localStorage.getItem(KEY)||'{}'; const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'})); a.download='gimme-a-minute-backup.json'; document.body.append(a); a.click(); a.remove(); }catch(e){} },'wide','crash-backup');
  add('button','Erase local data and start over',()=>{ if(confirm('This deletes everything saved on this device. Download a backup first if you want one. Continue?')){ try{ localStorage.removeItem(KEY); }catch(e){} location.reload(); } },'wide danger','crash-erase');
  o.append(box); document.body.append(o); const b=$('crash-reload'); if(b) b.focus();
}
addEventListener('error',e=>{ if(/\/src\/|app\.js/.test(e.filename||'')) crash(e.error||e.message); });
function ask(title,body,{confirm='OK',cancel='Cancel',pin=false,input=null}={}){
  return new Promise(res=>{
    const d=$('dlg'); const pinEl=pin&&state.settings.pinHash?h('input',{type:'password',inputmode:'numeric',autocomplete:'off',id:'dlgpin','aria-label':'Grown-up PIN',maxlength:8}):null;
    const err=h('p',{class:'note',role:'alert'}); const inp=input?h('input',{type:'text',id:'dlginp','aria-label':input,maxlength:25}):null;
    const ok=h('button',{class:'primary',type:'button'},confirm); const no=h('button',{type:'button'},cancel);
    d.replaceChildren(h('h2',{id:'dlgTitle'},title),h('p',{},body),inp,pin&&state.settings.pinHash?h('label',{for:'dlgpin'},'Grown-up PIN'):null,pinEl,err,h('div',{class:'row',style:'margin-top:12px'},no,ok));
    let done=false; const fin=v=>{ if(done) return; done=true; d.close(); res(v); };
    no.onclick=()=>fin(false); d.oncancel=e=>{ e.preventDefault(); fin(false); };
    ok.onclick=async()=>{ if(pinEl){ if(await hashPin(pinEl.value)!==state.settings.pinHash){ err.textContent='That PIN does not match.'; pinEl.select(); return; } } fin(inp?(inp.value||true):true); };
    d.showModal(); (pinEl||inp||ok).focus();
  });
}
async function adultOK(msg){ if(!state.settings.pinHash||unlocked) return true; return ask('Grown-up check',msg||'Enter your PIN to continue.',{pin:true,confirm:'Continue'}); }

// ---------- shell ----------
const ICON={home:'<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',reset:'<circle cx="12" cy="12" r="9"/><path d="M12 12V6M12 12l4 2"/>',nook:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',calm:'<path d="M12 21V9"/><path d="M12 13c-5 0-7-3-7-7 5 0 7 3 7 7z"/><path d="M12 16c4 0 6-2.5 6-6-4 0-6 2.5-6 6z"/>',make:'<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',grown:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'};
// Rooms in the dock. `too` and `together` are reached from the Grown-ups' Room and the Gathering Room table.
const TABS=[['home','Gathering','Gathering Room'],['reset','Activity','Activity Room'],['nook','Nook','Reflection Nook'],['calm','Garden','Quiet Garden'],['make','Making','Making Room'],['grown','Grown-ups','Grown-ups’ Room']];
const PLACES=[['home','Gathering Room','Check in and choose a door.'],['reset','Activity Room','The wheel, missions and celebrations.'],['nook','Reflection Nook','Think it over, with feelings and questions.'],['calm','Quiet Garden','Breathe, take a minute, calm tools.'],['make','Making Room','Ideas for making things right.'],['grown','Grown-ups’ Room','Controls, privacy and your own corner.'],['together','Together','Family table: rules, meeting and progress.'],['needs','I need something','The needs-first basket.']];
const ROOM_OF={home:'gathering',reset:'reset',nook:'nook',calm:'calm',make:'make',grown:'grown',together:'together',too:'too'};
const DOCK_OF=t=>t==='together'?'home':t==='too'?'grown':t;
let homeSheet=null, stageKey='';
function shell(){
  const on=state.onboarded&&state.profiles.length; $('top').hidden=!on; $('tabs').hidden=!on;
  if(!on) return;
  const p=active();
  $('who').replaceChildren(h('button',{class:'small who',type:'button','aria-label':p.name+' · '+BANDS[p.band]+'. Switch child',onclick:switchChild},h('span',{class:'avatar','aria-hidden':'true','data-l':(p.name||'?')[0].toUpperCase()}),h('span',{class:'wn'},p.name+' · '+BANDS[p.band])));
  const cur=DOCK_OF(tab);
  $('tabs').replaceChildren(...TABS.map(([k,l,full])=>h('button',{type:'button',id:'go-'+k,'aria-label':full,'aria-current':cur===k&&!homeSheet?'page':(cur===k?'true':null),onclick:()=>go(k)},h('span',{html:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICON[k]+'</svg>'}),h('span',{class:'dl'},l))));
}
async function switchChild(){
  if(flow&&flow.step!=='setup'&&flow.step!=='done') { say('Finish or cancel the current reset first.'); return; }
  const d=$('dlg'); const list=h('div',{class:'chips'},state.profiles.map(p=>h('button',{class:'chip',type:'button','aria-pressed':p.id===state.activeId,onclick:()=>{ state.activeId=p.id; save(); flow=null; d.close(); render(); say('Now playing: '+p.name); }},p.name+' · '+BANDS[p.band])));
  d.replaceChildren(h('h2',{id:'dlgTitle'},'Who is playing?'),list,h('button',{type:'button',class:'wide',onclick:()=>d.close()},'Close')); d.showModal(); d.oncancel=null;
}
function places(){
  const d=$('dlg');
  d.replaceChildren(h('h2',{id:'dlgTitle'},'Places'),h('p',{class:'note'},'Every room, in a list.'),h('div',{class:'secgrid placelist'},PLACES.map(([k,t,s])=>h('button',{class:'seccard',type:'button',id:'place-'+k,onclick:()=>{ d.close(); enter(k); }},h('strong',{},t),h('span',{},s)))),h('button',{type:'button',class:'wide',onclick:()=>d.close()},'Close'));
  d.oncancel=null; d.showModal();
}
function enter(k){ if(k==='needs'){ stopBreath(); tab='home'; homeSheet='needs'; render(); focusView(); } else go(k); }
function focusView(){ const v=$('view'), t=v.hidden?$('homeh'):v; if(t) t.focus({preventScroll:true}); }
function go(t){ stopBreath(); tab=t; homeSheet=null; render(); const v=$('view'); v.scrollTop=0; focusView(); window.scrollTo(0,0); }
function applyLook(){ const b=document.body, on=state.onboarded&&state.profiles.length, p=on&&active(); b.dataset.age=p?({'2':'young','4':'young','6':'mid','9':'mid','13':'teen','16':'teen'})[p.band]||'mid':'young'; b.dataset.on=on?'1':''; b.dataset.room=on?(ROOM_OF[tab]||''):''; b.dataset.area=on&&(tab==='too'||tab==='nook')?'nook':''; b.dataset.motion=reduced()?'reduce':''; b.dataset.text=state.settings.textSize==='large'?'large':''; }
function render(){ try{ renderInner(); }catch(e){ crash(e); } }
function renderInner(){
  const on=state.onboarded&&state.profiles.length;
  if(on&&flow&&(tab==='reset'||tab==='nook'||tab==='make')){ if(flow.step==='reflect') tab='nook'; else if(flow.step==='repair') tab='make'; }
  shell(); applyLook(); drawStage(); const v=$('view'); let c;
  if(!on) c=viewOnboarding();
  else c=({home:viewHome,reset:viewReset,nook:viewNook,calm:viewCalm,make:viewMake,together:viewTogether,too:viewToo,grown:viewGrown})[tab]();
  v.hidden=!!on&&tab==='home'&&!homeSheet;
  c.classList.add('view-in'); v.replaceChildren(c);
}
// ---------- the world: procedural art + real <button> hotspots (art can be swapped through World.register without touching this code) ----------
const FACEFILL={happy:'#F6C945',calm:'#A6D3B8',sad:'#9FB4E6',mad:'#F09A86',worried:'#BDB3E3',tired:'#D8C9AB',silly:'#F7B7A3',unsure:'#D6D3C8'};
const faceSvg=x=>h('span',{class:'face','aria-hidden':'true',html:World.face(x.id,FACEFILL[x.id]||'#eee','#4A3426')});
const FEEL_MSG={mad:'Mad is a real feeling. Try squeezing and melting.',sad:'Sad needs kindness. Maybe a hug or comfort spot.',worried:'Worries get smaller when we share them.',tired:'A tired body needs rest, not trouble.'};
function checkin(x){ const p=active(); state.checkins.unshift({pid:p.id,at:new Date().toISOString(),feeling:x.id}); state.checkins=state.checkins.slice(0,300); save(); say('Feeling '+x.label+' noted.'); }
const feelReply=x=>'It’s okay to feel '+x.label.toLowerCase()+'. '+(FEEL_MSG[x.id]||'Thanks for telling us.');
function drawStage(){
  const st=$('stage'), on=state.onboarded&&state.profiles.length; st.hidden=!on; if(!on) return;
  const wd=$('world'), cw=wd.clientWidth, ch=wd.clientHeight; if(!cw||!ch) return;
  const g=document.body.dataset.age, age=g==='mid'?'older':g, orient=cw/ch>=1.15?'landscape':'portrait', room=ROOM_OF[tab]||'gathering', home=room==='gathering';
  const sc=World.get(room,age,orient), pal=World.PAL[age], key=[room,age,orient,cw,ch].join('|');
  if(key===stageKey) return;
  const roomKey=[room,age,orient].join('|'), newRoom=!stageKey||stageKey.split('|').slice(0,3).join('|')!==roomKey; stageKey=key;
  const hy=Math.round((sc.hy||.7)*100); st.style.background=home?'linear-gradient('+pal.wall+' '+hy+'%,'+pal.floor+' '+hy+'%)':pal.wall;
  $('art').innerHTML='<svg viewBox="0 0 '+sc.w+' '+sc.h+'" preserveAspectRatio="xMidYMid '+(home?'meet':'slice')+'" width="100%" height="100%" focusable="false">'+sc.svg+'</svg>';
  const s=home?Math.min(cw/sc.w,ch/sc.h):Math.max(cw/sc.w,ch/sc.h), ox=(cw-sc.w*s)/2, oy=(ch-sc.h*s)/2, hs=$('hots');
  const px=(x,y,w,hh)=>'left:'+(ox+x*s).toFixed(1)+'px;top:'+(oy+y*s).toFixed(1)+'px;width:'+(w*s).toFixed(1)+'px;height:'+(hh*s).toFixed(1)+'px';
  const hots=(home?sc.hot:[]).map(o=>h('button',{type:'button',class:'hot',id:o.id,'data-go':o.go,'aria-label':o.label,style:px(o.x,o.y,o.w,o.h),onclick:()=>enter(o.go)}));
  hs.replaceChildren(h('h1',{class:'sr',id:'homeh',tabindex:'-1'},home?'Gathering Room':''),home?h('p',{class:'sr'},'Pick a door to visit a room, or tell us how you feel.'):null,hots);
  const fe=$('feel'); fe.hidden=!(home&&sc.feel);
  if(home&&sc.feel){
    const f=sc.feel, cols=f.w/f.h>5?8:4, rows=8/cols; let fw=f.w*s, fh=f.h*s; const mw=cols*58, mh=rows*45; const nw=Math.max(fw,mw), nh=Math.max(fh,mh);
    fe.style.cssText='left:'+(ox+f.x*s-(nw-fw)/2).toFixed(1)+'px;top:'+(oy+f.y*s-(nh-fh)/2).toFixed(1)+'px;width:'+nw.toFixed(1)+'px;height:'+nh.toFixed(1)+'px;grid-template-columns:repeat('+cols+',1fr)';
    fe.replaceChildren(...FEELINGS.map(x=>h('button',{type:'button',class:'fb',id:'fb-'+x.id,'data-f':x.id,'aria-pressed':'false',onclick:e=>{ checkin(x); fe.querySelectorAll('.fb').forEach(b=>b.setAttribute('aria-pressed',String(b===e.currentTarget)));
      const t=$('toast'); t.replaceChildren(h('div',{class:'bubble pop'},h('p',{},feelReply(x)),['mad','sad','worried','tired'].includes(x.id)?h('button',{type:'button',class:'small',id:'toGarden',onclick:()=>go('calm')},'Visit the Quiet Garden'):null)); }},faceSvg(x),h('span',{class:'fl'},x.label))));
  } else fe.replaceChildren();
  if(newRoom){ $('toast').replaceChildren(); st.classList.remove('enter'); void st.offsetWidth; st.classList.add('enter'); }
}

// ---------- onboarding ----------
function dialSvg(cls){ return h('span',{class:cls,html:'<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#F3CB68"/><path d="M24 24V7a17 17 0 0 1 14.7 8.5z" fill="#E9A99D"/><circle cx="24" cy="24" r="21" fill="none" stroke="#4A3426" stroke-width="2.5"/><circle cx="24" cy="24" r="3" fill="#4A3426"/></svg>'}); }
function viewOnboarding(){
  const s=onb.step, W=h('div',{class:'onb'}), next=(label,fn,dis)=>h('button',{class:'primary wide',type:'button',disabled:dis,onclick:fn},label), back=()=>h('button',{class:'ghost wide',type:'button',onclick:()=>{onb.step--;render();}},'Back');
  const dots=h('div',{class:'stepper',role:'img','aria-label':'Step '+(s+1)+' of 5'},[0,1,2,3,4].map(i=>h('i',{class:i<=s?'on':''})));
  if(s===0) W.append(dialSvg('bigdial'),h('h1',{style:'text-align:center'},'Gimme a Minute'),h('p',{style:'text-align:center;font-size:1.2rem'},'Pause. Reflect. Repair. Try again.'),h('p',{class:'note',style:'text-align:center'},'A playful reset for families. Feelings are always okay. Hurting and breaking things are not. Everyone gets a fresh start.'),next('Let’s set up',()=>{onb.step=1;render();}));
  if(s===1) W.append(dots,h('h2',{},'How it works'),
    h('div',{class:'card sky'},h('h3',{},'1 · Pause'),h('p',{},'Anyone can ask for a minute. Calm tools help bodies settle first.')),
    h('div',{class:'card sun'},h('h3',{},'2 · Choose & do'),h('p',{},'A grown-up approves the options. Then the child spins, picks or chooses a way to make it right.')),
    h('div',{class:'card coral'},h('h3',{},'3 · Reflect & repair'),h('p',{},'Talk it through, offer a repair, and start fresh. Apologies are invited, never forced.')),
    h('p',{class:'note'},'Not a discipline tool for unsupervised use. Safety incidents get an adult, not a game.'),next('Next',()=>{onb.step=2;render();}),back());
  if(s===2){
    const nm=h('input',{type:'text',id:'onbn',maxlength:25,placeholder:'e.g. Sunny',autocomplete:'off'}); const bd=h('select',{id:'onbb'},Object.entries(BANDS).map(([k,v])=>h('option',{value:k,selected:k==='6'},'Ages '+v)));
    const list=h('div',{},onb.kids.map((k,i)=>h('div',{class:'row entry'},h('span',{class:'grow'},k.name+' · Ages '+BANDS[k.band]),h('button',{class:'small rm',type:'button','aria-label':'Remove '+k.name,onclick:()=>{onb.kids.splice(i,1);render();}},'Remove'))));
    const msg=h('p',{class:'note',role:'alert'});
    W.append(dots,h('h2',{},'Who’s in your family?'),h('p',{class:'note'},'Use a nickname and an age band only. No surnames, birthdates or photos. Free: up to '+PLAN.free.profiles+' children.'),list,h('label',{for:'onbn'},'Nickname'),nm,h('label',{for:'onbb'},'Age band'),bd,
      h('button',{class:'wide',type:'button',onclick:()=>{ const n=nm.value.trim(); if(!n){msg.textContent='Enter a nickname.';return;} if(onb.kids.length>=PLAN.free.profiles){msg.textContent='Free plan supports '+PLAN.free.profiles+' children. You can add more later with Premium (not active in this beta).';return;} onb.kids.push({name:n,band:bd.value}); render(); document.getElementById('onbn').focus(); }},'Add child'),msg,
      next('Next',()=>{onb.step=3;render();},!onb.kids.length),back());
  }
  if(s===3){
    const pin=h('input',{type:'password',inputmode:'numeric',id:'onbp',maxlength:8,autocomplete:'new-password'}); const ck=h('input',{type:'checkbox',id:'onbc'}); const nx=next('Next',null,true);
    ck.onchange=()=>nx.disabled=!ck.checked;
    nx.onclick=async()=>{ const p=pin.value.trim(); if(p&&!/^\d{4,8}$/.test(p)){ pin.setCustomValidity('x'); say('PIN must be 4 to 8 digits.'); pin.focus(); return;} onb.pin=p?await hashPin(p):null; onb.step=4; render(); };
    W.append(dots,h('h2',{},'Grown-up settings'),h('p',{class:'note'},'Everything stays on this device. No account, no ads, no tracking.'),h('label',{for:'onbp'},'Optional PIN (4–8 digits)'),pin,h('p',{class:'note'},'The PIN is a local convenience to keep little hands out of grown-up controls. It is not real security.'),h('label',{class:'check',for:'onbc'},ck,h('span',{},'I am a parent or guardian and will supervise. I understand this app is not a substitute for professional advice.')),nx,back());
  }
  if(s===4) W.append(dots,h('div',{class:'stars'},h('span',{},'✦'),h('span',{},'✦'),h('span',{},'✦')),h('h2',{style:'text-align:center'},'You’re all set!'),h('p',{style:'text-align:center'},onb.kids.map(k=>k.name).join(' & ')+' can start whenever you’re ready.'),h('p',{class:'note',style:'text-align:center'},'Tip: add this app to your home screen from your browser menu to use it offline.'),
    next('Start',()=>{ state.profiles=onb.kids.map(k=>({id:uid(),name:k.name,band:k.band,disabled:{},custom:{}})); state.activeId=state.profiles[0].id; state.settings.pinHash=onb.pin||null; state.onboarded=true; save(); tab='home'; render(); }),back());
  return W;
}

// ---------- GATHERING ROOM (hub), REFLECTION NOOK, MAKING ROOM ----------
const NEED_HELP={'Hungry or thirsty':'Offer water or a snack first. Everything else can wait.','Tired or overwhelmed':'Dim the lights, slow down, and offer rest or a cozy spot.','Too loud / too busy':'Move somewhere quieter together. Fewer sounds, fewer people.','Needs a hug or closeness':'Offer a hug or sit close. Connection first.','Needs help — it was too hard':'Name it: “That was hard.” Then help, or make the job smaller.','Something hurts':'Check the body. Comfort, care or a doctor if needed.'};
function viewHome(){
  const w=h('div',{});
  if(homeSheet!=='needs') return w;
  const p=active(), sel=calm.need;
  w.append(h('h1',{},'I need something'),h('p',{},'Needs come first. Pick what fits, and a grown-up helps. No activity, nothing recorded.'),
    h('div',{class:'chips',role:'group','aria-label':'Needs'},NEEDS.map(n=>h('button',{class:'chip',type:'button','aria-pressed':sel===n,onclick:()=>{ calm.need=n; render(); say(NEED_HELP[n]); }},n))),
    sel?h('div',{class:'mission pop',id:'needhelp'},NEED_HELP[sel]):null,
    h('div',{class:'card sky'},h('h3',{},'Support first'),h('p',{},'Unmet needs and big feelings are not misbehavior. Connect, name the need, meet it, then revisit later if needed.'),h('button',{class:'primary wide',type:'button',id:'needcalm',onclick:()=>go('calm')},'Open the Quiet Garden'),h('button',{class:'wide',type:'button',id:'needtog',onclick:()=>go('together')},'Together: family table')),
    h('button',{class:'ghost wide',type:'button',id:'needclose',onclick:()=>{ homeSheet=null; render(); focusView(); }},'Close'));
  return w;
}
function viewNook(){
  const w=h('div',{}), g=grp(), p=active();
  if(flow&&flow.step==='reflect'){ viewReflect(w); return w; }
  const nk=calm.nook||(calm.nook={feeling:null,next:[]});
  w.append(h('h1',{},'Reflection Nook'),h('p',{class:'note'},'A cozy place to think. Nothing here is a test. Choosing a feeling saves only its name, on this device.'));
  if(gate().discipline) w.append(h('div',{class:'card story sky'},h('ol',{},REFLECT[g].map(q=>h('li',{},q)))),h('div',{class:'card'},h('h3',{},'Next time I could…'),h('div',{class:'chips',role:'group','aria-label':'Next time I could'},NEXT_TIME[g].map(t=>h('button',{class:'chip',type:'button','aria-pressed':nk.next.includes(t),onclick:()=>{ nk.next=nk.next.includes(t)?nk.next.filter(z=>z!==t):[...nk.next,t]; render(); }},t))),h('p',{class:'note'},'Not saved. Just for thinking.')));
  else w.append(lockedCard('The reflection questions'));
  w.append(h('div',{class:'card'},h('h3',{},'How are you feeling?'),h('div',{class:'feel',role:'group','aria-label':'How do you feel?'},FEELINGS.map(x=>h('button',{type:'button','aria-pressed':nk.feeling===x.id,onclick:()=>{ nk.feeling=x.id; checkin(x); render(); }},faceSvg(x),h('span',{class:'fl'},x.label)))),nk.feeling?h('p',{class:'mission pop',id:'nookreply'},feelReply(FEELINGS.find(x=>x.id===nk.feeling))):null),
    h('button',{class:'wide',type:'button',onclick:()=>go('calm')},'Visit the Quiet Garden'));
  return w;
}
function viewMake(){
  const w=h('div',{}), g=grp();
  if(flow&&flow.step==='repair'){ viewRepair(w); return w; }
  const mk=calm.make||(calm.make=[]);
  w.append(h('h1',{},'Making Room'));
  if(!gate().discipline){ w.append(lockedCard('Make-it-right ideas'),h('button',{class:'wide',type:'button',onclick:()=>go('reset')},'Go to the Activity Room')); return w; }
  w.append(h('p',{},'Repair is an offer, not a demand. The other person can say yes, no or later. An apology is only meaningful when it is sincere, so it is never required.'),
    h('div',{class:'card'},h('h3',{},'Ideas'),h('div',{class:'chips',role:'group','aria-label':'Repair ideas'},REPAIR[g].concat(['Not ready yet — that’s okay']).map(t=>h('button',{class:'chip',type:'button','aria-pressed':mk.includes(t),onclick:()=>{ calm.make=mk.includes(t)?mk.filter(z=>z!==t):[...mk,t]; render(); }},t))),h('p',{class:'note'},'Not saved. To record a repair, finish a reset in the Activity Room.')),
    h('button',{class:'primary wide',type:'button',onclick:()=>go('reset')},'Go to the Activity Room'));
  return w;
}

// ---------- RESET ----------
const CAT_LABEL=k=>ACTIVITIES[k][0];
function newFlow(mode){ return {step:'setup',mode:mode||'discipline',category:mode==='reward'?'reward':'listen',safe:false,rot:0,sel:null,feeling:null,next:[],note:'',saveNote:false,repair:[],spun:false}; }
function opts(){ const p=active(); return Core.eligibleOptions(p,p.band,flow.mode,flow.category); }
function stepper(n){ return h('div',{class:'stepper','aria-hidden':'true'},[0,1,2,3,4].map(i=>h('i',{class:i<=n?'on':''}))); }
const sceneEl=k=>h('div',{class:'scene','aria-hidden':'true',html:Art.scene(k)});
function viewReset(){
  if(!flow||(!gate().discipline&&flow.mode==='discipline')) flow=newFlow(gate().discipline?undefined:'reward');
  const p=active(), f=flow;
  const w=h('div',{});
  if(f.step==='setup') w.append(h('div',{class:'hello'},h('div',{class:'eyebrow'},grp()==='teen'?'Take a breath':grp()==='mid'?'Story time':'Welcome to the carpet'),h('h2',{},(grp()==='teen'?'Hey '+p.name+'. Take a minute.':'Hi '+p.name+', ready for a minute?'))));
  if(f.step==='setup'){
    const cats=Object.entries(ACTIVITIES).filter(([k])=>f.mode==='reward'?k==='reward':k!=='reward');
    const sel=h('select',{id:'cat',onchange:e=>{f.category=e.target.value;f.safe=false;render();}},cats.map(([k,v])=>h('option',{value:k,selected:k===f.category},v[0])));
    const needsSafe=Core.needsSafetyConfirm(f.mode,f.category), games=Core.gamesAllowed(p.band,f.mode,f.category), o=opts(), all=Core.allOptions(p,p.band,f.mode,f.category);
    w.append(stepper(0),h('h1',{},f.mode==='reward'?'Celebrate '+p.name:'Reset time'),
      h('div',{class:'seg',role:'group','aria-label':'Mode'},h('button',{type:'button',disabled:!gate().discipline,'aria-pressed':f.mode==='discipline',onclick:()=>{flow=newFlow('discipline');render();}},'Make it right'),h('button',{type:'button','aria-pressed':f.mode==='reward',onclick:()=>{flow=newFlow('reward');render();}},'Celebrate')),
      (gate().discipline?null:h('p',{class:'note',id:'gatenote'},'“Make it right” activities are being reviewed by professionals and are not in the public release yet.')),h('div',{class:'card'},h('div',{class:'eyebrow'},'Grown-up step'),h('label',{for:'cat'},f.mode==='reward'?'What are we celebrating?':'What happened?'),sel,h('p',{class:'note',id:'guide'},ACTIVITIES[f.category][1])));
    if(f.mode==='discipline') w.append(h('details',{class:'card coral'},h('summary',{style:'font-weight:700;cursor:pointer'},'Check for a need first'),h('p',{},'If one of these fits, support the need. No activity required.'),h('ul',{},NEEDS.map(n=>h('li',{},n))),h('button',{type:'button',class:'wide',id:'needbtn',onclick:()=>{f.step='support';render();}},'It’s a need — support instead')));
    if(needsSafe) w.append(h('div',{class:'card coral'},h('h3',{},'Safety first'),h('p',{},'Stop the unsafe activity and check everyone. Attend to anyone hurt. Do not use games during danger.'),h('label',{class:'check'},h('input',{type:'checkbox',id:'safe',checked:f.safe,onchange:e=>{f.safe=e.target.checked;render();}}),h('span',{},'Everyone is safe and calm enough to talk.'))));
    w.append(h('div',{class:'card'},h('h3',{},'Preview the options'),h('p',{class:'note'},p.band==='2'&&f.mode==='discipline'?'For ages 2–3 the adult leads. No random choice.':'Untick any that do not fit today. Only approved options are shown to the child.'),
      h('div',{class:'optlist'},all.map((m,i)=>{ const off=((p.disabled||{})[f.category]||[]).includes(i); const locked=p.band==='2'&&f.mode==='discipline';
        return h('label',{},h('input',{type:'checkbox',checked:!off,disabled:locked,'aria-label':'Include '+m[0],onchange:async e=>{ const s=new Set((p.disabled||{})[f.category]||[]); e.target.checked?s.delete(i):s.add(i); p.disabled[f.category]=[...s]; save(); render(); }}),h('span',{},h('strong',{},m[0]),Core.instructionFor(m,p.band,f.mode)));}))));
    const go=h('button',{class:'primary wide',type:'button',id:'approve',disabled:!o.length||(needsSafe&&!f.safe),onclick:async()=>{ if(!await ask('Approve and hand over','You’ve reviewed the '+o.length+' option'+(o.length>1?'s':'')+'. Hand the device to '+p.name+'.',{confirm:'Approve',pin:true})) return; f.step='play'; render(); say('Options approved. Child’s turn.'); }},games?'Approve & hand to '+p.name:'Approve & choose together');
    w.append(go,h('p',{class:'note'},o.length?o.length+' options ready.':'Enable at least one option.'));
  }
  if(f.step==='support') w.append(h('div',{class:'card sky pop'},h('h1',{},'Support first'),h('p',{},'Unmet needs and big feelings are not misbehavior. Try: connect, name the need, meet it, then revisit later if needed.'),h('p',{class:'note'},'Nothing is recorded and no activity is assigned.'),h('button',{class:'primary wide',type:'button',onclick:()=>go('calm')},'Open calm tools'),h('button',{class:'wide',type:'button',onclick:()=>{flow=null;render();}},'Done')));
  if(f.step==='play') viewPlay(w);
  if(f.step==='mission') viewMission(w);
  if(f.step==='reflect') viewReflect(w);
  if(f.step==='repair') viewRepair(w);
  if(f.step==='done') w.append(h('div',{class:'card sun pop'},stars(),h('h1',{style:'text-align:center'},'Fresh start!'),h('p',{style:'text-align:center'},f.mode==='reward'?'Great choice. Enjoy it together.':'You made a better choice. This is finished and we move on.')),h('button',{class:'primary wide',id:'again',type:'button',onclick:()=>{flow=null;render();}},'Back to start'));
  return w;
}
const stars=()=>h('div',{class:'stars','aria-hidden':'true'},h('span',{},'✦'),h('span',{},'✦'),h('span',{},'✦'));
const WCOL={young:['#F58C78','#F6C945','#7DBAEA','#6DBE6A','#B592E0','#FBE08A','#BFE3F2','#F7B7A3'],mid:['#E0806A','#D9A441','#8FAAD4','#8DBB8E','#B59AC9','#EBC77C','#B9D0E6','#EDA999'],teen:['#C58B86','#D9A25F','#7F95B0','#8FA98B','#A593B8','#E0BC8A','#9FB4C8','#D3A9A4']};
let COLORS=WCOL.young;
function drawWheel(cv,a,mode){
  const ctx=cv.getContext('2d'), n=a.length, INK='#4A3426'; COLORS=WCOL[grp()]||WCOL.young; ctx.clearRect(0,0,700,700);
  // scalloped honey rim with lights
  ctx.beginPath(); ctx.arc(350,350,348,0,7); ctx.fillStyle='#F3CB68'; ctx.fill(); ctx.lineWidth=6; ctx.strokeStyle=INK; ctx.stroke();
  for(let k=0;k<24;k++){ const t=k/24*Math.PI*2; ctx.beginPath(); ctx.arc(350+337*Math.cos(t),350+337*Math.sin(t),6,0,7); ctx.fillStyle=k%2?'#FFF4DF':'#E9A99D'; ctx.fill(); }
  a.forEach((x,i)=>{ const step=2*Math.PI/n, mid=-Math.PI/2+i*step, s=mid-step/2;
    ctx.beginPath(); ctx.moveTo(350,350); ctx.arc(350,350,318,s,s+step); ctx.closePath(); ctx.fillStyle=COLORS[i%COLORS.length]; ctx.fill(); ctx.strokeStyle=INK; ctx.lineWidth=5; ctx.stroke();
    ctx.save(); ctx.translate(350+212*Math.cos(mid),350+212*Math.sin(mid)); let ang=mid+Math.PI/2; if(Math.cos(ang)<0) ang+=Math.PI; ctx.rotate(ang);
    ctx.fillStyle=INK; ctx.font='600 '+(n>8?22:26)+'px Fredoka,system-ui,sans-serif'; ctx.textAlign='center';
    const words=x.m[0].split(' '), lines=[]; let line=''; words.forEach(w=>{ if((line+' '+w).trim().length>13&&line){lines.push(line);line=w}else line=(line+' '+w).trim()}); if(line) lines.push(line);
    lines.slice(0,3).forEach((l,j)=>ctx.fillText(l,0,(j-(Math.min(lines.length,3)-1)/2)*28+8,150)); ctx.restore(); });
  // sun-style centre badge
  ctx.beginPath(); ctx.arc(350,350,72,0,7); ctx.fillStyle='#F3CB68'; ctx.fill(); ctx.lineWidth=6; ctx.strokeStyle=INK; ctx.stroke();
  ctx.fillStyle=INK; ctx.font='600 28px Fredoka,system-ui,sans-serif'; ctx.textAlign='center'; ctx.fillText(mode==='reward'?'YAY!':'FIX IT',350,361);
}
function viewPlay(w){
  const f=flow,p=active(),a=opts(),games=Core.gamesAllowed(p.band,f.mode,f.category); const box=h('div',{id:'choices'});
  w.append(stepper(1),h('h1',{},p.name+(f.mode==='reward'?', pick your celebration':', choose your next move')));
  const pick=()=>{ box.replaceChildren(h('div',{class:'card'},a.map(x=>h('button',{class:'wide',type:'button',onclick:()=>choose(x)},x.m[0],h('br'),h('small',{style:'font-weight:400'},Core.instructionFor(x.m,p.band,f.mode)))))); };
  if(games){
    const cv=h('canvas',{id:'wheel',width:700,height:700,role:'img','aria-label':'Wheel with '+a.length+' options: '+a.map(x=>x.m[0]).join(', ')});
    cv.style.transform='rotate('+f.rot+'deg)'; requestAnimationFrame(()=>drawWheel(cv,a,f.mode));
    const spin=h('button',{class:'primary wide',id:'spin',type:'button',onclick:()=>{ if(f.spun) return; f.spun=true; spin.disabled=true; const wb=document.querySelector('.wheelbox'); if(wb){ wb.classList.add('spin'); setTimeout(()=>wb.classList.remove('spin'),2500); } const i=Core.pickIndex(a.length); f.rot=Core.spinTotal(f.rot,i,a.length); cv.style.transform='rotate('+f.rot+'deg)'; setTimeout(()=>choose(a[i]),reduced()?60:2500); }},'Spin the wheel');
    w.append(h('div',{class:'wheelbox'},h('div',{class:'pointer','aria-hidden':'true'}),cv),spin,
      h('button',{class:'wide',id:'mystery',type:'button',onclick:()=>{ const sh=a.slice().sort(()=>Math.random()-.5); box.replaceChildren(h('div',{class:'card'},h('p',{class:'note'},'Pick a card. No peeking!'),h('div',{class:'chips'},sh.map((x,i)=>h('button',{class:'chip',type:'button',onclick:()=>choose(x)},'✦ Card '+(i+1)))))); }},'Pick a mystery card'),
      h('button',{class:'wide',id:'pick',type:'button',onclick:pick},'Choose from the list'));
  } else { w.append(h('div',{class:'card sky'},h('p',{},p.band==='2'&&f.mode==='discipline'?'Grown-up leads: choose one calm way to reset together.':'Safety incident: no games. A grown-up leads. Choose a practice together once everyone is safe.'))); pick(); }
  w.append(box,h('button',{class:'ghost wide',type:'button',onclick:()=>{f.step='setup';f.spun=false;render();}},'Grown-up: back to options'));
  function choose(x){ f.sel=x; f.step='mission'; render(); say('Your mission: '+x.m[0]); }
}
function viewMission(w){
  const f=flow,p=active(),x=f.sel;
  w.append(stepper(2),h('div',{class:'mission pop'},h('div',{class:'eyebrow'},f.mode==='reward'?'Your celebration':'Your make-it-right mission'),h('h1',{id:'mission'},x.m[0]),h('p',{id:'instruction'},Core.instructionFor(x.m,p.band,f.mode))));
  if(f.mode==='discipline') w.append(h('details',{class:'card'},h('summary',{style:'font-weight:700;cursor:pointer'},'Grown-up: model it'),h('ul',{},ADULT_MODEL.map(t=>h('li',{},t)))),h('div',{class:'row'},h('button',{class:'sun grow',type:'button',onclick:()=>go('calm')},'Need a minute? Calm tools')));
  w.append(h('button',{class:'primary wide',id:'done',type:'button',onclick:()=>{if(f.mode==='reward') finish(); else{ f.step='reflect'; render(); }}},f.mode==='reward'?'We celebrated!':'Mission complete'),
    h('button',{class:'ghost wide',id:'override',type:'button',onclick:async()=>{ if(await ask('Change or cancel?','Cancel this selection and review the options again.',{confirm:'Cancel it',pin:true})){ flow=newFlow(f.mode); flow.category=f.category; render(); } }},'Grown-up: change or cancel'));
}
function viewReflect(w){
  const f=flow,g=grp();
  const feel=h('div',{class:'feel',role:'group','aria-label':'How do you feel?'},FEELINGS.map(x=>h('button',{type:'button','aria-pressed':f.feeling===x.id,onclick:()=>{f.feeling=x.id;render();}},faceSvg(x),h('span',{class:'fl'},x.label))));
  const nxt=h('div',{class:'chips',role:'group','aria-label':'Next time I could'},NEXT_TIME[g].map(t=>h('button',{class:'chip',type:'button','aria-pressed':f.next.includes(t),onclick:()=>{f.next=f.next.includes(t)?f.next.filter(z=>z!==t):[...f.next,t];render();}},t)));
  const note=h('textarea',{id:'note',rows:2,maxlength:200,'aria-label':'Optional note',oninput:e=>f.note=e.target.value},f.note);
  w.append(stepper(3),h('h1',{},'Let’s think it over'),h('p',{class:'note'},'Optional. Talk about these together. Nothing here is a test.'),
    h('div',{class:'card story sky'},h('ol',{},REFLECT[g].map(q=>h('li',{},q)))),h('div',{class:'card'},h('h3',{},'How are you feeling?'),feel,h('h3',{style:'margin-top:14px'},'Next time I could…'),nxt,
    h('label',{for:'note'},'Note (optional)'),note,h('label',{class:'check'},h('input',{type:'checkbox',id:'savenote',checked:f.saveNote,onchange:e=>f.saveNote=e.target.checked}),h('span',{},'Save this note in the journal. Off by default.'))),
    h('button',{class:'primary wide',id:'toRepair',type:'button',onclick:()=>{f.step='repair';render();}},'Next: repair'),h('button',{class:'ghost wide',type:'button',onclick:()=>{f.step='repair';render();}},'Skip'));
}
function viewRepair(w){
  const f=flow,g=grp(),R=REPAIR[g].concat(['Not ready yet — that’s okay']);
  const chips=h('div',{class:'chips',role:'group','aria-label':'Repair ideas'},R.map(t=>h('button',{class:'chip',type:'button','aria-pressed':f.repair.includes(t),onclick:()=>{f.repair=f.repair.includes(t)?f.repair.filter(z=>z!==t):[...f.repair,t];render();}},t)));
  w.append(stepper(4),h('h1',{},'Make it right'),h('p',{},'Repair is an offer, not a demand. The other person can say yes, no or later. An apology is only meaningful when it is sincere, so it is never required.'),h('div',{class:'card'},chips),
    h('button',{class:'primary wide',id:'finish',type:'button',onclick:async()=>{ if(await ask('Grown-up confirmation','Confirm this activity was appropriate and completed, and save it to progress.',{confirm:'Confirm',pin:true})) finish(); }},'Grown-up: confirm & finish'));
}
function finish(){
  const f=flow,p=active();
  state.history.unshift({pid:p.id,at:new Date().toISOString(),mode:f.mode,category:CAT_LABEL(f.category),mission:f.sel.m[0],feeling:f.feeling,next:f.next,repair:f.repair,note:f.saveNote&&f.note?f.note.slice(0,200):''});
  state.history=state.history.slice(0,300); save(); f.step='done'; tab='reset'; render(); say('Fresh start!');
}

// ---------- CALM ----------
function viewCalm(){
  const p=active(),g=grp(),w=h('div',{}); const sel=calm.sel?CALM.find(c=>c.id===calm.sel):null;
  w.append(h('h1',{},'Calm corner'),h('p',{class:'note'},'Anyone can ask for a minute. Stay close if needed. There is no deadline for feelings.'));
  // pause dial
  const R=70,C=2*Math.PI*R, left=calm.left??60;
  const dial=h('div',{class:'card sun'},h('h3',{},'Take a minute'),h('div',{class:'dial'},h('span',{html:'<svg viewBox="0 0 170 170" aria-hidden="true"><circle cx="85" cy="85" r="70" fill="none" stroke="#FFF4DF" stroke-width="14"/><circle id="ring" cx="85" cy="85" r="70" fill="none" stroke="#4A3426" stroke-width="14" stroke-linecap="round" stroke-dasharray="'+C+'" stroke-dashoffset="'+(C*(1-left/60))+'"/></svg>'}),h('div',{class:'t',id:'clock',role:'timer'},left>0?mmss(left):'Ready when you are')),
    h('div',{class:'row'},h('button',{class:'primary grow',id:'pauseStart',type:'button',onclick:startPause},calm.run?'Restart':'Start minute'),h('button',{class:'grow',id:'pauseStop',type:'button',onclick:stopPause},'Stop')),h('p',{class:'note'},'Optional timer. It is a pause, not a punishment. Take longer if you need it.'));
  w.append(dial);
  // activities
  w.append(h('div',{class:'card'},h('h3',{},'Calm activities'),h('div',{class:'chips'},CALM.map(c=>h('button',{class:'chip',type:'button','aria-pressed':calm.sel===c.id,onclick:()=>{stopBreath();calm.sel=c.id;calm.i=0;render();}},c.title)))));
  if(sel) w.append(calmDetail(sel,g));
  // check-in
  w.append(h('div',{class:'card'},h('h3',{},'How are you feeling right now?'),h('div',{class:'feel'},FEELINGS.map(x=>h('button',{type:'button',onclick:()=>{ checkin(x); calm.fb=x; render(); }},faceSvg(x),h('span',{class:'fl'},x.label)))),
    calm.fb?h('p',{class:'mission pop'},feelReply(calm.fb)):null,h('p',{class:'note'},'Only the feeling name is saved, on this device.')));
  return w;
}
let pt=null;
function startPause(){ clearInterval(pt); calm.left=60; calm.run=true; upd(); pt=setInterval(()=>{ calm.left--; upd(); if(calm.left<=0){ clearInterval(pt); say('Your minute is up. Take longer if you need.'); } },1000); }
function stopPause(){ clearInterval(pt); calm.left=60; calm.run=false; upd(); }
function upd(){ const c=$('clock'),r=$('ring'); if(!c) return; const C=2*Math.PI*70; c.textContent=calm.left>0?mmss(calm.left):'Ready when you are'; r.setAttribute('stroke-dashoffset',C*(1-calm.left/60)); const b=$('pauseStart'); if(b) b.textContent=calm.run?'Restart':'Start minute'; }
function stopBreath(){ clearInterval(calm.bt); calm.bt=null; calm.breathing=false; }
function calmDetail(c,g){
  const box=h('div',{class:'card'},h('h3',{},c.title));
  if(c.kind==='breathe'){
    const cyc=(c.inhale+c.exhale+(c.hold||0)*2), lab=h('span',{id:'blabel'},'Ready'); const b=h('div',{class:'breath'+(calm.breathing?' run':''),id:'breath',style:'--cycle:'+cyc+'s;--peak:'+Math.round(c.inhale/cyc*100)+'%'},lab);
    const run=h('button',{class:'primary wide',id:'breathGo',type:'button',onclick:()=>{ if(calm.breathing){ stopBreath(); render(); return;} calm.breathing=true; render(); startBreathLabels(c); }},calm.breathing?'Stop':'Start breathing');
    box.append(h('p',{},c[g]),b,run); if(calm.breathing) setTimeout(()=>startBreathLabels(c),0);
  } else {
    const st=c[g], i=Math.min(calm.i||0,st.length-1);
    box.append(h('p',{class:'note'},'Step '+(i+1)+' of '+st.length),h('div',{class:'mission pop',id:'calmstep',key:i},st[i]),h('div',{class:'row'},h('button',{class:'grow',type:'button',disabled:i===0,onclick:()=>{calm.i=i-1;render();}},'Back'),h('button',{class:'primary grow',type:'button',disabled:i===st.length-1,onclick:()=>{calm.i=i+1;render();}},'Next')));
  }
  return box;
}
function startBreathLabels(c){ clearInterval(calm.bt); const seq=[['Breathe in',c.inhale]]; if(c.hold) seq.push(['Hold',c.hold]); seq.push(['Breathe out',c.exhale]); if(c.hold) seq.push(['Hold',c.hold]); let i=0,t=0; const set=()=>{ const l=$('blabel'); if(l) l.textContent=seq[i][0]; }; set(); calm.bt=setInterval(()=>{ if(!$('blabel')){ clearInterval(calm.bt); return;} t++; if(t>=seq[i][1]){ t=0; i=(i+1)%seq.length; set(); } },1000); }

// ---------- TOGETHER ----------
function viewTogether(){
  const p=active(),w=h('div',{}); w.append(h('h1',{},'Together'));
  // rules
  const ru=h('input',{type:'text',id:'newrule',maxlength:80,'aria-label':'New household rule'});
  w.append(h('div',{class:'card sun'},h('h3',{},'Our family rules'),h('p',{class:'note'},'Short, positive and shared. Revisit at family meeting.'),h('ul',{id:'rules'},state.rules.map((r,i)=>h('li',{},r,' ',h('button',{class:'small rm',type:'button','aria-label':'Remove rule: '+r,onclick:async()=>{ if(!await adultOK()) return; state.rules.splice(i,1); save(); render(); }},'Remove')))),h('div',{class:'row'},h('div',{class:'grow'},ru),h('button',{type:'button',id:'addrule',onclick:async()=>{ const v=ru.value.trim(); if(!v||!await adultOK()) return; const chk=Core.validateCustom('Rule',v); if(!chk.ok){ say(chk.error); ru.setCustomValidity(chk.error); ru.reportValidity(); return;} state.rules.push(v); save(); render(); }},'Add'))));
  // responsibilities
  const rt=h('input',{type:'text',id:'newresp',maxlength:40,'aria-label':'New responsibility'}), rs=h('select',{'aria-label':'For whom',id:'respwho'},state.profiles.map(x=>h('option',{value:x.id,selected:x.id===p.id},x.name)));
  const mine=state.responsibilities.filter(r=>r.pid===p.id);
  w.append(h('div',{class:'card'},h('h3',{},p.name+'’s responsibilities'),h('p',{class:'note'},'A simple daily checklist. No points, no ranking.'),mine.length?mine.map(r=>h('label',{class:'check'},h('input',{type:'checkbox',checked:r.doneOn===today(),onchange:e=>{ r.doneOn=e.target.checked?today():null; save(); }}),h('span',{},r.title,' ',h('button',{class:'small rm',type:'button','aria-label':'Remove '+r.title,onclick:async e=>{ e.preventDefault(); if(!await adultOK()) return; state.responsibilities=state.responsibilities.filter(z=>z!==r); save(); render(); }},'Remove')))):h('p',{class:'note'},'None yet.'),
    h('div',{class:'row'},h('div',{class:'grow'},rt),rs,h('button',{type:'button',id:'addresp',onclick:async()=>{ const v=rt.value.trim(); if(!v||!await adultOK()) return; state.responsibilities.push({id:uid(),pid:rs.value,title:v,doneOn:null}); save(); render(); }},'Add'))));
  // family meeting
  if(Core.can(state,'meetingPlanner')){
    const m=state.meetings[0]&&state.meetings[0].date===today()?state.meetings[0]:null; const notes=h('textarea',{id:'mnotes',rows:3,maxlength:400,'aria-label':'Family meeting notes (stored on this device)'},m?m.notes:'');
    w.append(h('div',{class:'card sky'},h('h3',{},'Family meeting'),h('ol',{},MEETING.map(x=>h('li',{},h('strong',{},x.h+': '),x.t))),h('label',{for:'mnotes'},'Notes (optional)'),notes,h('button',{class:'wide',id:'savem',type:'button',onclick:()=>{ if(m) m.notes=notes.value; else state.meetings.unshift({date:today(),notes:notes.value}); save(); say('Meeting notes saved.'); }},'Save notes')));
  } else w.append(h('div',{class:'card sky locked'},h('span',{class:'badge'},'Premium preview'),h('h3',{style:'margin-top:8px'},'Family meeting planner'),h('p',{class:'note'},'A guided weekly agenda with notes. Billing is not active in this beta. Enable the preview in Grown-ups › Plan.')));
  // progress
  w.append(h('div',{class:'card'},h('h3',{},'Progress review'),h('p',{class:'note'},'Counts for each child, kept on this device. Not scores, not compared between children.'),state.profiles.map(x=>{ const pr=Core.progress(state,x.id); return h('div',{class:'entry'},h('strong',{},x.name),h('p',{class:'note'},pr.repairs+' repairs · '+pr.celebrations+' celebrations · '+pr.checkins+' check-ins · '+pr.thisWeek+' this week')); }),
    h('details',{},h('summary',{style:'font-weight:700;cursor:pointer'},'Recent history · '+p.name),state.history.filter(x=>x.pid===p.id).slice(0,15).map(x=>h('div',{class:'entry'},h('strong',{},x.mission),h('p',{class:'note'},x.category+' · '+new Date(x.at).toLocaleDateString()+(x.feeling?' · felt '+x.feeling:'')+(x.next&&x.next.length?' · next: '+x.next.join(', '):'')+(x.repair&&x.repair.length?' · repair: '+x.repair.join(', '):'')),x.note?h('p',{},'“'+x.note+'”'):null)))));
  return w;
}

// ---------- GROWN-UPS ----------
function unlockCard(msg){
  const pin=h('input',{type:'password',inputmode:'numeric',id:'unlockpin','aria-label':'PIN',maxlength:8,autocomplete:'off'}), err=h('p',{class:'note',role:'alert'});
  const tryit=async()=>{ if(await hashPin(pin.value)===state.settings.pinHash){ unlocked=true; render(); } else { err.textContent='That PIN does not match.'; pin.select(); } };
  pin.addEventListener('keydown',e=>{ if(e.key==='Enter') tryit(); });
  return h('div',{class:'card'},h('p',{},msg),h('label',{for:'unlockpin'},'PIN'),pin,err,h('button',{class:'primary wide',id:'unlock',type:'button',onclick:tryit},'Unlock'),h('p',{class:'note'},'Forgot it? Clearing site data in your browser resets the app, including saved progress.'));
}

function viewGrown(){
  const w=h('div',{}), too=h('button',{class:'seccard',type:'button',id:'go-too',onclick:()=>go('too')},h('strong',{},'Gimme a Minute, Too'),h('span',{},'A support corner just for you, the grown-up.'));
  if(state.settings.pinHash&&!unlocked){ w.append(h('h1',{},'Grown-ups’ Room'),unlockCard('Enter your PIN to open grown-up controls.'),too); return w; }
  const p=active(); w.append(h('h1',{},'Grown-ups’ Room'),too);
  if(!state.settings.hideStart){ const st=[['Set a grown-up PIN',!!state.settings.pinHash],['Download a backup of your data',!!state.settings.lastBackup],['Optional: sign in to sync between devices',!!(window.Cloud&&Cloud.user&&Cloud.user())]]; w.append(h('div',{class:'card sage',id:'start'},h('h3',{},'Getting started'),h('ul',{class:'checklist'},st.map(([l,d])=>h('li',{},(d?'✓ ':'○ ')+l))),h('p',{class:'note'},h('a',{href:'help.html',target:'_blank',rel:'noopener'},'Help & safety guide'),' · ',h('a',{href:'privacy.html',target:'_blank',rel:'noopener'},'Privacy'),' · ',h('a',{href:'terms.html',target:'_blank',rel:'noopener'},'Terms (draft)')),h('button',{class:'small',type:'button',id:'hidestart',onclick:()=>{state.settings.hideStart=true;save();render();}},'Hide this'))); }
  if(state.settings.pinHash) w.append(h('button',{class:'small',type:'button',onclick:()=>{unlocked=false;render();}},'Lock now'));
  // profiles
  const n=h('input',{type:'text',id:'pname',maxlength:25,'aria-label':'Nickname'}), b=h('select',{id:'pband','aria-label':'Age band'},Object.entries(BANDS).map(([k,v])=>h('option',{value:k},'Ages '+v)));
  w.append(h('div',{class:'card'},h('h3',{},'Family profiles'),h('p',{class:'note'},'Nickname and age band only. Plan: '+state.settings.tier+' · '+state.profiles.length+' of '+Core.can(state,'profiles')+' profiles.'),state.profiles.map(x=>h('div',{class:'entry row'},h('span',{class:'grow'},h('strong',{},x.name),' · Ages '+BANDS[x.band]),
    h('select',{'aria-label':'Age band for '+x.name,onchange:e=>{ x.band=e.target.value; x.disabled={}; save(); flow=null; render(); }},Object.entries(BANDS).map(([k,v])=>h('option',{value:k,selected:k===x.band},v))),
    h('button',{class:'small danger',type:'button','aria-label':'Delete profile '+x.name,onclick:async()=>{ if(state.profiles.length<2){ say('Keep at least one profile.'); return;} if(!await ask('Delete '+x.name+'?','This also deletes their history and custom activities on this device.',{confirm:'Delete',pin:true})) return; state.profiles=state.profiles.filter(z=>z!==x); state.history=state.history.filter(z=>z.pid!==x.id); state.checkins=state.checkins.filter(z=>z.pid!==x.id); state.responsibilities=state.responsibilities.filter(z=>z.pid!==x.id); if(state.activeId===x.id) state.activeId=state.profiles[0].id; save(); flow=null; render(); }},'Delete'))),
    h('label',{for:'pname'},'Add a child'),n,b,h('button',{class:'wide',id:'addp',type:'button',onclick:()=>{ const v=n.value.trim(); if(!v){say('Enter a nickname.');return;} if(!Core.canAddProfile(state)){ say('Free plan limit reached. Premium preview can be enabled below; billing is not active.'); $('plannote').textContent='Free plan limit reached ('+Core.can(state,'profiles')+' profiles).'; return;} const id=uid(); state.profiles.push({id,name:v,band:b.value,disabled:{},custom:{}}); save(); render(); say(v+' added.'); }},'Add profile')));
  // custom activities
  const cats=Object.entries(ACTIVITIES); const csel=h('select',{id:'ccat','aria-label':'Category for new activity'},cats.map(([k,v])=>h('option',{value:k},v[0]))); const ct=h('input',{type:'text',id:'ctitle',maxlength:30,'aria-label':'Activity name'}), cx=h('textarea',{id:'ctext',rows:2,maxlength:250,'aria-label':'What should they do?'}); const cm=h('p',{class:'note',id:'cmsg',role:'status'});
  const mineC=Object.entries(p.custom||{}).flatMap(([k,arr])=>arr.map((m,i)=>[k,i,m]));
  w.append(h('div',{class:'card'},h('h3',{},'Custom activities for '+p.name),h('p',{class:'note'},'Short, related, safe repair or practice actions. They are screened and never replace support. '+Core.customCount(state)+' of '+Core.can(state,'customActivities')+' used.'),
    mineC.map(([k,i,m])=>h('div',{class:'entry row'},h('span',{class:'grow'},h('strong',{},m[0]),' · '+ACTIVITIES[k][0]),h('button',{class:'small rm',type:'button','aria-label':'Remove '+m[0],onclick:async()=>{ if(!await adultOK()) return; p.custom[k].splice(i,1); const off=p.disabled[k]; save(); render(); }},'Remove'))),
    h('label',{for:'ccat'},'Category'),csel,h('label',{for:'ctitle'},'Name'),ct,h('label',{for:'ctext'},'What should they do?'),cx,
    h('button',{class:'wide',id:'addc',type:'button',disabled:!gate().custom,onclick:()=>{ const v=Core.validateCustom(ct.value,cx.value); if(!v.ok){cm.textContent=v.error;return;} if(!Core.canAddCustom(state)){cm.textContent='Free plan limit reached ('+Core.can(state,'customActivities')+').';return;} const k=csel.value; if(Core.allOptions(p,p.band,k==='reward'?'reward':'discipline',k).length>=12){cm.textContent='Maximum 12 per category.';return;} (p.custom[k]??=[]).push([ct.value.trim(),cx.value.trim(),cx.value.trim()]); save(); render(); say('Activity added.'); }},'Add activity'),cm,h('p',{class:'note'},'Turn existing options on or off from the Reset tab, where you preview them.')));
  // plan
  w.append(h('div',{class:'card sun'},h('h3',{},'Plans'),h('p',{class:'note'},'Free vs Premium boundaries. Premium unlocks through a Stripe test-mode subscription (signed-in parents) or the local preview below. No live billing.'),
    h('div',{class:'plan'},h('div',{},h('strong',{},'Free'),h('ul',{},h('li',{},'All calm tools & reset wheel'),h('li',{},'2 child profiles'),h('li',{},'3 custom activities'),h('li',{},'Export & delete data'))),h('div',{},h('strong',{},'Premium'),h('ul',{},h('li',{},'Up to 8 profiles'),h('li',{},'More custom activities'),h('li',{},'Family meeting planner'),h('li',{},'Future: more content')))),
    h('label',{class:'check'},h('input',{type:'checkbox',id:'premium',checked:state.settings.tier==='premium',onchange:e=>{ state.settings.tier=e.target.checked?'premium':'free'; save(); render(); }}),h('span',{},'Preview Premium on this device (no payment)')),h('p',{class:'note',id:'plannote',role:'status'}),(()=>{ const pr=Cloud.pricing&&Cloud.pricing()||{}; return pr.monthly||pr.annual?h('p',{class:'note',id:'pricing'},'Test-mode pricing: '+[pr.monthly&&('monthly '+pr.monthly.label),pr.annual&&('annual '+pr.annual.label)].filter(Boolean).join(' · ')+(pr.trialDays?' · '+pr.trialDays+'-day free trial':'')+'. Cancel any time in Manage or cancel.'):null; })()));
  w.append(accountCard());
  // display & accessibility
  w.append(h('div',{class:'card'},h('h3',{},'Display & accessibility'),h('p',{class:'note'},'Saved on this device.'),
    h('label',{for:'motion'},'Motion'),h('select',{id:'motion',onchange:e=>{state.settings.motion=e.target.value;save();render();}},[['auto','Follow my device'],['reduce','Reduce motion'],['full','Allow motion']].map(([v,l])=>h('option',{value:v,selected:state.settings.motion===v},l))),
    h('label',{class:'check'},h('input',{type:'checkbox',id:'bigtext',checked:state.settings.textSize==='large',onchange:e=>{state.settings.textSize=e.target.checked?'large':'normal';save();render();}}),h('span',{},'Larger text'))));
  // privacy
  const pin=h('input',{type:'password',inputmode:'numeric',id:'newpin',maxlength:8,'aria-label':'New PIN',autocomplete:'new-password'});
  w.append(h('div',{class:'card'},h('h3',{},'Privacy & data'),h('p',{class:'note'},'On this device: nicknames, age bands, completed activities, optional notes. In the cloud only if you sign in and turn sync on (never notes). No ads, analytics or tracking. '),
    h('label',{for:'newpin'},state.settings.pinHash?'Change PIN (4–8 digits)':'Set a PIN (4–8 digits, optional)'),pin,h('div',{class:'row'},h('button',{class:'grow',id:'setpin',type:'button',onclick:async()=>{ if(!/^\d{4,8}$/.test(pin.value)){say('PIN must be 4 to 8 digits.');return;} state.settings.pinHash=await hashPin(pin.value); unlocked=true; save(); render(); say('PIN saved.'); }},'Save PIN'),state.settings.pinHash?h('button',{class:'grow',type:'button',onclick:async()=>{ if(!await ask('Remove PIN?','Anyone using this device will be able to open grown-up controls.',{confirm:'Remove',pin:true})) return; state.settings.pinHash=null; save(); render(); }},'Remove PIN'):null),
    h('p',{class:'note'},'The PIN is a local convenience, not real security. ',h('a',{href:'privacy.html',target:'_blank',rel:'noopener'},'Read the privacy notice'),'.'),
    h('button',{class:'wide',id:'export',type:'button',onclick:()=>{ const a=h('a',{href:URL.createObjectURL(new Blob([JSON.stringify({...state,settings:{...state.settings,pinHash:null}},null,2)],{type:'application/json'})),download:'gimme-a-minute-export.json'}); document.body.append(a); a.click(); a.remove(); state.settings.lastBackup=Date.now(); persist(); say('Export downloaded.'); }},'Export my data (JSON)'),
    h('label',{for:'restorefile'},'Restore from a backup file'),h('input',{type:'file',id:'restorefile',accept:'application/json,.json',onchange:restoreBackup}),h('p',{class:'note',id:'restoremsg',role:'status'},'Replaces the data on this device with the file. Your PIN, plan and sign-in stay as they are.'),
    h('button',{class:'wide',id:'clearh',type:'button',onclick:async()=>{ if(!await ask('Clear history?','Deletes all history and check-ins for every child on this device.',{confirm:'Clear',pin:true})) return; state.history=[]; state.checkins=[]; save(); render(); }},'Clear history'),
    h('button',{class:'wide',id:'clearparent',type:'button',onclick:async()=>{ if(!await ask('Clear parent corner data?','Deletes saved check-ins, journal entries, tasks, routines, meals, saved resources and any remembered ZIP from this device. Child profiles are not affected.',{confirm:'Clear',pin:true})) return; state.parent=Parent.emptyParent(); save(); say('Parent corner data cleared.'); }},'Clear parent corner data'),
    h('button',{class:'wide danger',id:'wipe',type:'button',onclick:async()=>{ if(!await ask('Delete everything?','Removes all profiles, history, rules and settings from this device and signs you out. Your cloud copy and account are not deleted; use Delete account for that. This cannot be undone.',{confirm:'Delete all',pin:true})) return; try{ await Cloud.signOut(); }catch(e){} try{localStorage.removeItem(KEY);}catch(e){} state=Core.emptyState(); flow=null; onb={step:0,kids:[]}; unlocked=false; tab='home'; homeSheet=null; render(); }},'Delete all data')));
  // about
  w.append(h('div',{class:'card pine'},h('h3',{},'About these activities'),h('p',{class:'note'},'Principles: no physical punishment, isolation, shame, deprivation of food, sleep, comfort, medical or accessibility needs, forced exercise or fear. Needs and safety come before consequences. Feelings are never punished. Apologies are never forced.'),h('p',{class:'note'},'Activity wording is a beta draft and has not yet been reviewed by a child-development professional. Not for unsupervised use. Version 0.4 beta.')));
  return w;
}


// ---------- GIMME A MINUTE, TOO (parent-only support corner; data stays on this device) ----------
let parentOk=false; const tt_={sec:'home',sub:'breathe',cat:null,zip:'',savedCat:'all',wf:'routine',rs:null,rsi:0,fb:null,needsSel:[],fchips:[],people:['Me','Partner or helper'],splitTasks:[],splitOut:null,askOut:null,msg:''};
const PD=()=>state.parent;
const SECS=[['reset','Parent Reset Corner','Breathe, check in, reflect, take a one-minute reset.'],['concierge','Mommy Helper Concierge','Guided help with routines, schedules, meals and sharing the load.'],['finder','Local Resource Finder','Find national and local directories by category. Enter your ZIP yourself.'],['childcare','Childcare & Mother’s Helper Finder','Established childcare directories and a safe-hiring checklist.'],['load','Lighten My Load','Today’s three, checklists and gentle daily routines.'],['saved','Saved Resources','Your own support directory.']];
const pgo=(sec,extra)=>{ stopBreath(); Object.assign(tt_,{sec,msg:''},extra||{}); render(); window.scrollTo(0,0); };
const ext=(r)=>h('a',{class:'btn small',href:r.url,target:'_blank',rel:'noopener noreferrer','aria-label':'Open site: '+(r.name||r.title)+' (external, opens in a new tab)'},'Open site ',h('span',{'aria-hidden':'true'},'↗'));
const extBadge=()=>h('span',{class:'badge ext'},Parent.EXTERNAL_LABEL);
function saveResource(r){ const d=PD(); if(d.saved.some(x=>x.url===r.url)){ tt_.msg='Already in your saved resources.'; return; } if(d.saved.length>=100){ tt_.msg='You can save up to 100 resources.'; return; } d.saved.unshift({id:uid(),title:r.name||r.title,url:r.url,cat:r.cat||(tt_.cat&&r.cats&&r.cats.includes(tt_.cat)?tt_.cat:(r.cats?r.cats[0]:'family')),note:'',source:r.source||'directory',savedAt:new Date().toISOString()}); save(); tt_.msg='Saved to your resources.'; say('Saved.'); }
function viewToo(){
  const w=h('div',{});
  if(!gate().parentModule){ w.append(h('h1',{},'Gimme a Minute, Too'),lockedCard('The parent corner')); return w; }
  if(state.settings.pinHash&&!unlocked){ w.append(h('h1',{},'Gimme a Minute, Too'),h('p',{class:'note'},'This corner is for parents and caregivers.'),unlockCard('Enter your PIN to open the parent corner.')); return w; }
  if(!state.settings.pinHash&&!parentOk){ w.append(h('h1',{},'Gimme a Minute, Too'),h('div',{class:'card sun'},h('h3',{},'Just for grown-ups'),h('p',{},'This corner is a support space for parents and caregivers. Please hand the device back to an adult.'),h('button',{class:'primary wide',id:'parentok',type:'button',onclick:()=>{ parentOk=true; render(); }},'I’m a parent or caregiver'),h('p',{class:'note'},'Tip: set a PIN in Grown-ups to keep this corner adult-only on a shared device. The PIN is a local convenience, not real security.'))); return w; }
  const back=()=>h('button',{class:'small ghost',type:'button',id:'toohome',onclick:()=>pgo('home')},'← Gimme a Minute, Too');
  const c=({home:tooHome,reset:tooReset,concierge:tooConcierge,finder:tooFinder,childcare:tooChildcare,load:tooLoad,saved:tooSaved})[tt_.sec]();
  if(tt_.sec!=='home') w.append(back()); else w.append(h('button',{class:'small ghost',type:'button',id:'toback',onclick:()=>go('grown')},'← Grown-ups’ Room'));
  w.append(c); return w;
}
function tooHome(){
  const w=h('div',{});
  w.append(h('h1',{},'Gimme a Minute, Too'),h('p',{},'A little support for the grown-ups. Parent-only, private, and on this device.'),
    h('div',{class:'secgrid'},SECS.map(([id,t,d])=>h('button',{class:'seccard',type:'button',id:'sec-'+id,onclick:()=>pgo(id)},h('strong',{},t),h('span',{},d)))),
    h('div',{class:'card coral'},h('h3',{},'If things feel too big'),h('p',{},Parent.SAFETY_NOTE)),
    h('div',{class:'card'},h('h3',{},'Privacy in this corner'),h('ul',{},h('li',{},'Saved on this device only. Never uploaded by cloud sync.'),h('li',{},'No location access. ZIP codes are typed by you and never leave the device.'),h('li',{},'No AI, ads, tracking or accounts needed.'),h('li',{},'Links open external websites we do not run or verify.'))));
  return w;
}
// ----- Parent Reset Corner -----
function tooReset(){
  const d=PD(), w=h('div',{}); const subs=[['breathe','Breathe'],['checkin','Check in'],['reflect','Reflect'],['quick','1-minute resets']];
  w.append(h('h1',{},'Parent Reset Corner'),h('p',{class:'note'},'Optional. A few minutes for you. This is general wellbeing support, not therapy.'),h('div',{class:'chips',role:'group','aria-label':'Reset tools'},subs.map(([k,l])=>h('button',{class:'chip',type:'button','aria-pressed':tt_.sub===k,onclick:()=>{ stopBreath(); tt_.sub=k; tt_.rs=null; tt_.msg=''; render(); }},l))));
  if(tt_.sub==='breathe'){
    const sel=Parent.BREATHS.find(b=>b.id===tt_.bid)||Parent.BREATHS[0], cyc=sel.inhale+sel.exhale+(sel.hold||0)*2;
    const lab=h('span',{id:'blabel'},'Ready'); const b=h('div',{class:'breath'+(calm.breathing?' run':''),id:'breath',style:'--cycle:'+cyc+'s;--peak:'+Math.round(sel.inhale/cyc*100)+'%'},lab);
    w.append(h('div',{class:'card sky'},h('div',{class:'chips'},Parent.BREATHS.map(x=>h('button',{class:'chip',type:'button','aria-pressed':sel.id===x.id,onclick:()=>{ stopBreath(); tt_.bid=x.id; render(); }},x.title))),h('p',{},sel.text),b,
      h('button',{class:'primary wide',id:'pbreathGo',type:'button',onclick:()=>{ if(calm.breathing){ stopBreath(); render(); return; } calm.breathing=true; render(); startBreathLabels(sel); }},calm.breathing?'Stop':'Start breathing')));
    if(calm.breathing) setTimeout(()=>startBreathLabels(sel),0);
  }
  if(tt_.sub==='checkin'){
    const fl=h('div',{class:'chips',role:'group','aria-label':'How am I feeling?'},Parent.ADULT_FEELINGS.map(f=>h('button',{class:'chip f',type:'button','aria-pressed':tt_.fb===f,onclick:()=>{ tt_.fb=f; render(); }},f)));
    const nd=h('div',{class:'chips',role:'group','aria-label':'What do I need?'},Parent.NEEDS_CHIPS.map(f=>h('button',{class:'chip',type:'button','aria-pressed':tt_.fchips.includes(f),onclick:()=>{ tt_.fchips=tt_.fchips.includes(f)?tt_.fchips.filter(z=>z!==f):[...tt_.fchips,f]; render(); }},f)));
    w.append(h('div',{class:'card'},h('h3',{},'How am I feeling?'),fl,h('h3',{style:'margin-top:12px'},'What do I need?'),nd,
      h('button',{class:'primary wide',id:'savecheckin',type:'button',disabled:!tt_.fb,onclick:()=>{ d.checkins.unshift({at:new Date().toISOString(),feeling:tt_.fb,needs:tt_.fchips}); d.checkins=d.checkins.slice(0,200); save(); tt_.msg='Noted. Whatever you feel is allowed. Pick one need above and take one small step toward it.'; tt_.fb=null; tt_.fchips=[]; render(); say('Check-in saved.'); }},'Save check-in'),h('p',{class:'note',id:'checkinmsg',role:'status'},tt_.msg)),
      d.checkins.length?h('div',{class:'card'},h('h3',{},'Recent check-ins'),d.checkins.slice(0,5).map(x=>h('div',{class:'entry'},h('strong',{},x.feeling),' · '+new Date(x.at).toLocaleDateString()+(x.needs.length?' · needs: '+x.needs.join(', '):''))),h('button',{class:'wide small',id:'clearcheckins',type:'button',onclick:async()=>{ if(!await ask('Clear check-ins?','Deletes your saved check-ins from this device.',{confirm:'Clear'})) return; d.checkins=[]; save(); render(); }},'Clear check-ins')):null);
  }
  if(tt_.sub==='reflect'){
    const q=Parent.REFLECT_PROMPTS[(tt_.qi??new Date().getDate())%Parent.REFLECT_PROMPTS.length]; const ta=h('textarea',{id:'reflection',rows:4,maxlength:600,'aria-label':'Reflection (not saved unless you choose)'}); const sv=h('input',{type:'checkbox',id:'savereflect'});
    w.append(h('div',{class:'card'},h('h3',{id:'rq'},q),ta,h('label',{class:'check',for:'savereflect'},sv,h('span',{},'Save this to my private journal on this device. Off by default.')),h('div',{class:'row'},h('button',{class:'grow',type:'button',onclick:()=>{ tt_.qi=((tt_.qi??new Date().getDate())+1); render(); }},'Another question'),
      h('button',{class:'primary grow',id:'donereflect',type:'button',onclick:()=>{ if(sv.checked&&ta.value.trim()){ d.reflections.unshift({at:new Date().toISOString(),q,text:ta.value.trim()}); d.reflections=d.reflections.slice(0,100); save(); tt_.msg='Saved privately on this device.'; } else tt_.msg='Thank you for taking the time. Nothing was saved.'; render(); }},'Done')),h('p',{class:'note',role:'status',id:'reflectmsg'},tt_.msg)),
      d.reflections.length?h('div',{class:'card'},h('h3',{},'My private journal'),d.reflections.slice(0,10).map((x,i)=>h('div',{class:'entry'},h('strong',{},x.q),h('p',{},x.text),h('button',{class:'small',type:'button','aria-label':'Delete entry from '+new Date(x.at).toLocaleDateString(),onclick:()=>{ d.reflections.splice(i,1); save(); render(); }},'Delete')))):null);
  }
  if(tt_.sub==='quick'){
    const act=Parent.RESET_ACTIVITIES.find(a=>a.id===tt_.rs);
    w.append(h('div',{class:'card'},h('div',{class:'chips'},Parent.RESET_ACTIVITIES.map(a=>h('button',{class:'chip',type:'button','aria-pressed':tt_.rs===a.id,onclick:()=>{ tt_.rs=a.id; tt_.rsi=0; render(); }},a.title)))));
    if(act){ const i=tt_.rsi; w.append(h('div',{class:'card'},h('h3',{},act.title),h('p',{class:'note'},'Step '+(i+1)+' of '+act.steps.length),h('div',{class:'mission pop',id:'rstep'},act.steps[i]),h('div',{class:'row'},h('button',{class:'grow',type:'button',disabled:i===0,onclick:()=>{ tt_.rsi--; render(); }},'Back'),h('button',{class:'primary grow',type:'button',disabled:i===act.steps.length-1,onclick:()=>{ tt_.rsi++; render(); }},'Next')))); }
  }
  w.append(h('div',{class:'card coral'},h('p',{class:'note'},Parent.SAFETY_NOTE)));
  return w;
}
// ----- Mommy Helper Concierge (guided workflows; no AI, no network) -----
function tooConcierge(){
  const d=PD(), w=h('div',{}); const wfs=[['routine','Routine builder'],['schedule','Week schedule'],['meals','Meal planner'],['split','Share the load'],['ask','Ask for help']];
  w.append(h('h1',{},'Mommy Helper Concierge'),h('p',{},'For moms, dads, grandparents and every caregiver.'),
    h('p',{class:'note'},'Guided tools you fill in step by step. Nothing is sent anywhere. An optional AI assistant may be added later; it is not available now and would be off by default.'),
    h('div',{class:'chips',role:'group','aria-label':'Workflows'},wfs.map(([k,l])=>h('button',{class:'chip',type:'button','aria-pressed':tt_.wf===k,onclick:()=>{ tt_.wf=k; tt_.msg=''; render(); }},l))));
  if(tt_.wf==='routine'){
    const sel=h('select',{id:'rtpl','aria-label':'Routine template'},Object.entries(Parent.ROUTINE_TEMPLATES).map(([k,v])=>h('option',{value:k},v.name)));
    w.append(h('div',{class:'card'},h('h3',{},'Start from a template'),sel,h('button',{class:'primary wide',id:'addroutine',type:'button',onclick:()=>{ const t=Parent.ROUTINE_TEMPLATES[sel.value]; d.routines.push({id:uid(),name:t.name,items:t.items.map(x=>({t:x,done:false}))}); save(); tt_.msg='Added “'+t.name+'”. Edit it in Lighten My Load.'; render(); }},'Add this routine'),h('p',{class:'note',role:'status',id:'conmsg'},tt_.msg),h('button',{class:'wide',type:'button',onclick:()=>pgo('load')},'Open my routines')));
  }
  if(tt_.wf==='schedule'){
    const t=h('input',{type:'text',id:'evtitle',maxlength:60,'aria-label':'Event'}), dy=h('select',{id:'evday','aria-label':'Day'},Parent.DAYS.map((x,i)=>h('option',{value:i},x))), tm=h('input',{type:'time',id:'evtime','aria-label':'Time'});
    const evs=d.events.slice().sort((a,b)=>a.day-b.day||(a.time||'').localeCompare(b.time||''));
    w.append(h('div',{class:'card'},h('h3',{},'This week'),Parent.DAYS.map((nm,i)=>{ const e=evs.filter(x=>x.day===i); return e.length?h('div',{class:'entry'},h('strong',{},nm),e.map(x=>h('div',{class:'row'},h('span',{class:'grow'},(x.time?x.time+' · ':'')+x.title),h('button',{class:'small rm',type:'button','aria-label':'Remove '+x.title,onclick:()=>{ d.events=d.events.filter(z=>z!==x); save(); render(); }},'Remove')))):null; }),d.events.length?null:h('p',{class:'note'},'Nothing scheduled yet.'),
      h('label',{for:'evtitle'},'Add something'),t,h('div',{class:'row'},h('div',{class:'grow'},dy),h('div',{class:'grow'},tm)),h('button',{class:'primary wide',id:'addevent',type:'button',onclick:()=>{ const v=t.value.trim(); if(!v) return; d.events.push({id:uid(),title:v,day:+dy.value,time:tm.value||''}); save(); render(); }},'Add to schedule')));
  }
  if(tt_.wf==='meals'){
    const dl=h('datalist',{id:'ideas'},Parent.MEAL_IDEAS.map(x=>h('option',{value:x}))); const si=h('input',{type:'text',id:'shopitem',maxlength:50,'aria-label':'Shopping list item'});
    w.append(h('div',{class:'card'},h('h3',{},'Dinner plan'),h('p',{class:'note'},'Type your own or pick a simple idea. No nutrition claims; adjust for your family’s needs and allergies.'),dl,Parent.DAYS.map((nm,i)=>h('div',{},h('label',{for:'meal'+i},nm),h('input',{type:'text',id:'meal'+i,list:'ideas',maxlength:60,value:d.meals[nm]||'',onchange:e=>{ d.meals[nm]=e.target.value.trim(); save(); }})))),
      h('div',{class:'card'},h('h3',{},'Shopping list'),d.shopping.map((x,i)=>h('label',{class:'check'},h('input',{type:'checkbox',checked:x.done,onchange:e=>{ x.done=e.target.checked; save(); }}),h('span',{},x.t,' ',h('button',{class:'small rm',type:'button','aria-label':'Remove '+x.t,onclick:e=>{ e.preventDefault(); d.shopping.splice(i,1); save(); render(); }},'Remove')))),
        h('div',{class:'row'},h('div',{class:'grow'},si),h('button',{type:'button',id:'addshop',onclick:()=>{ const v=si.value.trim(); if(!v) return; d.shopping.push({t:v,done:false}); save(); render(); }},'Add')),d.shopping.some(x=>x.done)?h('button',{class:'wide small',type:'button',onclick:()=>{ d.shopping=d.shopping.filter(x=>!x.done); save(); render(); }},'Clear checked items'):null));
  }
  if(tt_.wf==='split'){
    const pn=h('input',{type:'text',id:'person',maxlength:25,'aria-label':'Add a person'}), tt=h('input',{type:'text',id:'sptitle',maxlength:40,'aria-label':'Task'}), ef=h('select',{id:'speffort','aria-label':'Effort'},[['1','Quick'],['2','Medium'],['3','Big']].map(([v,l])=>h('option',{value:v},l)));
    w.append(h('div',{class:'card'},h('h3',{},'1. Who is sharing?'),h('div',{class:'chips'},tt_.people.map((x,i)=>h('span',{class:'chip',style:'display:inline-flex;gap:6px;align-items:center;border:2.5px solid var(--ink)'},x,tt_.people.length>1?h('button',{class:'small rm',type:'button','aria-label':'Remove '+x,onclick:()=>{ tt_.people.splice(i,1); tt_.splitOut=null; render(); }},'Remove'):null))),h('div',{class:'row'},h('div',{class:'grow'},pn),h('button',{type:'button',id:'addperson',onclick:()=>{ const v=pn.value.trim(); if(v&&!tt_.people.includes(v)&&tt_.people.length<8){ tt_.people.push(v); tt_.splitOut=null; render(); } }},'Add'))),
      h('div',{class:'card'},h('h3',{},'2. What needs doing?'),tt_.splitTasks.map((x,i)=>h('div',{class:'row entry'},h('span',{class:'grow'},x.title+' · '+['','quick','medium','big'][x.effort]),h('button',{class:'small rm',type:'button','aria-label':'Remove '+x.title,onclick:()=>{ tt_.splitTasks.splice(i,1); tt_.splitOut=null; render(); }},'Remove'))),h('div',{class:'row'},h('div',{class:'grow'},tt),ef,h('button',{type:'button',id:'addsp',onclick:()=>{ const v=tt.value.trim(); if(v&&tt_.splitTasks.length<30){ tt_.splitTasks.push({title:v,effort:+ef.value}); tt_.splitOut=null; render(); } }},'Add'))),
      h('div',{class:'card'},h('h3',{},'3. A fair starting point'),h('button',{class:'primary wide',id:'dosplit',type:'button',disabled:!tt_.splitTasks.length,onclick:()=>{ tt_.splitOut=Parent.runConcierge('split',{tasks:tt_.splitTasks,people:tt_.people}); render(); }},'Suggest a split'),
        tt_.splitOut?h('div',{id:'splitout'},Object.entries(tt_.splitOut).map(([p,ts])=>h('div',{class:'entry'},h('strong',{},p),ts.length?h('ul',{},ts.map(x=>h('li',{},x))):h('p',{class:'note'},'Nothing assigned.'))),h('p',{class:'note'},'Balanced by effort. Adjust to fit your family; it is a suggestion, not a rule.'),h('button',{class:'wide',id:'splitsave',type:'button',onclick:()=>{ Object.entries(tt_.splitOut).forEach(([p,ts])=>ts.forEach(x=>d.tasks.push({id:uid(),title:x,when:'week',effort:1,done:false,owner:p}))); save(); tt_.msg='Added to Lighten My Load.'; tt_.splitOut=null; tt_.splitTasks=[]; render(); }},'Save as tasks')):null,h('p',{class:'note',role:'status'},tt_.msg)));
  }
  if(tt_.wf==='ask'){
    const ids=Object.keys(Parent.NEEDS);
    const out=tt_.askOut;
    w.append(h('div',{class:'card'},h('h3',{},'What would help most right now?'),h('p',{class:'note'},'Pick up to three. Asking for help is a skill, not a failure.'),ids.map(i=>h('label',{class:'check'},h('input',{type:'checkbox',checked:tt_.needsSel.includes(i),onchange:e=>{ tt_.needsSel=e.target.checked?[...tt_.needsSel,i].slice(0,3):tt_.needsSel.filter(z=>z!==i); tt_.askOut=null; render(); }}),h('span',{},Parent.NEEDS[i].label))),
      h('button',{class:'primary wide',id:'doask',type:'button',disabled:!tt_.needsSel.length,onclick:()=>{ tt_.askOut=Parent.runConcierge('ask',{needs:tt_.needsSel}); render(); }},'Make my ask list')));
    if(out) w.append(h('div',{class:'card sky',id:'askout'},out.map(x=>h('div',{class:'entry'},h('strong',{},x.label),h('p',{},'“'+x.message+'”'),h('div',{class:'row'},h('button',{class:'small',type:'button',onclick:async()=>{ try{ await navigator.clipboard.writeText(x.message); say('Copied.'); }catch(e){ say('Copy not available. Select the text instead.'); } }},'Copy message'),x.cat?h('button',{class:'small',type:'button',onclick:()=>pgo('finder',{cat:x.cat})},'Find resources'):null)))));
  }
  return w;
}
// ----- Local Resource Finder -----
function tooFinder(){
  const d=PD(), w=h('div',{}); const zip=tt_.zip||d.zip; const zi=h('input',{type:'text',id:'zip',inputmode:'numeric',autocomplete:'off',maxlength:5,pattern:'[0-9]{5}',value:zip||''}), rm=h('input',{type:'checkbox',id:'rememberzip',checked:d.rememberZip}), zmsg=h('p',{class:'note',id:'zipmsg',role:'status'},tt_.msg);
  w.append(h('h1',{},'Local Resource Finder'),h('p',{class:'note'},'We do not look up your location and do not list local providers. This page points to national and official directories where you can search near you.'),
    h('div',{class:'card'},h('label',{for:'zip'},'Your ZIP code (optional, US, typed by you)'),zi,h('label',{class:'check',for:'rememberzip'},rm,h('span',{},'Remember my ZIP on this device. Off by default.')),
      h('div',{class:'row'},h('button',{class:'primary grow',id:'setzip',type:'button',onclick:()=>{ if(zi.value.trim()&&!Parent.validZip(zi.value)){ tt_.msg='Enter a 5-digit US ZIP code.'; render(); return; } tt_.zip=zi.value.trim(); d.rememberZip=rm.checked; d.zip=rm.checked?tt_.zip:''; save(); tt_.msg=tt_.zip?'ZIP set for this visit. It is never sent anywhere; you will type it on the directory’s own site.':'ZIP cleared.'; render(); }},'Use this ZIP'),h('button',{class:'grow',id:'clearzip',type:'button',onclick:()=>{ tt_.zip=''; d.zip=''; d.rememberZip=false; save(); tt_.msg='ZIP cleared.'; render(); }},'Clear')),zmsg));
  w.append(h('div',{class:'card'},h('h3',{},'What are you looking for?'),h('div',{class:'chips',role:'group','aria-label':'Categories'},Parent.CATS.map(c=>h('button',{class:'chip',type:'button','aria-pressed':tt_.cat===c.id,onclick:()=>{ tt_.cat=c.id; tt_.msg=''; render(); }},c.label)))));
  if(tt_.cat){ const list=Parent.forCategory(tt_.cat); w.append(h('h2',{id:'results'},Parent.CATS.find(c=>c.id===tt_.cat).label+' directories'),extBadge(),
    ...list.map(r=>h('div',{class:'card ext-card'},h('h3',{},r.name),extBadge(),h('p',{},r.desc),h('p',{class:'note'},r.how+(tt_.zip?' Your ZIP: '+tt_.zip+'.':'')),h('div',{class:'row'},ext(r),h('button',{class:'small',type:'button','aria-label':'Save '+r.name,onclick:()=>{ saveResource({...r,cat:tt_.cat}); render(); }},'Save')))),h('p',{class:'note',role:'status'},tt_.msg),
    h('button',{class:'wide',type:'button',onclick:()=>pgo('saved',{adding:true})},'Add a local resource I found myself')); }
  return w;
}
// ----- Childcare & Mother's Helper Finder -----
function tooChildcare(){
  const d=PD(), w=h('div',{});
  w.append(h('h1',{},'Childcare & Mother’s Helper Finder'),h('div',{class:'card coral',id:'ccnotice'},h('h3',{},'Please read'),h('p',{},'Gimme a Minute does not operate a childcare marketplace. We do not list, recommend or vouch for individual caregivers, we do not run or verify background checks or credentials, and we do not arrange or take bookings. The sites below are independent third parties.')),
    h('h2',{},'Directories and platforms'),...Parent.CHILDCARE_PROVIDERS.map(r=>h('div',{class:'card ext-card'},h('h3',{},r.name),extBadge(),h('p',{},r.desc),h('p',{class:'note'},r.how),h('div',{class:'row'},ext(r),h('button',{class:'small',type:'button','aria-label':'Save '+r.name,onclick:()=>{ saveResource({...r,cat:'childcare'}); render(); }},'Save')))),
    h('p',{class:'note',role:'status'},tt_.msg),
    h('div',{class:'card sun'},h('h3',{},'What is a mother’s helper?'),h('p',{},'Usually a younger helper who plays with children or lends a hand while a parent or adult stays at home. It is not a substitute for a qualified sitter. Match tasks to the helper’s age and experience, and stay nearby.')),
    h('div',{class:'card'},h('h3',{},'Before you hire anyone'),Parent.HIRING_CHECKLIST.map((t,i)=>h('label',{class:'check'},h('input',{type:'checkbox',checked:!!d.hire[i],onchange:e=>{ d.hire[i]=e.target.checked; save(); }}),h('span',{},t)))),
    h('div',{class:'card locked'},h('span',{class:'badge'},'Not available'),h('h3',{style:'margin-top:8px'},'Independent caregiver marketplace'),h('p',{class:'note'},'Not built. If it ever exists it will require identity verification, authorized screening, safeguarding, insurance and legal review first. No caregiver listings exist in this app.')));
  return w;
}
// ----- Lighten My Load -----
function tooLoad(){
  const d=PD(), w=h('div',{}); const WH=[['today','Today'],['week','This week'],['later','Someday']];
  const tt=h('input',{type:'text',id:'taskt',maxlength:60,'aria-label':'New task'}), wh=h('select',{id:'taskw','aria-label':'When'},WH.map(([v,l])=>h('option',{value:v},l)));
  const today3=d.tasks.filter(t=>t.when==='today'&&!t.done).length;
  w.append(h('h1',{},'Lighten My Load'),h('p',{class:'note'},'Small, doable steps. Three things for today is plenty.'),
    h('div',{class:'card'},h('div',{class:'row'},h('div',{class:'grow'},tt),wh,h('button',{class:'primary',id:'addtask',type:'button',onclick:()=>{ const v=tt.value.trim(); if(!v||d.tasks.length>=200) return; d.tasks.push({id:uid(),title:v,when:wh.value,effort:1,done:false,owner:''}); save(); render(); }},'Add')),
      today3>3?h('p',{class:'note',role:'status',id:'overload'},'That is '+today3+' for today. Could one or two move to this week?'):null));
  WH.forEach(([k,l])=>{ const ts=d.tasks.filter(t=>t.when===k); w.append(h('div',{class:'card',id:'tasks-'+k},h('h3',{},l+' ('+ts.filter(t=>!t.done).length+' left)'),ts.length?ts.map(t=>h('div',{class:'entry'},h('label',{class:'check',style:'margin:0'},h('input',{type:'checkbox',checked:t.done,onchange:e=>{ t.done=e.target.checked; save(); render(); }}),h('span',{style:t.done?'text-decoration:line-through':''},t.title+(t.owner?' · '+t.owner:''))),h('div',{class:'row'},h('select',{'aria-label':'Move '+t.title,onchange:e=>{ t.when=e.target.value; save(); render(); }},WH.map(([v,lab])=>h('option',{value:v,selected:v===t.when},lab))),h('button',{class:'small',type:'button','aria-label':'Delete '+t.title,onclick:()=>{ d.tasks=d.tasks.filter(z=>z!==t); save(); render(); }},'Delete')))):h('p',{class:'note'},'Nothing here.'))); });
  if(d.tasks.some(t=>t.done)) w.append(h('button',{class:'wide',id:'cleardone',type:'button',onclick:()=>{ d.tasks=d.tasks.filter(t=>!t.done); save(); render(); }},'Clear completed'));
  const sel=h('select',{id:'ltpl','aria-label':'Add a checklist'},Object.entries(Parent.ROUTINE_TEMPLATES).map(([k,v])=>h('option',{value:k},v.name)));
  w.append(h('h2',{style:'margin-top:20px'},'Daily routines & checklists'),...d.routines.map((r,ri)=>h('div',{class:'card sky'},h('h3',{},r.name),r.items.map(x=>h('label',{class:'check'},h('input',{type:'checkbox',checked:x.done,onchange:e=>{ x.done=e.target.checked; save(); }}),h('span',{},x.t))),h('div',{class:'row'},h('button',{class:'small',type:'button',onclick:()=>{ r.items.forEach(x=>x.done=false); save(); render(); }},'Uncheck all'),h('button',{class:'small',type:'button','aria-label':'Delete routine '+r.name,onclick:()=>{ d.routines.splice(ri,1); save(); render(); }},'Delete')))),
    d.routines.length?null:h('p',{class:'note'},'No routines yet.'),h('div',{class:'card'},h('label',{for:'ltpl'},'Add a checklist'),sel,h('button',{class:'wide',id:'addchecklist',type:'button',onclick:()=>{ const t=Parent.ROUTINE_TEMPLATES[sel.value]; d.routines.push({id:uid(),name:t.name,items:t.items.map(x=>({t:x,done:false}))}); save(); render(); }},'Add checklist')));
  return w;
}
// ----- Saved Resources -----
function tooSaved(){
  const d=PD(), w=h('div',{}); const cats=[['all','All'],...Parent.CATS.map(c=>[c.id,c.label])]; const list=d.saved.filter(r=>tt_.savedCat==='all'||r.cat===tt_.savedCat);
  const nm=h('input',{type:'text',id:'rtitle',maxlength:80,'aria-label':'Resource name'}), ur=h('input',{type:'text',id:'rurl',inputmode:'url',placeholder:'https://',autocomplete:'off','aria-label':'Web address'}), ct=h('select',{id:'rcat','aria-label':'Category'},Parent.CATS.map(c=>h('option',{value:c.id},c.label))), nt=h('textarea',{id:'rnote',rows:2,maxlength:300,'aria-label':'Note (optional)'}), em=h('p',{class:'note',id:'rmsg',role:'alert'});
  w.append(h('h1',{},'Saved Resources'),h('p',{class:'note'},'Your own support directory. Stored on this device only. '+d.saved.length+' of 100.'),h('div',{class:'chips',role:'group','aria-label':'Filter'},cats.map(([k,l])=>h('button',{class:'chip',type:'button','aria-pressed':tt_.savedCat===k,onclick:()=>{ tt_.savedCat=k; render(); }},l))));
  if(!list.length) w.append(h('div',{class:'card'},h('p',{id:'savedempty'},'Nothing saved yet. Save directories from the finders, or add your own below.')));
  list.forEach(r=>{ const ta=h('textarea',{rows:2,maxlength:300,'aria-label':'Note for '+r.title},r.note||''); w.append(h('div',{class:'card ext-card'},h('h3',{},r.title),r.source==='custom'?h('span',{class:'badge'},'Added by you · not verified'):extBadge(),h('p',{class:'note'},Parent.host(r.url)+' · '+(Parent.CATS.find(c=>c.id===r.cat)||{}).label),ta,h('div',{class:'row'},ext(r),h('button',{class:'small',type:'button',onclick:()=>{ r.note=ta.value.trim(); save(); say('Note saved.'); }},'Save note'),h('button',{class:'small danger',type:'button','aria-label':'Remove '+r.title,onclick:()=>{ d.saved=d.saved.filter(z=>z!==r); save(); render(); }},'Remove')))); });
  w.append(h('div',{class:'card'},h('h3',{},'Add your own'),h('p',{class:'note'},'For a local place or website you found or already trust. We do not check it.'),h('label',{for:'rtitle'},'Name'),nm,h('label',{for:'rurl'},'Web address (https)'),ur,h('label',{for:'rcat'},'Category'),ct,h('label',{for:'rnote'},'Note (optional)'),nt,
    h('button',{class:'primary wide',id:'addresource',type:'button',onclick:()=>{ const v=Parent.validateSaved({title:nm.value,url:ur.value,cat:ct.value,note:nt.value}); if(!v.ok){ em.textContent=v.error; return; } if(d.saved.length>=100){ em.textContent='You can save up to 100 resources.'; return; } d.saved.unshift({id:uid(),title:nm.value.trim(),url:v.url,cat:ct.value,note:nt.value.trim(),source:'custom',savedAt:new Date().toISOString()}); save(); tt_.savedCat='all'; render(); say('Resource added.'); }},'Add resource'),em));
  return w;
}

// ---------- cloud (optional; parent accounts only) ----------
let cloudOn=false, syncTimer=null, cmsg='', cbusy=false;
const subLabel=()=>Core.isPremium(state)&&state.sub&&state.sub.status?('Premium · '+state.sub.status+(state.sub.cancel_at_period_end?' (ends '+new Date(state.sub.current_period_end).toLocaleDateString()+')':'')):(state.settings.tier==='premium'?'Premium preview on this device':'Free');
async function cloudInit(){
  const g0=JSON.stringify(gate()); cloudOn=await Cloud.init(); if(JSON.stringify(gate())!==g0&&!flowBusy()) render();
  if(cloudOn&&Cloud.user()){ await refreshSub(); if(state.sync.enabled) syncNow(); }
  if(/[?&]billing=success/.test(location.search)){ history.replaceState(null,'',location.pathname); await refreshSub(); cmsg='Thanks! Your test-mode subscription is being activated.'; }
  if(tab==='grown'&&!flowBusy()) render();
}
const flowBusy=()=>!!document.querySelector('dialog[open]');
async function refreshSub(){ try{ state.sub=await Cloud.subscription(); persist(); }catch(e){} }
function scheduleSync(){ if(!(cloudOn&&Cloud.user()&&state.sync.enabled)) return; clearTimeout(syncTimer); syncTimer=setTimeout(()=>syncNow(),2000); }
async function pushNow(){ const r=await Cloud.push(Core.cloudPayload(state)); state.sync.lastRemoteAt=r&&r.updated_at||null; state.sync.lastSyncAt=Date.now(); persist(); cmsg='Synced '+new Date().toLocaleTimeString()+'.'; }
async function syncNow(){
  if(cbusy||!Cloud.user()) return; if(!navigator.onLine){ cmsg='Offline. Changes will sync when you are back online.'; return; }
  cbusy=true;
  try{
    const remote=await Cloud.pull();
    if(!remote){ if(state.profiles.length) await pushNow(); }
    else if(state.sync.lastRemoteAt===remote.updated_at){ if(state.profiles.length) await pushNow(); }
    else if(!state.profiles.length){ state=Core.mergeCloud(state,remote.data); state.onboarded=state.profiles.length>0; state.sync.lastRemoteAt=remote.updated_at; state.sync.lastSyncAt=Date.now(); persist(); cmsg='Loaded your family from the cloud.'; flow=null; render(); }
    else if(await ask('Cloud copy found','A different saved copy of this family exists in your account. Use the cloud copy and replace what is on this device?',{confirm:'Use cloud copy',cancel:'Not now'})){ state=Core.mergeCloud(state,remote.data); state.sync.lastRemoteAt=remote.updated_at; state.sync.lastSyncAt=Date.now(); persist(); flow=null; cmsg='Loaded the cloud copy.'; render(); }
    else if(await ask('Replace the cloud copy?','Keep this device’s data and overwrite the copy in your account.',{confirm:'Overwrite cloud',cancel:'Do nothing'})){ await pushNow(); }
    else cmsg='Sync paused: choose which copy to keep.';
  }catch(e){ cmsg='Sync failed: '+e.message; }
  cbusy=false; if(tab==='grown'&&!document.querySelector('dialog[open]')) render();
}
function accountCard(){
  const c=h('div',{class:'card',id:'account'},h('h3',{},'Parent account & cloud sync'));
  const msg=h('p',{class:'note',id:'cloudmsg',role:'status'},cmsg); const set=m=>{ cmsg=m; msg.textContent=m; };
  if(!cloudOn){ c.append(h('p',{class:'note'},'Cloud accounts are not set up in this build. Everything works offline on this device, and nothing is sent anywhere.'),msg); return c; }
  const u=Cloud.user();
  if(!u){
    const em=h('input',{type:'email',id:'acct-email',autocomplete:'email',inputmode:'email'}), pw=h('input',{type:'password',id:'acct-pw',autocomplete:'current-password',minlength:8}), ok=h('input',{type:'checkbox',id:'acct-ok'});
    const run=fn=>async()=>{ if(!em.value.includes('@')||pw.value.length<8){ set('Enter an email and a password of at least 8 characters.'); return; } try{ set('Working…'); await fn(); }catch(e){ set(e.message||'Something went wrong.'); } };
    c.append(h('p',{class:'note'},'Optional. For parents and guardians only; children never create accounts. Without an account, data stays on this device.'),
      h('label',{for:'acct-email'},'Parent email'),em,h('label',{for:'acct-pw'},'Password (8+ characters)'),pw,
      h('div',{class:'row',style:'margin-top:10px'},h('button',{class:'primary grow',id:'signin',type:'button',onclick:run(async()=>{ await Cloud.signIn(em.value.trim(),pw.value); await refreshSub(); cmsg='Signed in.'; render(); })},'Sign in')),
      h('label',{class:'check',for:'acct-ok'},ok,h('span',{},'I am a parent or guardian (18+). I have read the ',h('a',{href:'privacy.html',target:'_blank',rel:'noopener'},'privacy notice'),'.')),
      h('button',{class:'wide',id:'signup',type:'button',onclick:run(async()=>{ if(!ok.checked){ set('Please confirm you are a parent or guardian.'); return; } const r=await Cloud.signUp(em.value.trim(),pw.value); if(r.signedIn){ cmsg='Account created.'; render(); } else set('Check your email to confirm your account, then sign in.'); })},'Create parent account'),
      h('button',{class:'ghost wide',id:'recover',type:'button',onclick:async()=>{ if(!em.value.includes('@')){ set('Enter your email first.'); return; } try{ await Cloud.recover(em.value.trim()); }catch(e){} set('If that email has an account, a reset link is on its way.'); }},'Forgot password'),msg);
    return c;
  }
  c.append(h('p',{},'Signed in as ',h('strong',{},u.email)),msg);
  if(!state.sync.enabled){
    const ok=h('input',{type:'checkbox',id:'sync-ok'});
    c.append(h('p',{class:'note'},'Cloud sync is off. If you turn it on, nicknames, age bands, completed activities, rules and check-ins are copied to your account so you can use another device. Journal and meeting notes never leave this device.'),
      h('label',{class:'check',for:'sync-ok'},ok,h('span',{},'I am the parent or guardian and I consent to storing this family data in my account.')),
      h('button',{class:'primary wide',id:'syncon',type:'button',onclick:()=>{ if(!ok.checked){ set('Please tick the consent box first.'); return; } state.sync.enabled=true; persist(); render(); syncNow(); }},'Turn on cloud sync'));
  } else {
    c.append(h('p',{class:'note'},'Sync is on. '+(state.sync.lastSyncAt?'Last synced '+new Date(state.sync.lastSyncAt).toLocaleString()+'.':'Not synced yet.')),
      h('div',{class:'row'},h('button',{class:'grow',id:'syncnow',type:'button',onclick:async()=>{ set('Syncing…'); await syncNow(); render(); }},'Sync now'),
      h('button',{class:'grow',id:'syncoff',type:'button',onclick:async()=>{ if(!await ask('Turn off sync?','Your cloud copy stays in your account until you delete it. This device keeps its own data.',{confirm:'Turn off'})) return; state.sync.enabled=false; persist(); render(); }},'Turn off sync')),
      h('button',{class:'wide',id:'delcloud',type:'button',onclick:async()=>{ if(!await ask('Delete cloud copy?','Removes the synced family data from your account. Data on this device is kept.',{confirm:'Delete cloud copy',pin:true})) return; try{ await Cloud.deleteSnapshot(); state.sync={enabled:false,lastRemoteAt:null,lastSyncAt:null}; persist(); cmsg='Cloud copy deleted.'; }catch(e){ cmsg='Could not delete: '+e.message; } render(); }},'Delete cloud copy'));
  }
  // subscription
  c.append(h('hr'),h('h3',{},'Subscription: '+subLabel()));
  if(!Cloud.billing()) c.append(h('p',{class:'note'},'Subscriptions are not enabled in this build.'));
  else c.append(h('p',{class:'note'},'Stripe TEST mode only. No real payments are taken; use Stripe’s test card 4242 4242 4242 4242.'),h('div',{class:'row'},
    h('button',{class:'grow sun',id:'upgrade',type:'button',onclick:async()=>go2(()=>Cloud.checkout('monthly'))},'Upgrade (test mode)'),(((Cloud.pricing()||{}).annual)?h('button',{class:'grow sun',id:'upgrade-annual',type:'button',onclick:async()=>go2(()=>Cloud.checkout('annual'))},'Annual plan (test mode)'):null),h('button',{class:'grow',id:'manage',type:'button',onclick:async()=>go2(Cloud.portal)},'Manage or cancel')));
  c.append(h('hr'),h('div',{class:'row'},h('button',{class:'grow',id:'signout',type:'button',onclick:async()=>{ await Cloud.signOut(); state.sub=null; persist(); cmsg='Signed out.'; render(); }},'Sign out'),
    h('button',{class:'grow danger',id:'delacct',type:'button',onclick:async()=>{ if(!await ask('Delete your account?','This permanently deletes your parent account, any cloud copy and your subscription record. Data on this device is kept unless you also delete it below.',{confirm:'Delete account',pin:true})) return; try{ await Cloud.deleteAccount(); state.sub=null; state.sync={enabled:false,lastRemoteAt:null,lastSyncAt:null}; persist(); cmsg='Account and cloud data deleted.'; }catch(e){ cmsg='Could not delete account: '+e.message; } render(); }},'Delete account')));
  return c;
}
async function go2(fn){ try{ const r=await fn(); if(r&&/^https:\/\/(checkout|billing)\.stripe\.com\//.test(r.url)) location.href=r.url; else say('Could not open billing.'); }catch(e){ cmsg=e.message; say(e.message); const m=$('cloudmsg'); if(m) m.textContent=e.message; } }

// ---------- boot ----------
state=load();
$('places').onclick=places;
addEventListener('keydown',e=>{ if(e.key!=='Escape'||document.querySelector('dialog[open]')||!(state.onboarded&&state.profiles.length)) return; if(/^(INPUT|TEXTAREA|SELECT)$/.test((e.target&&e.target.tagName)||'')) return; if(homeSheet){ homeSheet=null; render(); focusView(); } else if(tab!=='home') go('home'); });
let rz=0; const redraw=()=>{ cancelAnimationFrame(rz); rz=requestAnimationFrame(()=>{ try{ drawStage(); }catch(e){} }); };
if(window.ResizeObserver) new ResizeObserver(redraw).observe($('world')); else addEventListener('resize',redraw);
render();
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)&&location.hostname!==''){ navigator.serviceWorker.register('sw.js').catch(()=>{}); }
window.__gam={get state(){return state}};
cloudInit();
addEventListener('online',()=>scheduleSync());
})();
