# Çka ka tani te Google Play (VETËM LEXIM): për çdo track (production = telefoni, wear:production = ora, testimet) versionet dhe statusin.
# Përdoret nga vendas-apk.yml / ora-apk.yml pas ngarkimit dhe nga play-gjendja.yml (me dorë). TOK = access token i service account-it stoku-play.
# API-ja s'e tregon a është ende në kontroll te Google: "completed" = i dërguar për të gjithë (del pasi ta miratojë Google-i).
import json, os, sys, urllib.error, urllib.request

TOK = os.environ.get('TOK', '')
BAZA = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/app.stoku.android/edits'


def kerkese(metoda, adresa):
    k = urllib.request.Request(adresa, method=metoda, data=b'' if metoda == 'POST' else None,
                               headers={'Authorization': 'Bearer ' + TOK, 'Content-Type': 'application/json'})
    with urllib.request.urlopen(k, timeout=60) as p:
        t = p.read()
        return json.loads(t) if t else {}


if not TOK:
    print('Pa token: gjendja s\'u lexua.')
    sys.exit(0)
e = None
try:
    e = kerkese('POST', BAZA)['id']  # një "edit" i përkohshëm vetëm për lexim; fshihet në fund, s'ruhet asgjë
    rr = []; shen = []
    for t in kerkese('GET', '%s/%s/tracks' % (BAZA, e)).get('tracks', []):
        for r in t.get('releases', []):
            shen.append('%s %s: %s' % (t['track'], r.get('name', '?'), ', '.join('%s (%d) %s' % (n.get('language'), len(n.get('text', '')), n.get('text', '')[:40].replace('\n', ' ')) for n in r.get('releaseNotes', [])) or 'PA SHËNIME'))
            pjesa = (' %d%%' % round(r['userFraction'] * 100)) if r.get('userFraction') else ''
            rr.append('%s: %s [%s] %s%s' % (t['track'], r.get('name', '?'), ', '.join(r.get('versionCodes', [])) or 'pa version', r.get('status', '?'), pjesa))
    for x in rr:
        print(x)
    # Shënimet e versionit ("What's new") për çdo gjuhë, dhe gjuhët e faqes së dyqanit: çdo gjuhë e faqes duhet t'i ketë shënimet
    print('::notice title=play-shenimet::' + ' | '.join(shen))
    parazgjedhja = kerkese('GET', '%s/%s/details' % (BAZA, e)).get('defaultLanguage')
    print('::notice title=play-gjuhet::baza %s, faqja: %s' % (parazgjedhja, ', '.join(l['language'] for l in kerkese('GET', '%s/%s/listings' % (BAZA, e)).get('listings', []))))
    print('::notice title=play::' + ' | '.join(rr or ['asnjë version']))
except urllib.error.HTTPError as g:
    print('::warning title=play::Google Play %s: %s' % (g.code, g.read().decode('utf-8', 'replace')[:400].replace('\n', ' ')))
finally:
    if e:
        try:
            kerkese('DELETE', '%s/%s' % (BAZA, e))
        except Exception as g:
            print('edit-i s\'u fshi (skadon vetë): %s' % g)
