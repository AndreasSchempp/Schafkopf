#!/usr/bin/env python3
"""Baut die Schafkopf-Tabelle aus src/.

  python3 dev/build.py            -> dev/build/schafkopf-tabelle.html (Einzeldatei, lokal)
                                     dev/build/schafkopf-online.html  (Firebase-Version)
  python3 dev/build.py --release  -> zusaetzlich index.html im Repo-Wurzelordner ersetzen
                                     und den Cache-Namen in sw.js hochzaehlen
"""
import os, re, sys
D=os.path.dirname(os.path.abspath(__file__))
B=os.path.join(D,'build'); os.makedirs(os.path.join(B,'rev'),exist_ok=True)
src=open(os.path.join(D,'src','app.html'),encoding='utf8').read()
hd=open(os.path.join(D,'src','head.html'),encoding='utf8').read()
h=hd+src+'\n</body></html>\n'
open(os.path.join(B,'schafkopf-tabelle.html'),'w',encoding='utf8').write(h)
# ---- Online-Variante (ersetzt den lokalen Speicher durch Firestore) ----
assert 'getDl' in h
start=h.index("  var p=null;\n  try{ p=(window.claude&&window.claude.use)")
end=h.index("  else useLocal();\n})();")+len("  else useLocal();\n")
new=r'''
  /* ===== Online-Variante: gemeinsame Tabelle ueber Firebase Firestore ===== */
  var FB_VER='10.12.2';
  function b64enc(s){ return btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
  function b64dec(s){ s=s.replace(/-/g,'+').replace(/_/g,'/'); while(s.length%4) s+='='; return decodeURIComponent(escape(atob(s))); }
  function lsGet(k){ try{return localStorage.getItem(k);}catch(e){return null;} }
  function lsSet(k,v){ try{ if(v===null) localStorage.removeItem(k); else localStorage.setItem(k,v); }catch(e){} }
  function randRoom(){ var a='abcdefghjkmnpqrstuvwxyz23456789', s='', i, r; try{ r=new Uint8Array(14); crypto.getRandomValues(r); }catch(e){ r=[]; for(i=0;i<14;i++) r.push(Math.floor(Math.random()*256)); } for(i=0;i<14;i++) s+=a.charAt(r[i]%a.length); return s; }
  function parseInvite(t){
    t=(t||'').trim(); if(!t) return null;
    var m=t.match(/#join=([A-Za-z0-9_\-]+)/); if(m) t=m[1];
    if(/^[A-Za-z0-9_\-]{40,}$/.test(t)){ try{ var o=JSON.parse(b64dec(t)); if(o&&o.c&&o.c.projectId&&o.r) return {config:o.c,room:String(o.r)}; }catch(e){} }
    return null;
  }
  function parseConfig(t){
    t=(t||'');
    var keys=['apiKey','authDomain','projectId','storageBucket','messagingSenderId','appId','databaseURL','measurementId'], c={}, any=false;
    keys.forEach(function(k){ var m=t.match(new RegExp('["\']?'+k+'["\']?\\s*:\\s*["\']([^"\']+)["\']')); if(m){ c[k]=m[1]; any=true; } });
    return (any&&c.apiKey&&c.projectId)?c:null;
  }
  function inviteCode(cfg,room){ return b64enc(JSON.stringify({c:cfg,r:room})); }
  function loadScript(src){ return new Promise(function(res,rej){ var s=document.createElement('script'); s.src=src; s.onload=res; s.onerror=function(){rej(new Error('Skript nicht ladbar: '+src));}; document.head.appendChild(s); }); }
  function loadFirebase(){
    if(window.firebase&&window.firebase.firestore) return Promise.resolve();
    var base='https://www.gstatic.com/firebasejs/'+FB_VER+'/';
    return loadScript(base+'firebase-app-compat.js').then(function(){ return loadScript(base+'firebase-firestore-compat.js'); });
  }
  function makeAdapter(fs,room){
    var pre='rooms/'+room+'/';
    function clean(d){ return JSON.parse(JSON.stringify(d)); }
    function wrapDoc(ref){
      return { id:ref.id,
        set:function(d){ return ref.set(clean(d)); },
        update:function(d){ return ref.update(clean(d)); },
        delete:function(){ return ref.delete(); },
        onSnapshot:function(a,b){ return ref.onSnapshot({includeMetadataChanges:true},a,b); },
        get:function(){ return ref.get(); } };
    }
    function wrapQuery(q){
      return { orderBy:function(f,d){ return wrapQuery(q.orderBy(f,d)); }, limit:function(n){ return wrapQuery(q.limit(n)); },
        get:function(){ return q.get(); }, onSnapshot:function(a,b){ return q.onSnapshot({includeMetadataChanges:true},a,b); } };
    }
    return {
      doc:function(p){ return wrapDoc(fs.doc(pre+p)); },
      collection:function(n){ var c=fs.collection(pre+n), w=wrapQuery(c); w.doc=function(id){ return wrapDoc(id?c.doc(id):c.doc()); }; return w; }
    };
  }
  function esc2(s){ return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function onlineBar(cfg,room){
    var d=document.createElement('details'); d.className='settings'; d.id='onl-info';
    d.style.cssText='margin:24px auto 96px;max-width:560px;padding:0 16px';
    var code=inviteCode(cfg,room), link=location.href.split('#')[0]+'#join='+code;
    d.innerHTML='<summary style="cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600">Online: gemeinsame Tabelle</summary>'
      +'<p class="sub">Alle mit demselben Einladungscode sehen und bearbeiten dieselbe Tabelle. Den Code nur an die Mitspieler weitergeben.</p>'
      +'<label class="f" for="onl-code">Einladungscode<textarea id="onl-code" readonly rows="3" style="width:100%;font-size:.8rem;word-break:break-all">'+esc2(code)+'</textarea></label>'
      +'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button type="button" class="btn" id="onl-copy-code">Code kopieren</button>'
      +(/^https?:/.test(location.protocol)?'<button type="button" class="btn" id="onl-copy-link">Einladungslink kopieren</button>':'')
      +'<button type="button" class="btn" id="onl-leave">Verbindung trennen</button></div>';
    ($('tab-set')||document.body).appendChild(d);
    function copy(t,btn){ var o=btn.textContent; function done(){ btn.textContent='Kopiert'; setTimeout(function(){btn.textContent=o;},1500); } try{ navigator.clipboard.writeText(t).then(done,function(){ $('onl-code').select(); }); }catch(e){ $('onl-code').select(); } }
    $('onl-copy-code').onclick=function(){ copy(code,this); };
    if($('onl-copy-link')) $('onl-copy-link').onclick=function(){ copy(link,this); };
    $('onl-leave').onclick=function(){ if(this.dataset.arm!=='1'){ this.dataset.arm='1'; this.textContent='Ja, trennen (Daten bleiben online)'; var b=this; setTimeout(function(){b.dataset.arm='0';b.textContent='Verbindung trennen';},8000); return; } lsSet('schafkopf-online',null); location.hash=''; location.reload(); };
  }
  function setupScreen(msg){
    var o=document.createElement('div'); o.id='onl-setup';
    o.style.cssText='position:fixed;inset:0;z-index:200;overflow:auto;background:var(--bg);color:var(--fg);padding:max(16px,env(safe-area-inset-top,0px)) max(16px,env(safe-area-inset-right,0px)) 40px max(16px,env(safe-area-inset-left,0px))';
    o.innerHTML='<div style="max-width:560px;margin:0 auto"><h1>Schafkopf online</h1>'
      +'<p class="sub">Eine gemeinsame Tabelle für alle Mitspieler. Die Daten liegen in einer kostenlosen Firebase-Datenbank.</p>'
      +(msg?'<p id="onl-msg" style="color:var(--bad)">'+esc2(msg)+'</p>':'<p id="onl-msg" style="color:var(--bad)"></p>')
      +'<p class="sub"><b>Am einfachsten:</b> den Einladungslink aus der Gruppe antippen. Dann seid ihr sofort in eurer gemeinsamen Tabelle.</p><h2>Ich habe einen Einladungscode</h2>'
      +'<label class="f" for="onl-in-join">Einladungscode oder Einladungslink<textarea id="onl-in-join" rows="3" style="width:100%"></textarea></label>'
      +'<button type="button" class="btn primary" id="onl-join" style="margin-top:8px">Beitreten</button>'
      +'<h2 style="margin-top:28px">Ich starte die Tabelle neu</h2>'
      +'<p class="sub">Einmalig nötig: ein Firebase-Projekt anlegen (siehe Anleitung) und die Konfiguration hier einfügen.</p>'
      +'<label class="f" for="onl-in-cfg">Firebase-Konfiguration (firebaseConfig)<textarea id="onl-in-cfg" rows="7" style="width:100%;font-size:.85rem" placeholder="const firebaseConfig = {\n  apiKey: &quot;…&quot;,\n  authDomain: &quot;…&quot;,\n  projectId: &quot;…&quot;,\n  …\n};"></textarea></label>'
      +'<button type="button" class="btn primary" id="onl-create" style="margin-top:8px">Tabelle anlegen</button>'
      +'</div>';
    document.body.appendChild(o);
    function err(t){ $('onl-msg').textContent=t; }
    $('onl-join').onclick=function(){ var inv=parseInvite($('onl-in-join').value); if(!inv){ err('Dieser Code passt nicht. Bitte den ganzen Einladungscode oder Einladungslink einfügen.'); return; } lsSet('schafkopf-online',JSON.stringify(inv)); location.hash=''; location.reload(); };
    $('onl-create').onclick=function(){ var cfg=parseConfig($('onl-in-cfg').value); if(!cfg){ err('Darin habe ich apiKey und projectId nicht gefunden. Bitte den kompletten Block firebaseConfig einfügen.'); return; } lsSet('schafkopf-online',JSON.stringify({config:cfg,room:randRoom()})); location.hash=''; location.reload(); };
  }
  function startOnline(){
    var inv=null; try{ inv=parseInvite(location.hash); }catch(e){}
    if(inv){ lsSet('schafkopf-online',JSON.stringify(inv)); lsSet('schafkopf-online-off',null); try{ history.replaceState(null,'',location.href.split('#')[0]); }catch(e){} }
    var st=null; try{ st=JSON.parse(lsGet('schafkopf-online')||'null'); }catch(e){}
    if(!st||!st.config||!st.room){
      lsSet('schafkopf-online-off',null);
      setupScreen(''); return;
    }
    showStatus('Verbinde mit der gemeinsamen Tabelle …','warn');
    loadFirebase().then(function(){
      var app; try{ app=firebase.initializeApp(st.config); }catch(e){ app=firebase.app(); }
      var fs=firebase.firestore(app);
      onlineBar(st.config,st.room);
      useDb(makeAdapter(fs,st.room));
    }).catch(function(e){
      showStatus('','',1);
      setupScreen('Die Verbindung zu Firebase hat nicht geklappt (kein Internet, oder die Konfiguration stimmt nicht). Du kannst es erneut versuchen oder einen anderen Code einfügen.');
      var b=document.createElement('button'); b.type='button'; b.className='btn'; b.textContent='Erneut versuchen'; b.onclick=function(){ location.reload(); };
      $('onl-msg').after(b);
    });
  }
  startOnline();
'''
h=h[:start]+new.lstrip('\n')+h[end:]
# Rechte-Fehler
h=h.replace("if(code==='invalid_argument'||code==='not_granted')","if(code==='permission-denied') showStatus('Firebase verweigert den Zugriff. Bitte in Firebase unter Firestore → Regeln die Regeln aus der Anleitung eintragen und veröffentlichen.','err',12000);\n    else if(code==='invalid_argument'||code==='not_granted')",1)
h=h.replace('<title>','<title>',1)
PWA_HEAD='<meta name="claude:viewport-fit-sides" content="cover">\n<link rel="manifest" href="manifest.webmanifest">\n<meta name="theme-color" content="#14472d">\n<link rel="icon" type="image/png" href="icon-192.png">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="Schafkopf">'
assert h.count('<meta name="claude:viewport-fit-sides" content="cover">')==1
h=h.replace('<meta name="claude:viewport-fit-sides" content="cover">',PWA_HEAD,1)
SW="<script>try{ if('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) window.addEventListener('load',function(){ navigator.serviceWorker.register('sw.js').catch(function(){}); }); }catch(e){}</script>\n"
assert h.count('</body>')==1
h=h.replace('</body>',SW+'</body>',1)
open(os.path.join(B,'schafkopf-online.html'),'w',encoding='utf8').write(h)

v=re.search(r"APP_V='(\d+)'",h).group(1)
print('Gebaut: Beta 0.'+v+' -> dev/build/')
if '--release' in sys.argv:
    root=os.path.dirname(D)
    open(os.path.join(root,'index.html'),'w',encoding='utf8').write(h)
    sw=os.path.join(root,'sw.js'); t=open(sw,encoding='utf8').read()
    m=re.search(r'schafkopf-shell-(\d+)',t); n=int(m.group(1))+1
    open(sw,'w',encoding='utf8').write(t.replace(m.group(0),'schafkopf-shell-%d'%n))
    print('Release: index.html ersetzt, sw.js Cache schafkopf-shell-%d'%n)
