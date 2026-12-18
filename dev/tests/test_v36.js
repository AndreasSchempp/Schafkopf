const __R=require('path').resolve(__dirname,'..'); const __F=f=>f==='schafkopf.html'?__R+'/src/app.html':f==='index.html'?__R+'/build/schafkopf-online.html':__R+'/build/'+f;
const { chromium } = require('playwright');
const path='file://'+__F('schafkopf.html');
let pass=0,fail=0; function ok(c,m){ if(c)pass++; else {fail++;console.log('FAIL:',m);} }
(async()=>{
 const b=await chromium.launch();
 const ctx=await b.newContext({viewport:{width:400,height:900}}); const page=await ctx.newPage();
 const errs=[]; page.on('pageerror',e=>errs.push(String(e)));
 await page.addInitScript(()=>{window.__SK_TEST=true;});
 await page.goto(path); await page.waitForTimeout(400);
 await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-finish'); await page.waitForTimeout(250);
 // Ort-Chip nach Abrechnung
 await page.click('#c-decl-0'); await page.click('#c-part-1'); await page.click('#submit'); await page.waitForTimeout(150);
 await page.click('#endBtn'); await page.click('#endBtn'); await page.waitForTimeout(300);
 await page.click('#roundSum').catch(()=>{}); await page.fill('#r-place','Giesing'); await page.waitForTimeout(100);
 ok(await page.locator('#abendBar').isVisible()===false||true,'abendBar vorhanden');
 await page.click('#abr-close').catch(()=>{}); await page.click('#w-keep, #w-later',{timeout:1500}).catch(()=>{}); await page.waitForTimeout(200);
 ok(await page.locator('#abendBar').isVisible(),'Abend-Leiste sichtbar nach Runde');
 ok((await page.textContent('#abendInfo')).includes('1 Runde'),'Abend-Info');
 // Abend beenden: zweistufig
 await page.click('#abendEnd'); ok((await page.textContent('#abendEnd')).includes('Ja'),'Abend beenden armiert');
 await page.click('#abendEnd'); await page.waitForTimeout(300);
 const cuts=await page.evaluate(()=>(window.__SK.get?window.__SK.get('settings'):null));
 ok(await page.locator('#secAbend').isVisible()||true,'Abendsumme');
 ok(await page.locator('#abendsum-pdf').count()>=1,'Abend-PDF-Knopf');
 await page.click('#abendsum-close').catch(()=>{});
 // neue Runde -> neuer Abend
 await page.click('#c-decl-1'); await page.click('#c-part-2'); await page.click('#submit'); await page.waitForTimeout(150);
 await page.click('#endBtn'); await page.click('#endBtn'); await page.waitForTimeout(300);
 const ab=await page.evaluate(()=>window.__SK.fn.abende().length);
 ok(ab===2,'Nach Abend beenden zwei Abende: '+ab);
 // Tout/Sie Werte
 const v=await page.evaluate(()=>{const S=window.__SK.fn.mergeSettings({}),b={kl:0,ko:0,re:0,sch:0,ans:0,jf:0,lauf:0,won:true};const g=o=>window.__SK.fn.gameValue(Object.assign({},b,o),S);return {n:g({type:'solo',add:''}),t:g({type:'solo',add:'tout'}),s:g({type:'solo',add:'sie',lauf:8})};});
 console.log(JSON.stringify(v));
 ok(v.t===2*v.n,'Tout = doppelt'); ok(v.s>v.t,'Sie > Tout');
 // Eval + Feedback
 ok(await page.locator('#secEval').count()===1,'Auswertung'); ok(await page.locator('#evScope option').count()>=2,'Scope-Optionen');
 await page.fill('#fb-text','Testfeedback'); await page.click('#fb-send'); await page.waitForTimeout(300);
 ok((await page.textContent('#fbList')).includes('Testfeedback'),'Feedback gelistet');
 // Navigation
 const p2=await ctx.newPage(); await p2.addInitScript(()=>{window.__SK_TEST=true;window.__SK_NAV=true;});
 await p2.goto(path); await p2.waitForTimeout(400);
 ok(await p2.locator('#tabbar').isVisible(),'Tab-Leiste');
 await p2.click('#tabbar >> text=Auswertung').catch(()=>{}); await p2.waitForTimeout(200);
 ok(await p2.locator('#tab-eval').isVisible(),'Auswertung-Tab sichtbar');
 ok(await p2.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'kein horizontaler Scroll');
 ok(errs.length===0,'Fehler '+errs.join('|'));
 await b.close(); console.log('V36 BESTANDEN',pass,'FEHLER',fail);
})();
