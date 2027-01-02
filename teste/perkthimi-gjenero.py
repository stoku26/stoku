#!/usr/bin/env python3
"""v355: perkthimi/en.json (fjalori shqip -> anglisht, i përbashkët për web-in dhe Android-in) -> perkthimi-en.js (window.STOKU_FJALORI_EN).
Android-i e lexon kopjen vendas/app/src/main/assets/en.json (e shkruar këtu). Mos e ndrysho perkthimi-en.js me dorë.

  python3 teste/perkthimi-gjenero.py           krejt (me version të ri të web-it: "?v=" i fjalorit rritet, teste/v376.js)
  python3 teste/perkthimi-gjenero.py pa-web    vetëm telefoni dhe ora: perkthimi-en.js s'preket (ndryshim vetëm te vendas/ ose ora/, pa version të
                                               web-it); tekstet e reja hyjnë aty vetë me versionin e radhës të web-it"""
import json, os, sys
PA_WEB = 'pa-web' in sys.argv[1:]
RR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
d = json.load(open(os.path.join(RR, 'perkthimi', 'en.json'), encoding='utf-8'))
d['fjalet'] = dict(sorted(d.get('fjalet', {}).items()))
json.dump(d, open(os.path.join(RR, 'perkthimi', 'en.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
if not PA_WEB:
    with open(os.path.join(RR, 'perkthimi-en.js'), 'w', encoding='utf-8') as f:
        f.write('/* Krijuar nga teste/perkthimi-gjenero.py prej perkthimi/en.json: mos e ndrysho me dorë. */\n')
        f.write('window.STOKU_FJALORI_EN = ' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n')
# Android: telefoni (vendas) dhe ora (ora, 27.11.2026) e lexojnë të njëjtin fjalor nga assets
for app in (('vendas', 'app'), ('ora', 'app')):
    os.makedirs(os.path.join(RR, *app, 'src', 'main', 'assets'), exist_ok=True)
    with open(os.path.join(RR, *app, 'src', 'main', 'assets', 'en.json'), 'w', encoding='utf-8') as f:
        json.dump({'fjalet': d['fjalet'], 'modelet': d.get('modelet', [])}, f, ensure_ascii=False, separators=(',', ':'))
print('fjalet', len(d['fjalet']), 'modelet', len(d.get('modelet', [])))
print('perkthimi-en.js: ' + ('s\'u prek (pa-web)' if PA_WEB else 'u shkrua; rrit "?v=" me versionin e web-it'))
