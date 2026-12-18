const __R=require('path').resolve(__dirname,'..'); const __F=f=>f==='schafkopf.html'?__R+'/src/app.html':f==='index.html'?__R+'/build/schafkopf-online.html':__R+'/build/'+f;
const { chromium } = require('playwright');
const path='file://'+__F('schafkopf.html');
let pass=0,fail=0; function ok(c,m){ if(c)pass++; else {fail++;console.log('FAIL:',m);} }
(async()=>{
 const b=await chromium.launch(); const page=await (await b.newContext({viewport:{width:400,height:900}})).newPage();
 const errs=[]; page.on('pageerror',e=>errs.push(String(e)));
 await page.addInitScript(()=>{window.__SK_TEST=true;});
 await page.goto(path); await page.waitForTimeout(400);
 await page.evaluate(()=>localStorage.clear()); await page.reload(); await page.waitForTimeout(400);
 await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-finish'); await page.waitForTimeout(200);
 const names=()=>page.evaluate(()=>[...document.querySelectorAll('[data-sname]')].map(i=>i.value));
 await page.click('#settingsBox summary');
 ok(JSON.stringify(await names())==='["Patrick","Thomas","Alex","Andi"]','Startnamen');
 // Sitzordnung: Platz 1 nach unten
 await page.click('#s-dn-0'); await page.waitForTimeout(100);
 ok(JSON.stringify(await names())==='["Thomas","Patrick","Alex","Andi"]','Reihenfolge getauscht');
 const g=await page.evaluate(()=>window.__SK.fn.seq()); ok(g[0]===1&&g[1]===0,'seq folgt Einstellung');
 ok(await page.locator('#s-up-0').isDisabled(),'oberster Platz: hoch deaktiviert');
 // Umbenennen
 await page.fill('#s-name-0','Paddy'); await page.press('#s-name-0','Tab'); await page.waitForTimeout(100);
 ok((await names()).includes('Paddy'),'Umbenennen');
 // Spielformen
 await page.click('#s-f-geier'); await page.waitForTimeout(100);
 ok(await page.locator('#c-type-geier').count()===0,'Geier im Formular ausgeblendet');
 await page.click('#s-f-geier'); ok(await page.locator('#c-type-geier').count()===1,'Geier wieder da');
 ok(await page.locator('#s-stilles').getAttribute('aria-disabled')==='true','Stilles Solo grau');
 await page.click('#s-stilles',{force:true}); ok(await page.locator('#s-stilles').getAttribute('aria-pressed')!=='true','Stilles Solo nicht aktivierbar');
 // Nicht alle Formen abschaltbar
 for(const k of ['wenz','geier','solo','ramsch','kreuz']) await page.click('#s-f-'+k);
 await page.click('#s-f-sau'); await page.waitForTimeout(100);
 ok(await page.locator('#s-f-sau').getAttribute('aria-pressed')==='true','letzte Form bleibt');
 for(const k of ['wenz','geier','solo','ramsch','kreuz']) await page.click('#s-f-'+k);
 // Klopfen und Ramsch
 await page.click('#c-type-ramsch'); await page.waitForTimeout(100);
 ok(await page.locator('#tog-kl').count()===0,'Ramsch: kein Klopfen');
 await page.click('#c-type-sau'); await page.click('#tog-kl');
 ok(await page.locator('#c-type-ramsch').isDisabled(),'Ramsch gesperrt nach Klopfen');
 await page.click('#tog-kl'); ok(!(await page.locator('#c-type-ramsch').isDisabled()),'Ramsch wieder frei');
 // Spielerzahl nur ohne Spiele
 ok(!(await page.locator('#s-n-5').isDisabled()),'5 Spieler vor erstem Spiel waehlbar');
 await page.click('#s-n-5'); await page.waitForTimeout(100);
 ok((await names()).length===5,'5 Plaetze');
  // ===== Ueber Kreuz =====
 await page.click('#settingsBox summary');
 ok(await page.locator('#s-f-kreuz').count()===1,'Ueber Kreuz in den Einstellungen waehlbar');
 ok(await page.locator('#t-kreuz').count()===1,'Tarif fuer Ueber Kreuz einstellbar');
 const U=await page.evaluate(()=>{ const F=window.__SK.fn,S=window.__SK.get('settings'); const b={type:'kreuz',decl:0,part:2,sit:null,won:true,sch:0,lauf:0,kl:0,ko:false,re:false,dm:false};
   return {v:F.gameValue(b,S),l3:F.gameValue(Object.assign({},b,{lauf:3}),S),sch:F.gameValue(Object.assign({},b,{sch:1}),S),d:F.gameDeltas(b,S).slice(0,4),lc2:F.lcount(Object.assign({},b,{lauf:2}),S)}; });
 ok(U.v===10&&U.l3===20&&U.sch===20&&U.lc2===0,'Ueber Kreuz: Tarif 10, Laufende ab dem 3., Schneider +10 ('+JSON.stringify(U)+')');
 ok(JSON.stringify(U.d)==='[10,-10,10,-10]','Ueber Kreuz: Paar 1+3 gewinnt, Paar 2+4 zahlt');
 await page.click('#c-type-kreuz'); await page.waitForTimeout(100);
 ok(await page.locator('#tog-kl').count()===0&&await page.locator('#tog-ko').count()===0,'Ueber Kreuz: weder Klopfen noch Stoss');
 ok((await page.textContent('#formWrap')).includes('Wer hat gewonnen?')&&!(await page.textContent('#formWrap')).includes('Wer spielt?'),'Ueber Kreuz: Frage nach dem Gewinnerpaar statt Spieler');
 ok(await page.locator('#submit').isDisabled(),'Ueber Kreuz: ohne Auswahl nicht eintragbar');
 const t0=await page.textContent('#c-team-0'), t1=await page.textContent('#c-team-1');
 console.log('Paare:',t0,'|',t1);
 await page.click('#c-team-1'); await page.waitForTimeout(100);
 ok((await page.textContent('#preview')).includes('gewinnen gegen'),'Ueber Kreuz: Vorschau');
 await page.click('#submit'); await page.waitForTimeout(200);
 const kg=await page.evaluate(()=>window.__SK.get('games').slice(-1)[0]);
 ok(kg.type==='kreuz'&&kg.d.reduce((a,b)=>a+b,0)===0&&kg.d.filter(x=>x>0).length===2&&kg.sit>=0,'Ueber Kreuz: Spiel gespeichert, zwei Gewinner, Summe 0');
 ok((await page.textContent('#games')).includes('Über Kreuz'),'Ueber Kreuz: erscheint in der Liste');
 await page.click('#c-type-sau'); await page.click('#tog-kl');
 ok(await page.locator('#c-type-kreuz').isDisabled(),'Nach Klopfen kein Ueber Kreuz');
 await page.click('#tog-kl');
 // Fuenf Spieler: erst Aussetzen waehlen
 await page.click('#settingsBox summary'); await page.evaluate(()=>window.__SK.get('games')); 
 // ===== Gleichstand und neue Standardtarife =====
 const T=await page.evaluate(()=>{ const S=window.__SK.get('settings'); const old=window.__SK.get('games');
   const mk=d=>({type:'sau',d:d.concat([0]),geb:0}); const F=window.__SK.fn; const S4=Object.assign({},S,{n:4});
   window.__SK.set('settings',S4);
   window.__SK.set('games',[mk([50,-20,-20,-10])]); const a=F.settle().map(r=>[r.n.length>0,r.total,r.extra]);
   window.__SK.set('games',[mk([30,10,-20,-20])]); const b=F.settle().map(r=>[r.total,r.extra]);
   window.__SK.set('games',[mk([10,10,10,-30])]); const c=F.settle().map(r=>[r.total,r.extra]);
   window.__SK.set('games',[mk([0,0,0,0])]); const d=F.settle().map(r=>r.extra);
   window.__SK.set('games',old); window.__SK.set('settings',S);
   return {a,b,c,d,t:S.t}; });
 ok(JSON.stringify(T.b)==='[[30,0],[10,200],[-20,400],[-20,400]]','Gleichstand Letzte: beide zahlen den hoeheren Zuschlag, Plus zahlt nichts '+JSON.stringify(T.b));
 ok(JSON.stringify(T.c)==='[[10,300],[10,300],[10,300],[-30,400]]','Gleichstand: drei gleich im Plus zahlen nichts, Letzter 4 € ('+JSON.stringify(T.c)+')');
 ok(JSON.stringify(T.d)==='[0,0,0,0]','Alle bei 0: niemand zahlt');
 ok(T.t.wenz===30&&T.t.geier===30&&T.t.solo===30&&T.t.sau===10,'Standardtarif: Wenz, Geier, Solo je 30 Cent, Sau 10 ('+JSON.stringify(T.t)+')');
ok(errs.length===0,'keine JS-Fehler '+errs.join('|'));
 console.log('BESTANDEN',pass,'FEHLER',fail); await b.close();
})();
