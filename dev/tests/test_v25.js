const __R=require('path').resolve(__dirname,'..'); const __F=f=>f==='schafkopf.html'?__R+'/src/app.html':f==='index.html'?__R+'/build/schafkopf-online.html':__R+'/build/'+f;
const { chromium } = require('playwright');
const path='file://'+__F('schafkopf.html');
let pass=0,fail=0; function ok(c,m){ if(c)pass++; else {fail++;console.log('FAIL:',m);} }
(async()=>{
 const b=await chromium.launch(); const page=await (await b.newContext({viewport:{width:400,height:900}})).newPage();
 const errs=[]; page.on('pageerror',e=>errs.push(String(e)));
 await page.addInitScript(()=>{window.__SK_TEST=true;});
 await page.goto(path); await page.waitForTimeout(400);
 await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-finish'); await page.waitForTimeout(250);
 const G=()=>page.evaluate(()=>window.__SK.get('games'));
 await page.click('#c-decl-0'); await page.click('#c-type-sau'); await page.click('#c-part-1'); await page.click('#submit'); await page.waitForTimeout(150);
 await page.click('#evBox summary'); await page.click('#e-who-2'); await page.fill('#e-label','Falsch bedient'); await page.fill('#e-amt','0.50'); await page.click('#e-submit'); await page.waitForTimeout(150);
 await page.click('#c-decl-1'); await page.click('#c-part-2'); await page.click('#submit'); await page.waitForTimeout(150);
 let g=await G(); const e=g.find(x=>x.type==='ev'); ok(!!e&&e.amt===50,'Strafe vorhanden');
 await page.click('#edit-'+e.id); await page.waitForTimeout(150);
 ok(await page.locator('#ev-editbar').count()===1,'Edit-Leiste');
 ok((await page.inputValue('#e-label'))==='Falsch bedient'&&(await page.inputValue('#e-amt'))==='0,50','vorbelegt');
 ok((await page.getAttribute('#e-who-2','aria-pressed'))==='true','Spieler vorbelegt');
 await page.evaluate(()=>{window.__SK.get('ev').kind='bon';}); await page.click('#e-who-3'); await page.fill('#e-label','Richtig bedient'); await page.fill('#e-amt','1.00'); await page.click('#e-submit'); await page.waitForTimeout(200);
 g=await G(); const e2=g.find(x=>x.type==='ev');
 ok(g.length===3&&e2.id===e.id&&e2.ts===e.ts&&e2.kind==='bon'&&e2.who===3&&e2.amt===100&&e2.label==='Richtig bedient','geändert: '+JSON.stringify(e2));
 ok(e2.d[3]===100,'Deltas neu: '+JSON.stringify(e2.d));
 ok(g[1].type==='ev','Reihenfolge bleibt');
 ok(await page.locator('#ev-editbar').count()===0,'Leiste weg');
 await page.click('#edit-'+e.id); await page.click('#e-cancel'); ok(await page.locator('#ev-editbar').count()===0,'Abbrechen');
 ok(errs.length===0,'Fehler '+errs.join('|'));
 console.log('V25 BESTANDEN',pass,'FEHLER',fail); await b.close();
})();
