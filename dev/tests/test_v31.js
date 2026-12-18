const __R=require('path').resolve(__dirname,'..'); const __F=f=>f==='schafkopf.html'?__R+'/src/app.html':f==='index.html'?__R+'/build/schafkopf-online.html':__R+'/build/'+f;
const { chromium } = require('playwright');
const path='file://'+__F('schafkopf.html');
let pass=0,fail=0; function ok(c,m){ if(c)pass++; else {fail++;console.log('FAIL:',m);} }
(async()=>{
 const b=await chromium.launch(); const page=await (await b.newContext({viewport:{width:400,height:900}})).newPage();
 const errs=[]; page.on('pageerror',e=>errs.push(String(e)));
 await page.addInitScript(()=>{window.__SK_TEST=true;});
 await page.goto(path); await page.waitForTimeout(400);
 await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-finish'); await page.waitForTimeout(250);
 await page.click('#c-decl-0'); await page.click('#c-part-1'); await page.click('#submit'); await page.waitForTimeout(120);
 const stand0=await page.textContent('#stand');
 await page.click('#evBox summary'); await page.click('#e-who-2'); await page.fill('#e-label','Handy'); await page.fill('#e-amt','0.50'); await page.click('#e-submit'); await page.waitForTimeout(150);
 ok((await page.textContent('#stand'))===stand0,'Stand unveraendert durch Strafe');
 ok(!(await page.textContent('#stand')).includes('Kasse')&&!(await page.textContent('#miniStand')).includes('Kasse'),'Keine Kasse oben');
 ok(!(await page.textContent('#games')).includes('Handy'),'Strafe nicht in Spieleliste');
 ok((await page.textContent('#strafList')).includes('Handy')&&(await page.textContent('#strafList')).includes('Alex'),'Strafe in eigener Liste');
 ok((await page.evaluate(()=>window.__SK.fn.totals().slice(0,4).join(',')))==='10,10,-10,-10','Totals nur Spiele');
 ok((await page.evaluate(()=>window.__SK.fn.cum()[2].join(',')))==='0,-10','Verlauf nur Spiele');
 await page.evaluate(()=>window.scrollTo(0,0)); await page.click('#endBtn'); await page.click('#endBtn'); await page.waitForTimeout(300);
 const abr=await page.textContent('#abr');
 ok(abr.includes('0,50')&&abr.includes('Strafe'),'Abrechnung nennt Strafen: '+abr.slice(0,400));
 const r=await page.evaluate(()=>window.__SK.get('rounds')[0].rows.map(x=>[x.n,x.total,x.pen,x.pay]));
 const alex=r.find(x=>x[0]==='Alex'); ok(alex[2]===50&&alex[3]%50===0,'Alex Strafe 50: '+JSON.stringify(r));
 ok(errs.length===0,'Fehler '+errs.join('|'));
 console.log('V31 BESTANDEN',pass,'FEHLER',fail); await b.close();
})();
