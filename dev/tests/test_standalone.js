const __R=require('path').resolve(__dirname,'..'); const __F=f=>f==='schafkopf.html'?__R+'/src/app.html':f==='index.html'?__R+'/build/schafkopf-online.html':__R+'/build/'+f;
const { chromium } = require('playwright');
const path='file://'+__F('schafkopf-tabelle.html');
let pass=0,fail=0; function ok(c,m){ if(c)pass++; else {fail++;console.log('FAIL:',m);} }
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:400,height:900},acceptDownloads:true}); const page=await ctx.newPage(); await page.addInitScript(()=>{ try{ localStorage.setItem('schafkopf-termine-seen',new Date().toISOString().slice(0,10)); }catch(e){} });
 const errs=[]; page.on('pageerror',e=>errs.push(String(e)));
 await page.goto(path); await page.waitForTimeout(500);
 ok((await page.title())==='Schafkopf-Tabelle','Titel');
 await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-finish'); await page.waitForTimeout(250);
 await page.click('#c-decl-0'); await page.click('#c-part-1'); await page.click('#submit'); await page.waitForTimeout(200);
 ok((await page.textContent('#games')).includes('Sauspiel'),'Spiel eingetragen (lokal)');
 await page.reload(); await page.waitForTimeout(1500); await page.evaluate(()=>{const b=document.getElementById('nav-play'); if(b) b.click();}); await page.waitForTimeout(200);
 ok((await page.textContent('#games')).includes('Sauspiel'),'Nach Neuladen noch da');
 await page.evaluate(()=>window.scrollTo(0,0)); await page.click('#endBtn'); await page.click('#endBtn'); await page.waitForTimeout(300);
 await page.click('#abr-close').catch(()=>{}); await page.click('#w-keep').catch(()=>{}); await page.evaluate(()=>{const b=document.getElementById('nav-hist'); if(b) b.click();}); await page.waitForTimeout(200); await page.evaluate(()=>document.querySelectorAll('#secArchive details').forEach(d=>d.open=true));
 const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#archive [data-pdf="0"]')]);
 ok(/\.pdf$/.test(dl.suggestedFilename()),'PDF-Download '+dl.suggestedFilename());
 await dl.saveAs('standalone.pdf');
 await page.click('#abr-close').catch(()=>{}); await page.click('#w-keep, #w-later',{timeout:1500}).catch(()=>{});
 await page.evaluate(()=>{document.getElementById('statsBox').open=true;});
 await page.locator('#tabbar >> text=Historie').first().click(); const [d2]=await Promise.all([page.waitForEvent('download'),page.click('#exp-games')]);
 ok(/\.csv$/.test(d2.suggestedFilename()),'CSV-Download');
 ok(errs.length===0,'Fehler '+errs.join('|'));
 console.log('STANDALONE',pass,fail); await b.close();
})();
