const __R=require('path').resolve(__dirname,'..'); const __F=f=>f==='schafkopf.html'?__R+'/src/app.html':f==='index.html'?__R+'/build/schafkopf-online.html':__R+'/build/'+f;
const { chromium } = require('playwright');
const path='file://'+__F('schafkopf.html');
let pass=0,fail=0; function ok(c,m){ if(c)pass++; else {fail++;console.log('FAIL:',m);} }
(async()=>{
 const b=await chromium.launch(); const page=await (await b.newContext({viewport:{width:400,height:900}})).newPage();
 const errs=[]; page.on('pageerror',e=>errs.push(String(e)));
 await page.addInitScript(()=>{window.__SK_TEST=true;});
 await page.goto(path); await page.waitForTimeout(400);
 await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-finish'); await page.waitForTimeout(200);
 await page.click('#c-type-kreuz');
 ok((await page.textContent('#c-team-0')).trim()==='Patrick und Alex'&&(await page.textContent('#c-team-1')).trim()==='Thomas und Andi','4 Spieler: Paare Platz 1+3 und 2+4');
 await page.click('#c-team-0'); await page.click('#submit'); await page.waitForTimeout(200);
 await page.click('#c-type-kreuz'); await page.click('#c-team-1'); await page.click('#l-plus'); await page.click('#l-plus'); await page.click('#l-plus'); await page.click('#submit'); await page.waitForTimeout(200);
 const g=await page.evaluate(()=>window.__SK.get('games').map(x=>x.d.slice(0,4)));
 ok(JSON.stringify(g)==='[[10,-10,10,-10],[-20,20,-20,20]]','Betraege: Spiel 1 (10) und Spiel 2 mit 3 Laufenden (20): '+JSON.stringify(g));
 await page.waitForTimeout(300); const txt=await page.textContent('#games'); ok(txt.includes('Über Kreuz')&&txt.includes('Patrick und Alex gewinnen')&&txt.includes('3 Laufende (1 gezählt)'),'Beschreibung in der Liste');
 // Sitzordnung aendern -> Paare folgen
 await page.click('#settingsBox summary'); await page.click('#s-dn-1'); await page.waitForTimeout(150);
 await page.click('#c-type-kreuz'); 
 ok((await page.textContent('#c-team-0')).trim()==='Patrick und Thomas','Paare folgen der geaenderten Sitzordnung');
 // Runde beenden -> Auswertung zaehlt alle vier
 await page.evaluate(()=>window.scrollTo(0,0)); await page.click('#endBtn'); await page.click('#endBtn'); await page.waitForTimeout(300);
 await page.click('#statsBox summary'); await page.waitForTimeout(200);
 const st=await page.evaluate(()=>window.__SK.fn.statsData().players.map(p=>[p.name,p.played,p.won]));
 ok(JSON.stringify(st.sort())===JSON.stringify([['Alex',2,1],['Andi',2,1],['Patrick',2,1],['Thomas',2,1]]),'Auswertung: alle vier haben 2 gespielt, 1 gewonnen '+JSON.stringify(st));
 ok(!(await page.textContent('#stats')).includes('Solo/Wenz/Geier'),'Ueber Kreuz zaehlt nicht als Solo');
 ok(errs.length===0,'keine JS-Fehler '+errs.join('|'));
 console.log('KREUZ4 BESTANDEN',pass,'FEHLER',fail); await b.close();
})();
