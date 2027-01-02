# Shënimet e versionit për Google Play ("What's new", pronari 27.11.2026: "release notes me i shkru sakt se ... nuk pat kurgjo").
# Përdorimi: python3 .github/apk/shenimet-play.py tel|ora DOSJA
#  - tel: hyrjet e reja (pas versionit të fundit te Play) te vendas/.../TeRejat.kt, të përkthyera me perkthimi/en.json (gjuha bazë e Play-it: en-US)
#    dhe shqip siç janë (sq)
#  - ora: ora/play-te-rejat.txt (anglisht) dhe ora/play-te-rejat-sq.txt (shqip); paragrafi i parë = versioni i fundit
# Shkruan DOSJA/whatsnew-en-US dhe DOSJA/whatsnew-sq (Play pranon deri 500 shkronja për gjuhë).
import json, os, pathlib, re, subprocess, sys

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

TER = 'vendas/app/src/main/java/site/stoku/vendas/TeRejat.kt'
ORA = {'en-US': 'ora/play-te-rejat.txt', 'sq': 'ora/play-te-rejat-sq.txt'}
STR = r'"((?:[^"\\]|\\.)*)"'

def git(*a):
    r = subprocess.run(['git', *a], capture_output=True, text=True)
    return r.stdout if r.returncode == 0 else None

def ne_play(skedari):  # skedari si ishte te versioni i fundit që Play e pranoi
    t = git('show', FUNDIT + ':' + skedari)
    if t is None: sys.exit('S\'u lexua %s te %s' % (skedari, FUNDIT))
    return t

def hyrjet(s):
    return re.findall(r'Hyrja\((\d+),\s*' + STR + r',\s*' + STR + r',\s*listOf\((.*?)\)\)', s, re.S)

def paragrafet(t): return [p.strip() for p in t.strip().split('\n\n') if p.strip()]

def telefoni():
    un = lambda x: x.replace('\\"', '"').replace('\\\\', '\\').replace('\\$', '$')
    fj = json.loads(pathlib.Path('perkthimi/en.json').read_text(encoding='utf-8')).get('fjalet', {})
    h = hyrjet(pathlib.Path(TER).read_text(encoding='utf-8'))
    kufi = max(int(x[0]) for x in hyrjet(ne_play(TER)))
    te_reja = [x for x in h if int(x[0]) > kufi]
    def ne(l, gj):
        p = (lambda x: fj.get(x.strip(), x)) if gj == 'en-US' else (lambda x: x)
        rr = []
        for x in l: rr += ([''] if rr else []) + [p(un(x[2]))] + ['• ' + p(un(y)) for y in re.findall(STR, x[3])]
        return shkurto(rr).strip()
    return bool(te_reja), {gj: ne(te_reja or h[:1], gj) for gj in GJUHET}

def ora():
    en, sq = (paragrafet(pathlib.Path(ORA[g]).read_text(encoding='utf-8')) for g in GJUHET)
    vjeter = paragrafet(ne_play(ORA['en-US']))
    n = next((i for i, p in enumerate(en) if p == vjeter[0]), len(en))
    k = max(n, 1)
    if len(sq) < k or [p.count('\n') for p in en[:k]] != [p.count('\n') for p in sq[:k]]:
        sys.exit('%s dhe %s s\'kanë të njëjtat pika te versionet e reja' % tuple(ORA.values()))
    return n > 0, {g: shkurto('\n'.join(l[:k]).split('\n')) for g, l in (('en-US', en), ('sq', sq))}

# Vetëm çka është e re PAS versionit të fundit te Play (pronari 29.12.2026: "aty shkrujke e njejta me versionin e kalum dmth nuk ishin ndrru":
# më parë dilnin gjithmonë 3 hyrjet e fundit), në të dyja gjuhët e faqes së dyqanit. PLAY_FUNDIT = commit-i i atij versioni (play-fundit.sh).
GJUHET = ('en-US', 'sq')
FUNDIT = os.environ.get('PLAY_FUNDIT') or sys.exit('Mungon PLAY_FUNDIT')
rrenja = 'vendas' if lloji == 'tel' else 'ora'
ka, shen = telefoni() if lloji == 'tel' else ora()
kodi = [x for x in (git('diff', '--name-only', FUNDIT, 'HEAD', '--', rrenja) or '').split()
        if not re.search(r'^vendas/play/|/src/test[A-Za-z]*/|/assets/en\.json$|\.md$|/play-te-rejat(-sq)?\.txt$', x)]  # vendas/play = pamjet e dyqanit, jo aplikacioni
publiko = os.environ.get('PUBLIKO') == 'po' and os.environ.get('GITHUB_REF') == 'refs/heads/main'  # edhe "Run workflow" me dorë
if (kodi or publiko) and not ka:
    m = 'Ka version për Play (%s), por asnjë shënim të ri: shkruaj çka ka të re te %s' % (kodi[0] if kodi else 'nisur me dorë', TER if lloji == 'tel' else ' dhe '.join(ORA.values()))
    print('::error title=shenimet::' + m); sys.exit(1)
if not all(shen.values()): sys.exit('Mungojnë shënimet e versionit')
for gj, t in shen.items():
    (dosja / ('whatsnew-' + gj)).write_text(t + '\n', encoding='utf-8')
    print('whatsnew-%s (%d shkronja%s):\n%s\n' % (gj, len(t), '' if ka else ', S\'KA ASGJË TË RE pas versionit të fundit', t))
