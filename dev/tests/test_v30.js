const __R=require('path').resolve(__dirname,'..'); const __F=f=>f==='schafkopf.html'?__R+'/src/app.html':f==='index.html'?__R+'/build/schafkopf-online.html':__R+'/build/'+f;
const { chromium } = require('playwright'); const fs=require('fs');
const path='file://'+__F('schafkopf.html');
const M0=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'][new Date().getMonth()];
let pass=0,fail=0; function ok(c,m){ if(c)pass++; else {fail++;console.log('FAIL:',m);} }
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:400,height:900},acceptDownloads:true}); const page=await ctx.newPage();
 const errs=[]; page.on('pageerror',e=>errs.push(String(e)));
 await page.addInitScript(()=>{window.__SK_TEST=true; window.__copied=null; Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.__copied=t;}},configurable:true});});
 await page.goto(path); await page.waitForTimeout(400);
 await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-finish'); await page.waitForTimeout(250);
 async function runde(k,name){
   
   for(let i=0;i<k;i++){ await page.click('#c-decl-'+(i%4)); await page.click('#c-part-'+((i+1)%4)); if(i%2) await page.click('#c-won-0'); await page.click('#submit'); await page.waitForTimeout(80); }
   await page.evaluate(()=>window.scrollTo(0,0)); await page.click('#endBtn'); await page.click('#endBtn'); await page.waitForTimeout(250); await page.click('#abr-close').catch(()=>{}); await page.click('#w-keep, #w-later',{timeout:1500}).catch(()=>{});
 }
 await runde(5,'Erste Runde'); await runde(4,'Zweite Runde'); await runde(6,'Dritte Runde');
 let ab=await page.evaluate(()=>window.__SK.fn.abende().map(g=>({n:g.items.length,ng:g.ng})));
 ok(ab.length===1&&ab[0].n===3&&ab[0].ng===15,'Ein Abend mit 3 Runden '+JSON.stringify(ab));
 // Abend trennen: eine Runde 8 Stunden früher
 await page.evaluate(()=>{const r=window.__SK.get('rounds'); const old=r[r.length-1]; const d=24*3600*1000; old.ts-=d; (old.games||[]).forEach(g=>g.ts-=d); window.__SK.set('rounds',r);});
 ab=await page.evaluate(()=>window.__SK.fn.abende().map(g=>({n:g.items.length})));
 ok(ab.length===2&&ab[0].n===2&&ab[1].n===1,'Zwei Abende an verschiedenen Tagen '+JSON.stringify(ab));
 await page.evaluate(()=>{const r=window.__SK.get('rounds'); const old=r[r.length-1]; const d=24*3600*1000; old.ts+=d; (old.games||[]).forEach(g=>g.ts+=d); window.__SK.set('rounds',r);});
  await page.waitForTimeout(100);
 ok(await page.locator('#abend-0').count()===1&&(await page.textContent('#abend-0')).includes('Abend vom')&&(await page.textContent('#abend-0')).includes('3 Runden'),'Abend-Kopf im Archiv');
 ok((await page.textContent('#abend-0')).includes('Runde 1 · ')&&(await page.textContent('#abend-0')).includes('Runde 3 · '),'Runden nummeriert und chronologisch');
 await page.click('#sharea-0'); await page.waitForTimeout(150);
 const cp=await page.evaluate(()=>window.__copied);
 ok(cp&&cp.includes('Schafkopf-Abend')&&cp.includes('Stand nach Runde 2')&&cp.includes('Summe zu zahlen'),'Abend-Text: '+cp);
 const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#pdfa-0')]);
 ok(/schafkopf-abend-\d{4}-\d{2}-\d{2}\.pdf/.test(dl.suggestedFilename()),'Dateiname '+dl.suggestedFilename());
 await dl.saveAs('abend.pdf');
 ok(errs.length===0,'Fehler '+errs.join('|'));
 console.log('V30 BESTANDEN',pass,'FEHLER',fail); await b.close();
})();
