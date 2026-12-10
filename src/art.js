// Original, locally bundled illustrations (SVG strings). No external assets, no characters from any franchise.
(function(root){
const C={cream:'#FFF4DF',honey:'#F3CB68',peach:'#E9A99D',sage:'#A6C5A0',blue:'#B3CDE7',lav:'#C7B6DD',ink:'#4A3426'};
const st=`stroke="${C.ink}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"`;
const bunting=(y=18)=>`<path d="M0 ${y} Q180 ${y+22} 360 ${y}" fill="none" ${st}/>`+[30,80,130,180,230,280,330].map((x,i)=>{const yy=y+ (Math.sin((x/360)*Math.PI)*16)+2;return `<path d="M${x-14} ${yy} L${x+14} ${yy} L${x} ${yy+26}Z" fill="${[C.honey,C.peach,C.blue,C.sage,C.lav][i%5]}" ${st}/>`}).join('');
const sun=(x,y,r)=>`<g>${Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return `<line x1="${x+Math.cos(a)*(r+6)}" y1="${y+Math.sin(a)*(r+6)}" x2="${x+Math.cos(a)*(r+16)}" y2="${y+Math.sin(a)*(r+16)}" ${st}/>`}).join('')}<circle cx="${x}" cy="${y}" r="${r}" fill="${C.honey}" ${st}/><circle cx="${x-r*.35}" cy="${y-r*.1}" r="2.4" fill="${C.ink}"/><circle cx="${x+r*.35}" cy="${y-r*.1}" r="2.4" fill="${C.ink}"/><path d="M${x-r*.35} ${y+r*.3} Q${x} ${y+r*.65} ${x+r*.35} ${y+r*.3}" fill="none" ${st}/></g>`;
const cloud=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 30 C-14 30 -16 10 0 7 C0 -8 24 -10 30 3 C42 -6 62 6 56 22 C66 26 62 38 50 38 L6 38 C-4 38 -6 32 0 30Z" fill="#fff" ${st}/></g>`;
// Carpet time: young/mid children
function carpet(){ return `<svg viewBox="0 0 360 210" role="img" aria-hidden="true" focusable="false">
 <rect width="360" height="210" fill="${C.cream}"/>${bunting()}${sun(52,70,20)}${cloud(250,48,1)}${cloud(150,78,.7)}
 <g><rect x="262" y="76" width="74" height="70" rx="6" fill="#fff" ${st}/><line x1="262" y1="111" x2="336" y2="111" ${st}/>${[[268,C.honey],[281,C.peach],[294,C.blue],[307,C.sage],[320,C.lav]].map(([x,c])=>`<rect x="${x}" y="88" width="10" height="21" rx="2" fill="${c}" ${st}/>`).join('')}${[[268,C.lav],[283,C.sage],[298,C.honey],[313,C.blue]].map(([x,c])=>`<rect x="${x}" y="123" width="12" height="21" rx="2" fill="${c}" ${st}/>`).join('')}</g>
 <ellipse cx="180" cy="168" rx="170" ry="38" fill="${C.peach}" ${st}/><ellipse cx="180" cy="168" rx="134" ry="29" fill="${C.honey}" ${st}/><ellipse cx="180" cy="168" rx="98" ry="21" fill="${C.sage}" ${st}/><ellipse cx="180" cy="168" rx="62" ry="13" fill="${C.blue}" ${st}/><ellipse cx="180" cy="168" rx="28" ry="6" fill="${C.lav}" ${st}/>
 <rect x="42" y="128" width="40" height="30" rx="14" fill="${C.lav}" ${st}/><rect x="282" y="146" width="44" height="30" rx="14" fill="${C.sage}" ${st}/>
 <rect x="100" y="134" width="22" height="22" rx="4" fill="${C.honey}" ${st}/><circle cx="246" cy="146" r="11" fill="${C.peach}" ${st}/><path d="M150 150 L168 150 L159 134Z" fill="${C.blue}" ${st}/>
 <path d="M30 40l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z" fill="${C.honey}" ${st} transform="translate(300 10) scale(.8)"/></svg>`; }
// Quiet sunrise: teens (more muted, less childlike)
function sunrise(){ return `<svg viewBox="0 0 360 210" role="img" aria-hidden="true" focusable="false"><rect width="360" height="210" fill="${C.cream}"/>
 <circle cx="180" cy="128" r="46" fill="${C.honey}" ${st}/>${[0,1,2,3,4].map(i=>{const a=Math.PI+(i+.5)*Math.PI/5;return `<line x1="${180+Math.cos(a)*58}" y1="${128+Math.sin(a)*58}" x2="${180+Math.cos(a)*74}" y2="${128+Math.sin(a)*74}" ${st}/>`}).join('')}
 <path d="M0 150 Q70 118 140 150 T280 148 T360 140 V210 H0Z" fill="${C.blue}" ${st}/><path d="M0 176 Q90 146 180 176 T360 170 V210 H0Z" fill="${C.lav}" ${st}/><path d="M0 198 Q100 176 200 198 T360 194 V210 H0Z" fill="${C.sage}" ${st}/>
 ${[[40,30],[90,52],[300,34],[330,70]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.5" fill="${C.ink}"/>`).join('')}</svg>`; }
// Reading nook: parent corner
function nook(){ return `<svg viewBox="0 0 360 210" role="img" aria-hidden="true" focusable="false"><rect width="360" height="210" fill="${C.cream}"/>
 <rect x="236" y="22" width="86" height="86" rx="43" fill="${C.blue}" ${st}/><line x1="279" y1="22" x2="279" y2="108" ${st}/><line x1="236" y1="65" x2="322" y2="65" ${st}/><path d="M296 46a10 10 0 1 0 8 14 8 8 0 0 1-8-14z" fill="${C.honey}" ${st}/>
 <path d="M70 30 Q40 30 40 66" fill="none" ${st}/><ellipse cx="46" cy="86" rx="22" ry="12" fill="${C.honey}" opacity=".5"/><path d="M26 96 L66 96 L58 70 Q46 62 34 70Z" fill="${C.honey}" ${st}/><line x1="46" y1="96" x2="46" y2="176" ${st}/><ellipse cx="46" cy="178" rx="16" ry="5" fill="${C.ink}"/>
 <ellipse cx="180" cy="188" rx="160" ry="20" fill="${C.peach}" ${st}/><ellipse cx="180" cy="188" rx="120" ry="14" fill="${C.honey}" ${st}/>
 <path d="M104 164 q0-52 40-52 h50 q40 0 40 52 v18 H104z" fill="${C.lav}" ${st}/><rect x="96" y="142" width="26" height="42" rx="12" fill="${C.lav}" ${st}/><rect x="216" y="142" width="26" height="42" rx="12" fill="${C.lav}" ${st}/><rect x="122" y="150" width="94" height="30" rx="10" fill="#E4DCEF" ${st}/>
 <rect x="150" y="124" width="22" height="26" rx="6" fill="${C.sage}" ${st} transform="rotate(-8 161 137)"/>
 <g transform="translate(262 150)"><rect x="0" y="22" width="60" height="12" rx="3" fill="${C.peach}" ${st}/><rect x="4" y="10" width="52" height="12" rx="3" fill="${C.honey}" ${st}/><rect x="8" y="-2" width="44" height="12" rx="3" fill="${C.blue}" ${st}/></g>
 <g transform="translate(300 100)"><path d="M0 40 L24 40 L20 64 L4 64Z" fill="${C.peach}" ${st}/><path d="M12 40 C0 26 -2 12 12 2 C26 12 24 26 12 40z" fill="${C.sage}" ${st}/></g></svg>`; }
const scene=(kind)=>({carpet,sunrise,nook})[kind]();
const api={C,scene,carpet,sunrise,nook,sun,cloud};
if(typeof module!=='undefined') module.exports=api; else root.Art=api;
})(typeof window!=='undefined'?window:globalThis);
