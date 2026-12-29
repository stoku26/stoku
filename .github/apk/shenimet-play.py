# Shënimet e versionit për Google Play ("What's new", pronari 27.11.2026: "release notes me i shkru sakt se ... nuk pat kurgjo").
# Përdorimi: python3 .github/apk/shenimet-play.py tel|ora DOSJA
#  - tel: hyrjet e fundit te vendas/.../TeRejat.kt, të përkthyera me perkthimi/en.json (gjuha bazë e Play-it: en-US)
#    dhe shqip siç janë (sq)
#  - ora: ora/play-te-rejat.txt (anglisht) dhe ora/play-te-rejat-sq.txt (shqip); paragrafi i parë = versioni i fundit
# Shkruan DOSJA/whatsnew-en-US dhe DOSJA/whatsnew-sq (Play pranon deri 500 shkronja për gjuhë).
import json, pathlib, re, sys

MAKS = 500
lloji, dosja = sys.argv[1], pathlib.Path(sys.argv[2])
dosja.mkdir(parents=True, exist_ok=True)

def shkurto(rreshtat):
    t = ''
    for r in rreshtat:
        tjeter = (t + '\n' + r) if t else r
        if len(tjeter) > MAKS: break
        t = tjeter
    # Titulli i një hyrjeje pa asnjë pikë poshtë (s'nxuri më) s'thotë gjë: hiqet
    l = t.rstrip().split('\n')
    if len(l) > 1 and not l[-1].startswith('•') and l[-2] == '': l = l[:-2]
    return '\n'.join(l)

def telefoni(gjuha):
    s = pathlib.Path('vendas/app/src/main/java/site/stoku/vendas/TeRejat.kt').read_text(encoding='utf-8')
    fj = json.loads(pathlib.Path('perkthimi/en.json').read_text(encoding='utf-8')).get('fjalet', {})
    STR = r'"((?:[^"\\]|\\.)*)"'
    un = lambda x: x.replace('\\"', '"').replace('\\\\', '\\').replace('\\$', '$')
    p = lambda x: fj.get(x.strip(), x) if gjuha == 'en-US' else x
    rreshtat = []
    for i, m in enumerate(re.finditer(r'Hyrja\((\d+),\s*' + STR + r',\s*' + STR + r',\s*listOf\((.*?)\)\)', s, re.S)):
        if i >= 3: break
        bl = [p(un(m.group(3)))] + ['• ' + p(un(x)) for x in re.findall(STR, m.group(4))]
        if i > 0: bl = [''] + bl
        rreshtat += bl
    return shkurto(rreshtat).strip()

def ora(gjuha):
    f = pathlib.Path('ora/play-te-rejat.txt' if gjuha == 'en-US' else 'ora/play-te-rejat-sq.txt')
    t = f.read_text(encoding='utf-8').strip().split('\n\n')[0].strip() if f.exists() else ''
    return shkurto(t.split('\n')).strip()

# Të dyja gjuhët e faqes së dyqanit (pronari 29.12.2026: "Release notes ... Maje men ne qdo update me i qu"): faqja shqip s'i merr shënimet
# anglisht, prandaj mungonin. Pa njërën, ndërtimi ndalet: asnjë version s'shkon te Play pa shënime.
shen = {gj: (telefoni if lloji == 'tel' else ora)(gj) for gj in ('en-US', 'sq')}
if not all(shen.values()):
    sys.exit('Mungojnë shënimet e versionit: ' + ', '.join(g for g, t in shen.items() if not t))
if lloji != 'tel' and len({t.count('\n') for t in shen.values()}) != 1:
    sys.exit('ora/play-te-rejat.txt dhe ora/play-te-rejat-sq.txt s\'kanë të njëjtat pika te versioni i fundit')
for gj, t in shen.items():
    (dosja / ('whatsnew-' + gj)).write_text(t + '\n', encoding='utf-8')
    print('whatsnew-%s (%d shkronja):\n%s\n' % (gj, len(t), t))
