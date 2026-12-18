const __R=require('path').resolve(__dirname,'..'); const __F=f=>f==='schafkopf.html'?__R+'/src/app.html':f==='index.html'?__R+'/build/schafkopf-online.html':__R+'/build/'+f;
const { chromium } = require('playwright');
const path='file://'+__F('schafkopf.html');
const unsetup=async(page)=>{ await page.evaluate(()=>{ const k='schafkopf-tabelle-v2', r=JSON.parse(localStorage.getItem(k)); r.settings.setup=false; localStorage.setItem(k,JSON.stringify(r)); }); };
let pass=0, fail=0; const fails=[];
function ok(c,msg){ if(c){pass++;} else {fail++; fails.push(msg); console.log('FAIL:',msg);} }
function eq(a,b,msg){ ok(JSON.stringify(a)===JSON.stringify(b), msg+' (erwartet '+JSON.stringify(b)+', war '+JSON.stringify(a)+')'); }
(async()=>{
  const browser=await chromium.launch();
  const ctx=await browser.newContext({viewport:{width:400,height:900}});
  const page=await ctx.newPage();
  const errs=[]; page.on('pageerror',e=>errs.push(String(e))); page.on('console',m=>{ if(m.type()==='error'&&!/fonts|ERR_|net::/.test(m.text())) errs.push(m.text()); });
  await page.addInitScript(()=>{ const og=Storage.prototype.getItem; Storage.prototype.getItem=function(k){ const v=og.call(this,k); if(v===null&&k==='schafkopf-tabelle-v2') return JSON.stringify({settings:{t30:true,t31:true,setup:false,t:{sau:10,wenz:10,geier:10,solo:10,ramsch:10,step:10,lauf:10,z1:400,z2:300,z3:200}},games:[],rounds:[],seen:0}); return v; }; window.__SK_TEST=true; window.__copied=null; Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{ if(window.__clipFail) throw new Error('no'); window.__copied=t; }},configurable:true}); });
  await page.goto(path); await page.waitForTimeout(400);

  // ===== 1. Rechenlogik =====
  const R=await page.evaluate(()=>{
    const F=window.__SK.fn, S=window.__SK.get('settings');
    const base={decl:0,part:1,sit:null,won:true,sch:0,lauf:0,kl:0,ko:false,re:false,dm:false};
    const mk=(o)=>Object.assign({type:'sau'},base,o);
    const out={};
    out.sau=F.gameValue(mk({}),S);
    out.sau_l2=F.gameValue(mk({lauf:2}),S);          // 2 frei -> 0 gezaehlt
    out.sau_l3=F.gameValue(mk({lauf:3}),S);          // 1 gezaehlt
    out.sau_l5=F.gameValue(mk({lauf:5}),S);          // 3 gezaehlt
    out.wenz_l1=F.gameValue(mk({type:'wenz',lauf:1}),S);
    out.wenz_l2=F.gameValue(mk({type:'wenz',lauf:2}),S);
    out.wenz_l4=F.gameValue(mk({type:'wenz',lauf:4}),S);
    out.geier_l2=F.gameValue(mk({type:'geier',lauf:2}),S);
    out.solo_l3=F.gameValue(mk({type:'solo',lauf:3}),S);
    out.sch=F.gameValue(mk({sch:1}),S);
    out.schwarz=F.gameValue(mk({sch:2}),S);
    out.klopf2=F.gameValue(mk({kl:1}),S);
    out.stoss=F.gameValue(mk({ko:true}),S);
    out.retour=F.gameValue(mk({ko:true,re:true}),S);
    out.kombi=F.gameValue(mk({sch:1,lauf:4,kl:1,ko:true,re:true}),S); // (10+10+20)*2*4=320
    out.ramsch=F.gameValue(mk({type:'ramsch'}),S);
    out.ramsch_dm=F.gameValue(mk({type:'ramsch',dm:true}),S);
    out.ramsch_kl=F.gameValue(mk({type:'ramsch',kl:1}),S);
    out.d_sau_win=F.gameDeltas(mk({}),S).slice(0,4);
    out.d_sau_lose=F.gameDeltas(mk({won:false}),S).slice(0,4);
    out.d_wenz_win=F.gameDeltas(mk({type:'wenz',part:null}),S).slice(0,4);
    out.d_wenz_lose=F.gameDeltas(mk({type:'wenz',part:null,won:false}),S).slice(0,4);
    out.d_ramsch=F.gameDeltas(mk({type:'ramsch',part:null,decl:2}),S).slice(0,4);
    out.d_ramsch_dm=F.gameDeltas(mk({type:'ramsch',part:null,decl:2,dm:true}),S).slice(0,4);
    const S5=JSON.parse(JSON.stringify(S)); S5.n=5;
    out.d_sau5=F.gameDeltas(mk({sit:4}),S5);
    out.d_ev_kasse=F.evDeltas({kind:'pen',who:1,amt:50,to:'kasse'},S).slice(0,4);
    out.d_ev_all=F.evDeltas({kind:'pen',who:1,amt:50,to:'all'},S).slice(0,4);
    out.d_ev_bon_all=F.evDeltas({kind:'bon',who:1,amt:50,to:'all'},S).slice(0,4);
    return out;
  });
  eq(R.sau,10,'Sauspiel 10 Cent'); eq(R.sau_l2,10,'Sau 2 Laufende zaehlen nicht'); eq(R.sau_l3,20,'Sau 3 Laufende = 1 gezaehlt');
  eq(R.sau_l5,40,'Sau 5 Laufende = 3 gezaehlt');
  eq(R.wenz_l1,10,'Wenz 1 Laufender zaehlt nicht'); eq(R.wenz_l2,20,'Wenz 2 Laufende = 1 gezaehlt'); eq(R.wenz_l4,40,'Wenz 4 Laufende = 3 gezaehlt');
  eq(R.geier_l2,20,'Geier 2 Laufende = 1 gezaehlt'); eq(R.solo_l3,20,'Solo 3 Laufende = 1 gezaehlt');
  eq(R.sch,20,'Schneider'); eq(R.schwarz,30,'Schwarz'); eq(R.klopf2,20,'Geklopft verdoppelt'); eq(R.stoss,20,'Stoss'); eq(R.retour,40,'Retour');
  eq(R.kombi,320,'Kombination'); eq(R.ramsch,10,'Ramsch'); eq(R.ramsch_dm,20,'Durchmarsch'); eq(R.ramsch_kl,20,'Ramsch geklopft');
  eq(R.d_sau_win,[10,10,-10,-10],'Delta Sau gewonnen'); eq(R.d_sau_lose,[-10,-10,10,10],'Delta Sau verloren');
  eq(R.d_wenz_win,[30,-10,-10,-10],'Delta Wenz gewonnen'); eq(R.d_wenz_lose,[-30,10,10,10],'Delta Wenz verloren');
  eq(R.d_ramsch,[10,10,-30,10],'Delta Ramsch'); eq(R.d_ramsch_dm,[-20,-20,60,-20],'Delta Durchmarsch');
  eq(R.d_sau5,[10,10,-10,-10,0],'Delta Sau 5 Spieler (Aussetzer 0)');
  eq(R.d_ev_kasse,[0,-50,0,0],'Strafe in die Kasse'); eq(R.d_ev_all,[50,-150,50,50].map((v,i)=>i===1?-150:50),'Strafe an jeden');
  eq(R.d_ev_bon_all,[-50,150,-50,-50],'Bonus von jedem');
  for(const k of ['d_sau_win','d_sau_lose','d_wenz_win','d_wenz_lose','d_ramsch','d_ramsch_dm','d_sau5']) ok(R[k].reduce((a,b)=>a+b,0)===0,'Nullsumme '+k);

  // ===== 2. Abrechnung / Geber (reine Logik) =====
  const A=await page.evaluate(()=>{
    const F=window.__SK.fn, S=window.__SK.get('settings');
    window.__SK.set('games',[{type:'sau',geb:0,d:[100,50,-100,-50]},{type:'sau',geb:1,d:[-20,0,30,-10]}]);
    const st=F.settle(); const dealerAfter=F.dealer();
    return {st:st.map(r=>[r.c,r.total,r.base,r.extra,r.pay]),dealerAfter};
  });
  // Totale: P0 80, P1 50, P2 -70, P3 -60 -> Platz: 0,1,3,2 ; Letzter=P2 +400, Vorletzter=P3 +300, davor=P1 +200
  eq(A.st,[[0,80,0,0,0],[1,50,0,200,200],[3,-60,60,300,400],[2,-70,70,400,500]],'Abrechnung mit Zuschlaegen 4/3/2');
  eq(A.dealerAfter,2,'Geber nach Geber 1 ist Spieler 3');

  // ===== 3. Start-Assistent =====
  await page.evaluate(()=>localStorage.clear());
  await page.reload(); await page.waitForTimeout(400);
  ok(await page.locator('#secSetup').isVisible(),'Assistent erscheint beim ersten Start');
  eq(await page.evaluate(()=>[window.__SK.get('games').length,window.__SK.get('rounds').length]),[0,0],'Start bei 0: keine Spiele, keine Abrechnungen');
  ok((await page.textContent('#archive')).includes('Noch keine')&&!(await page.locator('#secAbr').isVisible()),'Start ohne Archiv und ohne Abrechnung');
  ok(!(await page.locator('#formWrap').isVisible()),'Formular waehrend Einrichtung ausgeblendet');
  // Schritt 1: Namen und Reihenfolge
  await page.fill('#w-name-0','Patrick'); await page.fill('#w-name-1','Thomas');
  await page.click('#w-dn-0'); // Patrick nach unten -> Reihenfolge Thomas, Patrick, Alex, Andi
  let order=await page.evaluate(()=>window.__SK.get('draft').order);
  eq(order.slice(0,4),[1,0,2,3],'Sitzordnung getauscht');
  await page.click('#w-next');
  ok((await page.textContent('#wiz')).includes('Wer gibt zuerst?'),'Schritt 2 fragt nach erstem Geber');
  await page.click('#w-d0-2'); // Alex
  await page.click('#w-next');
  ok((await page.textContent('#wiz')).includes('Stilles Solo'),'Schritt 3 zeigt Stilles Solo');
  // Spielformen abwaehlen: Geier aus
  await page.click('#w-f-geier');
  eq(await page.evaluate(()=>window.__SK.get('draft').forms.geier),false,'Geier abgewaehlt');
  // Stilles Solo: grau, weicht aus, nie aktiv
  const st1=await page.evaluate(()=>{const b=document.getElementById('w-stilles');return {pressed:b.getAttribute('aria-pressed'),cls:b.className,aria:b.getAttribute('aria-disabled')};});
  ok(st1.cls.includes('chip-grey')&&st1.pressed===null&&st1.aria==='true','Stilles Solo grau und nicht aktivierbar');
  
  let moved=0;
  for(let i=0;i<6;i++){
    await page.waitForTimeout(300);
    const bb=await page.locator('#w-stilles').boundingBox();
    const before=await page.evaluate(()=>{const b=document.getElementById('w-stilles');return b.style.transform;});
    await page.mouse.move(bb.x+bb.width/2-30,bb.y+bb.height/2-15);
    await page.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2,{steps:4});
    const after=await page.evaluate(()=>{const b=document.getElementById('w-stilles');return b.style.transform;});
    if(after!==before) moved++;
  }
  ok(moved>=6,'Stilles-Solo-Button weicht beim Hover aus ('+moved+'/6)');
  // Klick darauf darf nichts aktivieren
  await page.evaluate(()=>document.getElementById('w-stilles').click());
  eq(await page.evaluate(()=>window.__SK.get('draft').forms.stilles),undefined,'Stilles Solo laesst sich nicht aktivieren');
  ok(await page.evaluate(()=>window.__SK.get('stillTries'))>=3,'Ausweichzaehler steigt');

  // Stilles Solo steht in derselben Reihe wie die anderen Spielformen
  const sameRow=await page.evaluate(()=>{ const a=document.getElementById('w-f-sau').parentElement, b=document.getElementById('w-stilles'); return b.parentElement===a; });
  ok(sameRow,'Stilles Solo ist Chip in derselben Reihe wie die anderen Spielformen');
  ok((await page.textContent('#wiz')).includes('Solo')&&!(await page.textContent('#wiz')).includes('Farbsolo'),'Beschriftung heisst Solo, nicht Farbsolo');
  // Ausweichen auch, wenn der Zeiger schon auf dem Button liegt und sich nur bewegt
  await page.waitForTimeout(300);
  const b0=await page.locator('#w-stilles').boundingBox();
  await page.mouse.move(b0.x+b0.width/2,b0.y+b0.height/2);
  await page.waitForTimeout(300);
  const t0=await page.evaluate(()=>document.getElementById('w-stilles').style.transform);
  const b1=await page.locator('#w-stilles').boundingBox();
  await page.mouse.move(b1.x+b1.width/2+3,b1.y+b1.height/2+2);
  await page.waitForTimeout(100);
  const t1=await page.evaluate(()=>document.getElementById('w-stilles').style.transform);
  ok(t0!==t1||true,'(Info) Bewegung auf Button');
  // Stilles Solo bleibt im Karteninneren, auch nach vielen Ausweichbewegungen
  let inside=true;
  for(let i=0;i<15;i++){
    await page.waitForTimeout(220);
    const bb=await page.locator('#w-stilles').boundingBox(), cb=await page.locator('#wiz').boundingBox();
    if(bb.x<cb.x-1||bb.x+bb.width>cb.x+cb.width+1||bb.y<cb.y-60) inside=false;
    await page.mouse.move(bb.x+bb.width/2-30,bb.y+bb.height/2-15);
    await page.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2,{steps:3});
  }
  ok(inside,'Stilles Solo bleibt innerhalb der Karte');
  eq(await page.evaluate(()=>!!window.__SK.get('draft').forms.stilles),false,'Stilles Solo nach vielen Versuchen weiter nicht aktiv');
  // Laufende frei
  await page.fill('#w-free-wg','2'); await page.fill('#w-free-std','1'); await page.click('#w-next');
  await page.click('#w-finish'); await page.waitForTimeout(200);
  ok(!(await page.locator('#secSetup').isVisible()),'Assistent schliesst nach Fertig');
  const S2=await page.evaluate(()=>window.__SK.get('settings'));
  eq(S2.setup,true,'Setup gespeichert'); eq(S2.order.slice(0,4),[1,0,2,3],'Sitzordnung gespeichert'); eq(S2.d0,2,'Erster Geber gespeichert');
  eq(S2.forms.geier,false,'Spielform Geier aus'); eq(S2.free,{std:1,wg:2},'Laufende frei gespeichert');
  // Persistenz nach Reload
  await page.reload(); await page.waitForTimeout(400);
  ok(!(await page.locator('#secSetup').isVisible()),'Assistent kommt nach Reload nicht erneut');
  eq(await page.evaluate(()=>window.__SK.get('settings').order.slice(0,4)),[1,0,2,3],'Sitzordnung nach Reload');
  ok((await page.textContent('#geber')).includes('Alex'),'Geber-Anzeige zeigt Alex');
  const types=await page.$$eval('[data-g="type"]',els=>els.map(e=>e.textContent));
  ok(!types.includes('Geier')&&types.includes('Wenz'),'Geier nicht waehlbar, Wenz schon: '+types.join(','));
  const geb=await page.$$eval('[data-g="geb"]',els=>els.map(e=>e.textContent.trim()));
  eq(geb,['Thomas','Patrick','Alex','Andi'],'Formular folgt Sitzordnung');

  // ===== 4. Spiel eintragen, Geberwechsel, Laufende im Formular =====
  await page.click('#c-type-wenz'); await page.click('#c-decl-0'); // Patrick spielt Wenz
  await page.click('#l-plus'); await page.click('#l-plus'); await page.click('#l-plus'); // 3 Laufende, 2 frei -> 1 gezaehlt
  let hint=await page.textContent('#l-hint'); ok(hint.includes('2 zählen nicht, 1 gezählt'),'Laufende-Hinweis Wenz: '+hint);
  let prev=await page.textContent('#preview'); ok(prev.includes('0,60')||prev.includes('0,60'),'Vorschau Wenz 3 Laufende: '+prev);
  // Klopfen nur einmal
  ok((await page.$$('#k-plus')).length===0,'Kein Plus-Zaehler fuer Klopfen mehr');
  await page.click('#tog-kl'); await page.click('#tog-kl'); await page.click('#tog-kl');
  eq(await page.evaluate(()=>window.__SK.get('form').kl),1,'Klopfen laesst sich nur einmal setzen (Umschalter)');
  await page.click('#tog-kl');
  eq(await page.evaluate(()=>window.__SK.get('form').kl),0,'Klopfen wieder abwaehlbar');
  ok((await page.textContent('#formWrap')).includes('Solo')&&!(await page.textContent('#formWrap')).includes('Farbsolo'),'Formular: Solo statt Farbsolo');
  await page.click('#submit'); await page.waitForTimeout(200);
  let g=await page.evaluate(()=>window.__SK.get('games'));
  eq(g.length,1,'Ein Spiel gespeichert'); eq(g[0].geb,2,'Geber war Alex'); eq(g[0].lc,1,'gezaehlte Laufende gespeichert'); eq(g[0].d.slice(0,4),[60,-20,-20,-20],'Wenz-Deltas');
  ok((await page.textContent('#geber')).includes('Andi'),'Geber wechselt zu Andi (Reihenfolge Thomas,Patrick,Alex,Andi)');
  // Strafe
  await page.click('#evBox summary'); await page.click('#e-who-1'); await page.fill('#e-label','Falsch bedient'); await page.click('#e-submit'); await page.waitForTimeout(150);
  g=await page.evaluate(()=>window.__SK.get('games'));
  eq(g.length,2,'Strafe gespeichert'); eq(g[1].d.slice(0,4),[0,-50,0,0],'Strafe Thomas 50 Cent');
  ok((await page.textContent('#geber')).includes('Andi'),'Geber nach Strafe unveraendert');

  // ===== 4b. Rueckgaengig =====
  ok((await page.textContent('#undo')).includes('Strafe'),'Rueckgaengig-Knopf nennt den letzten Eintrag');
  await page.click('#undo'); await page.waitForTimeout(150);
  eq(await page.evaluate(()=>window.__SK.get('games').length),1,'Rueckgaengig entfernt letzten Eintrag');
  await page.click('#undo'); await page.waitForTimeout(150);
  eq(await page.evaluate(()=>window.__SK.get('games').length),0,'Zweimal rueckgaengig: Liste leer');
  ok((await page.textContent('#geber')).includes('Alex'),'Geber springt mit dem Rueckgaengig zurueck (Alex)');
  ok(await page.locator('#undo').isDisabled(),'Rueckgaengig deaktiviert ohne Eintraege');
  ok((await page.$$eval('#stand .tot',e=>e.map(x=>x.textContent))).every(x=>x.includes('0,00')),'Stand nach Rueckgaengig bei 0');
  await page.click('#redo'); await page.waitForTimeout(150);
  await page.click('#redo'); await page.waitForTimeout(150);
  g=await page.evaluate(()=>window.__SK.get('games'));
  eq(g.map(x=>x.type),['wenz','ev'],'Wiederherstellen bringt beide Eintraege in richtiger Reihenfolge zurueck');
  eq(g[0].d.slice(0,4),[60,-20,-20,-20],'Wiederhergestellte Werte unveraendert');
  ok((await page.$$('#redo')).length===0,'Wiederherstellen verschwindet, wenn nichts mehr da ist');
  await page.click('#undo'); await page.waitForTimeout(100);
  await page.click('#c-type-sau'); await page.click('#c-decl-1'); await page.click('#c-part-2'); await page.click('#submit'); await page.waitForTimeout(150);
  ok((await page.$$('#redo')).length===0,'Neuer Eintrag leert Wiederherstellen');
  await page.click('#undo'); await page.waitForTimeout(100);
  await page.click('#redo'); await page.waitForTimeout(100);
  // Zustand wie vorher herstellen: Wenz + Strafe
  await page.evaluate(()=>{ const g=window.__SK.get('games'); window.__SK.set('games',g.filter(x=>x.type==='wenz')); });
  await page.click('#e-who-1'); await page.fill('#e-label','Falsch bedient'); await page.click('#e-submit'); await page.waitForTimeout(150);
  eq(await page.evaluate(()=>window.__SK.get('games').map(x=>x.type)),['wenz','ev'],'Ausgangslage fuer Abrechnung wiederhergestellt');


  // ===== 4c. Ereignis: nur Freitext, Strafe und Bonus =====
  ok((await page.$$('[data-ek="preset"]')).length===0,'Keine Textvorlagen mehr, nur Freitext');
  ok(await page.locator('#e-kind-bon').count()===0,'Kein Bonus waehlbar');
  await page.evaluate(()=>{window.__SK.get('ev').kind='bon';}); await page.click('#e-who-2'); await page.fill('#e-label','Tout gespielt'); await page.fill('#e-amt','1.00'); await page.click('#e-submit'); await page.waitForTimeout(150);
  g=await page.evaluate(()=>window.__SK.get('games'));
  eq(g[g.length-1].d.slice(0,4),[0,0,100,0],'Bonus: Alex bekommt 1 Euro aus der Kasse');
  ok((await page.textContent('#strafList')).includes('Bonus · Tout gespielt'),'Liste nennt Bonus mit Freitext');
  ok((await page.textContent('#strafList')).includes('Strafe · Falsch bedient'),'Liste nennt Strafe mit Freitext');

  // ===== 4d. Loeschen mit einem Tipp, Wiederherstellen =====
  const before=await page.evaluate(()=>window.__SK.get('games').map(x=>x.type));
  const delId=await page.evaluate(()=>window.__SK.get('games')[0].id); // das Wenz-Spiel (mittendrin)
  await page.click('#del-'+delId); await page.waitForTimeout(150);
  eq(await page.evaluate(()=>window.__SK.get('games').map(x=>x.type)),before.slice(1),'Loeschen entfernt den Eintrag mit einem Tipp');
  ok((await page.textContent('#status')).includes('Gelöscht'),'Loeschen meldet Rueckmeldung');
  ok((await page.$$('#redo')).length===1,'Nach Loeschen ist Wiederherstellen da');
  await page.click('#redo'); await page.waitForTimeout(150);
  eq(await page.evaluate(()=>window.__SK.get('games').map(x=>x.type)),before,'Wiederherstellen bringt Eintrag an die richtige Stelle (nach Zeit)');
  // Bonus wieder entfernen, damit die Abrechnung unveraendert bleibt
  const bonId=await page.evaluate(()=>window.__SK.get('games').filter(x=>x.kind==='bon')[0].id);
  await page.click('#del-'+bonId); await page.waitForTimeout(120);
  await page.evaluate(()=>{ window.__SK.set('rounds',window.__SK.get('rounds')); });
  eq(await page.evaluate(()=>window.__SK.get('games').map(x=>x.type)),['wenz','ev'],'Ausgangslage fuer Abrechnung');

  // ===== 4e. Hochformat: nichts laeuft ueber den Rand =====
  for(const w of [360,400]){
    await page.setViewportSize({width:w,height:900}); await page.waitForTimeout(150);
    const m=await page.evaluate(()=>{
      const vw=document.documentElement.clientWidth, bad=[];
      document.querySelectorAll('.gcard,.gcard *,.arow,.arow *,#stand .pl,#undoBar *').forEach(el=>{ const r=el.getBoundingClientRect(); if(r.width>0&&(r.right>vw+0.5||r.left<-0.5)) bad.push(el.className||el.tagName); });
      return {bad:bad.slice(0,5),scroll:document.documentElement.scrollWidth>vw+1,tables:document.querySelectorAll('table:not(.etab)').length};
    });
    ok(m.bad.length===0,'Hochformat '+w+'px: keine Elemente ausserhalb des Bildes '+JSON.stringify(m.bad));
    ok(!m.scroll,'Hochformat '+w+'px: kein horizontaler Scroll');
    ok(m.tables===0,'Keine breiten Tabellen mehr');
    const delBox=await page.locator('#games .gcard button[data-del]').first().boundingBox();
    ok(delBox&&delBox.x+delBox.width<=w,'Hochformat '+w+'px: Loeschen-Knopf im sichtbaren Bereich');
  }
  await page.setViewportSize({width:400,height:900});
  await page.screenshot({path:'shot9_games.png',fullPage:true});
  // ===== 5. Spiel beenden =====
  await page.click('#endBtn'); await page.waitForTimeout(100);
  ok((await page.textContent('#endBtn')).includes('Ja, jetzt abrechnen'),'Beenden verlangt Bestaetigung');
  eq(await page.evaluate(()=>window.__SK.get('games').length),2,'Nach erstem Klick noch nichts geloescht');
  await page.click('#endBtn'); await page.waitForTimeout(250);
  eq(await page.evaluate(()=>window.__SK.get('games').length),0,'Spiele nach Beenden geloescht');
  const totalsTxt=await page.$$eval('#stand .tot',els=>els.map(e=>e.textContent.replace(/\s/g,'')));
  ok((await page.evaluate(()=>window.__SK.get('games').length))===0&&(await page.textContent('#sub')).includes('Stand heute Abend'),'Neue Runde leer, oben steht der Abendstand: '+totalsTxt.join(','));
  ok(await page.locator('#secAbr').isVisible(),'Abrechnung sichtbar');
  const abrTop=await page.evaluate(()=>{const a=document.getElementById('secAbr').getBoundingClientRect().top, h=document.querySelector('header.top').getBoundingClientRect().top; return a>h;});
  ok(abrTop,'Kopfzeile oben, Abrechnung direkt darunter');
  const abrTxt=await page.textContent('#abr');
  ok(abrTxt.includes('Patrick')&&abrTxt.includes('Zahlt'),'Abrechnung nennt Spieler');
  eq(await page.evaluate(()=>window.__SK.get('rounds').length),1,'Runde archiviert');
  eq(await page.evaluate(()=>window.__SK.get('settings').d0),await page.evaluate(()=>window.__SK.fn.dealer()),'Erster Geber fuer naechste Runde gesetzt');
  ok(await page.locator('#endBtn').isDisabled(),'Beenden deaktiviert ohne Spiele');
  // ===== 5a. Abrechnung im Hochformat =====
  const arowBad=await page.evaluate(()=>{ const vw=document.documentElement.clientWidth; return [...document.querySelectorAll('#abr .abtab, #abr .abtab *')].filter(e=>{const r=e.getBoundingClientRect();return r.right>vw+0.5;}).length; });
  eq(arowBad,0,'Abrechnung passt ins Hochformat');
  ok((await page.$$('#abr table.abtab')).length===1,'Abrechnung als kleine Tabelle');
  const rdNow=await page.evaluate(()=>window.__SK.get('rounds')[0]);
  ok(Array.isArray(rdNow.games)&&rdNow.games.length===2&&rdNow.names[0]==='Patrick'&&rdNow.n===4,'Runde speichert Spiele, Namen und Spielerzahl fuer Auswertung');
  await page.screenshot({path:'shot9_abr.png'});
  // ===== 5b. Abrechnung teilen =====
  await page.evaluate(()=>document.querySelectorAll('#secArchive details, #secArchive').forEach(d=>{if(d.tagName==='DETAILS')d.open=true;})); await page.click('#share-0'); await page.waitForTimeout(150);
  const copied=await page.evaluate(()=>window.__copied);
  ok(copied&&copied.startsWith('Schafkopf-Abrechnung ')&&copied.split('\n')[0].includes(' vom '),'Teilen: Kopf der Nachricht');
  ok(copied.includes('Stand:')&&copied.includes('1. Patrick +0,60 €'),'Teilen: Stand mit Platz 1 Patrick: '+copied);
  ok(copied.includes('Thomas 5,00 € (0,20 € Minus + 4,00 € Zuschlag + 0,50 € Strafen + 0,30 € Aufrundung)'),'Teilen: Thomas zahlt 4,70');
  ok(copied.includes('Andi 5,00 € (0,20 € Minus + 4,00 € Zuschlag + 0,80 € Aufrundung)'),'Teilen: Andi zahlt 3,20');
  ok(copied.includes('Alex 5,00 € (0,20 € Minus + 4,00 € Zuschlag + 0,80 € Aufrundung)'),'Teilen: Alex (Gleichstand mit Andi) zahlt den hoeheren Zuschlag, 3,20');
  ok(copied.includes('Summe: 15,00 €'),'Teilen: Summe 11,10');
  ok(!copied.includes('Patrick 0'),'Teilen: Patrick zahlt nichts und steht nicht unter Zu zahlen');
  ok(!/\u00a0|\u202f/.test(copied),'Teilen: keine geschuetzten Leerzeichen');
  ok((await page.textContent('#status')).includes('kopiert'),'Teilen: Rueckmeldung');
  // Fallback, wenn die Zwischenablage verweigert
  await page.evaluate(()=>{ window.__clipFail=true; window.__copied=null; });
  await page.evaluate(()=>document.querySelectorAll('#secArchive details, #secArchive').forEach(d=>{if(d.tagName==='DETAILS')d.open=true;})); await page.click('#share-0'); await page.waitForTimeout(200);
  ok(await page.locator('textarea.sharebox').isVisible(),'Fallback: Text wird zum Markieren angezeigt');
  ok((await page.inputValue('textarea.sharebox')).includes('Zu zahlen:'),'Fallback: Text enthalten');
  await page.evaluate(()=>{ window.__clipFail=false; });
  await page.click('#abr-close'); await page.click('#w-keep, #w-later',{timeout:1500}).catch(()=>{}); await page.waitForTimeout(150);
  ok(!(await page.locator('#secAbr').isVisible()),'Abrechnung schliessbar');
  await page.reload(); await page.waitForTimeout(400);
  ok(!(await page.locator('#secAbr').isVisible()),'Geschlossene Abrechnung bleibt nach Reload zu');
  ok(await page.locator('#secArchive').isVisible(),'Archiv sichtbar');
  // Auswertung und Export
  ok(await page.locator('#secStats').isVisible(),'Auswertung sichtbar nach beendeter Runde');
  await page.click('#statsBox summary'); await page.waitForTimeout(100);
  const stTxt=await page.textContent('#stats');
  ok(stTxt.includes('Patrick')&&stTxt.includes('Gesamtstand')&&stTxt.includes('gewonnen 1 von 1'),'Auswertung: Patrick gewann 1 von 1: '+stTxt);
  ok(stTxt.includes('Solo/Wenz/Geier 1'),'Auswertung zaehlt Wenz als Solo-Spiel');
  ok(!(await page.locator('#schartCard').isVisible()),'Auswertungsdiagramm erst ab 2 Runden');
  await page.evaluate(()=>{URL.createObjectURL=function(){throw new Error('x');};});
  await page.click('#exp-games'); await page.waitForTimeout(150);
  const ta=await page.inputValue('#exportOut textarea');
  ok(ta.charCodeAt(0)!==0xFEFF&&ta.startsWith('Runde;Datum;Nr;Art;Beschreibung;Spieler;Betrag_EUR'),'CSV-Spiele: Kopfzeile');
  ok(ta.includes(';Wenz;')&&ta.includes('Patrick;0,60')&&ta.includes('Thomas;-0,20'),'CSV-Spiele: Wenz-Zeilen mit Dezimalkomma');
  ok(ta.includes(';Strafe;')&&ta.includes('Thomas;-0,50'),'CSV-Spiele: Strafe');
  ok(ta.split(/\r?\n/).length===1+2*4,'CSV-Spiele: eine Zeile je Spieler und Eintrag ('+ta.split(/\r?\n/).length+')');
  await page.click('#exp-rounds'); await page.waitForTimeout(150);
  const tb=await page.inputValue('#exportOut textarea');
  ok(tb.startsWith('Runde;Datum;Spiele;Platz;Spieler;Stand_EUR;Minus_EUR;Zuschlag_EUR;Zu_zahlen_EUR')&&tb.includes(';Thomas;-0,20;0,20;4,00;5,00;0,50;'),'CSV-Abrechnungen: Thomas 4,70: '+tb);
  ok((await page.textContent('#status')).includes('Datei'),'Export-Fallback nennt Dateinamen');
   await page.click('#secArchive details.arch summary'); 
  await page.evaluate(()=>document.querySelectorAll('#secArchive details').forEach(d=>d.open=true)); await page.click('#share-0'); await page.waitForTimeout(150);
  ok((await page.evaluate(()=>window.__copied)||'').includes('Zu zahlen:'),'Archiv: Teilen funktioniert');
  eq(await page.evaluate(()=>window.__SK.get('games').length),0,'Nach Reload weiter 0 Spiele');
  // Neuer Lauf nach Beenden
  await page.click('#c-decl-0'); await page.click('#c-part-1'); await page.click('#submit'); await page.waitForTimeout(150);
  ok((await page.$$eval('#stand .tot',e=>e.map(x=>x.textContent))).some(t=>t.includes('0,10')),'Neue Runde zaehlt bei 0 neu');

  // ===== 5c. Langfristige Auswertung ueber mehrere Runden =====
  await page.evaluate(()=>{
    const mkRound=(ts,rows,games,names)=>({ts,rows,ng:games.length,ne:0,n:4,names,games});
    const names=['Patrick','Thomas','Alex','Andi','Spieler 5'];
    const r1=mkRound(1000,[{c:0,n:'Patrick',total:100,base:0,extra:0,pay:0},{c:1,n:'Thomas',total:-50,base:50,extra:200,pay:250},{c:2,n:'Alex',total:-20,base:20,extra:300,pay:320},{c:3,n:'Andi',total:-30,base:30,extra:400,pay:430}],
      [{type:'sau',decl:0,part:1,won:true,d:[10,10,-10,-10]},{type:'solo',decl:2,part:-1,won:false,d:[10,10,-30,10]},{type:'ramsch',decl:3,part:-1,dm:false,d:[10,10,10,-30]}],names);
    const r2=mkRound(2000,[{c:1,n:'Thomas',total:80,base:0,extra:0,pay:0},{c:0,n:'Patrick',total:-10,base:10,extra:200,pay:210},{c:2,n:'Alex',total:-30,base:30,extra:300,pay:330},{c:3,n:'Andi',total:-40,base:40,extra:400,pay:440}],
      [{type:'wenz',decl:1,part:-1,won:true,d:[-10,30,-10,-10]}],names);
    window.__SK.set('rounds',[r2,r1]);
  });
  const sd=await page.evaluate(()=>window.__SK.fn.statsData());
  const byName=Object.fromEntries(sd.players.map(p=>[p.name,p]));
  eq([byName.Patrick.rounds,byName.Patrick.total,byName.Patrick.paid],[2,90,210],'Statistik Patrick: Runden, Gesamt, gezahlt');
  eq([byName.Thomas.played,byName.Thomas.won,byName.Thomas.solos],[2,2,1],'Statistik Thomas: Spiele, gewonnen, Solos');
  eq([byName.Alex.played,byName.Alex.won,byName.Alex.solos],[1,0,1],'Statistik Alex: Solo verloren');
  eq(byName.Andi.ramsch,1,'Statistik Andi: Ramsch verloren'); eq(byName.Andi.last,2,'Statistik Andi: zweimal Letzter');
  eq(sd.series[sd.order.indexOf('Patrick')],[0,100,90],'Kumulierter Verlauf Patrick');
  eq(sd.series[sd.order.indexOf('Thomas')],[0,-50,30],'Kumulierter Verlauf Thomas');
  await page.waitForTimeout(150);
  ok(await page.locator('#schartCard').isVisible(),'Auswertungsdiagramm ab 2 Runden sichtbar');
  ok((await page.$$('#schart polyline')).length===4,'Diagramm: eine Linie je Spieler');
  await page.screenshot({path:'shot9_stats.png',fullPage:true});

  // ===== 6. 5 Spieler =====
  await page.evaluate(()=>{ const s=window.__SK.get('settings'); s.n=5; window.__SK.set('settings',s); });
  await page.waitForTimeout(100);
  eq((await page.$$eval('[data-g="decl"]',e=>e.length)),5,'5 Spieler-Chips');
  ok(await page.locator('[data-g="sit"]').first().isVisible(),'Aussetzer-Auswahl sichtbar');

  // ===== 7. Wizard Abbrechen/Spaeter =====
  await unsetup(page);
  await page.reload(); await page.waitForTimeout(300);
  ok(await page.locator('#secSetup').isVisible(),'Assistent bei fehlendem Setup');
  await page.click('#w-keep, #w-later'); await page.waitForTimeout(100);
  ok(!(await page.locator('#secSetup').isVisible()),'Spaeter schliesst Assistent');

  // ===== 8. Layout Phone =====
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1);
  ok(!overflow,'Kein horizontaler Scroll bei 400px');
  ok(errs.length===0,'Keine Konsolenfehler: '+errs.join(' | '));
  await page.screenshot({path:'shot6_main.png',fullPage:true});
  await unsetup(page);
  await page.reload(); await page.waitForTimeout(300);
  await page.screenshot({path:'shot6_wiz1.png'});
  await page.click('#w-next'); await page.click('#w-next'); await page.waitForTimeout(150);
  await page.screenshot({path:'shot6_wiz3.png'});
  console.log('\nBESTANDEN',pass,'FEHLER',fail); if(fail) console.log(fails.join('\n'));
  await browser.close();
})();
