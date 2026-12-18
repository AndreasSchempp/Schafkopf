const __R=require('path').resolve(__dirname,'..'); const __F=f=>f==='schafkopf.html'?__R+'/src/app.html':f==='index.html'?__R+'/build/schafkopf-online.html':__R+'/build/'+f;
const { chromium } = require('playwright');
const file=process.argv[2]||'schafkopf.html';
const path='file://'+__F(file);
let pass=0,fail=0; function ok(c,m){ if(c)pass++; else {fail++;console.log('FAIL:',m);} }
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:400,height:900}}); const page=await ctx.newPage();
 const errs=[]; page.on('pageerror',e=>errs.push(String(e)));
 await page.addInitScript(()=>{window.__SK_TEST=true;});
 await page.goto(path); await page.waitForTimeout(400);
 await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-finish'); await page.waitForTimeout(250);
 // Schnellwahl Laufende
 ok(await page.locator('#c-lq-0').count()===0&&await page.locator('.lchips').count()===0&&await page.locator('#l-plus').count()===1,'Keine Laufende-Chips mehr, Plus/Minus vorhanden');
 await page.click('#c-decl-0'); await page.click('#c-part-1'); for(let i=0;i<5;i++) await page.click('#l-plus'); await page.waitForTimeout(100);
 ok((await page.textContent('#l-val'))==='5','Chip setzt 5 Laufende');
 ok((await page.textContent('#l-hint')).includes('3 gezählt'),'Info 3 gezaehlt');
 await page.click('#c-type-wenz'); await page.waitForTimeout(100);
 ok((await page.textContent('#l-val'))==='4','Wenz: auf max. 4 begrenzt');
 await page.click('#c-type-sau'); await page.click('#c-decl-0'); await page.click('#c-part-1'); { const cur=+(await page.textContent('#l-val')); for(let i=cur;i<4;i++) await page.click('#l-plus'); } await page.click('#submit'); await page.waitForTimeout(200);
 const g1=await page.evaluate(()=>window.__SK.get('games')[0]); ok(g1.lauf===4&&g1.v===30,'Spiel mit 4 Laufenden: v='+g1.v);
 // Vorlage
 await page.click('#c-decl-2'); await page.click('#c-type-solo'); for(let i=0;i<3;i++) await page.click('#l-plus'); await page.click('#submit'); await page.waitForTimeout(200);
 ok(await page.locator('#again-quick').count()===0,'Kein Vorlage-Knopf mehr'); ok(await page.locator('#c-type-sau').getAttribute('aria-pressed')==='true','Nach dem Eintragen wieder Sauspiel');
 ok(await page.evaluate(()=>window.__SK.get('games').length)===2,'Zwei Spiele eingetragen');
 // Auswertung: synthetische Spiele
 const R=await page.evaluate(()=>{
   const F=window.__SK.fn, S=F.mergeSettings({n:4,setup:true}); window.__SK.set('settings',S);
   const mk=(i,o)=>Object.assign({id:'x'+i,ts:1000+i,geb:i%4,type:'sau',decl:0,part:1,sit:-1,won:true,lauf:0,sch:0,kl:0,ko:false,re:false,dm:false,add:'',ans:0,jf:0,v:10},o);
   const gs=[mk(0,{}),mk(1,{}),mk(2,{won:false}),mk(3,{decl:2,part:3}),mk(4,{decl:2,part:3,won:false}),mk(5,{}),mk(6,{type:'ramsch',decl:1,part:-1})];
   gs.forEach(g=>{ g.d=F.gameDeltas(Object.assign({kl:0,ko:0,re:0,sch:0,ans:0,jf:0},g,{part:g.part<0?null:g.part,sit:null}),S); });
   window.__SK.set('games',gs); return gs.length; });
 await page.waitForTimeout(200);
 const ev=await page.textContent('#evBody');
 ok(ev.includes('Sauspiel: Paare'),'Paartabelle da');
 ok(/Patrick \+ Thomas\s*4\s*3\s*3\/4/.test(ev),'Paar Patrick+Thomas 4 Spiele 3 Siege 75%: '+ev.match(/Patrick \+ Thomas[^A-Z]{0,20}/));
 ok(/Alex \+ Andi\s*2\s*1\s*1\/2/.test(ev),'Paar Alex+Andi 2/1/50');
 ok(ev.includes('Rekorde'),'Serientabelle da');
 const rows=await page.$$eval('#evBody table.etab',ts=>ts.map(t=>[...t.querySelectorAll('tr')].map(r=>[...r.cells].map(c=>c.textContent.trim()))));
 const ser=rows.find(t=>t[0].includes('Niederl.')); const row=n=>ser.find(r=>r[0]===n);
 // Patrick (decl, Team): G,G,V,-,-,G -> Siege in Folge 2, Verluste 1; Thomas gleich
 ok(row('Patrick')[1]==='2'&&row('Patrick')[2]==='2','Patrick Serien 2/2: '+row('Patrick'));
 // Alex (Team bei Spiel 3,4: W, L) bei Spiel 0,1,2,5 als Gegner: L,L,W,L ; gesamt Reihenfolge: L,L,W(2),W(3),L(4),L(5) -> best W 2, best L 2
 ok(row('Alex')[1]==='2'&&row('Alex')[2]==='2','Alex Serien 2/2: '+row('Alex'));
 ok(!rows.some(t=>t[0].includes('Gegeben')),'keine Geber-Zaehlung mehr');
 ok(ev.includes('Spieler im Überblick')&&ev.includes('Nach Spielart'),'Neue Tabellen da');
 ok(errs.length===0,'Fehler '+errs.join('|'));
 await b.close(); console.log('V41 BESTANDEN',pass,'FEHLER',fail);
})();
