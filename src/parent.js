// "Gimme a Minute, Too": parent-only support corner. Pure data + logic (no DOM, no network).
// Privacy rules: ZIP codes are typed by the parent, stay on the device and are never put into a URL or request.
// Resources below are EXTERNAL organizations. Gimme a Minute does not operate, endorse or verify them,
// and invents no local listings, availability or credentials. Links are home pages and were NOT link-checked
// in the build environment (see docs/FUTURE-MARKETPLACE.md > link maintenance).
(function(root){
const CATS=[
 {id:'childcare',label:'Childcare'},{id:'food',label:'Food assistance'},{id:'diapers',label:'Diaper banks'},
 {id:'family',label:'Family support'},{id:'respite',label:'Respite care'},{id:'parenting',label:'Parenting resources'},{id:'afterschool',label:'After-school programs'}
];
const R=(id,name,url,cats,desc,how)=>({id,name,url,cats,desc,how,external:true});
const DIRECTORY=[
 R('211','211 (United Way / local 211 services)','https://www.211.org/',['food','diapers','family','respite','childcare','afterschool','parenting'],'Free referral service run by local organizations. You can also dial 211 in most US areas.','Enter your ZIP code on the site, or dial 211, and ask about the category you need.'),
 R('childcareaware','Child Care Aware of America','https://www.childcareaware.org/',['childcare','afterschool'],'National nonprofit with information on choosing child care and links to local child care resource and referral agencies.','Look for “Find child care” or your state or local resource and referral agency.'),
 R('childcaregov','ChildCare.gov','https://childcare.gov/',['childcare','afterschool'],'US federal information site that points families to their state’s child care subsidy and licensing agencies.','Choose your state to reach its official child care office.'),
 R('care','Care.com','https://www.care.com/',['childcare','respite'],'Commercial online marketplace where families and caregivers find each other. A third-party company.','You create the account, review profiles, run any screening through the platform’s authorized options, and arrange everything yourself.'),
 R('sittercity','Sittercity','https://www.sittercity.com/',['childcare','respite'],'Commercial online marketplace for babysitters and nannies. A third-party company.','You create the account, review profiles, run any screening through the platform’s authorized options, and arrange everything yourself.'),
 R('feedingamerica','Feeding America','https://www.feedingamerica.org/',['food'],'National network of food banks. Look for the food bank finder to see options near you.','Enter your ZIP code in their food bank finder.'),
 R('snapwic','USDA Food and Nutrition Service (SNAP, WIC, school meals)','https://www.fns.usda.gov/',['food'],'Official US government information about SNAP, WIC and child nutrition programs, with links to state agencies.','Find the SNAP or WIC page, then choose your state.'),
 R('ndbn','National Diaper Bank Network','https://nationaldiaperbanknetwork.org/',['diapers'],'Nonprofit network of diaper banks. Look for their member or find-a-bank page.','Search for a member diaper bank near your ZIP code, or ask 211.'),
 R('headstart','Head Start (US Office of Head Start)','https://headstart.gov/',['childcare','family','parenting'],'Official US early childhood program information for eligible families, with a program locator.','Look for the program locator and enter your ZIP code.'),
 R('afterschool','Afterschool Alliance','https://afterschoolalliance.org/',['afterschool'],'National nonprofit advocating for after-school and summer programs, with resources for families.','Use their family resources or ask your school or 211 about local programs.'),
 R('arch','ARCH National Respite Network','https://archrespite.org/',['respite'],'National respite network and resource center, including a respite locator for caregivers.','Look for the respite locator and choose your state.'),
 R('psi','Postpartum Support International','https://www.postpartum.net/',['family','parenting'],'Nonprofit with a helpline, online groups and provider directory for perinatal mental health.','See their “Get help” section.'),
 R('zerotothree','ZERO TO THREE','https://www.zerotothree.org/',['parenting'],'Nonprofit offering parenting resources on babies, toddlers and early development.','Browse the resources for parents and caregivers.'),
 R('healthychildren','HealthyChildren.org (American Academy of Pediatrics)','https://www.healthychildren.org/',['parenting'],'Pediatrician-reviewed parenting and child health information.','Search by topic or age. This is general information, not medical advice.'),
 R('childhelp','Childhelp','https://www.childhelp.org/',['family','parenting'],'US nonprofit offering a hotline and resources for child abuse prevention and parent support.','See their hotline information. In an emergency call 911.')
];
// Labels used everywhere an external resource is shown.
const EXTERNAL_LABEL='External resource · not operated, endorsed or verified by Gimme a Minute';
const CHILDCARE_PROVIDERS=['care','sittercity','childcareaware','211','childcaregov'].map(id=>DIRECTORY.find(r=>r.id===id));
const HIRING_CHECKLIST=[
 'Decide what you need: one-time sitter, regular care, a mother’s helper (a younger helper who assists while you are home), or licensed child care.',
 'Check state or local licensing for any center or home-based program through your official child care agency.',
 'Interview in person or by video. Ask about experience, first aid/CPR training and how they handle crying, conflict and emergencies.',
 'Ask for references and call them yourself.',
 'If you use screening, choose an authorized background-check provider yourself and follow the law and the platform’s rules. Gimme a Minute does not run or verify screening.',
 'Start with a short trial while you are home. Share only the child information the caregiver needs.',
 'Write down emergency contacts, allergies, medications, house rules and your reset and calm routines.',
 'Agree on pay, hours and cancellation up front. Keep payments and messages on the platform you used if it offers protections.',
 'Trust your instincts. You can stop at any time and report concerns to the platform and, if a child may be at risk, to authorities.'
];
// ---- validation ----
const validZip=z=>/^\d{5}$/.test(String(z||'').trim());
function cleanUrl(u){ try{ const x=new URL(String(u||'').trim()); if(x.protocol!=='https:'||x.username||x.password) return null; return x.href; }catch(e){ return null; } }
function validateSaved(r){
  const title=String(r.title||'').trim(), url=cleanUrl(r.url);
  if(!title) return {ok:false,error:'Add a name.'}; if(title.length>80) return {ok:false,error:'Name is too long.'};
  if(!url) return {ok:false,error:'Use a full https:// web address.'};
  if(!CATS.some(c=>c.id===r.cat)) return {ok:false,error:'Choose a category.'};
  if(String(r.note||'').length>300) return {ok:false,error:'Note is too long.'};
  return {ok:true,url};
}
const host=u=>{ try{ return new URL(u).hostname.replace(/^www\./,''); }catch(e){ return ''; } };
// ---- guided "concierge" workflows (deterministic; a provider interface leaves room for future AI) ----
const NEEDS={
 meals:{label:'Meals and groceries',cat:'food',ask:'Could you drop off a simple meal or help with groceries this week?'},
 rides:{label:'Rides or errands',cat:null,ask:'Could you help with a school pickup, a ride or one errand this week?'},
 childcare:{label:'A few hours of childcare',cat:'childcare',ask:'Could you watch the kids for a couple of hours so I can rest or get something done?'},
 rest:{label:'Rest or a break',cat:'respite',ask:'Could you give me one hour of quiet time this week?'},
 cleaning:{label:'Cleaning or laundry',cat:null,ask:'Could we do a quick tidy or laundry session together, or could you take one task?'},
 talk:{label:'Someone to talk to',cat:'family',ask:'Could we talk for 15 minutes this week? I could use a listening ear.'},
 supplies:{label:'Diapers or baby supplies',cat:'diapers',ask:'Do you have any spare diapers or baby supplies, or know where I can find some?'},
 afterschool:{label:'After-school coverage',cat:'afterschool',ask:'Do you know a good after-school option, or could we swap pickups?'}
};
function askList(ids){ return ids.filter(i=>NEEDS[i]).map(i=>({id:i,label:NEEDS[i].label,message:NEEDS[i].ask,cat:NEEDS[i].cat})); }
// Fair split: heaviest tasks first, each to the person with the lowest total effort so far (stable, deterministic).
function splitTasks(tasks,people){
  if(!people.length) return {};
  const load=Object.fromEntries(people.map(p=>[p,0])), out=Object.fromEntries(people.map(p=>[p,[]]));
  tasks.map((t,i)=>({...t,i})).sort((a,b)=>b.effort-a.effort||a.i-b.i).forEach(t=>{
    const p=people.slice().sort((a,b)=>load[a]-load[b]||people.indexOf(a)-people.indexOf(b))[0]; load[p]+=t.effort; out[p].push(t.title); });
  return out;
}
const ROUTINE_TEMPLATES={
 morning:{name:'Morning out the door',items:['Wake up and drink water','Get dressed','Breakfast','Bags and shoes by the door','Quick tidy-up']},
 afterschool:{name:'After school',items:['Snack','Unpack bags','Short play or movement','Homework or reading','Set up tomorrow’s bag']},
 bedtime:{name:'Bedtime wind-down',items:['Dinner cleanup','Bath or wash','Pajamas and teeth','Story or quiet time','Lights out']},
 weeklyreset:{name:'Weekly reset (30 min)',items:['Check the calendar','Plan 3 dinners','Toss clutter from one surface','Start a laundry load','Write next week’s top 3']},
 sickday:{name:'Sick-day basics',items:['Fluids and rest','Thermometer and medicines in reach (follow your doctor’s guidance)','Cancel or swap plans','Easy meals','Call your pediatrician if worried']},
 lowenergy:{name:'Low-energy day (just the basics)',items:['Everyone fed','Everyone safe','One load of laundry or none','Ten minutes of rest for me']}
};
const MEAL_IDEAS=['Pasta with vegetables','Breakfast for dinner','Rice and beans bowls','Sheet-pan chicken and veggies','Soup and sandwiches','Tacos or wraps','Leftovers night','Baked potato bar','Stir-fry with frozen vegetables'];
const DAYS=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
// Provider interface: the guided engine is the only provider today. A future AI provider must be opt-in,
// parent-only, receive no child names or identifiers, and run via a server proxy (see docs/FUTURE-MARKETPLACE.md).
const providers={guided:{id:'guided',needsNetwork:false,run(workflow,input){ if(workflow==='ask') return askList(input.needs||[]); if(workflow==='split') return splitTasks(input.tasks||[],input.people||[]); return null; }}};
function runConcierge(workflow,input,provider){ const p=providers[provider||'guided']; if(!p) throw new Error('Unknown provider'); return p.run(workflow,input); }
function registerProvider(p){ if(!p||!p.id||typeof p.run!=='function') throw new Error('Invalid provider'); if(p.needsNetwork&&!p.parentOnlyOptIn) throw new Error('Network providers must be parent-only opt-in'); providers[p.id]=p; }
const RESET_ACTIVITIES=[
 {id:'shoulders',title:'Drop your shoulders',steps:['Lift your shoulders to your ears.','Hold for three seconds.','Let them fall and exhale slowly. Repeat three times.']},
 {id:'water',title:'Water and stretch',steps:['Drink a glass of water.','Reach both arms overhead and stretch.','Roll your neck gently side to side.']},
 {id:'senses',title:'Look-around reset',steps:['Name five things you can see.','Four things you can feel.','Three things you can hear. Take one slow breath.']},
 {id:'kind',title:'Kind words for me',steps:['Place a hand on your chest.','Say: “This is hard, and I am doing my best.”','Ask: “What is one small thing I can do next?”']},
 {id:'connect',title:'Reach out',steps:['Pick one person who is kind to you.','Send a short message: “Thinking of you.” or “Could you help with…?”','You do not have to explain everything.']},
 {id:'outside',title:'Two minutes of air',steps:['Step to a window or a safe outdoor spot while children are safe and supervised.','Notice the temperature and the sky.','Take three slow breaths before going back.']}
];
const BREATHS=[
 {id:'long',title:'Longer exhale',inhale:4,exhale:6,text:'Breathe in through your nose for 4, out slowly for 6.'},
 {id:'sigh',title:'Double inhale and sigh',inhale:4,exhale:6,text:'Two short breaths in through your nose, then a long sigh out.'},
 {id:'box',title:'Box breathing',inhale:4,hold:4,exhale:4,text:'In 4, hold 4, out 4, hold 4. Stop if dizzy.'}
];
const ADULT_FEELINGS=['Calm','Okay','Tired','Stressed','Overwhelmed','Sad','Angry','Anxious','Lonely','Grateful','Hopeful'];
const NEEDS_CHIPS=['Rest','A break','Help','Someone to talk to','Food','Quiet','Movement','Fresh air','Time outside the house'];
const REFLECT_PROMPTS=['What is weighing on me right now?','What is one thing that went okay today?','What do I need, and who or what could help?','What would I say to a friend in my situation?','What is one thing I can let go of today?'];
const SAFETY_NOTE='If you or anyone is in immediate danger, call 911. If you are thinking about harming yourself or your child, call or text 988 (US) right now. If you feel at risk of losing control, put your child in a safe place and step away. This corner offers general wellbeing support, not therapy or medical advice.';
const emptyParent=()=>({v:1,checkins:[],reflections:[],tasks:[],routines:[],events:[],meals:{},shopping:[],needs:[],saved:[],hire:{},zip:'',rememberZip:false});
function migrateParent(p){ const e=emptyParent(); if(!p||typeof p!=='object') return e; const o=Object.assign(e,p);
  ['checkins','reflections','tasks','routines','events','shopping','needs','saved'].forEach(k=>{ if(!Array.isArray(o[k])) o[k]=[]; });
  if(!o.hire||typeof o.hire!=='object'||Array.isArray(o.hire)) o.hire={};
  if(!o.meals||typeof o.meals!=='object'||Array.isArray(o.meals)) o.meals={};
  o.saved=o.saved.filter(r=>r&&validateSaved(r).ok).slice(0,100); if(!validZip(o.zip)||!o.rememberZip){ o.zip=''; o.rememberZip=false; }
  return o; }
const api={CATS,DIRECTORY,EXTERNAL_LABEL,CHILDCARE_PROVIDERS,HIRING_CHECKLIST,NEEDS,ROUTINE_TEMPLATES,MEAL_IDEAS,DAYS,RESET_ACTIVITIES,BREATHS,ADULT_FEELINGS,NEEDS_CHIPS,REFLECT_PROMPTS,SAFETY_NOTE,
 validZip,cleanUrl,validateSaved,host,askList,splitTasks,runConcierge,registerProvider,emptyParent,migrateParent,forCategory:c=>DIRECTORY.filter(r=>r.cats.includes(c))};
if(typeof module!=='undefined') module.exports=api; else root.Parent=api;
})(typeof window!=='undefined'?window:globalThis);
