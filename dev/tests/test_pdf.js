const __R=require('path').resolve(__dirname,'..'); const __F=f=>f==='schafkopf.html'?__R+'/src/app.html':f==='index.html'?__R+'/build/schafkopf-online.html':__R+'/build/'+f;
const { chromium } = require('playwright'); const fs=require('fs');
const path='file://'+__F('schafkopf.html');
let pass=0,fail=0; function ok(c,m){ if(c)pass++; else {fail++;console.log('FAIL:',m);} }
(async()=>{
 const b=await chromium.launch(); const page=await (await b.newContext({viewport:{width:400,height:900}})).newPage();
 const errs=[]; page.on('pageerror',e=>errs.push(String(e)));
 await page.addInitScript(()=>{window.__SK_TEST=true;});
 await page.goto(path); await page.waitForTimeout(400);
 await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-finish'); await page.waitForTimeout(250);
 const lens=await page.evaluate(()=>1); 
 // 40 Spiele eintragen
 for(let k=0;k<40;k++){
   await page.click('#c-decl-'+(k%4)); 
   if(k%3===0){ await page.click('#c-type-wenz'); } else { await page.click('#c-part-'+((k+1)%4)); }
   if(k%5===0) await page.click('#c-won-0');
   await page.click('#submit');
 }
 await page.click('#evBox summary'); await page.click('#e-who-1'); await page.fill('#e-label','Handy am Tisch'); await page.fill('#e-amt','0.50'); await page.click('#e-submit');
 await page.evaluate(()=>window.scrollTo(0,0)); await page.click('#endBtn'); await page.click('#endBtn'); await page.waitForTimeout(300);
 ok(await page.locator('#abr-pdf').count()===0,'kein PDF-Button mehr in der Abrechnung');
 const arr=await page.evaluate(()=>Array.from(window.__SK.fn.buildPdf(window.__SK.get('rounds')[0])));
 fs.writeFileSync('out_many.pdf',Buffer.from(arr));
 const arr2=await page.evaluate(()=>{const r=JSON.parse(JSON.stringify(window.__SK.get('rounds')[0])); r.games=r.games.slice(0,6); r.ng=5; r.ne=1; r.name='Ärger & Äpfel (Test) €'; r.place='Giesing'; return Array.from(window.__SK.fn.buildPdf(r));});
 fs.writeFileSync('out_few.pdf',Buffer.from(arr2));
 ok(errs.length===0,'Fehler '+errs.join('|'));
 console.log('PDF-TEST',pass,fail); await b.close();
})();
