// Minimal Supabase REST client (no SDK, no third-party script). Parent accounts only.
// Everything fails soft: if cloud is unconfigured or offline the app keeps working locally.
(function(){
'use strict';
const AUTH='gimmeaminute-auth', CFG='gimmeaminute-cfg', REL='gimmeaminute-rel';
let cfg=null, sess=null, pub=false, pricing={};
const read=k=>{ try{ return JSON.parse(localStorage.getItem(k)); }catch(e){ return null; } };
const write=(k,v)=>{ try{ v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
async function j(url,opts){ const r=await fetch(url,opts); let b=null; try{ b=await r.json(); }catch(e){} if(!r.ok){ const err=new Error((b&&(b.msg||b.error_description||b.message||b.error))||('HTTP '+r.status)); err.status=r.status; throw err; } return b; }
async function init(){
  sess=read(AUTH);
  try{ const c=await j('/api/config',{headers:{accept:'application/json'}}); cfg=(c&&c.supabaseUrl&&c.supabaseAnonKey)?c:null; pub=!!(c&&c.publicRelease===true); pricing=(c&&c.pricing)||{}; write(CFG,cfg); write(REL,{pub,pricing}); }
  catch(e){ cfg=read(CFG); const r=read(REL)||{}; pub=!!r.pub; pricing=r.pricing||{}; }   // offline or static host: reuse last known config
  return configured();
}
const configured=()=>!!cfg;
const billing=()=>!!(cfg&&cfg.billing);
const user=()=>sess&&sess.user||null;
const hdr=(tok)=>({apikey:cfg.supabaseAnonKey,'content-type':'application/json',authorization:'Bearer '+(tok||cfg.supabaseAnonKey)});
function store(s){ sess=s&&s.access_token?{access:s.access_token,refresh:s.refresh_token,exp:Date.now()+(s.expires_in||3600)*1000,user:{id:s.user.id,email:s.user.email}}:null; write(AUTH,sess); return sess; }
async function signUp(email,password){ const b=await j(cfg.supabaseUrl+'/auth/v1/signup',{method:'POST',headers:hdr(),body:JSON.stringify({email,password})}); if(b.access_token){ store(b); return {signedIn:true}; } return {signedIn:false,confirm:true}; }
async function signIn(email,password){ store(await j(cfg.supabaseUrl+'/auth/v1/token?grant_type=password',{method:'POST',headers:hdr(),body:JSON.stringify({email,password})})); return user(); }
async function recover(email){ await j(cfg.supabaseUrl+'/auth/v1/recover',{method:'POST',headers:hdr(),body:JSON.stringify({email})}); }
async function token(){
  if(!sess) throw new Error('Not signed in');
  if(Date.now()<sess.exp-60000) return sess.access;
  try{ store(await j(cfg.supabaseUrl+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:hdr(),body:JSON.stringify({refresh_token:sess.refresh})})); return sess.access; }
  catch(e){ if(e.status===400||e.status===401||e.status===403){ store(null); } throw e; }
}
async function signOut(){ try{ const t=await token(); await fetch(cfg.supabaseUrl+'/auth/v1/logout',{method:'POST',headers:hdr(t)}); }catch(e){} store(null); }
async function rest(path,opts={}){ const t=await token(); return j(cfg.supabaseUrl+'/rest/v1/'+path,{...opts,headers:{...hdr(t),...(opts.headers||{})}}); }
async function pull(){ const r=await rest('family_snapshots?select=data,updated_at&user_id=eq.'+encodeURIComponent(sess.user.id)); return r&&r[0]||null; }
async function push(data){ const r=await rest('family_snapshots?on_conflict=user_id',{method:'POST',headers:{prefer:'resolution=merge-duplicates,return=representation'},body:JSON.stringify({user_id:sess.user.id,data,schema_version:data.v||1})}); return r&&r[0]||null; }
async function deleteSnapshot(){ await rest('family_snapshots?user_id=eq.'+encodeURIComponent(sess.user.id),{method:'DELETE'}); }
async function subscription(){ const r=await rest('subscriptions?select=status,current_period_end,cancel_at_period_end&user_id=eq.'+encodeURIComponent(sess.user.id)); return r&&r[0]||null; }
async function api(path,method,body){ const t=await token(); const r=await fetch(path,{method:method||'POST',headers:{authorization:'Bearer '+t,'content-type':'application/json'},body:body?JSON.stringify(body):undefined}); let b=null; try{ b=await r.json(); }catch(e){} if(!r.ok) throw new Error((b&&b.error)||('HTTP '+r.status)); return b; }
async function deleteAccount(){ const b=await api('/api/account','DELETE',{confirm:'DELETE'}); store(null); return b; }
window.Cloud={init,configured,billing,user,signUp,signIn,signOut,recover,pull,push,deleteSnapshot,subscription,publicRelease:()=>pub,pricing:()=>pricing,checkout:plan=>api('/api/checkout','POST',{plan}),portal:()=>api('/api/portal'),deleteAccount};
})();
