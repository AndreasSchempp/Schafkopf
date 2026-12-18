const __R=require('path').resolve(__dirname,'..'); const __F=f=>f==='schafkopf.html'?__R+'/src/app.html':f==='index.html'?__R+'/build/schafkopf-online.html':__R+'/build/'+f;
const { chromium } = require('playwright');
const path='file://'+__F('schafkopf.html');
let pass=0,fail=0; function ok(c,m){ if(c)pass++; else {fail++;console.log('FAIL:',m);} }
(async()=>{
 const b=await chromium.launch(); const page=await (await b.newContext({viewport:{width:400,height:900}})).newPage();
 const errs=[]; page.on('pageerror',e=>errs.push(String(e)));
 await page.addInitScript(()=>{window.__SK_TEST=true;});
 await page.goto(path); await page.waitForTimeout(400);
 await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-finish'); await page.waitForTimeout(300);
 ok(await page.locator('#whoBar').isVisible(),'Wer-trägt-ein-Leiste sichtbar');
 ok(await page.locator('#whoBar [data-me]').count()>=4,'Namenschips');
 ok((await page.locator('#logList .logitem').count())<=1,'Protokoll nach Start höchstens Einrichtung');
 await page.click('#whoBar [data-me="Thomas"]'); await page.waitForTimeout(200);
 ok((await page.textContent('#whoBar')).includes('Thomas'),'Eintragen als Thomas');
 await page.click('#c-decl-0'); await page.click('#c-part-1'); await page.click('#submit'); await page.waitForTimeout(250);
 ok((await page.textContent('#games')).includes('von Thomas'),'Spielkarte: von Thomas');
 // Wechsel zu Alex, Spiel bearbeiten
 await page.evaluate(()=>{ if(window.__SK_NAV){} }); await page.evaluate(()=>{const b=[...document.querySelectorAll('#meChips [data-me]')].find(x=>x.dataset.me==='Alex'); b&&b.click();}); await page.waitForTimeout(150);
 await page.locator('[data-edit]').first().click(); await page.waitForTimeout(150); await page.click('#submit'); await page.waitForTimeout(250);
 ok((await page.textContent('#games')).includes('geändert von Alex'),'geändert von Alex');
 // löschen
 await page.locator('[data-del]').first().click().catch(()=>{}); await page.locator('[data-del]').first().click().catch(()=>{}); await page.waitForTimeout(250);
 const logs=await page.evaluate(()=>JSON.parse(localStorage.getItem('schafkopf-log-v1')||'[]'));
 const acts=logs.map(l=>l.who+':'+l.act);
 console.log(acts.join(' | '));
 ok(acts.includes('Thomas:Spiel eingetragen'),'Log: Thomas Spiel eingetragen');
 ok(acts.includes('Alex:Eintrag geändert'),'Log: Alex Eintrag geändert');
 ok(acts.includes('Thomas:Angemeldet')&&acts.includes('Alex:Angemeldet'),'Log: Anmeldungen');
 ok((await page.locator('#logList .logitem').count())>=3,'Log-Liste sichtbar'); await page.click('#logSum');
 // Filter
 await page.selectOption('#log-who','Alex'); await page.waitForTimeout(100);
 const fl=await page.locator('#logList .logitem p').allTextContents(); ok(fl.length===3&&fl.every(t=>t.includes('Alex')),'Filter Alex: '+fl.length);
 await page.selectOption('#log-who',''); await page.click('#c-decl-1'); await page.click('#c-part-2'); await page.click('#submit'); await page.waitForTimeout(250);
 await page.click('#endBtn'); await page.click('#endBtn'); await page.waitForTimeout(300);
 const l2=await page.evaluate(()=>JSON.parse(localStorage.getItem('schafkopf-log-v1')||'[]').map(l=>l.act));
 ok(l2.includes('Runde abgerechnet'),'Log: Runde abgerechnet');
 // Reload: Name bleibt
 await page.reload(); await page.waitForTimeout(400);
 ok((await page.textContent('#whoBar')).includes('Alex'),'Name bleibt nach Reload');
 // Kopf: kein Gibt auf anderer Seite
 const p2=await page.context().newPage(); await p2.addInitScript(()=>{window.__SK_TEST=true;window.__SK_NAV=true;}); await p2.goto(path); await p2.waitForTimeout(400);
 await p2.locator('#tabbar >> text=Abend').first().click(); await p2.waitForTimeout(200);
 ok(!(await p2.locator('#geber').isVisible()),'Gibt nicht auf Stand-Tab');
 await p2.locator('#tabbar >> text=Spielen').first().click(); await p2.waitForTimeout(200);
 ok(await p2.locator('#geb-auto,#c-geb-0').first().isVisible(),'Gibt auf Spielen-Tab');
 ok(errs.length===0,'Fehler '+errs.join('|'));
 await b.close(); console.log('V38 BESTANDEN',pass,'FEHLER',fail);
})();
