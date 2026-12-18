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
 const G=()=>page.evaluate(()=>window.__SK.get('games'));
 // Sauspiel, Schneider angesagt: 10+10=20
 await page.click('#c-decl-0'); await page.click('#c-type-sau'); await page.click('#c-part-1'); await page.click('#c-ans-1'); await page.click('#submit'); await page.waitForTimeout(150);
 let g=await G(); ok(g[0].v===20&&g[0].d[0]===20&&g[0].d[2]===-20,'Sau Schneider angesagt 20: '+g[0].v);
 // Schwarz angesagt + Schneider erreicht: 10+10+20=40
 await page.click('#c-decl-0'); await page.click('#c-part-1'); await page.click('#c-sch-1'); await page.click('#c-ans-2'); await page.click('#submit'); await page.waitForTimeout(150);
 g=await G(); ok(g[1].v===40,'Schwarz angesagt + Schneider 40: '+g[1].v);
 // Farbwenz mit Farbe
 await page.evaluate(()=>{const s=window.__SK.get('settings'); s.forms.fwenz=true; window.__SK.set('settings',s);}); await page.click('#c-type-fwenz'); ok(await page.locator('#c-suit-T').count()===0&&await page.locator('#c-suit-H').count()===1,'Farbwenz Farben');
 await page.click('#c-decl-2'); await page.click('#c-suit-G'); await page.click('#c-lauf-p').catch(()=>{}); await page.click('#submit'); await page.waitForTimeout(150);
 g=await G(); ok(g[2].type==='fwenz'&&g[2].suit==='G'&&g[2].v===30&&g[2].d[2]===90,'Farbwenz 30, 3x90: '+JSON.stringify(g[2]));
 ok((await page.textContent('#games')).includes('Farbwenz Gras'),'Anzeige Farbwenz Gras');
 // Ramsch Jungfrau x2
 await page.click('#c-type-ramsch'); await page.click('#c-decl-1'); await page.click('#c-jf-1'); await page.click('#submit'); await page.waitForTimeout(150);
 g=await G(); ok(g[3].type==='ramsch'&&g[3].v===20&&g[3].d[1]===-60&&g[3].jf===1,'Ramsch Jungfrau 20: '+JSON.stringify(g[3]));
 ok((await page.textContent('#games')).includes('Jungfrau'),'Anzeige Jungfrau');
 // Durchmarsch hat keine Jungfrau
 await page.click('#c-type-ramsch'); await page.click('#c-dm-1'); ok(await page.locator('#c-jf-1').count()===0,'Kein Jungfrau bei Durchmarsch');
 // Bearbeiten Spiel 1: Schneider angesagt -> Nichts
 const id0=g[0].id; const ts0=g[0].ts;
 await page.click('#edit-'+id0); await page.waitForTimeout(150);
 ok(await page.locator('#editbar').count()===1,'Edit-Leiste');
 ok((await page.getAttribute('#c-ans-1','aria-pressed'))==='true','Formular vorbelegt');
 ok((await page.textContent('#submit')).includes('Änderung'),'Button Änderung');
 await page.click('#c-ans-0'); await page.click('#submit'); await page.waitForTimeout(200);
 g=await G(); ok(g.length===4&&g[0].v===10&&g[0].ts===ts0&&g[0].id===id0&&g[0].d[0]===10,'Spiel 1 geändert: '+JSON.stringify(g[0]));
 ok(await page.locator('#editbar').count()===0,'Edit-Leiste weg');
 // Abbrechen
 await page.click('#edit-'+id0); await page.click('#cancelEdit'); ok(await page.locator('#editbar').count()===0,'Abbrechen');
 // Runde beenden, wieder öffnen
 await page.evaluate(()=>window.scrollTo(0,0)); await page.click('#endBtn'); await page.click('#endBtn'); await page.waitForTimeout(300);
 await page.click('#abr-close').catch(()=>{}); await page.click('#w-keep, #w-later',{timeout:1500}).catch(()=>{});
 ok((await G()).length===0,'Runde beendet');
 await page.evaluate(()=>{document.querySelectorAll('#secArchive details').forEach(d=>d.open=true);});
 await page.click('#reopen-0'); await page.waitForTimeout(400);
 g=await G(); ok(g.length===4,'Runde wieder geöffnet: '+g.length);
 ok((await page.evaluate(()=>window.__SK.get('rounds').length))===0,'Archiv leer nach Öffnen');
 ok(errs.length===0,'Fehler '+errs.join('|'));
 console.log('V24 BESTANDEN',pass,'FEHLER',fail); await b.close();
})();
