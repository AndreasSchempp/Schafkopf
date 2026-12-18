const __R=require('path').resolve(__dirname,'..'); const __F=f=>f==='schafkopf.html'?__R+'/src/app.html':f==='index.html'?__R+'/build/schafkopf-online.html':__R+'/build/'+f;
const { chromium } = require('playwright');
let P=0,F=0;const ok=(c,m)=>{if(c)P++;else{F++;console.log('FAIL: '+m);}};
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:390,height:844}})).newPage();
 await pg.route(/fonts/,r=>r.abort()); const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(()=>{window.__SK_TEST=true;window.__SK_NAV=true;});
 await pg.goto('file://'+__F('schafkopf-tabelle.html'));await pg.waitForTimeout(300);
 for(let i=0;i<3;i++) await pg.click('#w-next'); await pg.click('#w-finish'); await pg.click('#whoBar [data-me="Andi"]');
 for(const [d,p] of [[0,1],[1,2],[0,1]]){await pg.click('#c-decl-'+d);await pg.click('#c-part-'+p);await pg.click('#submit');await pg.waitForTimeout(100);}
 let hd=await pg.$$eval('#pay tr:first-child th',e=>e.map(x=>x.textContent));
 ok(hd.join('|')==='Spieler|Saldo|Aufr.|Platz|Zahlt','ohne Strafe: '+hd.join('|'));
 await pg.click('#evBox summary'); await pg.click('#e-who-2'); await pg.fill('#e-label','Falsch bedient'); await pg.fill('#e-amt','0,50'); await pg.click('#e-submit'); await pg.waitForTimeout(200);
 hd=await pg.$$eval('#pay tr:first-child th',e=>e.map(x=>x.textContent));
 ok(hd.join('|')==='Spieler|Saldo|Aufr.|Platz|Strafe|Zahlt','mit Strafe: '+hd.join('|'));
 const row=await pg.$$eval('#pay tr',r=>r.map(x=>[...x.children].map(c=>c.textContent.replace(/\s/g,' '))).filter(x=>x[0]==='Alex')[0]); ok(row&&row[4].includes('0,50'),'Strafe in Spalte 5 bei Alex: '+row);
 ok(errs.length===0,errs.join('|'));
 console.log('V56 BESTANDEN '+P+' FEHLER '+F);await b.close();})();
