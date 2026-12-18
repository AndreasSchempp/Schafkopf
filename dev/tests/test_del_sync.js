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
    window.__SK_TEST=true; window.__SYNCSNAP=true;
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
  async function reloadKeep2(){
    await page.waitForTimeout(700);
    const snap=await page.evaluate(()=>JSON.stringify(window.__store));
    await page.addInitScript(s=>{ window.__MOCKINIT=s; },snap);
    await page.reload(); await page.waitForTimeout(1200);
  }
  await page.goto(path); await page.waitForTimeout(500);
  const add=async()=>{ await page.click('#c-decl-0'); await page.click('#c-part-1'); await page.click('#submit'); await page.waitForTimeout(250); };
  // A: Loeschen mit update
  await add(); await add(); eq(await page.evaluate(()=>window.__live()),2,'2 Spiele');
  await page.click('#games button[data-del]'); await page.waitForTimeout(400);
  eq(await page.evaluate(()=>window.__live()),1,'Loeschen: 1 Spiel live');
  eq(await page.evaluate(()=>[Object.keys(window.__store).filter(k=>k.startsWith('games/')).length,Object.values(window.__store).filter(v=>v.del).length]),[1,0],'Loeschen entfernt das Original, legt kein neues Dokument an');
  eq(await page.evaluate(()=>window.__SK.get('games').length),1,'Loeschen: Liste zeigt 1');
  // B: Rueckgaengig + Wiederherstellen
  await page.click('#undo'); await page.waitForTimeout(400);
  eq(await page.evaluate(()=>window.__live()),0,'Rueckgaengig: 0');
  await page.click('#redo'); await page.waitForTimeout(400);
  eq(await page.evaluate(()=>window.__live()),1,'Wiederherstellen: 1 (keine Duplikate)');
  // C: update schlaegt fehl -> Fallback set
  await page.evaluate(async()=>{ const db=(await window.claude.use('db')); const o=db.doc; db.doc=p=>{ const r=o(p); const u=r.update; r.update=async()=>{ throw {code:'invalid_argument'}; }; return r; }; });
  await page.click('#undo'); await page.waitForTimeout(400);
  eq(await page.evaluate(()=>window.__live()),0,'Fallback set: geloescht trotz fehlgeschlagenem update');
  // D: Loeschen haengt -> andere Eintraege werden trotzdem sofort gespeichert (Warteschlange je Dokument)
  await add(); eq(await page.evaluate(()=>window.__live()),1,'D: neues Spiel');
  await page.evaluate(async()=>{ const db=(await window.claude.use('db')); const o=db.doc; db.doc=p=>{ const r=o(p); if(p.startsWith('games/')){ r.update=()=>new Promise(()=>{}); r.set=()=>new Promise(()=>{}); r.delete=()=>new Promise(()=>{}); } return r; }; });
  await page.click('#undo'); await page.waitForTimeout(100);
  await page.evaluate(async()=>{ const db=(await window.claude.use('db')); const o=db.collection; db.collection=c=>{ const r=o(c); return r; }; });
  await add(); await page.waitForTimeout(400);
  ok(await page.evaluate(()=>window.__live())>=1,'D: neues Spiel landet trotz haengendem Loeschen');
  await page.waitForTimeout(500);
  // I: Abrechnung kann nicht gespeichert werden -> Spiele bleiben erhalten
  await page.evaluate(async()=>{ const db=(await window.claude.use('db')); const o=db.doc; db.doc=p=>{ const r=o(p); if(p.startsWith('rounds/')){ r.set=async()=>{ throw {code:'invalid_argument'}; }; } return r; }; });
  const before=await page.evaluate(()=>window.__SK.get('games').length);
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.click('#endBtn'); await page.click('#endBtn'); await page.waitForTimeout(600);
  eq(await page.evaluate(()=>window.__SK.get('games').length),before,'I: Spiele bleiben nach gescheiterter Abrechnung erhalten');
  ok(await page.evaluate(()=>Object.keys(window.__store).filter(k=>k.startsWith('games/')&&!window.__store[k].del).length)>=before,'I: Spiele in der Datenbank unveraendert');
  ok((await page.textContent('#status')).includes('Abrechnung konnte nicht gespeichert'),'I: Fehlermeldung sichtbar');
  // E: Layout
  const y=await page.evaluate(()=>({chart:document.getElementById('chart').getBoundingClientRect().top+scrollY, games:document.getElementById('games').getBoundingClientRect().top+scrollY, set:document.getElementById('settingsBox').getBoundingClientRect().top+scrollY}));
  ok(y.chart>y.games&&y.chart<y.set,'Grafik unter den Spielen, vor den Einstellungen');
  await page.evaluate(()=>document.getElementById('stand').scrollIntoView()); await page.waitForTimeout(300);
  ok(!(await page.locator('#miniStand').isVisible()),'Leiste verborgen, solange Stand sichtbar');
  await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight)); await page.waitForTimeout(300);
  ok(await page.locator('#miniStand').isVisible(),'Klebende Stand-Leiste beim Scrollen sichtbar');
  const bx=await page.locator('#miniStand').boundingBox(); ok(bx&&bx.y<5&&bx.width<=400,'Leiste klebt oben und passt in die Breite');
  ok(!(await page.textContent('body')).includes('Stilles Solo ist nicht')&&!(await page.textContent('body')).includes('nicht verfügbar'),'Kein Stilles-Solo-Hinweis');
  ok(await page.locator('#e-to-all').count()===0,'Keine Option "An jeden Mitspieler"');
  // F: Foto
  await page.evaluate(()=>{const b=document.getElementById('nav-eval'); if(b) b.click();}); ok(await page.locator('#hero img').count()===1,'Kopfbild vorhanden (Auswertung)');
  ok(await page.evaluate(()=>{const i=document.querySelector('#hero img'); return i.complete&&i.naturalWidth>=900;}),'Kopfbild geladen');
  ok((await page.locator('#hero img').getAttribute('alt')||'').length>20,'Kopfbild hat Beschreibung');
  // G: Speichern-Anzeige
  await page.evaluate(()=>{ window.__PEND=true; });
  await page.evaluate(()=>window.scrollTo(0,0)); await add(); await page.waitForTimeout(300);
  ok((await page.textContent('#sub')).includes('speichert'),'Anzeige "speichert" bei unbestaetigtem Schreiben');
  await page.evaluate(()=>{ window.__PEND=false; });
  await add(); await page.waitForTimeout(300);
  ok(!(await page.textContent('#sub')).includes('speichert'),'Anzeige verschwindet nach Bestaetigung');
  // H: einmaliges Aufraeumen alter Loesch-Markierungen beim Start
  await page.evaluate(async()=>{ window.__store['games/alt1']={ts:5,type:'sau',del:true,d:[0,0,0,0,0]}; window.__store['games/alt2']={ts:6,type:'sau',del:true,d:[0,0,0,0,0]}; });
  await reloadKeep2();
  eq(await page.evaluate(()=>Object.values(window.__store).filter(v=>v.del).length),0,'Alte Loesch-Markierungen werden beim Start entfernt');
  // J: Rundenname/Ort und Runde loeschen im DB-Modus
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.evaluate(async()=>{ const db=(await window.claude.use('db')); }); 
  await page.click('#roundSum'); await page.fill('#r-place','Giesing'); await page.press('#r-place','Tab'); await page.waitForTimeout(300);
  ok(await page.evaluate(()=>window.__store['meta/settings'].roundPlace==='Giesing'),'J: Name und Ort in der Datenbank');
  await page.evaluate(()=>{ window.__PEND=false; });
  await page.evaluate(async()=>{ const db=(await window.claude.use('db')); const o=db.doc; db.doc=p=>o(p); });
  await page.evaluate(()=>{ for(const k of Object.keys(window.__store)) if(k.startsWith('games/')&&window.__store[k].del) delete window.__store[k]; });
  await add(); await add(); await page.waitForTimeout(300);
  await page.evaluate(()=>window.scrollTo(0,0)); await page.click('#endBtn'); await page.click('#endBtn'); await page.waitForTimeout(700);
  const rk=await page.evaluate(()=>Object.keys(window.__store).filter(k=>k.startsWith('rounds/')));
  ok(rk.length>=1&&await page.evaluate(k=>/ \d+$/.test(window.__store[k[0]].name)&&window.__store[k[0]].place==='Giesing',rk),'J: Runde mit Name und Ort in der Datenbank');
  await page.click('#abr-close'); await page.click('#w-keep, #w-later',{timeout:1500}).catch(()=>{}); 
  await page.evaluate(()=>{const b=document.getElementById('nav-hist'); if(b) b.click();}); await page.waitForTimeout(150);
  await page.locator('#archive details.arch > summary').first().click();
  const nBefore=await page.evaluate(()=>Object.keys(window.__store).filter(k=>k.startsWith('rounds/')).length);
  await page.evaluate(()=>document.querySelectorAll('#secArchive details').forEach(d=>d.open=true)); await page.click('#delr-0'); await page.click('#delr-0'); await page.waitForTimeout(500);
  const nAfter=await page.evaluate(()=>Object.keys(window.__store).filter(k=>k.startsWith('rounds/')).length);
  ok(nAfter===nBefore-1,'J: Runde in der Datenbank geloescht ('+nBefore+' -> '+nAfter+')');
  eq(await page.evaluate(()=>window.__SK.get('rounds').length),nAfter,'J: Archiv zeigt dieselbe Zahl Runden');
  ok(errs.length===0,'keine JS-Fehler '+errs.join('|'));
  console.log('DEL-TESTS BESTANDEN',pass,'FEHLER',fail); await browser.close();
})();
