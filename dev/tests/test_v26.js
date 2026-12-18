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
 const lv=()=>page.textContent('#l-val');
 // Wenz: min 2, max 4
 await page.click('#c-type-wenz'); await page.click('#l-plus'); ok((await lv())==='1','Wenz plus: 1 '+await lv());
 await page.click('#l-plus'); await page.click('#l-plus'); await page.click('#l-plus'); ok((await lv())==='4','Wenz max 4');
 ok(await page.locator('#l-plus').isDisabled(),'Plus bei 4 gesperrt');
 for(let i=0;i<4;i++) await page.click('#l-minus'); ok((await lv())==='0','Minus bis 0: '+await lv());
 // Sauspiel: min 3, max 8
 await page.click('#c-type-sau'); await page.click('#l-plus'); ok((await lv())==='1','Sau plus: 1');
 for(let i=0;i<9;i++) if(!(await page.locator('#l-plus').isDisabled())) await page.click('#l-plus'); ok((await lv())==='8','Sau max 8');
 // Typwechsel mit Laufenden klemmt: 8 -> Wenz 4
 await page.click('#c-type-wenz'); ok((await lv())==='4','Wechsel auf Wenz klemmt auf 4');
 // Nach Eintrag wieder Sauspiel
 await page.click('#c-decl-0'); await page.click('#submit'); await page.waitForTimeout(150);
 ok((await page.getAttribute('#c-type-sau','aria-pressed'))==='true','Nach Eintrag wieder Sauspiel');
 // Aufrunden
 const r=await page.evaluate(()=>window.__SK.fn.settle());
 ok(r.every(x=>x.pay%100===0),'Alle Zahlbetraege volle Euro: '+JSON.stringify(r.map(x=>x.pay)));
 ok(r.some(x=>x.pay>0&&x.up>0),'Aufrundung ausgewiesen');
 // doppelte Namen
 await page.evaluate(()=>window.scrollTo(0,0));
 ok(errs.length===0,'Fehler '+errs.join('|'));
 console.log('V26 BESTANDEN',pass,'FEHLER',fail); await b.close();
})();
