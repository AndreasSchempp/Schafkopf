const __R=require('path').resolve(__dirname,'..'); const __F=f=>f==='schafkopf.html'?__R+'/src/app.html':f==='index.html'?__R+'/build/schafkopf-online.html':__R+'/build/'+f;
const { chromium } = require('playwright');
const file=process.argv[2]||'schafkopf-tabelle.html';
const path='file://'+__F(file);
let pass=0,fail=0; function ok(c,m){ if(c)pass++; else {fail++;console.log('FAIL:',m);} }
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:400,height:900}}); const page=await ctx.newPage();
 const errs=[]; page.on('pageerror',e=>errs.push(String(e)));
 await page.addInitScript(()=>{window.__SK_TEST=true;});
 await page.goto(path); await page.waitForTimeout(400);
 for(let i=0;i<3;i++) await page.click('#w-next'); await page.click('#w-finish'); await page.waitForTimeout(250);
  await page.evaluate(()=>{document.getElementById('roundBox').open=true;});
 // Orte
 ok(await page.locator('#placeChips .chip').count()===4,'4 feste Orte');
 const txt=(await page.textContent('#placeChips')); ok(['W111','Klingen','Würzburg','Augsburg West'].every(x=>txt.includes(x)),'Ortsnamen');
 await page.click('#pl-3'); ok((await page.evaluate(()=>window.__SK.get('settings').roundPlace))==='Augsburg West','Ort Augsburg West gesetzt');
 ok(await page.locator('#pl-3').getAttribute('aria-pressed')==='true','Ort aktiv markiert');
 await page.click('#pl-0'); ok((await page.evaluate(()=>window.__SK.get('settings').roundPlace))==='W111','Ort wechseln');
 // Spiel + Runde
 await page.click('#c-decl-0'); await page.click('#c-part-1'); await page.click('#submit'); await page.waitForTimeout(250);
 await page.evaluate(()=>window.scrollTo(0,0)); await page.click('#endBtn'); await page.click('#endBtn'); await page.waitForTimeout(300);
 ok(await page.locator('#secAbr').isVisible(),'Abrechnung sichtbar');
 await page.click('#abr-close'); await page.waitForTimeout(200);
 ok(await page.locator('#wiz').isVisible()&&(await page.textContent('#wiz')).includes('Weiter wie bisher'),'Übersicht startet nach Abrechnung');
 await page.click('#w-go-1'); await page.waitForTimeout(100);
 ok((await page.textContent('#wiz')).includes('Schritt 1 von 4'),'Ändern öffnet Schritt 1');
 // vorbelegt
 ok((await page.inputValue('#w-name-0'))==='Patrick'||(await page.inputValue('#w-name-0')).length>0,'Namen vorbelegt');
 await page.fill('#w-name-1','Tom'); await page.click('#w-next');
 ok((await page.textContent('#wiz')).includes('Wer schreibt?'),'Schreiber-Auswahl');
 await page.click('#w-me-0'); await page.click('#w-next'); await page.click('#w-next');
 ok(await page.locator('#w-t-sau').count()===1,'Tarif-Schritt');
 await page.fill('#w-t-sau','0.60'); await page.click('#w-finish'); await page.waitForTimeout(250);
 const S=await page.evaluate(()=>({t:window.__SK.get('settings').t.sau,n:window.__SK.get('settings').names[1],me:localStorage.getItem('schafkopf-me')}));
 ok(S.t===60,'Sauspiel-Tarif 0,60: '+S.t); ok(S.n==='Tom','Name geaendert'); ok(!!S.me,'Schreiber gesetzt: '+S.me);
 ok(!(await page.locator('#wiz').isVisible()),'Assistent geschlossen');
 // Abbrechen
 await page.click('#c-decl-0'); await page.click('#c-part-1'); await page.click('#submit'); await page.waitForTimeout(250);
 const g=await page.evaluate(()=>window.__SK.get('games').slice(-1)[0]); ok(g.v===60,'Neues Spiel mit neuem Tarif: '+g.v);
 await page.evaluate(()=>window.scrollTo(0,0)); await page.click('#endBtn'); await page.click('#endBtn'); await page.waitForTimeout(300);
 await page.click('#abr-close'); await page.click('#w-keep, #w-later'); await page.waitForTimeout(150);
 ok(!(await page.locator('#wiz').isVisible()),'Abbrechen schliesst Assistent');
 ok(errs.length===0,'Keine JS-Fehler: '+errs.join('|'));
 console.log('V43 BESTANDEN',pass,'FEHLER',fail); await b.close();
})();
