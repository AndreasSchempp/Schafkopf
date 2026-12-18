#!/usr/bin/env node
// Baut die App und lässt alle Tests in dev/tests laufen.
//   node dev/run-tests.js            alle Tests
//   node dev/run-tests.js v64 round  nur Tests, deren Name das enthält
const {execFileSync,spawnSync}=require('child_process'),fs=require('fs'),path=require('path');
const D=__dirname, T=path.join(D,'tests'), B=path.join(D,'build');
execFileSync('python3',[path.join(D,'build.py')],{stdio:'inherit'});
const filt=process.argv.slice(2);
const files=fs.readdirSync(T).filter(f=>f.endsWith('.js')&&(!filt.length||filt.some(x=>f.includes(x)))).sort();
let bad=[];
for(const f of files){
  const r=spawnSync('node',[path.join(T,f)],{cwd:B,encoding:'utf8',timeout:240000});
  const out=(r.stdout||'')+(r.stderr||'');
  const fails=out.split('\n').filter(l=>/FAIL|Error/.test(l)&&!/agent-proxy|fonts\./.test(l));
  const sum=out.split('\n').filter(l=>/BESTANDEN|STANDALONE|ok \d|passed/i.test(l)).pop()||'';
  const okk=r.status===0&&!fails.length&&!/FEHLER [1-9]/.test(sum);
  console.log((okk?'OK   ':'FEHL ')+f.padEnd(24)+sum.trim());
  if(!okk){ bad.push(f); fails.slice(0,5).forEach(l=>console.log('       '+l.trim())); }
}
console.log(bad.length?'\n'+bad.length+' Test(s) fehlgeschlagen: '+bad.join(', '):'\nAlle '+files.length+' Tests bestanden.');
process.exit(bad.length?1:0);
