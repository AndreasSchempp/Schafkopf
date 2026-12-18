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

  const clk=sel=>page.evaluate(s=>document.querySelector(s).click(),sel);
  const keys=(pre)=>page.evaluate(p=>Object.keys(window.__store).filter(k=>k.startsWith(p)&&!window.__store[k].del),pre);
  await page.evaluate(()=>{ localStorage.setItem('schafkopf-me','Alex'); }); await page.reload(); await page.waitForTimeout(500);
  await page.click('#c-decl-0'); await page.click('#c-part-1'); await page.click('#submit'); await page.waitForTimeout(300);
  await page.locator('[data-del]').first().click(); await page.waitForTimeout(400);
  eq(await page.evaluate(()=>window.__live()),0,'DB: Spiel geloescht');
  let tk=await keys('trash/'); eq(tk.length,1,'DB: Papierkorb-Dokument angelegt');
  const td=await page.evaluate(k=>window.__store[k],tk[0]); ok(td.kind==='game'&&td.by==='Alex','DB: Papierkorb mit Name: '+JSON.stringify(td).slice(0,80));
  await page.waitForTimeout(200);
  await clk('[data-restore]'); await page.waitForTimeout(400);
  eq(await page.evaluate(()=>window.__live()),1,'DB: Spiel wiederhergestellt'); eq((await keys('trash/')).length,0,'DB: Papierkorb-Dokument entfernt');
  // Runde abrechnen, loeschen, wiederherstellen
  await page.click('#endBtn'); await page.click('#endBtn'); await page.waitForTimeout(500);
  let rk=await keys('rounds/'); eq(rk.length,1,'DB: Runde gespeichert');
  await clk('[data-delr]'); await clk('[data-delr]'); await page.waitForTimeout(500);
  eq((await keys('rounds/')).length,0,'DB: Runde geloescht'); tk=await keys('trash/'); eq(tk.length,1,'DB: Runde im Papierkorb');
  await page.waitForTimeout(200); await clk('[data-restore]'); await page.waitForTimeout(500);
  eq((await keys('rounds/')).length,1,'DB: Runde wiederhergestellt'); eq(await page.evaluate(()=>window.__SK.get('rounds').length),1,'DB: Runde wieder in der Liste');
  // Admin-PIN wird in den Einstellungen gespeichert und schuetzt
  await page.locator('#admBox summary').click(); await page.fill('#adm-pin','4711'); await page.click('#adm-set'); await page.waitForTimeout(400);
  ok(!!(await page.evaluate(()=>window.__store['meta/settings'].adminHash)),'DB: adminHash in Einstellungen');
  await page.click('#adm-out'); await clk('[data-delr]'); await clk('[data-delr]'); await page.waitForTimeout(400);
  eq((await keys('rounds/')).length,1,'DB: ohne Admin bleibt die Runde');
  ok(errs.length===0,'Fehler: '+errs.join('|'));
  console.log('V40DB BESTANDEN',pass,'FEHLER',fail);
  await browser.close();
})();
