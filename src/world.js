// Gimme a Minute — the procedural "world" illustrations (paper, felt, crayon). Original art, generated in code: no external assets.
// REPLACEABLE ART: the app only calls World.get(room, age, orient) and reads {svg,w,h,hot,feel}. To swap in hand-made art, call
// World.register(name, {'gathering.young.portrait':{svg,w,h,hot,feel}, ...}); registered scenes win over generated ones. See docs/ILLUSTRATION-PACKS.md.
(function(root){
'use strict';
const PAL={
 young:{wall:'#BFE3F2',floor:'#F2C98A',ink:'#4A3426',sw:5,a1:'#F58C78',a2:'#F6C945',a3:'#7DBAEA',a4:'#6DBE6A',a5:'#B592E0',paper:'#FFFBEF',board:'#2F6B57',sky:'#BFE3F2',hill:'#8FD08A',wood:'#C99A63'},
 older:{wall:'#9DC1B8',floor:'#B9824F',ink:'#3B2B22',sw:3,a1:'#E0806A',a2:'#D9A441',a3:'#8FAAD4',a4:'#8DBB8E',a5:'#B59AC9',paper:'#F6ECD6',board:'#244B45',sky:'#CFE6EA',hill:'#6E9A6A',wood:'#B78A57'},
 teen:{wall:'#2A3342',floor:'#3A3340',ink:'#10141B',sw:2,a1:'#C58B86',a2:'#D9A25F',a3:'#7F95B0',a4:'#8FA98B',a5:'#A593B8',paper:'#E9E1D0',board:'#1E2530',sky:'#141A26',hill:'#33473F',wood:'#8A6A4A'}
};
const CH='#F4F0E6', DK='#10141B';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const f1=n=>Math.round(n*10)/10;
function mk(W,H,age){
  const s={W,H,age,P:PAL[age],art:[],lab:[],hot:[],feel:null};
  const P=s.P;
  s.a=(...x)=>{ s.art.push(...x); };
  s.R=(x,y,w,h,f,o={})=>{ const r=o.r||0,sw=o.sw==null?P.sw:o.sw; let t='';
    if(o.sh!==false) t+=`<rect x="${x+3}" y="${y+4}" width="${w}" height="${h}" rx="${r}" fill="#000" opacity=".17"/>`;
    t+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${P.ink}" stroke-width="${sw}" stroke-linejoin="round"${o.filt?` filter="url(#${o.filt})"`:''}/>`;
    if(o.pat) t+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#${o.pat})" opacity=".4"/>`;
    if(o.stitch) t+=`<rect x="${x+6}" y="${y+6}" width="${w-12}" height="${h-12}" rx="${Math.max(0,r-4)}" fill="none" stroke="${P.paper}" stroke-width="2" stroke-dasharray="5 4" opacity=".9"/>`;
    s.a(t); };
  s.E=(cx,cy,rx,ry,f,o={})=>{ const sw=o.sw==null?P.sw:o.sw; let t='';
    if(o.sh!==false) t+=`<ellipse cx="${cx+3}" cy="${cy+4}" rx="${rx}" ry="${ry}" fill="#000" opacity=".17"/>`;
    t+=`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" stroke="${P.ink}" stroke-width="${sw}"${o.filt?` filter="url(#${o.filt})"`:''}/>`;
    if(o.pat) t+=`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${o.pat})" opacity=".4"/>`;
    if(o.stitch) t+=`<ellipse cx="${cx}" cy="${cy}" rx="${rx-8}" ry="${ry-6}" fill="none" stroke="${P.paper}" stroke-width="2" stroke-dasharray="6 5"/>`;
    s.a(t); };
  s.PA=(d,f,o={})=>{ const sw=o.sw==null?P.sw:o.sw; let t='';
    if(o.sh) t+=`<path d="${d}" transform="translate(3 4)" fill="#000" opacity=".17"/>`;
    t+=`<path d="${d}" fill="${f}" stroke="${P.ink}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;
    if(o.pat) t+=`<path d="${d}" fill="url(#${o.pat})" opacity=".4"/>`;
    s.a(t); };
  s.L=(x1,y1,x2,y2,o={})=>{ s.a(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.col||P.ink}" stroke-width="${o.sw||P.sw}" stroke-linecap="round" opacity="${o.op==null?1:o.op}"/>`); };
  s.g=(x,y,k,fn)=>{ const i=s.art.length; fn(); s.art.splice(i,0,`<g transform="translate(${x} ${y}) scale(${k})">`); s.art.push('</g>'); };
  // labels: paper tags (not wobbled so text stays crisp)
  s.tag=(x,y,t,o={})=>{ const lines=String(t).split('\n'),teen=age==='teen',fs=(o.size||14)+(teen?3:0),font=teen?'Caveat':'Fredoka';
    const w=o.w||Math.max(...lines.map(l=>l.length))*fs*.56+20,h=lines.length*(fs+3)+9;
    s.lab.push(`<rect x="${f1(x-w/2)}" y="${f1(y-h/2)}" width="${f1(w)}" height="${h}" rx="${teen?3:9}" fill="${P.paper}" stroke="${P.ink}" stroke-width="${Math.max(2,P.sw*.6)}"/>`);
    lines.forEach((l,i)=>s.lab.push(`<text x="${x}" y="${f1(y-h/2+fs+2+i*(fs+3))}" font-family="${font},system-ui,sans-serif" font-size="${fs}" font-weight="600" fill="${teen?DK:P.ink}" text-anchor="middle">${esc(l)}</text>`)); };
  s.txt=(x,y,t,size,fill,o={})=>{ const font=o.font||(age==='teen'?'Caveat':'Fredoka');
    s.lab.push(`<text x="${x}" y="${y}" font-family="${font},system-ui,sans-serif" font-size="${size}" font-weight="${o.w||600}" fill="${fill||P.ink}" text-anchor="${o.anchor||'middle'}">${esc(t)}</text>`); };
  s.hotspot=(id,go,label,x,y,w,h)=>s.hot.push({id,go,label,x,y,w,h});
  s.svg=()=>`<g filter="url(#wob)">${s.art.join('')}</g><rect width="${W}" height="${H}" fill="#000" filter="url(#grain)" opacity=".26" pointer-events="none"/>${s.lab.join('')}`;
  return s;
}
// ---- shared props ----
function shell(s,hy,pat){ const P=s.P,W=s.W,H=s.H,wp={young:'dots',older:'stripes',teen:null}[s.age];
  s.a(`<rect width="${W}" height="${hy}" fill="${P.wall}"/>`); if(wp&&pat!==false) s.a(`<rect width="${W}" height="${hy}" fill="url(#${wp})"/>`);
  s.a(`<rect y="${hy}" width="${W}" height="${H-hy}" fill="${P.floor}"/>`);
  const step=s.age==='teen'?40:44; for(let y=hy+step;y<H;y+=step) s.a(`<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="${P.ink}" stroke-opacity=".14" stroke-width="3"/>`);
  s.a(`<rect y="${hy-10}" width="${W}" height="12" fill="${s.age==='teen'?'#4A4250':P.paper}" stroke="${P.ink}" stroke-width="${P.sw}"/>`); }
function icon(s,k,cx,cy,r,col){ const P=s.P; col=col||P.paper; let o=''; const sw2=Math.max(2,P.sw*.7);
  if(k==='wheel'){ o+=`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${col}" stroke="${P.ink}" stroke-width="${sw2}"/>`; for(let i=0;i<6;i++){ const a=i/6*Math.PI*2; o+=`<line x1="${cx}" y1="${cy}" x2="${f1(cx+Math.cos(a)*r)}" y2="${f1(cy+Math.sin(a)*r)}" stroke="${P.ink}" stroke-width="2"/>`; } o+=`<circle cx="${cx}" cy="${cy}" r="${r*.2}" fill="${P.ink}"/>`; }
  else if(k==='book') o+=`<path d="M${cx-r} ${cy-r*.6}L${cx} ${cy-r*.4}L${cx+r} ${cy-r*.6}V${cy+r*.7}L${cx} ${cy+r*.9}L${cx-r} ${cy+r*.7}Z" fill="${col}" stroke="${P.ink}" stroke-width="${sw2}" stroke-linejoin="round"/><line x1="${cx}" y1="${cy-r*.4}" x2="${cx}" y2="${cy+r*.9}" stroke="${P.ink}" stroke-width="2"/>`;
  else if(k==='flower'){ for(let i=0;i<5;i++){ const a=i/5*Math.PI*2-1.57; o+=`<circle cx="${f1(cx+Math.cos(a)*r*.5)}" cy="${f1(cy-r*.15+Math.sin(a)*r*.5)}" r="${f1(r*.38)}" fill="${col}" stroke="${P.ink}" stroke-width="2"/>`; } o+=`<circle cx="${cx}" cy="${cy-r*.15}" r="${f1(r*.25)}" fill="${P.a2}" stroke="${P.ink}" stroke-width="2"/><line x1="${cx}" y1="${cy+r*.4}" x2="${cx}" y2="${cy+r}" stroke="${P.ink}" stroke-width="3"/>`; }
  else if(k==='brush') o+=`<line x1="${cx-r}" y1="${cy+r}" x2="${cx+r*.5}" y2="${cy-r*.5}" stroke="${P.ink}" stroke-width="5" stroke-linecap="round"/><circle cx="${f1(cx+r*.7)}" cy="${f1(cy-r*.7)}" r="${f1(r*.42)}" fill="${col}" stroke="${P.ink}" stroke-width="2"/>`;
  else if(k==='key') o+=`<circle cx="${f1(cx-r*.4)}" cy="${cy}" r="${f1(r*.45)}" fill="${col}" stroke="${P.ink}" stroke-width="2.5"/><line x1="${cx}" y1="${cy}" x2="${cx+r}" y2="${cy}" stroke="${P.ink}" stroke-width="4" stroke-linecap="round"/><line x1="${f1(cx+r*.6)}" y1="${cy}" x2="${f1(cx+r*.6)}" y2="${f1(cy+r*.4)}" stroke="${P.ink}" stroke-width="3"/><line x1="${cx+r}" y1="${cy}" x2="${cx+r}" y2="${f1(cy+r*.4)}" stroke="${P.ink}" stroke-width="3"/>`;
  s.a(o); }
function sunny(s,cx,cy,r){ const P=s.P;
  for(let i=0;i<12;i++){ const a=i/12*Math.PI*2; s.L(f1(cx+Math.cos(a)*r*1.15),f1(cy+Math.sin(a)*r*1.15),f1(cx+Math.cos(a)*r*1.5),f1(cy+Math.sin(a)*r*1.5),{sw:4,col:P.a2}); }
  s.E(cx,cy,r,r,P.a2);
  for(let i=0;i<12;i++){ const a=i/12*Math.PI*2; s.L(f1(cx+Math.cos(a)*r*.78),f1(cy+Math.sin(a)*r*.78),f1(cx+Math.cos(a)*r*.9),f1(cy+Math.sin(a)*r*.9),{sw:2,op:.5}); }
  s.a(`<circle cx="${f1(cx-r*.33)}" cy="${f1(cy-r*.1)}" r="${f1(r*.09)}" fill="${P.ink}"/><circle cx="${f1(cx+r*.33)}" cy="${f1(cy-r*.1)}" r="${f1(r*.09)}" fill="${P.ink}"/><path d="M${f1(cx-r*.35)} ${f1(cy+r*.25)}Q${cx} ${f1(cy+r*.6)} ${f1(cx+r*.35)} ${f1(cy+r*.25)}" fill="none" stroke="${P.ink}" stroke-width="3.5" stroke-linecap="round"/><circle cx="${f1(cx-r*.55)}" cy="${f1(cy+r*.2)}" r="${f1(r*.12)}" fill="${P.a1}" opacity=".5"/><circle cx="${f1(cx+r*.55)}" cy="${f1(cy+r*.2)}" r="${f1(r*.12)}" fill="${P.a1}" opacity=".5"/>`); }
function plant(s,x,y,k,pot){ const P=s.P; k=k||1; pot=pot||P.a1;
  [[-40,46],[-12,58],[14,54],[38,44]].forEach(([ang,l])=>{ const a=(ang-90)*Math.PI/180,ex=x+Math.cos(a)*l*k,ey=y-12*k+Math.sin(a)*l*k;
    s.PA(`M${x} ${y-8*k}Q${f1((x+ex)/2-8*k)} ${f1((y+ey)/2)} ${f1(ex)} ${f1(ey)}Q${f1((x+ex)/2+10*k)} ${f1((y+ey)/2+4)} ${x} ${y-8*k}Z`,P.a4,{sw:Math.max(2,P.sw*.7)}); });
  s.PA(`M${x-16*k} ${y-8*k}H${x+16*k}L${x+12*k} ${y+22*k}H${x-12*k}Z`,pot,{sh:true}); }
function shelf(s,x,y,w,h,rows,frame){ const P=s.P; s.R(x,y,w,h,frame||P.a5,{r:4}); const rh=(h-12)/rows,cols=[P.a1,P.a2,P.a3,P.a4,'#F4EBD6'];
  for(let i=0;i<rows;i++){ const yy=y+6+i*rh; s.R(x+6,yy,w-12,rh-4,s.age==='teen'?'#232A38':P.paper,{r:2,sw:Math.max(2,P.sw*.6),sh:false}); let bx=x+10,k=0;
    while(bx<x+w-24){ const bw=12+((k*5+i*3)%9),bh=rh*(.5+((k*7+i)%4)*.1); s.R(bx,yy+rh-4-bh,bw,bh,cols[(k+i)%5],{r:2,sw:Math.max(1.5,P.sw*.55),sh:false}); bx+=bw+3; k++; } } }
function rug(s,cx,cy,rx,ry,cols,rings){ rings=rings||3; for(let i=0;i<rings;i++){ const k=1-i*.16; s.E(cx,cy,rx*k,ry*k,cols[i%cols.length],{sw:Math.max(2,s.P.sw*(i?.6:1)),sh:i===0,filt:'fuzz',stitch:i===0}); } }
function beanbag(s,cx,cy,w,h,col){ s.PA(`M${cx-w/2} ${cy+h/2}C${cx-w/2-6} ${cy-h/3} ${cx-w/4} ${cy-h/2} ${cx} ${cy-h/2}S${cx+w/2+6} ${cy-h/3} ${cx+w/2} ${cy+h/2}Z`,col,{sh:true,pat:'hatch'}); }
function lamp(s,x,y,h,col){ s.L(x,y,x,y+h); s.PA(`M${x-22} ${y}L${x-14} ${y-34}H${x+14}L${x+22} ${y}Z`,col,{sh:true}); s.E(x,y+h+2,20,5,s.P.ink,{sh:false}); }
function cloud(s,x,y,k,fill){ s.PA(`M${x+60*k} ${y+150*k}C${x+22*k} ${y+150*k} ${x+12*k} ${y+106*k} ${x+44*k} ${y+96*k} ${x+38*k} ${y+58*k} ${x+86*k} ${y+40*k} ${x+108*k} ${y+64*k} ${x+124*k} ${y+30*k} ${x+182*k} ${y+36*k} ${x+188*k} ${y+80*k} ${x+226*k} ${y+70*k} ${x+246*k} ${y+108*k} ${x+220*k} ${y+134*k} ${x+214*k} ${y+152*k} ${x+200*k} ${y+150*k} ${x+192*k} ${y+150*k}Z`,fill||'#FFFFFF',{sh:true}); }
function door(s,x,y,w,h,col,ic,label,hot,o){ const P=s.P,a=s.age; o=o||{};
  if(a==='young'){ s.PA(`M${x} ${y+h}V${y+w/2}A${w/2} ${w/2} 0 0 1 ${x+w} ${y+w/2}V${y+h}Z`,col,{sh:true});
    if(h>150){ s.R(x+10,y+w/2+30,w-20,h*.28,col,{r:8,sw:3,sh:false,pat:'hatch'}); s.R(x+10,y+w/2+30+h*.28+14,w-20,h*.2,col,{r:8,sw:3,sh:false,pat:'hatch'}); }
    s.E(x+w-14,y+h*.58,7,7,P.a2,{sw:3,sh:false}); icon(s,ic,x+w/2,y+w/2+2,w*.2); }
  else if(a==='older'){ s.R(x,y,w,h,col,{r:6}); for(let i=1;i<4;i++) s.L(x+i*w/4,y,x+i*w/4,y+h,{sw:2,op:.45}); s.E(x+w/2,y+h*.3,w*.22,w*.22,P.sky); icon(s,ic,x+w/2,y+h*.62,w*.17,P.paper); s.E(x+w-12,y+h*.62,5,5,P.a2,{sw:2,sh:false}); }
  else { s.R(x,y,w,h,col,{r:2}); s.R(x+8,y+10,w-16,h-20,col,{r:1,sw:1.5,sh:false}); s.E(x+w-14,y+h*.55,4,4,'#D9A25F',{sw:1.5,sh:false}); s.R(x+w/2-14,y+h*.18,28,14,'#D9A25F',{r:1,sw:1.5,sh:false}); }
  if(label) s.tag(x+w/2,o.tagy!=null?o.tagy:y+h+22,label,{w:o.lw,size:o.size||13});
  if(hot) s.hotspot(hot[0],hot[1],hot[2]||o.label||String(label).replace(/\n/g,' '),x-4,y-4,w+8,h+8); }
function window_(s,x,y,w,h){ const P=s.P,a=s.age;
  if(a==='young'){ s.PA(`M${x} ${y+h}V${y+w/2}A${w/2} ${w/2} 0 0 1 ${x+w} ${y+w/2}V${y+h}Z`,'#BFE3F2',{sw:P.sw+1,sh:true}); s.a(`<circle cx="${x+w*.3}" cy="${y+h*.3}" r="${w*.12}" fill="${P.a2}" stroke="${P.ink}" stroke-width="3"/>`); cloud(s,x+w*.45,y+h*.18,.16);
    s.PA(`M${x} ${y+h}q${w*.3} -${h*.25} ${w*.55} -${h*.08}t${w*.45} -${h*.12}V${y+h}Z`,P.hill); s.L(x+w/2,y+w/2,x+w/2,y+h,{sw:4}); }
  else if(a==='older'){ s.R(x,y,w,h,'#CFE6EA',{r:4,sw:P.sw+1}); s.L(x+w/2,y,x+w/2,y+h); s.L(x,y+h/2,x+w,y+h/2); s.PA(`M${x} ${y+h}q${w*.3} -${h*.3} ${w*.55} -${h*.1}t${w*.45} -${h*.15}V${y+h}Z`,P.hill); s.R(x-18,y,16,h,P.a4,{r:2,sw:2.5}); s.R(x+w+2,y,16,h,P.a4,{r:2,sw:2.5}); s.R(x-6,y+h,w+12,12,'#B78A57',{r:2}); }
  else { s.R(x,y,w,h,'#141A26',{r:2,sw:P.sw+1}); [[.2,.2],[.5,.12],[.7,.3],[.85,.15],[.35,.4]].forEach(([u,v])=>s.a(`<circle cx="${f1(x+w*u)}" cy="${f1(y+h*v)}" r="1.8" fill="#E9E1D0"/>`)); s.a(`<circle cx="${f1(x+w*.75)}" cy="${f1(y+h*.22)}" r="${f1(Math.min(w,h)*.07)}" fill="#E9E1D0"/>`);
    s.PA(`M${x} ${y+h}V${f1(y+h*.78)}h${f1(w*.12)}v-${f1(h*.1)}h${f1(w*.1)}v${f1(h*.12)}h${f1(w*.14)}v-${f1(h*.2)}h${f1(w*.12)}v${f1(h*.2)}h${f1(w*.2)}v-${f1(h*.08)}h${f1(w*.12)}v${f1(h*.08)}h${f1(w*.2)}V${y+h}Z`,'#232C3C',{sw:1.5}); for(let i=1;i<3;i++) s.L(x+i*w/3,y,x+i*w/3,y+h,{sw:2}); s.L(x,y+h*.5,x+w,y+h*.5,{sw:2}); } }
function table(s,cx,cy,rx){ const P=s.P,w=s.age==='teen'?'#4A4250':P.wood; [-1,1].forEach(d=>s.E(cx+d*rx*.95,cy+rx*.18,rx*.2,rx*.13,P.a1,{sw:Math.max(2,P.sw*.7),sh:false})); s.R(cx-6,cy+2,12,rx*.38,w,{sw:Math.max(2,P.sw*.7),sh:false}); s.E(cx,cy,rx,rx*.3,s.age==='teen'?'#6A5A44':'#E4C99A'); s.E(cx,cy,rx*.7,rx*.2,P.paper,{sw:2,sh:false,pat:'hatch'}); }
function basket(s,cx,cy,k){ const P=s.P; s.g(cx,cy,k,()=>{ s.PA('M-34 0Q-40 34 -26 42H26Q40 34 34 0Z',s.age==='teen'?'#8A6A4A':'#D9A870',{sh:true,pat:'hatch'}); s.PA('M-34 0Q0 -58 34 0',s.age==='teen'?'#8A6A4A':'#D9A870',{sw:Math.max(2,P.sw*.8)}); s.E(0,2,34,8,P.paper,{sw:Math.max(2,P.sw*.7),sh:false}); s.PA('M-16 0Q-10 -26 2 -10',P.a1,{sw:3}); s.R(-4,-24,14,22,P.a2,{r:3,sw:2.5,sh:false}); s.PA('M14 0Q22 -18 28 -4',P.a3,{sw:3}); }); }
function bunting(s,W,y,n){ const P=s.P,cols=[P.a1,P.a2,P.a3,P.a4]; s.L(0,y,W,y,{sw:3}); for(let i=0;i<n;i++){ const x=(i+.5)*W/n; s.PA(`M${f1(x-17)} ${y}L${f1(x+17)} ${y}L${f1(x)} ${y+42}Z`,cols[i%4],{sw:2}); } }
// ---- Gathering Room (hub + emotional check-in; the check-in faces/notes/chips are HTML buttons placed in scene.feel) ----
function gathering(age,orient){
  const P=PAL[age],land=orient==='landscape',W=land?1280:390,H=land?720:760,s=mk(W,H,age),T=age==='teen',Y=age==='young',O=age==='older';
  const dr=(x,y,w,h,c,ic,lab,id,go,o)=>door(s,x,y,w,h,c,ic,lab,[id,go],o);
  if(!land){
    if(Y){ shell(s,470); s.R(20,24,250,96,P.board,{r:6,sw:P.sw+2}); s.txt(145,72,'How are you today?',24,CH); s.txt(145,98,'Tap a face on the rug',13,CH,{w:400});
      dr(296,36,74,84,P.a5,'key','Grown-ups','door-grown','grown',{lw:96,tagy:140,size:12});
      [['Making\nRoom',P.a1,'brush','make'],['Reflection\nNook',P.a5,'book','nook'],['Quiet\nGarden',P.a4,'flower','calm'],['Activity\nRoom',P.a2,'wheel','reset']].forEach((d,i)=>dr(14+i*96,196,76,262,d[1],d[2],d[0],'door-'+d[3],d[3],{lw:90,tagy:492}));
      rug(s,195,650,184,98,[P.a3,P.a2,P.a1]); s.feel={x:34,y:606,w:322,h:104};
      table(s,70,566,56); s.tag(70,604,'Together',{w:92}); s.hotspot('obj-together','together','Together: family table',10,520,130,100);
      basket(s,322,556,.95); s.tag(322,604,'I need…',{w:84}); s.hotspot('obj-needs','needs','I need something: the needs basket',270,500,104,112);
      sunny(s,195,560,26); }
    else if(O){ s.a(`<rect width="390" height="760" fill="${P.wall}"/><rect width="390" height="760" fill="url(#stripes)"/>`); bunting(s,390,20,8);
      s.R(0,252,390,16,'#B78A57',{r:0}); s.R(0,520,390,240,P.floor,{r:0,sh:false}); for(let y=560;y<760;y+=44) s.L(0,y,390,y,{sw:3,col:P.ink,op:.14}); s.L(0,520,390,520);
      s.PA('M14 250L88 118L162 250Z',P.a5,{sh:true,pat:'hatch'}); s.PA('M62 250L88 168L114 250Z','#2A2230',{sw:2}); beanbag(s,52,236,56,26,P.a2); s.tag(88,100,'Reflection\nNook',{w:96}); s.hotspot('door-nook','nook','Reflection Nook',10,104,156,148);
      s.R(214,196,150,16,P.wood,{r:2}); s.R(222,212,10,40,P.wood,{sh:false}); s.R(346,212,10,40,P.wood,{sh:false}); s.R(224,128,130,56,'#D9C7A0',{r:3,pat:'hatch'}); [P.a1,P.a3,P.a2,P.a4].forEach((c,i)=>s.R(234+i*30,140,22,32,c,{r:2,sw:2,sh:false})); icon(s,'brush',342,176,14); s.tag(290,100,'Making\nRoom',{w:88}); s.hotspot('door-make','make','Making Room',214,104,152,148);
      [180,208].forEach(x=>s.L(x,252,x,520,{sw:5})); for(let y=272;y<520;y+=26) s.L(180,y,208,y,{sw:4});
      dr(12,330,76,190,P.a3,'key','Grown-ups\nRoom','door-grown','grown',{lw:86,tagy:306,size:12}); dr(296,330,84,190,P.a4,'flower','Quiet\nGarden','door-calm','calm',{lw:90,tagy:306});
      s.R(100,290,196,150,'#C99A63',{r:6,sw:P.sw+1,pat:'hatch'}); s.txt(198,312,'How are you today?',14,'#3B2B22'); s.feel={x:106,y:322,w:184,h:112};
      s.E(195,632,118,60,P.a3,{filt:'fuzz',stitch:true}); s.E(195,632,92,44,P.a2,{sh:false,filt:'fuzz'}); for(let i=0;i<6;i++){ const a=i/6*Math.PI*2; s.L(195,632,f1(195+Math.cos(a)*92),f1(632+Math.sin(a)*44),{sw:2,op:.6}); } s.E(195,632,22,13,P.paper,{sw:2}); s.tag(195,694,'Activity Room',{w:130}); s.hotspot('door-reset','reset','Activity Room',70,584,250,110);
      table(s,66,590,50); s.tag(66,630,'Together',{w:92}); s.hotspot('obj-together','together','Together: family table',8,540,120,100);
      basket(s,330,590,.9); s.tag(330,632,'I need…',{w:84}); s.hotspot('obj-needs','needs','I need something: the supplies crate',284,536,104,110); }
    else { shell(s,560,false); window_(s,24,20,342,176); s.txt(24,224,"how's today feeling?",22,CH,{anchor:'start',w:500}); s.a(`<path d="M20 232Q195 250 370 232" fill="none" stroke="${CH}" stroke-width="2"/>`); s.feel={x:20,y:240,w:350,h:96};
      dr(14,346,66,214,'#3F4A66',null,'Grown-ups','door-grown','grown',{lw:84,tagy:384,size:13}); s.R(28,440,38,46,'#1B2230',{r:2,sw:2}); icon(s,'key',44,464,12,'#D9A25F');
      beanbag(s,160,534,100,70,'#7F95B0'); lamp(s,226,420,130,'#D9A25F'); s.tag(150,452,'Reflection\nNook',{w:96}); s.hotspot('door-nook','nook','Reflection Nook',96,400,140,160);
      s.R(236,486,92,10,'#8A6A4A',{r:1}); s.R(242,496,6,64,'#8A6A4A',{sh:false}); s.R(316,496,6,64,'#8A6A4A',{sh:false}); s.R(250,458,56,30,'#E9E1D0',{r:1,sw:1.5,sh:false}); s.tag(278,442,'Making\nRoom',{w:84}); s.hotspot('door-make','make','Making Room',230,412,100,150);
      dr(334,346,46,214,'#2E3B38',null,null,'door-calm','calm',{label:'Quiet Garden'}); s.tag(344,372,'Quiet\nGarden',{w:74}); plant(s,356,552,.8,'#8A6A4A');
      s.R(70,610,250,56,'#4A4250',{r:2}); s.E(195,618,90,18,'#14161C',{sh:false,sw:2}); s.E(195,618,28,7,'#C58B86',{sh:false,sw:1.5}); s.L(270,598,215,614,{sw:3,col:'#D9A25F'}); s.tag(195,690,'Activity Room',{w:140}); s.hotspot('door-reset','reset','Activity Room',70,590,250,90);
      table(s,98,584,46); s.tag(98,618,'Together',{w:84}); s.hotspot('obj-together','together','Together: family table',40,540,120,90);
      basket(s,300,580,.7); s.tag(300,622,'I need…',{w:80}); s.hotspot('obj-needs','needs','I need something: the needs basket',262,530,76,100); }
  } else {
    if(Y){ shell(s,512); s.R(380,22,520,100,P.board,{r:6,sw:P.sw+2}); s.txt(640,70,'How are you today?',34,CH); s.txt(640,100,'Tap a face on the rug, or just come in',16,CH,{w:400});
      dr(1090,40,110,100,P.a5,'key','Grown-ups’ Room','door-grown','grown',{lw:150,tagy:166});
      [[60,'Making Room',P.a1,'brush','make'],[250,'Reflection Nook',P.a5,'book','nook'],[830,'Activity Room',P.a2,'wheel','reset']].forEach(d=>dr(d[0],168,150,344,d[2],d[3],d[1],'door-'+d[4],d[4],{lw:150,tagy:548}));
      dr(486,150,288,362,P.a4,'flower','Quiet Garden','door-calm','calm',{lw:150,tagy:548});
      rug(s,640,622,360,84,[P.a3,P.a2,P.a1]); s.feel={x:330,y:584,w:620,h:76};
      table(s,1120,590,80); s.tag(1120,640,'Together',{w:110}); s.hotspot('obj-together','together','Together: family table',1030,545,180,110);
      basket(s,110,600,1.3); s.tag(110,664,'I need…',{w:110}); s.hotspot('obj-needs','needs','I need something: the needs basket',40,520,150,160); sunny(s,235,596,44); }
    else if(O){ s.a(`<rect width="1280" height="720" fill="${P.wall}"/><rect width="1280" height="720" fill="url(#stripes)"/>`); bunting(s,1280,18,22);
      s.R(0,300,1280,18,'#B78A57'); s.R(0,590,1280,130,P.floor,{r:0,sh:false}); s.L(0,590,1280,590);
      s.PA('M50 300L190 110L330 300Z',P.a5,{sh:true,pat:'hatch'}); s.PA('M140 300L190 190L240 300Z','#2A2230',{sw:2}); beanbag(s,110,282,100,40,P.a2); s.tag(190,88,'Reflection Nook',{w:150,size:15}); s.hotspot('door-nook','nook','Reflection Nook',50,92,280,210);
      s.R(860,220,300,16,P.wood); s.R(880,236,12,64,P.wood,{sh:false}); s.R(1130,236,12,64,P.wood,{sh:false}); s.R(880,120,260,86,'#D9C7A0',{r:3,pat:'hatch'}); [P.a1,P.a3,P.a2,P.a4].forEach((c,i)=>s.R(896+i*58,134,44,56,c,{r:2,sw:2,sh:false})); s.tag(1010,98,'Making Room',{w:130,size:15}); s.hotspot('door-make','make','Making Room',850,104,320,200);
      [560,596].forEach(x=>s.L(x,300,x,590,{sw:6})); for(let y=322;y<590;y+=28) s.L(560,y,596,y,{sw:4});
      dr(40,380,110,210,P.a3,'key','Grown-ups’ Room','door-grown','grown',{lw:140,tagy:356}); dr(1090,350,130,240,P.a4,'flower','Quiet Garden','door-calm','calm',{lw:140,tagy:326});
      s.R(230,330,330,230,'#C99A63',{r:6,sw:P.sw+1,pat:'hatch'}); s.txt(395,360,'How are you today?',20,'#3B2B22'); s.feel={x:244,y:374,w:302,h:176};
      window_(s,640,340,330,200);
      s.E(830,656,210,56,P.a3,{filt:'fuzz',stitch:true}); s.E(830,656,160,42,P.a2,{sh:false,filt:'fuzz'}); for(let i=0;i<6;i++){ const a=i/6*Math.PI*2; s.L(830,656,f1(830+Math.cos(a)*160),f1(656+Math.sin(a)*42),{sw:2,op:.6}); } s.E(830,656,30,12,P.paper,{sw:2}); s.tag(830,702,'Activity Room',{w:150}); s.hotspot('door-reset','reset','Activity Room',630,616,400,100);
      table(s,420,640,70); s.tag(420,686,'Together',{w:110}); s.hotspot('obj-together','together','Together: family table',340,590,160,110);
      basket(s,1110,640,1.1); s.tag(1110,692,'I need…',{w:110}); s.hotspot('obj-needs','needs','I need something: the supplies crate',1040,580,140,120); }
    else { shell(s,540,false); window_(s,340,36,600,330); s.txt(340,408,"how's today feeling?",26,CH,{anchor:'start',w:500}); s.a(`<path d="M330 420Q640 440 950 420" fill="none" stroke="${CH}" stroke-width="2"/>`); s.feel={x:340,y:430,w:610,h:60};
      dr(40,230,90,310,'#3F4A66',null,'Grown-ups’ Room','door-grown','grown',{lw:140,tagy:205}); s.R(60,390,44,56,'#1B2230',{r:2,sw:2}); icon(s,'key',82,420,14,'#D9A25F');
      beanbag(s,230,490,170,110,'#7F95B0'); lamp(s,330,350,170,'#D9A25F'); s.tag(250,360,'Reflection Nook',{w:160,size:15}); s.hotspot('door-nook','nook','Reflection Nook',150,330,200,210);
      s.R(1000,440,200,12,'#8A6A4A',{r:1}); s.R(1010,452,8,88,'#8A6A4A',{sh:false}); s.R(1182,452,8,88,'#8A6A4A',{sh:false}); s.R(1030,400,90,40,'#E9E1D0',{r:1,sw:1.5}); s.R(1130,410,40,30,'#C58B86',{r:1,sw:1.5}); s.tag(1100,370,'Making Room',{w:130,size:15}); s.hotspot('door-make','make','Making Room',1000,350,200,190);
      dr(1210,230,60,310,'#2E3B38',null,null,'door-calm','calm',{label:'Quiet Garden'}); s.tag(1186,205,'Quiet Garden',{w:124,size:15}); plant(s,1128,540,1.5,'#8A6A4A');
      s.R(420,590,440,70,'#4A4250',{r:2}); s.E(640,600,130,26,'#14161C',{sh:false,sw:2}); s.E(640,600,38,10,'#C58B86',{sh:false,sw:1.5}); s.L(780,578,664,596,{sw:4,col:'#D9A25F'}); s.tag(640,700,'Activity Room',{w:160,size:15}); s.hotspot('door-reset','reset','Activity Room',420,560,440,110);
      table(s,250,640,70); s.tag(250,686,'Together',{w:110}); s.hotspot('obj-together','together','Together: family table',170,590,160,110);
      basket(s,1090,640,1.1); s.tag(1090,692,'I need…',{w:100}); s.hotspot('obj-needs','needs','I need something: the needs basket',1020,580,140,120); }
  }
  return s;
}
// ---- Backdrops for the other rooms (sheet sits over the lower/right part; props live in the visible band) ----
function backdrop(room,age,orient){
  const P=PAL[age],land=orient==='landscape',W=land?1280:390,H=land?720:760,s=mk(W,H,age),Y=age==='young',O=age==='older',T=age==='teen';
  const cx=land?330:195, hy=land?500:440, k=land?1.25:1;
  if(room==='calm'){ s.a(`<rect width="${W}" height="${H}" fill="${T?'#141A26':P.sky}"/>`); if(O) s.a(`<rect width="${W}" height="${H}" fill="url(#stripes)"/>`);
    if(T){ for(let i=0;i<14;i++) s.a(`<circle cx="${f1((i*97+40)%W)}" cy="${f1((i*53+30)%(H*.4))}" r="1.7" fill="#E9E1D0"/>`); s.a(`<circle cx="${land?560:300}" cy="${land?110:90}" r="38" fill="#F3ECD9"/><circle cx="${land?560:300}" cy="${land?110:90}" r="62" fill="#E9E1D0" opacity=".25"/>`); }
    else { sunny(s,land?560:310,land?110:92,38); cloud(s,land?120:20,land?90:70,.55); cloud(s,land?820:200,land?150:130,.4); }
    s.PA(`M0 ${hy-60}Q${W*.25} ${hy-150} ${W*.5} ${hy-70}T${W} ${hy-90}V${H}H0Z`,P.hill); s.PA(`M0 ${hy+20}Q${W*.3} ${hy-50} ${W*.6} ${hy+10}T${W} ${hy-10}V${H}H0Z`,T?'#2D3F38':O?'#5C8A5C':'#6DBE6A');
    for(let i=0;i<(land?9:5);i++){ const x=(i+.5)*W/(land?9:5); icon(s,'flower',f1(x),hy+(i%3)*28,18,[P.a1,P.a2,P.a5][i%3]); } }
  else { shell(s,hy,room!=='grown');
    if(room==='reset'){ window_(s,land?60:24,36,land?260:100,land?250:110); const bx=land?380:150; s.R(bx,34,land?240:216,land?120:96,P.board,{r:6,sw:P.sw+2}); bunting(s,W,14,land?20:8);
      s.g(land?330:195,hy+(land?150:60),land?1.4:1,()=>{ s.E(0,0,150,46,P.a3,{filt:'fuzz',stitch:true}); s.E(0,0,110,34,P.a2,{sh:false,filt:'fuzz'}); for(let i=0;i<6;i++){ const a=i/6*Math.PI*2; s.L(0,0,f1(Math.cos(a)*110),f1(Math.sin(a)*34),{sw:2,op:.6}); } s.E(0,0,22,10,P.paper,{sw:2}); }); }
    if(room==='nook'||room==='too'){ if(Y){ s.PA(`M${cx-130} ${hy}V150A130 130 0 0 1 ${cx+130} 150V${hy}Z`,P.a5,{sh:true,pat:'dots'}); s.PA(`M${cx-100} ${hy}V160A100 100 0 0 1 ${cx+100} 160V${hy}Z`,'#7C5FA8',{pat:'hatch'}); beanbag(s,cx-30,hy-10,150,70,P.a1); }
      else if(O){ s.PA(`M${cx-150} ${hy}L${cx} 36L${cx+150} ${hy}Z`,P.a5,{sh:true,pat:'hatch'}); s.PA(`M${cx-60} ${hy}L${cx} 130L${cx+60} ${hy}Z`,'#2A2230',{sw:2}); beanbag(s,cx-90,hy-14,110,44,P.a2); }
      else { window_(s,cx-120,30,240,land?220:130); beanbag(s,cx-40,hy-30,170,90,'#7F95B0'); lamp(s,cx+130,hy-130,120,'#D9A25F'); }
      shelf(s,land?700:20,land?60:210,land?300:130,land?150:110,2,T?'#4A4250':P.a5); }
    if(room==='make'){ s.R(land?60:20,60,land?400:200,land?150:110,'#D9C7A0',{r:4,pat:'hatch'}); [P.a1,P.a3,P.a2,P.a4,P.a5].forEach((c,i)=>s.R((land?80:34)+i*(land?72:36),(land?80:76),land?52:26,land?100:60,c,{r:2,sw:2,sh:false}));
      s.R(land?60:20,hy-60,land?420:350,22,P.wood,{r:4}); s.R(land?90:50,hy-38,12,50,P.wood,{sh:false}); s.R(land?430:330,hy-38,12,50,P.wood,{sh:false}); icon(s,'brush',land?300:180,hy-84,22,P.a1); shelf(s,land?700:230,land?60:210,land?300:130,land?150:110,2,P.wood); if(Y) sunny(s,land?560:330,100,34); }
    if(room==='grown'){ s.a(`<rect width="${W}" height="${hy-10}" fill="${T?'#2F3646':'#D9CDB3'}"/>`); shelf(s,land?60:20,60,land?300:170,land?170:140,2,'#8A6A4A'); s.R(land?420:214,70,land?150:150,land?130:120,'#E9E1D0',{r:3,pat:'hatch'}); s.R(land?640:20,land?80:230,land?170:170,land?130:110,'#8A8F98',{r:3,pat:'hatch'}); lamp(s,land?880:340,200,70,'#D9A25F'); s.R(land?300:100,hy-70,land?420:230,24,P.wood,{r:4}); }
    if(room==='together'){ window_(s,land?60:24,40,land?240:100,land?240:110); table(s,cx,hy-10,land?150:120); rug(s,cx,hy+(land?150:80),land?260:180,land?70:46,[P.a3,P.a2,P.a1],2); s.R(land?700:236,60,land?200:130,land?130:100,P.board,{r:6,sw:P.sw+2}); } }
  return s;
}
const reg={};
function register(name,scenes){ reg[name]=scenes; }
function get(room,age,orient){ const key=room+'.'+age+'.'+orient; for(const n of Object.keys(reg).reverse()){ const sc=reg[n][key]||reg[n][room+'.'+age]; if(sc) return Object.assign({hot:[],feel:null},sc,{custom:true}); }
  const s=room==='gathering'?gathering(age,orient):backdrop(room,age,orient); const hy={portrait:{young:.62,older:.68,teen:.74},landscape:{young:.71,older:.82,teen:.75}}[orient][age];
  return {svg:s.svg(),w:s.W,h:s.H,hot:s.hot,feel:s.feel,hy,custom:false}; }
// felt faces for the check-in (SVG, no emoji). kind: happy calm sad mad worried tired silly unsure
function face(kind,fill,ink){ const e='<circle cx="19" cy="22" r="2.6" fill="'+ink+'"/><circle cx="35" cy="22" r="2.6" fill="'+ink+'"/>'; let m;
  if(kind==='happy') m='<path d="M18 31Q27 40 36 31" fill="none" stroke="'+ink+'" stroke-width="3" stroke-linecap="round"/>';
  else if(kind==='silly') m='<path d="M17 31Q27 41 37 31Z" fill="'+ink+'"/><path d="M24 36q3 9 6 0" fill="#E9A99D" stroke="'+ink+'" stroke-width="1.6"/>';
  else if(kind==='sad'||kind==='worried') m='<path d="M19 37Q27 30 35 37" fill="none" stroke="'+ink+'" stroke-width="3" stroke-linecap="round"/>'+(kind==='worried'?'<path d="M14 16l8 -3M40 16l-8 -3" stroke="'+ink+'" stroke-width="2.4" stroke-linecap="round"/>':'');
  else if(kind==='mad') m='<path d="M14 14l9 4M40 14l-9 4M20 36h14" stroke="'+ink+'" stroke-width="3" stroke-linecap="round" fill="none"/>';
  else if(kind==='calm') return '<svg viewBox="0 0 54 54" aria-hidden="true" focusable="false"><circle cx="27" cy="27" r="24" fill="'+fill+'" stroke="'+ink+'" stroke-width="2.5"/><path d="M14 22q5 5 10 0M30 22q5 5 10 0M19 34q8 6 16 0" fill="none" stroke="'+ink+'" stroke-width="3" stroke-linecap="round"/></svg>';
  else if(kind==='tired') m='<path d="M14 22h10M30 22h10" stroke="'+ink+'" stroke-width="3" stroke-linecap="round"/><circle cx="27" cy="36" r="3.2" fill="'+ink+'"/>';
  else m='<path d="M14 22h10M30 22h10" stroke="'+ink+'" stroke-width="3" stroke-linecap="round"/><path d="M20 35h14" stroke="'+ink+'" stroke-width="3" stroke-linecap="round"/><path d="M23 42q4 -6 8 0" fill="none" stroke="'+ink+'" stroke-width="2"/>';
  return '<svg viewBox="0 0 54 54" aria-hidden="true" focusable="false"><circle cx="27" cy="27" r="24" fill="'+fill+'" stroke="'+ink+'" stroke-width="2.5" stroke-dasharray="0"/><circle cx="27" cy="27" r="20" fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="3 3" opacity=".8"/>'+e.replace(/y="/g,'y="')+m+'</svg>'; }
const api={PAL,get,register,face,ROOMS:['gathering','reset','nook','calm','make','grown','together','too']};
if(typeof module!=='undefined') module.exports=api; else root.World=api;
})(typeof window!=='undefined'?window:globalThis);
