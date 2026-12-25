"""Legt den Kalender mit allem, was er aus bots/ braucht, in einen Ordner (für die Vorschau als Artefakt).
Aufruf: python3 kalender/baue.py ZIELORDNER"""
import re, sys, shutil
from pathlib import Path
hier = Path(__file__).resolve().parent
ziel = Path(sys.argv[1]).resolve()
fertig = set()
def nimm(datei):
    """Datei und alles, was sie importiert. Aus ../bots/ wird ./bots/."""
    if datei in fertig: return
    fertig.add(datei)
    text = datei.read_text()
    for z in re.findall(r"from '(\.[^']+)'", text): nimm((datei.parent / z).resolve())
    eigen = datei.parent == hier
    neu = ziel / (datei.name if eigen else datei.relative_to(hier.parent))
    neu.parent.mkdir(parents=True, exist_ok=True)
    neu.write_text(text.replace("'../bots/", "'./bots/") if eigen else text)
nimm(hier / 'app.js')
(ziel / 'index.html').write_text((hier / 'index.html').read_text())
(ziel / 'stil.css').write_text((hier / 'stil.css').read_text().replace('../bots/', 'bots/'))
shutil.copytree(hier.parent / 'bots' / 'schrift', ziel / 'bots' / 'schrift', dirs_exist_ok=True)
print('\n'.join(sorted(str(p.relative_to(ziel)) for p in ziel.rglob('*') if p.is_file())))
