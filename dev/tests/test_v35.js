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
 // Stand: P0 +0.20 (Sauspiel gewonnen mit P1), P2,P3 -0.20
 await page.click('#c-decl-0'); await page.click('#c-part-1'); await page.click('#submit'); await page.waitForTimeout(150);
 const st=await page.evaluate(()=>window.__SK.fn.settle());
 const by={}; st.forEach(r=>by[r.n]=r);
 ok(by.Patrick.extra===by.Thomas.extra&&by.Patrick.extra===200,'Gleichstand Platz 1/2: beide den hoeheren Zuschlag (z3)');
 ok(by.Thomas.total===10&&by.Thomas.extra>0&&by.Thomas.pay%100===0,'Platz 2 im Plus zahlt Zuschlag, aufgerundet: '+JSON.stringify(by.Thomas));
 ok(by.Alex.pay===500||by.Alex.pay>=400,'Letzter zahlt: '+by.Alex.pay);
 // 2 Runden am Abend
 for(let r=0;r<2;r++){ await page.evaluate(()=>window.scrollTo(0,0)); await page.click('#endBtn'); await page.click('#endBtn'); await page.waitForTimeout(300);
   if(r===0){ await page.click('#abr-close'); await page.click('#w-keep, #w-later',{timeout:1500}).catch(()=>{}); await page.waitForTimeout(200); await page.click('#c-decl-1'); await page.click('#c-part-2'); await page.click('#submit'); await page.waitForTimeout(200); } }
 ok(await page.locator('#abr-abend').count()===1,'Abend-Kasten in der Abrechnung');
 ok((await page.textContent('#abr-abend')).includes('2 Runden')&&(await page.textContent('#abr-abend')).includes('Gesamtwertung'),'Abend-Kasten Inhalt');
 ok(errs.length===0,'Fehler '+errs.join('|'));
 await b.close(); console.log('V35 BESTANDEN',pass,'FEHLER',fail);
})();
