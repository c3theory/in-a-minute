(function(){
'use strict';
const $=id=>document.getElementById(id);
const KEY='gimmeaminute-v1';
let memOnly=false, state, tab='reset', unlocked=false, flow=null, calm={}, onb={step:0,kids:[]};

// ---------- storage ----------
function load(){ try{ let r=localStorage.getItem(KEY); if(!r){ r=localStorage.getItem('inaminute-v1'); if(r){ localStorage.setItem(KEY,r); localStorage.removeItem('inaminute-v1'); } } return Core.migrate(r?JSON.parse(r):null);}catch(e){ memOnly=true; return Core.emptyState(); } }
function persist(){ try{ localStorage.setItem(KEY,JSON.stringify(state)); $('storeWarn').hidden=true; }catch(e){ $('storeWarn').hidden=false; } }
function save(){ state.updatedAt=Date.now(); persist(); scheduleSync(); }
async function hashPin(p){ const s='iam:'+p; if(window.crypto&&crypto.subtle){ const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''); } let h=5381; for(const c of s) h=((h<<5)+h+c.charCodeAt(0))|0; return 'x'+h; }

// ---------- dom helpers ----------
function h(tag,props,...kids){ const e=document.createElement(tag); for(const [k,v] of Object.entries(props||{})){ if(v==null) continue; if(k.startsWith('aria-')&&typeof v==='boolean'){ e.setAttribute(k,String(v)); continue; } if(v===false) continue; if(k==='class') e.className=v; else if(k.startsWith('on')) e.addEventListener(k.slice(2),v); else if(k==='html') e.innerHTML=v; else if(v===true) e.setAttribute(k,''); else e.setAttribute(k,v); } kids.flat(9).forEach(c=>{ if(c==null||c===false) return; e.append(c.nodeType?c:document.createTextNode(c)); }); return e; }
const say=t=>{ $('live').textContent=''; setTimeout(()=>$('live').textContent=t,30); };
let seq=0;const uid=()=>(window.crypto&&crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2)+Date.now().toString(36))+'-'+(seq++);
const today=()=>{ const d=new Date(); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); };
const active=()=>state.profiles.find(p=>p.id===state.activeId)||state.profiles[0];
const grp=()=>Core.ageGroup(active().band);
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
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
const ICON={reset:'<circle cx="12" cy="12" r="9"/><path d="M12 12V6M12 12l4 2"/>',calm:'<path d="M12 21c-5-3-8-6-8-10a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 11c0 4-3 7-8 10z"/>',together:'<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M2.5 20c.5-4 3-6 5.5-6s5 2 5.5 6M14 14.5c3-.6 6 .8 7 5"/>',grown:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'};
const TABS=[['reset','Reset'],['calm','Calm'],['together','Together'],['grown','Grown-ups']];
function shell(){
  const on=state.onboarded&&state.profiles.length; $('top').hidden=!on; $('tabs').hidden=!on;
  if(!on) return;
  const p=active();
  $('who').replaceChildren(h('button',{class:'small who',type:'button','aria-label':p.name+' · '+BANDS[p.band]+'. Switch child',onclick:switchChild},h('span',{class:'avatar','aria-hidden':'true','data-l':(p.name||'?')[0].toUpperCase()}),p.name+' · '+BANDS[p.band]));
  $('tabs').replaceChildren(...TABS.map(([k,l])=>h('button',{type:'button','aria-current':tab===k?'page':null,onclick:()=>go(k)},h('span',{html:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICON[k]+'</svg>'}),l)));
}
async function switchChild(){
  if(flow&&flow.step!=='setup'&&flow.step!=='done') { say('Finish or cancel the current reset first.'); return; }
  const d=$('dlg'); const list=h('div',{class:'chips'},state.profiles.map(p=>h('button',{class:'chip',type:'button','aria-pressed':p.id===state.activeId,onclick:()=>{ state.activeId=p.id; save(); flow=null; d.close(); render(); say('Now playing: '+p.name); }},p.name+' · '+BANDS[p.band])));
  d.replaceChildren(h('h2',{id:'dlgTitle'},'Who is playing?'),list,h('button',{type:'button',class:'wide',onclick:()=>d.close()},'Close')); d.showModal(); d.oncancel=null;
}
function go(t){ tab=t; render(); $('view').focus({preventScroll:true}); window.scrollTo(0,0); }
function render(){
  shell(); const v=$('view'); let c;
  if(!state.onboarded||!state.profiles.length) c=viewOnboarding();
  else c=({reset:viewReset,calm:viewCalm,together:viewTogether,grown:viewGrown})[tab]();
  c.classList.add('view-in'); v.replaceChildren(c);
}

// ---------- onboarding ----------
function dialSvg(cls){ return h('span',{class:cls,html:'<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#F4B84D"/><path d="M24 24V7a17 17 0 0 1 14.7 8.5z" fill="#E47D69"/><circle cx="24" cy="24" r="21" fill="none" stroke="#243B33" stroke-width="2.5"/><circle cx="24" cy="24" r="3" fill="#243B33"/></svg>'}); }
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
    const list=h('div',{},onb.kids.map((k,i)=>h('div',{class:'row entry'},h('span',{class:'grow'},k.name+' · Ages '+BANDS[k.band]),h('button',{class:'small',type:'button','aria-label':'Remove '+k.name,onclick:()=>{onb.kids.splice(i,1);render();}},'Remove'))));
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
    next('Start',()=>{ state.profiles=onb.kids.map(k=>({id:uid(),name:k.name,band:k.band,disabled:{},custom:{}})); state.activeId=state.profiles[0].id; state.settings.pinHash=onb.pin||null; state.onboarded=true; save(); tab='reset'; render(); }),back());
  return W;
}

// ---------- RESET ----------
const CAT_LABEL=k=>ACTIVITIES[k][0];
function newFlow(mode){ return {step:'setup',mode:mode||'discipline',category:mode==='reward'?'reward':'listen',safe:false,rot:0,sel:null,feeling:null,next:[],note:'',saveNote:false,repair:[],spun:false}; }
function opts(){ const p=active(); return Core.eligibleOptions(p,p.band,flow.mode,flow.category); }
function stepper(n){ return h('div',{class:'stepper','aria-hidden':'true'},[0,1,2,3,4].map(i=>h('i',{class:i<=n?'on':''}))); }
function viewReset(){
  if(!flow) flow=newFlow();
  const p=active(), f=flow;
  const w=h('div',{});
  if(f.step==='setup'){
    const cats=Object.entries(ACTIVITIES).filter(([k])=>f.mode==='reward'?k==='reward':k!=='reward');
    const sel=h('select',{id:'cat',onchange:e=>{f.category=e.target.value;f.safe=false;render();}},cats.map(([k,v])=>h('option',{value:k,selected:k===f.category},v[0])));
    const needsSafe=Core.needsSafetyConfirm(f.mode,f.category), games=Core.gamesAllowed(p.band,f.mode,f.category), o=opts(), all=Core.allOptions(p,p.band,f.mode,f.category);
    w.append(stepper(0),h('h1',{},f.mode==='reward'?'Celebrate '+p.name:'Reset time'),
      h('div',{class:'seg',role:'group','aria-label':'Mode'},h('button',{type:'button','aria-pressed':f.mode==='discipline',onclick:()=>{flow=newFlow('discipline');render();}},'Make it right'),h('button',{type:'button','aria-pressed':f.mode==='reward',onclick:()=>{flow=newFlow('reward');render();}},'Celebrate')),
      h('div',{class:'card'},h('div',{class:'eyebrow'},'Grown-up step'),h('label',{for:'cat'},f.mode==='reward'?'What are we celebrating?':'What happened?'),sel,h('p',{class:'note',id:'guide'},ACTIVITIES[f.category][1])));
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
const COLORS=['#F4B84D','#8E9CD8','#E47D69','#3D7765','#FFE3A3','#C6CDF0','#F3B5A8','#8FBBA9'];
function drawWheel(cv,a,mode){
  const ctx=cv.getContext('2d'), n=a.length; ctx.clearRect(0,0,700,700);
  a.forEach((x,i)=>{ const step=2*Math.PI/n, mid=-Math.PI/2+i*step, s=mid-step/2;
    ctx.beginPath(); ctx.moveTo(350,350); ctx.arc(350,350,336,s,s+step); ctx.closePath(); ctx.fillStyle=COLORS[i%COLORS.length]; ctx.fill(); ctx.strokeStyle='#243B33'; ctx.lineWidth=6; ctx.stroke();
    ctx.save(); ctx.translate(350+220*Math.cos(mid),350+220*Math.sin(mid)); let ang=mid+Math.PI/2; if(Math.cos(ang)<0) ang+=Math.PI; ctx.rotate(ang);
    ctx.fillStyle=[3].includes(i%8)?'#fff':'#243B33'; ctx.font='600 '+(n>8?21:25)+'px Fredoka,system-ui,sans-serif'; ctx.textAlign='center';
    const words=x.m[0].split(' '), lines=[]; let line=''; words.forEach(w=>{ if((line+' '+w).trim().length>13&&line){lines.push(line);line=w}else line=(line+' '+w).trim()}); if(line) lines.push(line);
    lines.slice(0,3).forEach((l,j)=>ctx.fillText(l,0,(j-(Math.min(lines.length,3)-1)/2)*27+8,150)); ctx.restore(); });
  ctx.beginPath(); ctx.arc(350,350,66,0,Math.PI*2); ctx.fillStyle='#243B33'; ctx.fill(); ctx.fillStyle='#FFF5E5'; ctx.font='600 26px Fredoka,system-ui,sans-serif'; ctx.textAlign='center'; ctx.fillText(mode==='reward'?'YAY!':'FIX IT',350,360);
}
function viewPlay(w){
  const f=flow,p=active(),a=opts(),games=Core.gamesAllowed(p.band,f.mode,f.category); const box=h('div',{id:'choices'});
  w.append(stepper(1),h('h1',{},p.name+(f.mode==='reward'?', pick your celebration':', choose your next move')));
  const pick=()=>{ box.replaceChildren(h('div',{class:'card'},a.map(x=>h('button',{class:'wide',type:'button',onclick:()=>choose(x)},x.m[0],h('br'),h('small',{style:'font-weight:400'},Core.instructionFor(x.m,p.band,f.mode)))))); };
  if(games){
    const cv=h('canvas',{id:'wheel',width:700,height:700,role:'img','aria-label':'Wheel with '+a.length+' options: '+a.map(x=>x.m[0]).join(', ')});
    cv.style.transform='rotate('+f.rot+'deg)'; requestAnimationFrame(()=>drawWheel(cv,a,f.mode));
    const spin=h('button',{class:'primary wide',id:'spin',type:'button',onclick:()=>{ if(f.spun) return; f.spun=true; spin.disabled=true; const i=Core.pickIndex(a.length); f.rot=Core.spinTotal(f.rot,i,a.length); cv.style.transform='rotate('+f.rot+'deg)'; setTimeout(()=>choose(a[i]),reduced()?60:2500); }},'Spin the wheel');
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
  const feel=h('div',{class:'feel',role:'group','aria-label':'How do you feel?'},FEELINGS.map(x=>h('button',{type:'button','aria-pressed':f.feeling===x.id,onclick:()=>{f.feeling=x.id;render();}},h('span',{},x.emoji),x.label)));
  const nxt=h('div',{class:'chips',role:'group','aria-label':'Next time I could'},NEXT_TIME[g].map(t=>h('button',{class:'chip',type:'button','aria-pressed':f.next.includes(t),onclick:()=>{f.next=f.next.includes(t)?f.next.filter(z=>z!==t):[...f.next,t];render();}},t)));
  const note=h('textarea',{id:'note',rows:2,maxlength:200,'aria-label':'Optional note',oninput:e=>f.note=e.target.value},f.note);
  w.append(stepper(3),h('h1',{},'Let’s think it over'),h('p',{class:'note'},'Optional. Talk about these together. Nothing here is a test.'),
    h('div',{class:'card sky'},h('ol',{},REFLECT[g].map(q=>h('li',{},q)))),h('div',{class:'card'},h('h3',{},'How are you feeling?'),feel,h('h3',{style:'margin-top:14px'},'Next time I could…'),nxt,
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
  state.history=state.history.slice(0,300); save(); f.step='done'; render(); say('Fresh start!');
}

// ---------- CALM ----------
function viewCalm(){
  const p=active(),g=grp(),w=h('div',{}); const sel=calm.sel?CALM.find(c=>c.id===calm.sel):null;
  w.append(h('h1',{},'Calm corner'),h('p',{class:'note'},'Anyone can ask for a minute. Stay close if needed. There is no deadline for feelings.'));
  // pause dial
  const R=70,C=2*Math.PI*R, left=calm.left??60;
  const dial=h('div',{class:'card sky'},h('h3',{},'Take a minute'),h('div',{class:'dial'},h('span',{html:'<svg viewBox="0 0 170 170" aria-hidden="true"><circle cx="85" cy="85" r="70" fill="none" stroke="#fff" stroke-width="14"/><circle id="ring" cx="85" cy="85" r="70" fill="none" stroke="#3D7765" stroke-width="14" stroke-linecap="round" stroke-dasharray="'+C+'" stroke-dashoffset="'+(C*(1-left/60))+'"/></svg>'}),h('div',{class:'t',id:'clock',role:'timer'},left>0?'0:'+String(left).padStart(2,'0'):'Ready when you are')),
    h('div',{class:'row'},h('button',{class:'primary grow',id:'pauseStart',type:'button',onclick:startPause},calm.run?'Restart':'Start minute'),h('button',{class:'grow',id:'pauseStop',type:'button',onclick:stopPause},'Stop')),h('p',{class:'note'},'Optional timer. It is a pause, not a punishment. Take longer if you need it.'));
  w.append(dial);
  // activities
  w.append(h('div',{class:'card'},h('h3',{},'Calm activities'),h('div',{class:'chips'},CALM.map(c=>h('button',{class:'chip',type:'button','aria-pressed':calm.sel===c.id,onclick:()=>{stopBreath();calm.sel=c.id;calm.i=0;render();}},c.title)))));
  if(sel) w.append(calmDetail(sel,g));
  // check-in
  w.append(h('div',{class:'card'},h('h3',{},'How are you feeling right now?'),h('div',{class:'feel'},FEELINGS.map(x=>h('button',{type:'button',onclick:()=>{ state.checkins.unshift({pid:p.id,at:new Date().toISOString(),feeling:x.id}); state.checkins=state.checkins.slice(0,300); save(); calm.fb=x; render(); say('Feeling '+x.label+' noted.'); }},h('span',{},x.emoji),x.label))),
    calm.fb?h('p',{class:'mission pop'},'It’s okay to feel '+calm.fb.label.toLowerCase()+'. '+({mad:'Mad is a real feeling. Try squeezing and melting.',sad:'Sad needs kindness. Maybe a hug or comfort spot.',worried:'Worries get smaller when we share them.',tired:'A tired body needs rest, not trouble.'}[calm.fb.id]||'Thanks for telling us.')):null,h('p',{class:'note'},'Only the feeling name is saved, on this device.')));
  return w;
}
let pt=null;
function startPause(){ clearInterval(pt); calm.left=60; calm.run=true; upd(); pt=setInterval(()=>{ calm.left--; upd(); if(calm.left<=0){ clearInterval(pt); say('Your minute is up. Take longer if you need.'); } },1000); }
function stopPause(){ clearInterval(pt); calm.left=60; calm.run=false; upd(); }
function upd(){ const c=$('clock'),r=$('ring'); if(!c) return; const C=2*Math.PI*70; c.textContent=calm.left>0?'0:'+String(calm.left).padStart(2,'0'):'Ready when you are'; r.setAttribute('stroke-dashoffset',C*(1-calm.left/60)); const b=$('pauseStart'); if(b) b.textContent=calm.run?'Restart':'Start minute'; }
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
  w.append(h('div',{class:'card sun'},h('h3',{},'Our family rules'),h('p',{class:'note'},'Short, positive and shared. Revisit at family meeting.'),h('ul',{id:'rules'},state.rules.map((r,i)=>h('li',{},r,' ',h('button',{class:'small ghost',type:'button','aria-label':'Remove rule: '+r,onclick:async()=>{ if(!await adultOK()) return; state.rules.splice(i,1); save(); render(); }},'×')))),h('div',{class:'row'},h('div',{class:'grow'},ru),h('button',{type:'button',id:'addrule',onclick:async()=>{ const v=ru.value.trim(); if(!v||!await adultOK()) return; const chk=Core.validateCustom('Rule',v); if(!chk.ok){ say(chk.error); ru.setCustomValidity(chk.error); ru.reportValidity(); return;} state.rules.push(v); save(); render(); }},'Add'))));
  // responsibilities
  const rt=h('input',{type:'text',id:'newresp',maxlength:40,'aria-label':'New responsibility'}), rs=h('select',{'aria-label':'For whom',id:'respwho'},state.profiles.map(x=>h('option',{value:x.id,selected:x.id===p.id},x.name)));
  const mine=state.responsibilities.filter(r=>r.pid===p.id);
  w.append(h('div',{class:'card'},h('h3',{},p.name+'’s responsibilities'),h('p',{class:'note'},'A simple daily checklist. No points, no ranking.'),mine.length?mine.map(r=>h('label',{class:'check'},h('input',{type:'checkbox',checked:r.doneOn===today(),onchange:e=>{ r.doneOn=e.target.checked?today():null; save(); }}),h('span',{},r.title,' ',h('button',{class:'small ghost',type:'button','aria-label':'Remove '+r.title,onclick:async e=>{ e.preventDefault(); if(!await adultOK()) return; state.responsibilities=state.responsibilities.filter(z=>z!==r); save(); render(); }},'×')))):h('p',{class:'note'},'None yet.'),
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
function viewGrown(){
  const w=h('div',{});
  if(state.settings.pinHash&&!unlocked){ const pin=h('input',{type:'password',inputmode:'numeric',id:'unlockpin','aria-label':'PIN',maxlength:8,autocomplete:'off'}), err=h('p',{class:'note',role:'alert'});
    const tryit=async()=>{ if(await hashPin(pin.value)===state.settings.pinHash){ unlocked=true; render(); } else { err.textContent='That PIN does not match.'; pin.select(); } };
    pin.addEventListener('keydown',e=>{ if(e.key==='Enter') tryit(); });
    w.append(h('h1',{},'Grown-ups'),h('div',{class:'card'},h('p',{},'Enter your PIN to open grown-up controls.'),h('label',{for:'unlockpin'},'PIN'),pin,err,h('button',{class:'primary wide',id:'unlock',type:'button',onclick:tryit},'Unlock'),h('p',{class:'note'},'Forgot it? Clearing site data in your browser resets the app, including saved progress.'))); return w; }
  const p=active(); w.append(h('h1',{},'Grown-ups'));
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
    mineC.map(([k,i,m])=>h('div',{class:'entry row'},h('span',{class:'grow'},h('strong',{},m[0]),' · '+ACTIVITIES[k][0]),h('button',{class:'small',type:'button','aria-label':'Remove '+m[0],onclick:async()=>{ if(!await adultOK()) return; p.custom[k].splice(i,1); const off=p.disabled[k]; save(); render(); }},'Remove'))),
    h('label',{for:'ccat'},'Category'),csel,h('label',{for:'ctitle'},'Name'),ct,h('label',{for:'ctext'},'What should they do?'),cx,
    h('button',{class:'wide',id:'addc',type:'button',onclick:()=>{ const v=Core.validateCustom(ct.value,cx.value); if(!v.ok){cm.textContent=v.error;return;} if(!Core.canAddCustom(state)){cm.textContent='Free plan limit reached ('+Core.can(state,'customActivities')+').';return;} const k=csel.value; if(Core.allOptions(p,p.band,k==='reward'?'reward':'discipline',k).length>=12){cm.textContent='Maximum 12 per category.';return;} (p.custom[k]??=[]).push([ct.value.trim(),cx.value.trim(),cx.value.trim()]); save(); render(); say('Activity added.'); }},'Add activity'),cm,h('p',{class:'note'},'Turn existing options on or off from the Reset tab, where you preview them.')));
  // plan
  w.append(h('div',{class:'card sun'},h('h3',{},'Plans'),h('p',{class:'note'},'Free vs Premium boundaries. Premium unlocks through a Stripe test-mode subscription (signed-in parents) or the local preview below. No live billing.'),
    h('div',{class:'plan'},h('div',{},h('strong',{},'Free'),h('ul',{},h('li',{},'All calm tools & reset wheel'),h('li',{},'2 child profiles'),h('li',{},'3 custom activities'),h('li',{},'Export & delete data'))),h('div',{},h('strong',{},'Premium'),h('ul',{},h('li',{},'Up to 8 profiles'),h('li',{},'More custom activities'),h('li',{},'Family meeting planner'),h('li',{},'Future: more content')))),
    h('label',{class:'check'},h('input',{type:'checkbox',id:'premium',checked:state.settings.tier==='premium',onchange:e=>{ state.settings.tier=e.target.checked?'premium':'free'; save(); render(); }}),h('span',{},'Preview Premium on this device (no payment)')),h('p',{class:'note',id:'plannote',role:'status'})));
  w.append(accountCard());
  // privacy
  const pin=h('input',{type:'password',inputmode:'numeric',id:'newpin',maxlength:8,'aria-label':'New PIN',autocomplete:'new-password'});
  w.append(h('div',{class:'card'},h('h3',{},'Privacy & data'),h('p',{class:'note'},'On this device: nicknames, age bands, completed activities, optional notes. In the cloud only if you sign in and turn sync on (never notes). No ads, analytics or tracking. '),
    h('label',{for:'newpin'},state.settings.pinHash?'Change PIN (4–8 digits)':'Set a PIN (4–8 digits, optional)'),pin,h('div',{class:'row'},h('button',{class:'grow',id:'setpin',type:'button',onclick:async()=>{ if(!/^\d{4,8}$/.test(pin.value)){say('PIN must be 4 to 8 digits.');return;} state.settings.pinHash=await hashPin(pin.value); unlocked=true; save(); render(); say('PIN saved.'); }},'Save PIN'),state.settings.pinHash?h('button',{class:'grow',type:'button',onclick:async()=>{ if(!await ask('Remove PIN?','Anyone using this device will be able to open grown-up controls.',{confirm:'Remove',pin:true})) return; state.settings.pinHash=null; save(); render(); }},'Remove PIN'):null),
    h('p',{class:'note'},'The PIN is a local convenience, not real security. ',h('a',{href:'privacy.html',target:'_blank',rel:'noopener'},'Read the privacy notice'),'.'),
    h('button',{class:'wide',id:'export',type:'button',onclick:()=>{ const a=h('a',{href:URL.createObjectURL(new Blob([JSON.stringify({...state,settings:{...state.settings,pinHash:null}},null,2)],{type:'application/json'})),download:'gimme-a-minute-export.json'}); document.body.append(a); a.click(); a.remove(); say('Export downloaded.'); }},'Export my data (JSON)'),
    h('button',{class:'wide',id:'clearh',type:'button',onclick:async()=>{ if(!await ask('Clear history?','Deletes all history and check-ins for every child on this device.',{confirm:'Clear',pin:true})) return; state.history=[]; state.checkins=[]; save(); render(); }},'Clear history'),
    h('button',{class:'wide danger',id:'wipe',type:'button',onclick:async()=>{ if(!await ask('Delete everything?','Removes all profiles, history, rules and settings from this device and signs you out. Your cloud copy and account are not deleted; use Delete account for that. This cannot be undone.',{confirm:'Delete all',pin:true})) return; try{ await Cloud.signOut(); }catch(e){} try{localStorage.removeItem(KEY);}catch(e){} state=Core.emptyState(); flow=null; onb={step:0,kids:[]}; unlocked=false; tab='reset'; render(); }},'Delete all data')));
  // about
  w.append(h('div',{class:'card pine'},h('h3',{},'About these activities'),h('p',{class:'note'},'Principles: no physical punishment, isolation, shame, deprivation of food, sleep, comfort, medical or accessibility needs, forced exercise or fear. Needs and safety come before consequences. Feelings are never punished. Apologies are never forced.'),h('p',{class:'note'},'Activity wording is a beta draft and has not yet been reviewed by a child-development professional. Not for unsupervised use. Version 0.3 beta.')));
  return w;
}


// ---------- cloud (optional; parent accounts only) ----------
let cloudOn=false, syncTimer=null, cmsg='', cbusy=false;
const subLabel=()=>Core.isPremium(state)&&state.sub&&state.sub.status?('Premium · '+state.sub.status+(state.sub.cancel_at_period_end?' (ends '+new Date(state.sub.current_period_end).toLocaleDateString()+')':'')):(state.settings.tier==='premium'?'Premium preview on this device':'Free');
async function cloudInit(){
  cloudOn=await Cloud.init();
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
    h('button',{class:'grow sun',id:'upgrade',type:'button',onclick:async()=>go2(Cloud.checkout)},'Upgrade (test mode)'),h('button',{class:'grow',id:'manage',type:'button',onclick:async()=>go2(Cloud.portal)},'Manage or cancel')));
  c.append(h('hr'),h('div',{class:'row'},h('button',{class:'grow',id:'signout',type:'button',onclick:async()=>{ await Cloud.signOut(); state.sub=null; persist(); cmsg='Signed out.'; render(); }},'Sign out'),
    h('button',{class:'grow danger',id:'delacct',type:'button',onclick:async()=>{ if(!await ask('Delete your account?','This permanently deletes your parent account, any cloud copy and your subscription record. Data on this device is kept unless you also delete it below.',{confirm:'Delete account',pin:true})) return; try{ await Cloud.deleteAccount(); state.sub=null; state.sync={enabled:false,lastRemoteAt:null,lastSyncAt:null}; persist(); cmsg='Account and cloud data deleted.'; }catch(e){ cmsg='Could not delete account: '+e.message; } render(); }},'Delete account')));
  return c;
}
async function go2(fn){ try{ const r=await fn(); if(r&&/^https:\/\/(checkout|billing)\.stripe\.com\//.test(r.url)) location.href=r.url; else say('Could not open billing.'); }catch(e){ cmsg=e.message; say(e.message); const m=$('cloudmsg'); if(m) m.textContent=e.message; } }

// ---------- boot ----------
state=load();
render();
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)&&location.hostname!==''){ navigator.serviceWorker.register('sw.js').catch(()=>{}); }
window.__gam={get state(){return state}};
cloudInit();
addEventListener('online',()=>scheduleSync());
})();
