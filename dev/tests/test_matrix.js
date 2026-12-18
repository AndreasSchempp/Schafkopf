const __R=require('path').resolve(__dirname,'..'); const __F=f=>f==='schafkopf.html'?__R+'/src/app.html':f==='index.html'?__R+'/build/schafkopf-online.html':__R+'/build/'+f;
// Testmatrix Abrechnung: (1) Goldfaelle von Hand gerechnet, (2) Referenzmodell (paarweise Zahlungen, andere Zerlegung als der Code),
// (3) Eigenschaften ueber das ganze Raster, (4) settle() mit Rang, Gleichstand, Strafen, Aufrunden.
const { chromium } = require('playwright');
const file=process.argv[2]||'schafkopf.html';
const path='file://'+__F(file);
let pass=0,fail=0; const fails=[];
function ok(c,m){ if(c)pass++; else {fail++;fails.push(m);} }
(async()=>{
 const b=await chromium.launch(); const page=await (await b.newContext()).newPage();
 const errs=[]; page.on('pageerror',e=>errs.push(String(e)));
 await page.addInitScript(()=>{window.__SK_TEST=true;});
 await page.goto(path); await page.waitForTimeout(300);
 const R=await page.evaluate(()=>{
  const F=window.__SK.fn, out={gold:[],grid:{n:0,bad:[]},};
  const base={kl:0,ko:0,re:0,sch:0,ans:0,jf:0,dm:0,lauf:0,won:true,add:'',sit:null,part:null,decl:0,type:'sau'};
  const S4=F.mergeSettings({n:4}), S5=F.mergeSettings({n:5});
  const mk=(o)=>Object.assign({},base,o);
  // ---- (1) Goldfaelle (Cent), Standardtarif: sau10 wenz30 geier30 solo30 ramsch10 kreuz10 step10 lauf10 frei std2 wg1
  const G=[
   ['Sau gewonnen',mk({type:'sau',part:1}),S4,[10,10,-10,-10,0]],
   ['Sau verloren',mk({type:'sau',part:1,won:false}),S4,[-10,-10,10,10,0]],
   ['Sau 2 Laufende (frei)',mk({type:'sau',part:1,lauf:2}),S4,[10,10,-10,-10,0]],
   ['Sau 4 Laufende',mk({type:'sau',part:1,lauf:4}),S4,[30,30,-30,-30,0]],
   ['Sau 3 Laufende verloren',mk({type:'sau',part:1,lauf:3,won:false}),S4,[-20,-20,20,20,0]],
   ['Sau Schneider',mk({type:'sau',part:1,sch:1}),S4,[20,20,-20,-20,0]],
   ['Sau Schwarz',mk({type:'sau',part:1,sch:2}),S4,[30,30,-30,-30,0]],
   ['Sau Schneider+angesagt',mk({type:'sau',part:1,sch:1,ans:1}),S4,[30,30,-30,-30,0]],
   ['Sau Schwarz+Schwarz angesagt',mk({type:'sau',part:1,sch:2,ans:2}),S4,[50,50,-50,-50,0]],
   ['Sau geklopft',mk({type:'sau',part:1,kl:1}),S4,[20,20,-20,-20,0]],
   ['Sau Stoss',mk({type:'sau',part:1,ko:1}),S4,[20,20,-20,-20,0]],
   ['Sau Stoss+Retour',mk({type:'sau',part:1,ko:1,re:1}),S4,[40,40,-40,-40,0]],
   ['Sau Klopf+Stoss+Retour verloren',mk({type:'sau',part:1,kl:1,ko:1,re:1,won:false}),S4,[-80,-80,80,80,0]],
   ['Solo gewonnen',mk({type:'solo'}),S4,[90,-30,-30,-30,0]],
   ['Solo verloren',mk({type:'solo',won:false}),S4,[-90,30,30,30,0]],
   ['Solo 3 Laufende',mk({type:'solo',lauf:3}),S4,[120,-40,-40,-40,0]],
   ['Solo Klopf+Stoss+Retour verloren',mk({type:'solo',kl:1,ko:1,re:1,won:false}),S4,[-720,240,240,240,0]],
   ['Wenz 1 Laufender (frei)',mk({type:'wenz',lauf:1}),S4,[90,-30,-30,-30,0]],
   ['Wenz 2 Laufende',mk({type:'wenz',lauf:2}),S4,[120,-40,-40,-40,0]],
   ['Wenz 4 Laufende',mk({type:'wenz',lauf:4}),S4,[180,-60,-60,-60,0]],
   ['Geier 3 Laufende verloren',mk({type:'geier',lauf:3,won:false}),S4,[-150,50,50,50,0]],
   ['Farbwenz',mk({type:'fwenz'}),S4,[90,-30,-30,-30,0]],
   ['Solo Tout',mk({type:'solo',add:'tout'}),S4,[180,-60,-60,-60,0]],
   ['Solo Tout verloren',mk({type:'solo',add:'tout',won:false}),S4,[-180,60,60,60,0]],
   ['Solo Tout 3 Laufende',mk({type:'solo',add:'tout',lauf:3}),S4,[240,-80,-80,-80,0]],
   ['Wenz Tout 2 Laufende',mk({type:'wenz',add:'tout',lauf:2}),S4,[240,-80,-80,-80,0]],
   ['Tout ignoriert Schneider',mk({type:'solo',add:'tout',sch:2,ans:2}),S4,[180,-60,-60,-60,0]],
   ['Solo Tout geklopft',mk({type:'solo',add:'tout',kl:1}),S4,[360,-120,-120,-120,0]],
   ['Solo Sie (8 Laufende)',mk({type:'solo',add:'sie',lauf:8}),S4,[1080,-360,-360,-360,0]],
   ['Ramsch Verlierer',mk({type:'ramsch'}),S4,[-30,10,10,10,0]],
   ['Ramsch 1 Jungfrau',mk({type:'ramsch',jf:1}),S4,[-60,20,20,20,0]],
   ['Ramsch 2 Jungfrauen',mk({type:'ramsch',jf:2}),S4,[-120,40,40,40,0]],
   ['Ramsch Durchmarsch',mk({type:'ramsch',dm:1}),S4,[60,-20,-20,-20,0]],
   ['Ueber Kreuz',mk({type:'kreuz',decl:0,part:2}),S4,[10,-10,10,-10,0]],
   ['Ueber Kreuz Team 2',mk({type:'kreuz',decl:1,part:3}),S4,[-10,10,-10,10,0]],
   ['5 Spieler Sau (4 spielen)',mk({type:'sau',part:1,sit:4}),S5,[10,10,-10,-10,0]],
   ['5 Spieler Sau Spieler 5 spielt, 0 setzt aus',mk({type:'sau',decl:4,part:3,sit:0}),S5,[0,-10,-10,10,10]],
   ['5 Spieler Solo, 2 setzt aus',mk({type:'solo',decl:0,sit:2}),S5,[90,-30,0,-30,-30]],
   ['5 Spieler Ramsch, 4 setzt aus',mk({type:'ramsch',decl:1,sit:4}),S5,[10,-30,10,10,0]],
   ['5 Spieler Ueber Kreuz, 3 setzt aus',mk({type:'kreuz',decl:0,part:2,sit:3}),S5,[10,-10,10,0,-10]],
  ];
  G.forEach(([name,f,s,exp])=>{ const got=F.gameDeltas(f,s); out.gold.push({name,exp,got:got.slice(0,5)}); });
  // ---- (2) Referenzmodell + (3) Eigenschaften ueber das Raster
  const T=S4.t, tar=(S4.free);
  function ref(f,s){
    const n=s.n, t=s.t, free=(x)=>(x==='wenz'||x==='geier'||x==='fwenz')?s.free.wg:s.free.std;
    const active=[]; for(let i=0;i<n;i++) if(i!==f.sit) active.push(i);
    const cnt=f.type==='ramsch'?0:Math.max(0,f.lauf-free(f.type));
    let v;
    if(f.type==='ramsch') v=t.ramsch*(f.dm?2:1)*Math.pow(2,f.kl+(f.dm?0:f.jf));
    else{
      v=t[f.type]+cnt*t.lauf; if(!f.add) v+=(f.sch+f.ans)*t.step; if(f.add==='tout') v*=2; if(f.add==='sie') v*=4;
      v*=Math.pow(2,f.kl+f.ko+(f.ko&&f.re?1:0));
    }
    const d=Array(5).fill(0);
    const pay=(from,to,x)=>{ d[from]-=x; d[to]+=x; };
    if(f.type==='ramsch'){
      const others=active.filter(i=>i!==f.decl);
      others.forEach(o=>{ if(f.dm) pay(o,f.decl,v); else pay(f.decl,o,v); });
    }else if(f.type==='sau'||f.type==='kreuz'){
      const team=[f.decl,f.part], opp=active.filter(i=>!team.includes(i));
      // je Gegner zahlt jedem Mitglied des Gewinnerteams v/1: paarweise 1:1 (zwei Paare)
      const winners=f.won?team:opp, losers=f.won?opp:team;
      winners.forEach((w,k)=>pay(losers[k],w,v));
    }else{
      const opp=active.filter(i=>i!==f.decl);
      opp.forEach(o=>{ if(f.won) pay(o,f.decl,v); else pay(f.decl,o,v); });
      // Spieler zahlt/erhaelt von jedem Gegner v (je Gegner einmal)
    }
    return d;
  }
  const types=['sau','wenz','geier','fwenz','solo','ramsch','kreuz'];
  [4,5].forEach(n=>{ const s=F.mergeSettings({n});
   for(const type of types) for(let decl=0;decl<n;decl++) for(const part of (type==='sau'||type==='kreuz')?[...Array(n).keys()]:[null])
   for(let sit=(n===5?0:-1);sit<(n===5?5:0);sit++){
    const sitv=n===5?sit:null; if(sitv===decl||sitv===part||decl===part) continue;
    const lmax=(type==='wenz'||type==='geier')?4:8;
    const adds=(type==='solo'||type==='wenz'||type==='geier'||type==='fwenz')?['','tout']:[''];
    if(type==='solo') adds.push('sie');
    for(const add of adds) for(const won of (type==='ramsch'||type==='kreuz'||add==='sie')?[true]:[true,false])
    for(const lauf of (add==='sie'?[lmax]:[0,1,2,3,4,lmax].filter((x,i,a)=>x<=lmax&&a.indexOf(x)===i)))
    for(const sch of (add||type==='ramsch'||type==='kreuz')?[0]:[0,1,2]) for(const ans of (add||type==='ramsch'||type==='kreuz')?[0]:[0,2])
    for(const kl of (type==='ramsch'||type==='kreuz')?[0]:[0,1]) for(const ko of (type==='ramsch'||type==='kreuz')?[0]:[0,1]) for(const re of ko?[0,1]:[0])
    for(const dmjf of type==='ramsch'?[[0,0],[0,1],[0,2],[1,0]]:[[0,0]]){
      const f=mk({type,decl,part,sit:sitv,add,won,lauf,sch,ans,kl,ko,re,dm:dmjf[0],jf:dmjf[1]});
      const got=F.gameDeltas(f,s).slice(0,5), exp=ref(f,s); out.grid.n++;
      const sum=got.reduce((a,x)=>a+x,0), sitOk=sitv===null||got[sitv]===0, beyond=got.slice(n).every(x=>x===0);
      if(JSON.stringify(got)!==JSON.stringify(exp)||sum!==0||!sitOk||!beyond){ if(out.grid.bad.length<8) out.grid.bad.push({f,got,exp,sum}); }
     }
   }
  });
  return out;
 });
 R.gold.forEach(g=>ok(JSON.stringify(g.exp)===JSON.stringify(g.got),'Goldfall "'+g.name+'": erwartet '+JSON.stringify(g.exp)+' war '+JSON.stringify(g.got)));
 console.log('Rasterfaelle geprueft:',R.grid.n);
 ok(R.grid.n>2000,'Raster gross genug');
 ok(R.grid.bad.length===0,'Raster-Abweichungen: '+JSON.stringify(R.grid.bad).slice(0,600));
 // ---- (4) Endabrechnung
 const S=await page.evaluate(()=>{
  const F=window.__SK.fn, out={};
  // Totals direkt setzen ueber games: wir nutzen settle() mit vorbereiteten Spielen im Zustand
  const set=window.__SK.set, get=window.__SK.get;
  return {has:!!set&&!!get};
 });
 ok(S.has,'Test-Hooks get/set vorhanden');
 // Szenarien ueber die Zustands-Hooks
 async function scen(names,games,n){
  return page.evaluate(([games,n])=>{
   const F=window.__SK.fn, set=window.__SK.set;
   set('settings',F.mergeSettings({n,setup:true})); set('games',games.map((g,i)=>Object.assign({id:'t'+i,ts:1000+i},g)));
   return F.settle().map(r=>({c:r.c,total:r.total,base:r.base,extra:r.extra,pen:r.pen,up:r.up,pay:r.pay}));
  },[games,n]);
 }
 const g=(d,extra)=>Object.assign({type:'sau',d},extra||{});
 // 4 Spieler: Gesamt [+150, +20, -60, -110] -> Platz1 0, Platz2 z3=200, Platz3 z2=300 + 60, Platz4 z1=400 + 110
 let r=await scen(0,[g([150,20,-60,-110,0])],4);
 ok(r[0].c===0&&r[0].pay===0,'Rang 1 zahlt nichts: '+JSON.stringify(r[0]));
 ok(r[1].extra===200&&r[1].pay===200,'Rang 2 zahlt z3 (2 EUR) auch im Plus: '+JSON.stringify(r[1]));
 ok(r[2].base===60&&r[2].extra===300&&r[2].pay===400,'Rang 3: 0,60+3,00 aufgerundet 4,00: '+JSON.stringify(r[2]));
 ok(r[3].base===110&&r[3].extra===400&&r[3].pay===600,'Rang 4: 1,10+4,00 aufgerundet 6,00: '+JSON.stringify(r[3]));
 ok(r[2].up===40&&r[3].up===90,'Aufrundungsdifferenz ausgewiesen');
 // Gleichstand Platz 1/2 (beide +20): zahlen beide den hoeheren Zuschlag z3
 r=await scen(0,[g([20,20,-20,-20,0])],4);
 ok(r[0].extra===200&&r[1].extra===200,'Gleichstand Platz 1/2: beide z3');
 ok(r[2].extra===400&&r[3].extra===400,'Gleichstand Platz 3/4: beide z1');
 // alle gleich 0: keine Zuschlaege
 r=await scen(0,[g([0,0,0,0,0])],4);
 ok(r.every(x=>x.pay===0&&x.extra===0),'Alle 0: niemand zahlt');
 // 5 Spieler: Plaetze 3,4,5 zahlen z3,z2,z1; Platz 1,2 nichts
 r=await scen(0,[g([100,50,0,-50,-100])],5);
 ok(r[0].extra===0&&r[1].extra===0&&r[2].extra===200&&r[3].extra===300&&r[4].extra===400,'5 Spieler Zuschlaege nach Rang: '+r.map(x=>x.extra).join(','));
 ok(r[3].pay===400&&r[4].pay===500,'5 Spieler Zahlung Platz 4/5: '+r[3].pay+','+r[4].pay);
 // Strafen kommen oben drauf und werden mit aufgerundet
 r=await scen(0,[g([30,10,-10,-30,0]),{type:'ev',kind:'pen',who:0,amt:50,to:'all',d:[0,0,0,0,0]},{type:'ev',kind:'pen',who:3,amt:30,to:'all',d:[0,0,0,0,0]}],4);
 ok(r.find(x=>x.c===0).pen===50&&r.find(x=>x.c===0).pay===100,'Strafe 0,50 -> aufgerundet 1,00 (Platz 1): '+JSON.stringify(r.find(x=>x.c===0)));
 ok(r.find(x=>x.c===3).pay===500,'Platz 4: 0,30+4,00+Strafe 0,30 -> 5,00: '+JSON.stringify(r.find(x=>x.c===3)));
 // Bonus (bon) senkt Strafen, nicht unter 0
 r=await scen(0,[g([30,10,-10,-30,0]),{type:'ev',kind:'bon',who:0,amt:100,to:'one',d:[0,0,0,0,0]}],4);
 ok(r.find(x=>x.c===0).pen===0,'Strafe nie negativ');
 // Zero-sum der Spielwerte im Stand
 r=await scen(0,[g([10,10,-10,-10,0]),g([-30,90,-30,-30,0],{type:'solo'})],4);
 ok(r.reduce((a,x)=>a+x.total,0)===0,'Stand summiert sich zu 0');
 ok(errs.length===0,'Fehler '+errs.join('|'));
 fails.forEach(f=>console.log('FAIL:',f));
 await b.close(); console.log('MATRIX BESTANDEN',pass,'FEHLER',fail);
})();
