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

  // Login + Protokoll (DB)
  await page.evaluate(()=>{ localStorage.setItem('schafkopf-me','Thomas'); });
  await page.reload(); await page.waitForTimeout(600);
  await page.click('#c-decl-0'); await page.click('#c-part-1'); await page.click('#submit'); await page.waitForTimeout(400);
  const lg=await page.evaluate(()=>Object.keys(window.__store).filter(k=>k.startsWith('log/')).map(k=>window.__store[k]));
  ok(lg.some(l=>l.who==='Thomas'&&l.act==='Spiel eingetragen'&&l.text.length>5),'DB: Protokolleintrag mit Name: '+JSON.stringify(lg).slice(0,200));
  const gk=await page.evaluate(()=>Object.keys(window.__store).filter(k=>k.startsWith('games/')&&!window.__store[k].del).map(k=>window.__store[k].by));
  ok(gk.includes('Thomas'),'DB: Spiel traegt by=Thomas');
  await page.waitForTimeout(300);
  ok((await page.textContent('#logList')).includes('Thomas'),'DB: Protokoll sichtbar');
  ok(errs.length===0,'Fehler: '+errs.join('|'));
  console.log('V38DB BESTANDEN',pass,'FEHLER',fail);
  await browser.close();
})();
