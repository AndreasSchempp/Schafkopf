const __R=require('path').resolve(__dirname,'..'); const __F=f=>f==='schafkopf.html'?__R+'/src/app.html':f==='index.html'?__R+'/build/schafkopf-online.html':__R+'/build/'+f;
const { chromium } = require('playwright');
const path='file://'+__F('schafkopf.html');
let pass=0,fail=0; function ok(c,m){ if(c)pass++; else {fail++;console.log('FAIL:',m);} }
(async()=>{
 const b=await chromium.launch(); const page=await (await b.newContext({viewport:{width:400,height:900},deviceScaleFactor:1})).newPage();
 const errs=[]; page.on('pageerror',e=>errs.push(String(e)));
 await page.addInitScript(()=>{window.__SK_TEST=true;});
 await page.goto(path); await page.waitForTimeout(400);
 await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-finish'); await page.waitForTimeout(250);
 for(let k=0;k<3;k++){ await page.click('#c-decl-'+(k%4)); await page.click('#c-type-'+(k==1?'wenz':'sau')); if(k!=1) await page.click('#c-part-'+((k+1)%4)); await page.click('#submit'); await page.waitForTimeout(150); }
 const y=await page.evaluate(()=>({c:document.getElementById('secChart').getBoundingClientRect().top,s:document.getElementById('secStats').getBoundingClientRect().top}));
 ok(y.c<y.s,'Spielverlauf vor Auswertung');
 ok((await page.getAttribute('#cm-lines','aria-pressed'))==='true','Verlauf ist Standard');
 await page.click('#cm-bars'); await page.waitForTimeout(100);
 ok((await page.locator('#chart rect.bar').count())>0,'Säulen gezeichnet');
 ok((await page.getAttribute('#cm-bars','aria-pressed'))==='true','Säulen aktiv');
 await page.locator('#secChart').screenshot({path:'v22_bars.png'});
 await page.click('#cm-lines'); await page.waitForTimeout(100);
 ok((await page.locator('#chart polyline').count())>0,'Linien');
 ok((await page.evaluate(()=>localStorage.getItem('schafkopf-chart')))==='lines','Modus gemerkt');
 await page.locator('#secChart').screenshot({path:'v22_lines.png'});
 await page.click('#cm-bars');
 await page.evaluate(()=>window.scrollTo(0,0)); await page.click('#endBtn'); await page.click('#endBtn'); await page.waitForTimeout(300);
 await page.click('#abr-close').catch(()=>{}); await page.click('#w-keep, #w-later',{timeout:1500}).catch(()=>{});
 await page.evaluate(()=>{document.querySelector('#secArchive details').open=true;});
 ok((await page.locator('#delall').count())===1,'Button vorhanden');
 await page.click('#delall'); ok((await page.textContent('#delall')).includes('Wirklich'),'Bestätigung');
 await page.click('#delall'); await page.waitForTimeout(200);
 ok((await page.evaluate(()=>window.__SK.get('rounds').length))===0,'Historie leer');
 ok((await page.textContent('#archive')).includes('Noch keine'),'Archiv leer');
 ok(errs.length===0,'Fehler: '+errs.join('|'));
 console.log('V22 BESTANDEN',pass,'FEHLER',fail); await b.close();
})();
