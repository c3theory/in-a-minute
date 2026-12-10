// Shared helpers for newer browser tests (production CSP, optional /api/config override).
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.join(__dirname,'..');const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const CSP=JSON.parse(fs.readFileSync(path.join(ROOT,'vercel.json'),'utf8')).headers[0].headers.find(h=>h.key==='Content-Security-Policy').value;
const AXE=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
async function start(config={}){
  const server=http.createServer((q,r)=>{let u=q.url.split('?')[0];if(u==='/api/config'){r.writeHead(200,{'content-type':'application/json'});return r.end(JSON.stringify(config))}if(u==='/')u='/index.html';const f=path.join(ROOT,u);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'x','content-security-policy':CSP});fs.createReadStream(f).pipe(r)});
  await new Promise(r=>server.listen(0,r));const base='http://localhost:'+server.address().port+'/';const browser=await chromium.launch();
  return {server,base,browser,async stop(){await browser.close();server.close()}};
}
async function mk(env,opts={}){const ctx=await env.browser.newContext({viewport:{width:390,height:800},...opts});const pg=await ctx.newPage();pg.errs=[];pg.reqs=[];pg.on('pageerror',e=>pg.errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')pg.errs.push(m.text())});pg.on('request',r=>pg.reqs.push(r.url()));return pg}
async function onboard(env,pg,{pin,home=false,kids=[['Sunny','6'],['Moss','13']]}={}){await pg.goto(env.base);await pg.getByRole('button',{name:'Let’s set up'}).click();await pg.getByRole('button',{name:'Next'}).click();for(const [n,b] of kids){await pg.fill('#onbn',n);await pg.selectOption('#onbb',b);await pg.getByRole('button',{name:'Add child'}).click()}await pg.getByRole('button',{name:'Next'}).click();if(pin)await pg.fill('#onbp',pin);await pg.check('#onbc');await pg.getByRole('button',{name:'Next'}).click();await pg.getByRole('button',{name:'Start'}).click();await pg.waitForSelector('#go-home');if(!home){await pg.click('#go-reset');await pg.waitForSelector('#cat')}}
const nav=async(pg,k)=>{if(k==='too'){await pg.click('#go-grown');await pg.click('#go-too')}else await pg.click('#go-'+k)};
const too=async pg=>{await nav(pg,'too');if(await pg.locator('#parentok').count())await pg.click('#parentok');await pg.waitForSelector('#sec-reset')};
async function axe(pg,label){await pg.waitForTimeout(600);await pg.evaluate(AXE);const r=await pg.evaluate(()=>axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}));return r.violations.map(v=>label+' '+v.id+': '+v.nodes.slice(0,2).map(n=>n.target.join(' ')+' '+(n.any[0]&&n.any[0].message||'')).join('|'))}
const state=pg=>pg.evaluate(()=>JSON.parse(localStorage.getItem('gimmeaminute-v1')));
const BADTEXT=/\bnull\b|\bundefined\b|\[object |\bNaN\b/;
module.exports={nav,ROOT,CSP,AXE,start,mk,onboard,too,axe,state,BADTEXT};
