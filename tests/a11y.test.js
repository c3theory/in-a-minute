// Automated accessibility checks with axe-core (WCAG 2.0/2.1/2.2 A+AA rules incl. colour contrast).
const test=require('node:test'),assert=require('node:assert');
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.join(__dirname,'..');const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const AXE=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
let server,base,browser;
test.before(async()=>{server=http.createServer((q,r)=>{let u=q.url.split('?')[0];if(u==='/api/config'){r.writeHead(200,{'content-type':'application/json'});return r.end('{}')}if(u==='/')u='/index.html';const f=path.join(ROOT,u);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'x'});fs.createReadStream(f).pipe(r)});await new Promise(r=>server.listen(0,r));base='http://localhost:'+server.address().port+'/';browser=await chromium.launch()});
test.after(async()=>{await browser.close();server.close()});
async function scan(pg,label){ await pg.waitForTimeout(700); await pg.evaluate(AXE); const r=await pg.evaluate(()=>axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}));
  const v=r.violations.map(x=>x.id+': '+x.nodes.slice(0,3).map(n=>n.target.join(' ')+' '+(n.any[0]&&n.any[0].message||'')).join(' | ')); assert.deepEqual(v,[],label); }
for(const [w,h] of [[390,800],[1024,768]]) test('axe: every screen at '+w+'px has no WCAG A/AA violations',async()=>{
  const ctx=await browser.newContext({viewport:{width:w,height:h},bypassCSP:true});const pg=await ctx.newPage();
  await pg.goto(base);await scan(pg,'onboarding 0');
  await pg.getByRole('button',{name:'Let’s set up'}).click();await scan(pg,'onboarding 1');await pg.getByRole('button',{name:'Next'}).click();await scan(pg,'onboarding 2');
  await pg.fill('#onbn','Sunny');await pg.getByRole('button',{name:'Add child'}).click();await pg.getByRole('button',{name:'Next'}).click();await scan(pg,'onboarding 3');
  await pg.check('#onbc');await pg.getByRole('button',{name:'Next'}).click();await scan(pg,'onboarding 4');await pg.getByRole('button',{name:'Start'}).click();
  await pg.waitForSelector('#go-home');await pg.click('#go-reset');await pg.waitForSelector('#cat');await scan(pg,'reset setup');
  await pg.selectOption('#cat','safety');await scan(pg,'reset safety');await pg.selectOption('#cat','listen');
  await pg.click('#approve');await scan(pg,'approve dialog');await pg.getByRole('dialog').getByRole('button',{name:'Approve',exact:true}).click();await scan(pg,'play wheel');
  await pg.click('#pick');await scan(pg,'play list');await pg.click('#choices button');await scan(pg,'mission');
  await pg.click('#done');await scan(pg,'reflect');await pg.click('[aria-label="How do you feel?"] button >> nth=1');await pg.getByRole('button',{name:'Ask for help'}).click();await scan(pg,'reflect selected');
  await pg.click('#toRepair');await pg.getByRole('button',{name:'Not ready yet — that’s okay'}).click();await scan(pg,'repair');
  await pg.click('#finish');await pg.getByRole('dialog').getByRole('button',{name:'Confirm',exact:true}).click();await scan(pg,'done');
  await pg.click('#go-calm');await scan(pg,'calm');await pg.getByRole('button',{name:'Bubble breath'}).click();await pg.click('#breathGo');await scan(pg,'breathing');
  await pg.click('#go-calm');await pg.getByRole('button',{name:'5-4-3-2-1 look-around'}).click();await scan(pg,'steps');await pg.getByRole('button',{name:'Mad'}).click();await scan(pg,'checkin');
  await (async()=>{await pg.click('#go-home');await pg.click('#obj-together')})();await scan(pg,'together');
  await pg.click('#go-grown');await scan(pg,'grown-ups');await pg.check('#premium');await scan(pg,'grown-ups premium');
  await (async()=>{await pg.click('#go-home');await pg.click('#obj-together')})();await scan(pg,'together premium');
  await pg.getByRole('button',{name:/Switch child/}).click();await scan(pg,'switch dialog');
  await pg.goto(base+'privacy.html');await scan(pg,'privacy');await ctx.close();
});
