const __R=require('path').resolve(__dirname,'..'); const __F=f=>f==='schafkopf.html'?__R+'/src/app.html':f==='index.html'?__R+'/build/schafkopf-online.html':__R+'/build/'+f;
const { chromium } = require('playwright');
const path='file://'+__F('schafkopf.html');
let pass=0,fail=0; function ok(c,m){ if(c)pass++; else {fail++;console.log('FAIL:',m);} }
(async()=>{
 const b=await chromium.launch(); const page=await (await b.newContext({viewport:{width:400,height:900},deviceScaleFactor:1})).newPage(); await page.addInitScript(()=>{ try{ localStorage.setItem('schafkopf-termine-seen',new Date().toISOString().slice(0,10)); }catch(e){} });
 const errs=[]; page.on('pageerror',e=>errs.push(String(e)));
 await page.goto(path); await page.waitForTimeout(500);
 await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-finish'); await page.waitForTimeout(300);
 ok(await page.locator('#c-sch-1').isHidden(),'Schneider eingeklappt');
 ok(await page.locator('#l-plus').isVisible(),'Laufende jetzt direkt sichtbar');
 ok(await page.locator('#c-geb-1').count()===0&&await page.locator('#geb-auto').count()===1,'Geber kompakt');
 ok((await page.textContent('#moreSum')).includes('Zuschläge'),'Summary');
 // Spiel in 3 Tipps
 await page.click('#c-decl-0'); await page.click('#c-part-1'); ok(!(await page.locator('#submit').isDisabled()),'Eintragen nach Spieler und Mitspieler möglich');
 await page.click('#moreSum'); await page.waitForTimeout(100);
 ok(await page.locator('#c-sch-1').isVisible(),'Aufgeklappt');
 await page.click('#c-sch-1'); await page.click('#l-plus');
 ok((await page.textContent('#moreSum')).includes('Schneider, 1 Laufende'),'Summary zeigt Auswahl: '+await page.textContent('#moreSum'));
 await page.screenshot({path:'v27_form.png'});
 await page.click('#submit'); await page.waitForTimeout(200);
 ok(await page.locator('#c-sch-1').isVisible(),'Bleibt offen nach Eintrag (Nutzerwahl)');
 await page.click('#moreSum'); await page.waitForTimeout(100); ok(await page.locator('#c-sch-1').isHidden(),'Wieder zu');
 await page.click('#geb-change'); ok(await page.locator('#c-geb-2').count()===1,'Anderer Geber zeigt Chips');
 // Ramsch Jungfrau max 2
 await page.click('#c-type-ramsch'); ok(await page.locator('#c-jf-3').count()===0&&await page.locator('#c-jf-2').count()===1,'Jungfrau nur bis 2');
 ok((await page.textContent('#formWrap')).includes('Drei Jungfrauen sind ein Durchmarsch'),'Hinweis Durchmarsch');
 ok(errs.length===0,'Fehler '+errs.join('|'));
 console.log('V27 BESTANDEN',pass,'FEHLER',fail); await b.close();
})();
