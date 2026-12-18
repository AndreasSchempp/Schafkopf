const __R=require('path').resolve(__dirname,'..'); const __F=f=>f==='schafkopf.html'?__R+'/src/app.html':f==='index.html'?__R+'/build/schafkopf-online.html':__R+'/build/'+f;
const { chromium } = require('playwright');
const file=process.argv[2]||'schafkopf.html';
const path='file://'+__F(file);
let pass=0,fail=0; function ok(c,m){ if(c)pass++; else {fail++;console.log('FAIL:',m);} }
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:400,height:900}}); const page=await ctx.newPage();
 const errs=[]; page.on('pageerror',e=>errs.push(String(e)));
 await page.addInitScript(()=>{window.__SK_TEST=true;});
 await page.goto(path); await page.waitForTimeout(400);
 await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-finish'); await page.waitForTimeout(250);
 const nG=()=>page.evaluate(()=>window.__SK.get('games').length), nR=()=>page.evaluate(()=>window.__SK.get('rounds').length);
 const tr=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('schafkopf-trash-v1')||'[]'));
 const clk=sel=>page.evaluate(s=>document.querySelector(s).click(),sel);
 for(let i=0;i<2;i++){ await page.click('#c-decl-'+i); await page.click('#c-part-'+(i+1)); await page.click('#submit'); await page.waitForTimeout(150); }
 ok(await nG()===2,'2 Spiele');
 // 1) einzelnes Spiel loeschen -> Papierkorb -> wiederherstellen
 await page.locator('[data-del]').first().click(); await page.waitForTimeout(200);
 ok(await nG()===1,'Spiel geloescht'); let t=await tr(); ok(t.length===1&&t[0].kind==='game','Papierkorb hat Spiel: '+JSON.stringify(t).slice(0,80));
 ok((await page.textContent('#trashSum')).includes('(1)'),'Papierkorb-Zaehler');
 await clk('[data-restore]'); await page.waitForTimeout(200);
 ok(await nG()===2,'Spiel wiederhergestellt'); ok((await tr()).length===0,'Papierkorb wieder leer');
 // 2) Runde abrechnen, Runde loeschen, wiederherstellen
 await page.click('#endBtn'); await page.click('#endBtn'); await page.waitForTimeout(300);
 await page.click('#abr-close').catch(()=>{}); await page.click('#w-keep, #w-later',{timeout:1500}).catch(()=>{}); await page.waitForTimeout(150);
 ok(await nR()===1,'1 Runde im Archiv');
 await clk('[data-delr]'); await clk('[data-delr]'); await page.waitForTimeout(200);
 ok(await nR()===0,'Runde geloescht'); t=await tr(); ok(t.length===1&&t[0].kind==='round','Papierkorb hat Runde');
 await clk('[data-restore]'); await page.waitForTimeout(200);
 ok(await nR()===1,'Runde wiederhergestellt');
 // 3) alle Eintraege loeschen / Historie loeschen -> Sammelposten
 await page.click('#c-decl-0'); await page.click('#c-part-1'); await page.click('#submit'); await page.waitForTimeout(150);
 await clk('#clear'); await clk('#clear'); await page.waitForTimeout(200);
 ok(await nG()===0,'Alle Eintraege geloescht'); t=await tr(); ok(t.some(x=>x.kind==='games'&&x.games.length===1),'Sammelposten Spiele');
 await clk('[data-restore]'); await page.waitForTimeout(200); ok(await nG()===1,'Sammelposten wiederhergestellt');
 await clk('#delall'); await clk('#delall'); await page.waitForTimeout(200);
 ok(await nR()===0,'Historie geloescht'); t=await tr(); ok(t.some(x=>x.kind==='rounds'&&x.rounds.length===1),'Sammelposten Runden');
 await clk('[data-restore]'); await page.waitForTimeout(200); ok(await nR()===1,'Historie wiederhergestellt');
 // 4) Admin-PIN
 await page.locator('#admBox summary').click(); await page.fill('#adm-pin','12'); await page.click('#adm-set'); await page.waitForTimeout(100);
 ok(!(await page.evaluate(()=>window.__SK.get('settings').adminHash)),'PIN zu kurz abgelehnt');
 await page.fill('#adm-pin','4711'); await page.click('#adm-set'); await page.waitForTimeout(150);
 ok(!!(await page.evaluate(()=>window.__SK.get('settings').adminHash)),'PIN gesetzt'); ok((await page.textContent('#admBody')).includes('Admin angemeldet'),'Ersteller ist angemeldet');
 await page.click('#adm-out'); await page.waitForTimeout(100);
 await clk('[data-delr]'); await clk('[data-delr]'); await page.waitForTimeout(150);
 ok(await nR()===1,'Ohne Admin: Runde bleibt'); ok((await page.textContent('#status')).includes('nur der Admin'),'Hinweis nur Admin');
 await clk('#delall'); await clk('#delall'); await page.waitForTimeout(100); ok(await nR()===1,'Ohne Admin: Historie bleibt');
 await clk('#clear'); await clk('#clear'); await page.waitForTimeout(100); ok(await nG()===1,'Ohne Admin: Eintraege bleiben');
 await page.fill('#adm-pin','0000'); await page.click('#adm-in'); await page.waitForTimeout(100);
 ok((await page.textContent('#admBody')).includes('Admin-PIN')&&!(await page.textContent('#admBody')).includes('angemeldet (60'),'falsche PIN bleibt draussen');
 await page.fill('#adm-pin','4711'); await page.click('#adm-in'); await page.waitForTimeout(150);
 ok((await page.textContent('#admBody')).includes('angemeldet'),'richtige PIN meldet an');
 // einzelnes Spiel loeschen geht auch ohne Admin
 await page.click('#adm-out'); await page.locator('[data-del]').first().click(); await page.waitForTimeout(150);
 ok(await nG()===0,'Einzelnes Spiel loeschen ohne Admin erlaubt');
 await clk('[data-restore]'); await page.waitForTimeout(150);
 // 5) Backup
 const txt=await page.evaluate(()=>JSON.stringify(window.__SK.fn.backupObj()));
 const bo=JSON.parse(txt); ok(bo.app==='schafkopf-tabelle'&&bo.rounds.length===1&&bo.games.length===1,'Backup-Inhalt');
 await page.evaluate(()=>{ const s=window.__SK; });
 // Runde ausserhalb wegnehmen (als Admin), dann Backup einspielen
 await page.fill('#adm-pin','4711'); await page.click('#adm-in'); await page.waitForTimeout(100);
 await clk('[data-delr]'); await clk('[data-delr]'); await page.waitForTimeout(150);
 ok(await nR()===0,'als Admin Runde geloescht');
 await page.locator('#bkBox summary').click();
 await page.setInputFiles('#bk-file',{name:'s.json',mimeType:'application/json',buffer:Buffer.from(txt)}); await page.waitForTimeout(300);
 ok((await page.textContent('#bkPreview')).includes('1 neu'),'Vorschau: 1 neue Runde: '+(await page.textContent('#bkPreview')).slice(0,80));
 await page.click('#bk-apply'); await page.waitForTimeout(250);
 ok(await nR()===1,'Backup eingespielt: Runde da'); ok(await nG()===1,'laufende Spiele nicht verdoppelt');
 await page.setInputFiles('#bk-file',{name:'x.json',mimeType:'application/json',buffer:Buffer.from('{"a":1}')}); await page.waitForTimeout(250);
 ok((await page.textContent('#bkPreview')).includes('keine Sicherung'),'Fremde Datei abgelehnt');
 await page.setInputFiles('#bk-file',{name:'y.json',mimeType:'application/json',buffer:Buffer.from('kein json')}); await page.waitForTimeout(250);
 ok((await page.textContent('#bkPreview')).includes('kein JSON'),'Kaputte Datei abgelehnt');
 // 6) automatische Sicherung
 await page.waitForTimeout(4600);
 const sn=await page.evaluate(()=>JSON.parse(localStorage.getItem('schafkopf-snap-v1')||'[]'));
 ok(sn.length===1&&sn[0].rounds.length===1,'Automatische Sicherung: '+sn.length);
 // 7) Speicherfehler lokal
 await page.evaluate(()=>{ Storage.prototype.setItem=function(){ throw new Error('quota'); }; });
 await page.click('#c-decl-2'); await page.click('#c-part-3'); await page.click('#submit'); await page.waitForTimeout(250);
 ok((await page.textContent('#status')).includes('Speichern im Browser'),'Speicherfehler wird gemeldet');
 ok(await nG()===2,'Eintrag bleibt im Speicher sichtbar');
 ok(errs.length===0,'Fehler '+errs.join('|'));
 // 8) beschaedigte Daten
 const p2=await ctx.newPage(); await p2.addInitScript(()=>{window.__SK_TEST=true; try{ localStorage.setItem('schafkopf-tabelle-v2','{kaputt'); }catch(e){} });
 await p2.goto(path); await p2.waitForTimeout(400);
 ok((await p2.textContent('#status')).includes('beschädigt'),'Beschaedigte Daten gemeldet');
 ok(await p2.evaluate(()=>Object.keys(localStorage).some(k=>k.indexOf('schafkopf-tabelle-v2-defekt')===0)),'Kopie der defekten Daten aufbewahrt');
 await b.close(); console.log('V40 BESTANDEN',pass,'FEHLER',fail);
})();
