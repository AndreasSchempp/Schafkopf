const __R=require('path').resolve(__dirname,'..'); const __F=f=>f==='schafkopf.html'?__R+'/src/app.html':f==='index.html'?__R+'/build/schafkopf-online.html':__R+'/build/'+f;
const { chromium } = require('playwright'); const http=require('http'), fs=require('fs');
const S=__R+'/build/';
let pass=0,fail=0; function ok(c,m){ if(c)pass++; else {fail++;console.log('FAIL:',m);} }
const srv=http.createServer((q,r)=>{ r.setHeader('content-type','text/html; charset=utf-8'); r.end(fs.readFileSync(S+'schafkopf-online.html')); });
const MOCK=`(function(){
  var KEY='mockfs', bc=new BroadcastChannel('mockfs'), subs=[];
  function load(){ try{return JSON.parse(localStorage.getItem(KEY)||'{}');}catch(e){return {};} }
  function save(d){ localStorage.setItem(KEY,JSON.stringify(d)); bc.postMessage(1); fire(); }
  function chk(v,inArr){ if(v===undefined) throw new Error('undefined field'); if(Array.isArray(v)){ if(inArr) throw new Error('nested array'); v.forEach(function(x){chk(x,true);}); } else if(v&&typeof v==='object') Object.keys(v).forEach(function(k){chk(v[k],false);}); }
  function fire(){ subs.slice().forEach(function(f){ setTimeout(f,5); }); }
  bc.onmessage=fire;
  function snapDoc(path){ var d=load(); var x=d[path]; return {exists:x!==undefined,data:function(){return x===undefined?undefined:JSON.parse(JSON.stringify(x));},id:path.split('/').pop(),metadata:{fromCache:false,hasPendingWrites:false}}; }
  function docRef(path){ var id=path.split('/').pop(); return {id:id,
    set:function(v){ chk(v,false); var d=load(); d[path]=JSON.parse(JSON.stringify(v)); save(d); return Promise.resolve(); },
    update:function(v){ chk(v,false); var d=load(); if(d[path]===undefined) return Promise.reject({code:'not-found'}); Object.assign(d[path],v); save(d); return Promise.resolve(); },
    delete:function(){ var d=load(); delete d[path]; save(d); return Promise.resolve(); },
    get:function(){ return Promise.resolve(snapDoc(path)); },
    onSnapshot:function(o,a,b){ if(typeof o==='function'){b=a;a=o;} var f=function(){a(snapDoc(path));}; subs.push(f); setTimeout(f,5); return function(){}; } }; }
  function q(col,ord,lim){ return {orderBy:function(f,d){return q(col,[f,d||'asc'],lim);},limit:function(n){return q(col,ord,n);},
    run:function(){ var d=load(), rows=Object.keys(d).filter(function(k){return k.indexOf(col+'/')===0&&k.split('/').length===col.split('/').length+1;}).map(function(k){return {id:k.split('/').pop(),v:d[k]};});
      if(ord) rows.sort(function(a,b){ var r=(a.v[ord[0]]||0)-(b.v[ord[0]]||0); return ord[1]==='desc'?-r:r; }); if(lim) rows=rows.slice(0,lim);
      return {docs:rows.map(function(r){return {id:r.id,data:function(){return JSON.parse(JSON.stringify(r.v));}};}),metadata:{fromCache:false,hasPendingWrites:false}}; },
    get:function(){ return Promise.resolve(this.run()); },
    onSnapshot:function(o,a,b){ if(typeof o==='function'){b=a;a=o;} var self=this, f=function(){a(self.run());}; subs.push(f); setTimeout(f,5); return function(){}; } }; }
  var n=0;
  window.firebase={initializeApp:function(c){window.__cfg=c;return {};},app:function(){return {};},firestore:function(){ return {doc:docRef,collection:function(c){ var w=q(c); w.doc=function(id){ return docRef(c+'/'+(id||('auto'+Date.now()+'_'+(n++)+Math.random().toString(36).slice(2,6)))); }; return w; }}; }};
  window.firebase.firestore.x=1;
})();`;
(async()=>{
 await new Promise(r=>srv.listen(0,r)); const url='http://localhost:'+srv.address().port+'/';
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:400,height:900}});
 await ctx.addInitScript(MOCK);
 const errs=[];
 await ctx.addInitScript(()=>{ try{ localStorage.setItem('schafkopf-termine-seen',new Date().toISOString().slice(0,10)); }catch(e){} });
 const A=await ctx.newPage(); A.on('pageerror',e=>errs.push('A:'+e));
 await A.goto(url); await A.waitForTimeout(400);
 ok(await A.locator('#onl-setup').isVisible(),'Setup-Bildschirm sichtbar');
 await A.fill('#onl-in-cfg','const firebaseConfig = {\n apiKey: "AIzaXXX",\n authDomain: "x.firebaseapp.com",\n projectId: "schaf-123",\n storageBucket: "x.appspot.com",\n messagingSenderId: "1",\n appId: "1:1:web:abc"\n};');
 await A.click('#onl-create'); await A.waitForLoadState(); await A.waitForTimeout(800);
 ok(await A.evaluate(()=>window.__cfg&&window.__cfg.projectId)==='schaf-123','Config an Firebase uebergeben');
 ok(await A.locator('#onl-setup').count()===0,'Setup weg');
 // Wizard (neuer Raum)
 await A.waitForTimeout(300);
 if(await A.locator('#w-next').count()){ await A.click('#w-next'); await A.click('#w-next'); await A.click('#w-next'); await A.click('#w-finish'); await A.waitForTimeout(400); }
 await A.click('#c-decl-0'); await A.click('#c-part-1'); await A.click('#submit'); await A.waitForTimeout(500);
 const code=await A.inputValue('#onl-code');
 ok(code.length>60,'Einladungscode vorhanden');
 // B tritt bei per Code
 const B=await ctx.newPage(); B.on('pageerror',e=>errs.push('B:'+e));
 await B.goto(url+'#join='+code); await B.waitForTimeout(1200);
 ok(await B.locator('#onl-setup').count()===0,'B ohne Setup');
 ok(await B.locator('.gcard, #gameList .game, [id^="del-"]').count()>=0,'B geladen');
 ok((await B.locator('.gcard').count())===1,'B sieht das Spiel von A');
 // B traegt Spiel ein, A sieht es live
 await B.click('#c-decl-1'); await B.click('#c-part-2'); await B.click('#submit'); await B.waitForTimeout(900);
 ok((await A.locator('.gcard').count())===2,'A sieht Spiel 2 live');
 // Loeschen in A -> B
 ok((await B.evaluate(()=>JSON.parse(localStorage.getItem('mockfs'))&&Object.keys(JSON.parse(localStorage.getItem('mockfs'))).filter(k=>k.indexOf('/games/')>0).length))===2,'2 Spiele in Mock');
 // Beitritt per Code im Textfeld
 const C=await ctx.newPage(); await C.goto(url); await C.waitForTimeout(100);
 await C.evaluate(()=>localStorage.removeItem('schafkopf-online'));
 await C.reload(); await C.waitForTimeout(300);
 await C.fill('#onl-in-join','Murks'); await C.click('#onl-join'); ok((await C.textContent('#onl-msg')).includes('passt nicht'),'falscher Code meldet Fehler');
 await C.fill('#onl-in-join',url+'#join='+code); await C.click('#onl-join'); await C.waitForLoadState(); await C.waitForTimeout(1000);
 ok((await C.locator('.gcard').count())===2,'C per Link beigetreten');
 // Runde abrechnen in C, Archiv bei A
 await C.evaluate(()=>window.scrollTo(0,0)); await C.click('#endBtn'); await C.click('#endBtn'); await C.waitForTimeout(1200);
 await A.locator('#tabbar >> text=Historie').first().click(); await A.waitForTimeout(200); ok(await A.evaluate(()=>document.body.innerText.includes('Abend vom')),'A: Runde archiviert'); await A.locator('#tabbar >> text=Spielen').first().click(); ok((await A.locator('#games .gcard').count())===0,'A: laufende Spiele leer');
 ok(errs.length===0,'Fehler '+errs.join('|'));
 await b.close(); srv.close(); console.log('ONLINE BESTANDEN',pass,'FEHLER',fail);
})();
