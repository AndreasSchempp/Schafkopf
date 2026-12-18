const __R=require('path').resolve(__dirname,'..'); const __F=f=>f==='schafkopf.html'?__R+'/src/app.html':f==='index.html'?__R+'/build/schafkopf-online.html':__R+'/build/'+f;
const { chromium } = require('playwright');
const path='file://'+__F('schafkopf.html');
let pass=0,fail=0; function ok(c,m){ if(c)pass++; else {fail++;console.log('FAIL:',m);} }
(async()=>{
 const b=await chromium.launch();
 for(const scheme of ['light','dark']){
 const page=await (await b.newContext({viewport:{width:400,height:900},colorScheme:scheme})).newPage();
 const errs=[]; page.on('pageerror',e=>errs.push(String(e)));
 await page.addInitScript(()=>{window.__SK_TEST=true;});
 await page.goto(path); await page.waitForTimeout(400);
 await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-finish'); await page.waitForTimeout(250);
 await page.click('#c-type-solo');
 ok(await page.locator('#c-suit-H').count()===1,'Solo-Art sichtbar');
 await page.click('#c-decl-0'); await page.click('#c-suit-H'); await page.click('#submit'); await page.waitForTimeout(150);
 const g=await page.evaluate(()=>window.__SK.get('games')[0]);
 ok(g.suit==='H','suit gespeichert '+g.suit);
 ok((await page.textContent('#games')).includes('Solo Herz'),'Anzeige Solo Herz');
 await page.click('#c-type-sau'); ok(await page.locator('#c-suit-H').count()===0,'Solo-Art nur bei Solo');
 const csv=await page.evaluate(()=>window.__SK.fn.csvGames()); ok(csv.includes('Solo Herz'),'CSV Solo Herz');
 await page.click('#c-type-solo'); await page.click('#c-decl-1'); await page.click('#submit'); await page.waitForTimeout(150);
 ok((await page.evaluate(()=>window.__SK.get('games')[1].suit))==='','ohne Art leer');
 ok(errs.length===0,'Fehler '+errs.join('|'));
 await page.evaluate(()=>window.scrollTo(0,0));
 await page.screenshot({path:'v23_'+scheme+'.png',fullPage:false});
 await page.screenshot({path:'v23_'+scheme+'_full.png',fullPage:true});
 }
 console.log('V23 BESTANDEN',pass,'FEHLER',fail); await b.close();
})();
