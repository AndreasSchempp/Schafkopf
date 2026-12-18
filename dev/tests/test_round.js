const __R=require('path').resolve(__dirname,'..'); const __F=f=>f==='schafkopf.html'?__R+'/src/app.html':f==='index.html'?__R+'/build/schafkopf-online.html':__R+'/build/'+f;
const { chromium } = require('playwright');
const path='file://'+__F('schafkopf.html');
let pass=0,fail=0; function ok(c,m){ if(c)pass++; else {fail++;console.log('FAIL:',m);} }
(async()=>{
 const b=await chromium.launch(); const page=await (await b.newContext({viewport:{width:400,height:900}})).newPage();
 const errs=[]; page.on('pageerror',e=>errs.push(String(e)));
 await page.addInitScript(()=>{window.__SK_TEST=true; window.__copied=null; Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.__copied=t;}},configurable:true});});
 await page.goto(path); await page.waitForTimeout(400);
 await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-finish'); await page.waitForTimeout(250);
 const M=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
 const def=M[new Date().getMonth()]+' 1', def2=M[new Date().getMonth()]+' 2';
 // Reihenfolge im Formular
 const ft=await page.textContent('#formWrap');
 ok(ft.indexOf('Wer spielt?')>=0&&ft.indexOf('Wer spielt?')<ft.indexOf('Spielart'),'Wer spielt? steht vor der Spielart');
 ok(ft.indexOf('Gibt')<ft.indexOf('Wer spielt?'),'Gibt steht vor Wer spielt?');
 // Standardname
 ok((await page.textContent('#roundSum')).trim()==='Runde: '+def,'Standardname nach Monat: '+def);
 // Rundenname und Ort setzen
 await page.click('#roundSum'); await page.fill('#r-place','Giesing'); await page.press('#r-place','Tab'); await page.waitForTimeout(150);
 ok((await page.textContent('#roundSum')).trim()==='Runde: '+def+' · Giesing','Zusammenfassung mit Name und Ort');
 const sv=await page.evaluate(()=>JSON.parse(localStorage.getItem('schafkopf-tabelle-v2')).settings);
 ok(sv.roundPlace==='Giesing','Name und Ort gespeichert');
 // Spiele und Beenden
 await page.click('#c-decl-0'); await page.click('#c-type-sau'); await page.click('#c-part-1'); await page.click('#submit'); await page.waitForTimeout(150);
 await page.click('#c-decl-2'); await page.click('#c-type-wenz'); await page.click('#submit'); await page.waitForTimeout(150);
 await page.evaluate(()=>window.scrollTo(0,0)); await page.click('#endBtn'); await page.click('#endBtn'); await page.waitForTimeout(300);
 const r0=await page.evaluate(()=>window.__SK.get('rounds')[0]);
 ok(r0.name===def&&r0.place==='Giesing','Runde speichert Name und Ort');
 const abr=await page.textContent('#abr'); ok(abr.includes('Giesing'),'Abrechnung zeigt Ort');
 await page.evaluate(()=>document.querySelectorAll('#secArchive details, #secArchive').forEach(d=>{if(d.tagName==='DETAILS')d.open=true;})); await page.click('#share-0'); await page.waitForTimeout(150);
 const cp=await page.evaluate(()=>window.__copied); ok(cp.split('\n')[0].includes(def)&&cp.split('\n')[0].includes('Giesing'),'Teilen-Text nennt Name und Ort: '+cp.split('\n')[0]);
 ok((await page.textContent('#roundSum')).trim()==='Runde: '+def2,'Neue Runde: Nummer zaehlt weiter, Ort ist leer');
 // Ohne Namen: Standardname wird gespeichert
 await page.click('#abr-close'); await page.click('#w-keep, #w-later',{timeout:1500}).catch(()=>{}); await page.click('#c-decl-1'); await page.click('#c-type-solo'); await page.click('#submit'); await page.waitForTimeout(150);
 await page.evaluate(()=>window.scrollTo(0,0)); await page.click('#endBtn'); await page.click('#endBtn'); await page.waitForTimeout(300);
 const r1=await page.evaluate(()=>window.__SK.get('rounds')[0]); ok(r1.name===def2,'Zweite Runde heisst '+def2+' gespeichert (war '+r1.name+')');
 // CSV
 const csv=await page.evaluate(()=>window.__SK.fn.csvRounds()); ok(csv.split('\r\n')[0].endsWith('Rundenname;Ort')&&csv.includes(def+';Giesing'),'CSV Abrechnungen mit Name und Ort');
 const cg=await page.evaluate(()=>window.__SK.fn.csvGames()); ok(cg.split('\r\n')[0].endsWith('Rundenname;Ort')&&cg.includes(def+';Giesing'),'CSV Spiele mit Name und Ort');
 // Archiv: Anzeige und Loeschen
 await page.click('#abr-close'); await page.click('#w-keep, #w-later',{timeout:1500}).catch(()=>{}); await page.evaluate(()=>document.querySelectorAll('#secArchive details').forEach(d=>d.open=true)); await page.waitForTimeout(150);
 const sums=await page.locator('#archive details.abend > details.arch').allTextContents();
 ok(sums.length===2&&sums.some(t=>t.includes('Giesing')&&t.includes('Rundenname: '+def))&&sums.some(t=>t.includes('Rundenname: '+def2)),'Archiv: Namen in den Runden '+JSON.stringify(sums.map(t=>t.slice(0,80))));
 await page.locator('#delr-0').evaluate(el=>{el.closest('details').open=true;});
 await page.click('#delr-0'); ok((await page.textContent('#delr-0')).includes('Wirklich'),'Loeschen braucht zweiten Tipp');
 ok((await page.evaluate(()=>window.__SK.get('rounds').length))===2,'Nach erstem Tipp noch beide Runden');
 await page.click('#delr-0'); await page.waitForTimeout(200);
 ok((await page.evaluate(()=>window.__SK.get('rounds').length))===1,'Runde geloescht');
 ok((await page.textContent('#secArchive')).includes(def),'Die richtige Runde (neueste) wurde geloescht, aeltere bleibt');
 ok(errs.length===0,'keine JS-Fehler '+errs.join('|'));
 console.log('ROUND BESTANDEN',pass,'FEHLER',fail); await b.close();
})();
