const __R=require('path').resolve(__dirname,'..'); const __F=f=>f==='schafkopf.html'?__R+'/src/app.html':f==='index.html'?__R+'/build/schafkopf-online.html':__R+'/build/'+f;
const { chromium } = require('playwright');
let P=0,F=0;const ok=(c,m)=>{if(c)P++;else{F++;console.log('FAIL: '+m);}};
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:390,height:844}})).newPage();
 await pg.route(/fonts/,r=>r.abort()); const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(()=>{window.__SK_TEST=true;window.__SK_NAV=true;});
 await pg.goto('file://'+__F('schafkopf-tabelle.html'));await pg.waitForTimeout(1500);
 for(let i=0;i<3;i++) await pg.click('#w-next'); await pg.click('#w-finish');
 ok(await pg.evaluate(()=>document.getElementById('secZettel').hidden),'ohne Spiele kein Zettel');
 for(let k=0;k<5;k++){ await pg.click('#c-decl-'+(k%4)); await pg.click('#c-part-'+((k+1)%4)); if(k===2) await pg.click('#c-won-0'); await pg.click('#submit'); await pg.waitForTimeout(120); }
 const rows=await pg.$$eval('#zettel tr',t=>t.map(r=>[r.className,[...r.cells].map(c=>c.textContent)]));
 ok(rows.length===6,'Kopf + 5 Spiele: '+rows.length);
 ok(rows[5][0].includes('blk')&&rows[5][0].includes('last'),'Strich nach 4 Spielen, letzte Zeile fett');
 const tot=await pg.evaluate(()=>{const g=window.__SK.get('games');const t=[0,0,0,0];g.forEach(x=>x.d.slice(0,4).forEach((v,i)=>t[i]+=v));return t;});
 ok(rows[5][1].slice(1).join('|')===tot.map(v=>v===0?'0':(v<0?'−':'')+(Math.abs(v)/100).toFixed(2).replace('.',',')).join('|'),'Endstand passt: '+rows[5][1].join('|')+' / '+tot);
 ok(await pg.$$eval('#zettel tr:nth-child(2) td.sp',t=>t.length)===2,'Spielerseite markiert');
 // Runde abrechnen, neues Spiel -> Runden-Köpfe, kumuliert weiter
 await pg.evaluate(()=>window.scrollTo(0,0)); await pg.click('#nav-play').catch(()=>{}); await pg.click('#endBtn'); await pg.click('#endBtn'); await pg.waitForTimeout(300);
 await pg.click('#abr-close').catch(()=>{}); await pg.click('#w-keep, #w-later',{timeout:1500}).catch(()=>{});
 await pg.click('#c-decl-1'); await pg.click('#c-part-2'); await pg.click('#submit'); await pg.waitForTimeout(150);
 const r2=await pg.$$eval('#zettel tr',t=>t.map(r=>[r.className,[...r.cells].map(c=>c.textContent)]));
 ok(r2.filter(r=>r[0].includes('rhead')).length===2,'zwei Runden-Köpfe: '+JSON.stringify(r2.map(r=>r[0])));
 const last=r2[r2.length-1][1]; ok(last[0]==='6','Nummer läuft weiter: '+last[0]);
 // Archiv unter Auswertung
 ok(await pg.evaluate(()=>!!document.querySelector('#tab-hist #secArchive')&&!document.querySelector('#tab-stand #secArchive')),'Archiv unter Historie');
 await pg.click('#nav-stand'); await pg.waitForTimeout(200); await pg.screenshot({path:__R+'/build/rev/zettel64.png',fullPage:true});
 ok(errs.length===0,errs.join('|'));
 console.log('V64 BESTANDEN '+P+' FEHLER '+F);await b.close();})();
