const __R=require('path').resolve(__dirname,'..'); const __F=f=>f==='schafkopf.html'?__R+'/src/app.html':f==='index.html'?__R+'/build/schafkopf-online.html':__R+'/build/'+f;
const { chromium } = require('playwright');
const path='file://'+__F('schafkopf.html');
let pass=0,fail=0; function ok(c,m){ if(c)pass++; else {fail++;console.log('FAIL:',m);} }
async function run(mode){
 const b=await chromium.launch(); const page=await (await b.newContext({viewport:{width:400,height:900}})).newPage();
 const errs=[]; page.on('pageerror',e=>errs.push(String(e)));
 await page.addInitScript((mode)=>{window.__SK_TEST=true; window.__saved=null;
   window.claude={use:async(n)=>{ if(n!=='downloads') return null; if(mode==='late'){ await new Promise(r=>setTimeout(r,1500)); }
     return {save:async(req)=>{ if(mode==='fail') throw {code:'unavailable',message:'x'}; window.__saved={filename:req.filename,type:Object.prototype.toString.call(req.data),len:req.data.length||req.data.size,head:(typeof req.data==='string')?req.data.slice(0,5):String.fromCharCode.apply(null,Array.from(req.data.slice(0,5)))}; return {status:'saved'}; }}; }};
 },mode);
 await page.goto(path); await page.waitForTimeout(400);
 await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-next'); await page.click('#w-finish'); await page.waitForTimeout(250);
 await page.click('#c-decl-0'); await page.click('#c-part-1'); await page.click('#submit'); await page.waitForTimeout(120);
 await page.evaluate(()=>window.scrollTo(0,0)); await page.click('#endBtn'); await page.click('#endBtn'); await page.waitForTimeout(300);
 await page.evaluate(()=>document.querySelectorAll('#secArchive details, #secArchive').forEach(d=>{if(d.tagName==='DETAILS')d.open=true;})); await page.click('#archive [data-pdf="0"]'); await page.waitForTimeout(mode==='late'?2200:500);
 const sv=await page.evaluate(()=>window.__saved), st=await page.textContent('#status');
 if(mode==='ok'||mode==='late'){ ok(sv&&sv.filename.endsWith('.pdf')&&sv.head==='%PDF-','['+mode+'] PDF an Download-Funktion uebergeben '+JSON.stringify(sv)); ok(st.includes('Gespeichert'),'['+mode+'] Status: '+st); }
 else ok(st.includes('unavailable'),'[fail] Fehlercode sichtbar: '+st);
 ok(await page.locator('#status').isVisible(),'Status sichtbar (fixiert)');
 ok(errs.length===0,'Fehler '+errs.join('|'));
 await b.close();
}
(async()=>{ await run('ok'); await run('late'); await run('fail'); console.log('V34 BESTANDEN',pass,'FEHLER',fail); })();
