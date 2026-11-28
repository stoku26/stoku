// 28.11.2026: _config.yml (GitHub Pages / Jekyll) s'duhet të përjashtojë asnjë skedar që e përdor faqja. Jekyll e përjashton
// një skedar kur përputhet me modelin (fnmatch) OSE kur rruga e tij NIS me tekstin e modelit ("firebase" hiqte firebase-tel.js).
const fs = require('fs'), path = require('path'), RR = path.resolve(__dirname, '..');
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const cfg = fs.readFileSync(RR + '/_config.yml', 'utf8');
const ex = JSON.parse((/^exclude:\s*(\[.*\])\s*$/m.exec(cfg) || [])[1] || '[]');
ok(ex.length > 0, 'exclude u lexua', ex);
const fnm = (p, s) => new RegExp('^' + p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]') + '$').test(s);
const perjashtohet = f => ex.some(e => f.startsWith(e) || fnm(e, f));
// Skedarët e faqes: SHELL i sw.js, skriptet/stilet e faqeve HTML, faqet vetë
const sw = fs.readFileSync(RR + '/sw.js', 'utf8');
const skedaret = new Set([...sw.matchAll(/'\.\/([^'?]+)(?:\?[^']*)?'/g)].map(m => m[1]).filter(Boolean));
for (const h of fs.readdirSync(RR).filter(f => f.endsWith('.html'))) {
  skedaret.add(h);
  for (const m of fs.readFileSync(RR + '/' + h, 'utf8').matchAll(/(?:src|href)="([^"?#:]+)(?:\?[^"]*)?"/g)) if (!m[1].startsWith('/') && fs.existsSync(RR + '/' + m[1])) skedaret.add(m[1]);
}
for (const f of fs.readdirSync(RR).filter(f => /\.(js|css|json|webmanifest|html)$/.test(f))) skedaret.add(f);
const keq = [...skedaret].filter(perjashtohet);
ok(skedaret.has('firebase-tel.js') && skedaret.has('firebase-pc.js'), 'lista përfshin firebase-tel.js dhe firebase-pc.js', skedaret.size);
ok(!keq.length, 'asnjë skedar i faqes s\'përjashtohet nga _config.yml', keq);
ok(perjashtohet('teste/regresioni.sh') && perjashtohet('SHENIME.md') && perjashtohet('firebase/rregullat-publiko.py') && perjashtohet('firebase/publiko-automatikisht.txt'), 'testet, shënimet dhe skriptet e firebase/ mbeten jashtë');
console.log(g ? 'GABIME: ' + g : 'KREJT OK');
process.exit(g ? 1 : 0);
