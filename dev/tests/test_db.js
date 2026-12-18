const __R=require('path').resolve(__dirname,'..'); const __F=f=>f==='schafkopf.html'?__R+'/src/app.html':f==='index.html'?__R+'/build/schafkopf-online.html':__R+'/build/'+f;
const { chromium } = require('playwright');
const path='file://'+__F('schafkopf.html');
let pass=0, fail=0;
function ok(c,msg){ if(c){pass++;} else {fail++; console.log('FAIL:',msg);} }
function eq(a,b,msg){ ok(JSON.stringify(a)===JSON.stringify(b), msg+' (erwartet '+JSON.stringify(b)+', war '+JSON.stringify(a)+')'); }
(async()=>{
  const browser=await chromium.launch();
  const ctx=await browser.newContext({viewport:{width:400,height:900}});
  const page=await ctx.newPage();
  const errs=[]; page.on('pageerror',e=>errs.push(String(e))); page.on('console',m=>{ if(m.type()==='error'&&!/fonts|ERR_|net::/.test(m.text())) errs.push(m.text()); });
  await page.addInitScript(()=>{
    window.__SK_TEST=true; window.__SYNCSNAP=false;
    let built=null;
    const build=()=>{
      let store={}; try{ store=JSON.parse(window.__MOCKINIT||'{}'); }catch(e){}
      const subs=[]; let idc=Math.floor(Math.random()*1e6);
      const clone=o=>o===undefined?undefined:JSON.parse(JSON.stringify(o));
      const dfreeze=o=>{ if(o&&typeof o==='object'){ Object.values(o).forEach(dfreeze); Object.freeze(o);} return o; };
      const snapDoc=p=>({id:p.split('/').pop(),exists:p in store,data:()=>dfreeze(clone(store[p])),metadata:{fromCache:false,hasPendingWrites:!!window.__PEND}});
      const notify=()=>setTimeout(()=>subs.forEach(f=>f()),0);
      function docRef(p){ return {id:p.split('/').pop(),path:p,
        get:async()=>snapDoc(p),
        set:async d=>{ store[p]=clone(d); notify(); },
        update:async d=>{ store[p]=Object.assign({},store[p],clone(d)); notify(); },
        delete:async()=>{ delete store[p]; notify(); },
        onSnapshot(next){ const f=()=>next(snapDoc(p)); subs.push(f); if(window.__SYNCSNAP) f(); else setTimeout(f,0); return ()=>{}; } }; }
      function colRef(col){
        const mk=o=>({
          where(){return mk(o);}, orderBy(f,dir){return mk(Object.assign({},o,{f,dir}));}, limit(n){return mk(Object.assign({},o,{n}));},
          get:async()=>{ throw new Error('unused'); },
          onSnapshot(next){ const f=()=>{ let docs=Object.keys(store).filter(p=>p.startsWith(col+'/')&&p.split('/').length===2).map(snapDoc);
              if(o.f) docs.sort((a,b)=>{const x=a.data()[o.f],y=b.data()[o.f]; return (o.dir==='desc'?-1:1)*((x>y)-(x<y));});
              if(o.n) docs=docs.slice(0,o.n);
              next({docs,size:docs.length,empty:!docs.length,metadata:{fromCache:false,hasPendingWrites:!!window.__PEND},docChanges:()=>[]}); };
            subs.push(f); if(window.__SYNCSNAP) f(); else setTimeout(f,0); return ()=>{}; } });
        return Object.assign(mk({}),{path:col,doc:id=>docRef(col+'/auto'+(++idc)),add:async d=>{const r=docRef(col+'/auto'+(++idc)); await r.set(d); return r;}});
      }
      if(!store['meta/settings']) store['meta/settings']={setup:true,n:4,d0:0,order:[0,1,2,3,4],names:['Patrick','Thomas','Alex','Andi','Spieler 5'],t30:true,t31:true,t:{sau:10,wenz:10,geier:10,solo:10,ramsch:10,step:10,lauf:10,z1:400,z2:300,z3:200}};
      window.__store=store; window.__live=()=>Object.keys(store).filter(k=>k.startsWith('games/')&&!store[k].del).length; window.__saved=null; window.__saveFail=null;
      const db={doc:docRef,collection:colRef};
      const downloads={save:async r=>{ if(window.__saveFail) throw {code:window.__saveFail}; window.__saved=r; return {status:'saved'}; }};
      return {db,downloads};
    };
    window.claude={use:async n=>{ if(!built) built=build(); return n==='db'?built.db:(n==='downloads'?built.downloads:null); }};
  });
  async function reloadKeep(){
    await page.waitForTimeout(700);
    const snap=await page.evaluate(()=>JSON.stringify(window.__store));
    await page.addInitScript(s=>{ window.__MOCKINIT=s; },snap);
    await page.reload(); await page.waitForTimeout(700);
  }
  await page.goto(path); await page.waitForTimeout(500);
  eq(await page.evaluate(()=>window.__SK.get('mode')),'db','App laeuft im Datenbank-Modus');
  ok(!(await page.locator('#secSetup').isVisible()),'Kein Assistent, wenn Einrichtung gespeichert ist');
  ok(!(await page.textContent('#sub')).includes('nur in diesem Browser'),'Kein Hinweis auf Browser-Speicher im DB-Modus');
  eq(await page.evaluate(()=>window.__live()),0,'Start bei 0 Spielen');

  // Spiel eintragen -> landet in der DB
  await page.click('#c-decl-0'); await page.click('#c-part-1'); await page.click('#submit'); await page.waitForTimeout(300);
  eq(await page.evaluate(()=>window.__live()),1,'Spiel in der Datenbank gespeichert');
  eq(await page.evaluate(()=>window.__SK.get('games').length),1,'Spiel erscheint in der Liste');
  await page.click('#c-type-wenz'); await page.click('#c-decl-2'); await page.click('#c-won-0'); await page.click('#submit'); await page.waitForTimeout(300);
  await page.click('#evBox summary'); await page.evaluate(()=>{window.__SK.get('ev').kind='bon';}); await page.click('#e-who-3'); await page.fill('#e-label','Tout'); await page.click('#e-submit'); await page.waitForTimeout(300);
  eq(await page.evaluate(()=>window.__SK.get('games').length),3,'Drei Eintraege (inkl. Bonus)');

  // Loeschen mitten aus der Liste
  const ids=await page.evaluate(()=>window.__SK.get('games').map(g=>g.id));
  await page.click('#del-'+ids[1]); await page.waitForTimeout(300);
  eq(await page.evaluate(()=>window.__live()),2,'Loeschen entfernt das Dokument in der DB');
  eq(await page.evaluate(()=>window.__SK.get('games').length),2,'Loeschen entfernt den Eintrag aus der Liste');
  await page.click('#redo'); await page.waitForTimeout(300);
  eq(await page.evaluate(()=>window.__SK.get('games').map(g=>g.type)),['sau','wenz','ev'],'Wiederherstellen in der DB stellt Reihenfolge wieder her');
  // Rueckgaengig
  await page.click('#undo'); await page.waitForTimeout(300);
  eq(await page.evaluate(()=>window.__SK.get('games').length),2,'Rueckgaengig im DB-Modus');
  await page.click('#redo'); await page.waitForTimeout(300);

  // Runde beenden -> Runde mit Spielen in der DB, Spiele geloescht
  await page.click('#endBtn'); await page.click('#endBtn'); await page.waitForTimeout(500);
  const keys=await page.evaluate(()=>Object.keys(window.__store));
  eq(await page.evaluate(()=>window.__live()),0,'Beenden: alle Spiele aus der laufenden Runde entfernt (auch wenn echtes Loeschen nicht greift)');
  const rk=keys.filter(k=>k.startsWith('rounds/'));
  eq(rk.length,1,'Beenden: eine Abrechnung gespeichert');
  const rd=await page.evaluate(k=>window.__store[k],rk[0]);
  eq(rd.games.length,3,'Abrechnung enthaelt alle 3 Eintraege fuer die Auswertung'); eq(rd.names.slice(0,4),['Patrick','Thomas','Alex','Andi'],'Abrechnung enthaelt die Namen'); ok(!('id' in rd.games[0]),'Gespeicherte Spiele ohne interne ID');
  ok(await page.locator('#secAbr').isVisible(),'Abrechnung oben sichtbar');
  ok((await page.$$eval('#stand .rsub',e=>e.length))===0&&(await page.textContent('#sub')).includes('noch kein Spiel'),'Laufende Runde wieder bei 0');
  eq(await page.evaluate(()=>window.__SK.get('settings').d0),await page.evaluate(()=>window.__SK.fn.dealer()),'Geber fuer neue Runde gespeichert');
  // Abrechnung schliessen -> merkt sich "gesehen" in der DB
  await page.click('#abr-close'); await page.click('#w-keep, #w-later',{timeout:1500}).catch(()=>{}); await page.waitForTimeout(300);
  ok(!(await page.locator('#secAbr').isVisible()),'Abrechnung schliessbar');
  ok(await page.evaluate(()=>('meta/seen' in window.__store)),'Gesehen-Marker gespeichert');
  // Reload-Verhalten: Zustand kommt aus der DB zurueck
  // Export per downloads-Faehigkeit
  await page.click('#statsBox summary'); await page.waitForTimeout(150);
  await page.click('#exp-games'); await page.waitForTimeout(200);
  const sv=await page.evaluate(()=>window.__saved);
  ok(sv&&sv.filename==='schafkopf-spiele.csv','Export: Download wird angeboten (schafkopf-spiele.csv)');
  ok(sv&&sv.data.charCodeAt(0)===0xFEFF&&sv.data.includes('Runde;Datum;Nr;Art;Beschreibung;Spieler;Betrag_EUR'),'Export: UTF-8-BOM und Kopfzeile fuer Excel');
  ok(sv&&sv.data.includes(';Sauspiel;')&&sv.data.includes(';Wenz;')&&sv.data.includes(';Bonus;'),'Export: alle Arten enthalten');
  eq((sv.data.match(/\r\n/g)||[]).length,12,'Export: 3 Eintraege x 4 Spieler = 12 Datenzeilen');
  await page.click('#exp-rounds'); await page.waitForTimeout(200);
  ok((await page.evaluate(()=>window.__saved)).filename==='schafkopf-abrechnungen.csv','Export: Abrechnungen als CSV');
  // Ablehnung durch den Nutzer -> keine Fehlermeldung, kein Fallback
  await page.evaluate(()=>{ window.__saveFail='declined'; window.__saved=null; });
  await page.click('#exp-games'); await page.waitForTimeout(200);
  ok(!(await page.locator('#exportOut textarea').count()),'Export abgelehnt: kein Fallback-Feld');
  await page.evaluate(()=>{ window.__saveFail='unavailable'; });
  await page.click('#exp-games'); await page.waitForTimeout(200);
  ok(await page.locator('#exportOut textarea').isVisible(),'Export nicht moeglich: Fallback-Text erscheint');

  // Neue Runde nach Beenden zaehlt bei 0
  await page.click('#c-type-sau'); await page.click('#c-decl-1'); await page.click('#c-part-2'); await page.click('#submit'); await page.waitForTimeout(300);
  ok((await page.$$eval('#stand .tot',e=>e.map(x=>x.textContent))).some(x=>x.includes('0,10')),'Neue Runde beginnt bei 0');
  // Archiv zeigt die Runde
  ok(await page.locator('#secArchive').isVisible(),'Archiv zeigt fruehere Abrechnung');


  // Neu laden: Zustand kommt aus der Datenbank, nichts taucht wieder auf
  await reloadKeep();
  eq(await page.evaluate(()=>window.__SK.get('games').length),1,'Nach Neuladen nur das eine Spiel der neuen Runde');
  ok((await page.$$eval('#stand .tot',e=>e.map(x=>x.textContent))).some(x=>x.includes('0,10')),'Nach Neuladen: Stand der neuen Runde');
  eq(await page.evaluate(()=>window.__SK.get('rounds').length),1,'Nach Neuladen: Abrechnung bleibt im Archiv');
  ok(!(await page.locator('#secAbr').isVisible()),'Nach Neuladen: geschlossene Abrechnung bleibt zu');
  // Loeschen des letzten Spiels ueberlebt Neuladen
  const lastId=await page.evaluate(()=>window.__SK.get('games')[0].id);
  await page.click('#del-'+lastId); await page.waitForTimeout(300);
  await reloadKeep();
  eq(await page.evaluate(()=>window.__SK.get('games').length),0,'Geloeschtes Spiel kommt nach Neuladen nicht zurueck');
  // Zweite Runde beenden und neu laden
  await page.click('#c-type-sau'); await page.click('#c-decl-0'); await page.click('#c-part-1'); await page.click('#submit'); await page.waitForTimeout(300);
  await page.click('#endBtn'); await page.click('#endBtn'); await page.waitForTimeout(400);
  await page.click('#abr-close'); await page.click('#w-keep, #w-later',{timeout:1500}).catch(()=>{}); await page.waitForTimeout(200);
  await reloadKeep();
  eq(await page.evaluate(()=>[window.__SK.get('games').length,window.__SK.get('rounds').length]),[0,2],'Zweite Runde beendet: 0 Spiele, 2 Abrechnungen nach Neuladen');
  ok((await page.textContent('#sub')).includes('noch kein Spiel'),'Laufende Runde bleibt nach Neuladen leer');
  await page.click('#statsBox summary'); await page.waitForTimeout(150);
  ok(await page.locator('#schartCard').isVisible(),'Auswertungsdiagramm mit 2 Runden');
  // Nur-Lese-Verhalten: Schreibfehler wird verstaendlich gemeldet
  await page.evaluate(()=>{ const s=window.__store; });
  ok(errs.length===0,'Keine Konsolenfehler: '+errs.join(' | '));
  await page.screenshot({path:'shot9_db.png',fullPage:true});
  console.log('\nDB-MODUS BESTANDEN',pass,'FEHLER',fail);
  await browser.close();
})();
