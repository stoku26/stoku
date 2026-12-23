// v376 (pronari, foto: "qka ke bo more"): te v375 ndryshoi css/stoku-pc.css pa iu rritur "?v=", dhe shfletuesi e mbajti të vjetrin.
// Çdo skedar me "?v=" që ndryshon nga versioni i publikuar (origin/main) duhet ta ketë numrin më të madh; numrat njësoj te HTML dhe sw.js.
const fs = require('fs'), { execFileSync } = require('child_process'), RR = __dirname + '/../';
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const BAZA = process.env.BAZA || 'origin/main';
const git = f => { try { return execFileSync('git', ['show', BAZA + ':' + f], { cwd: RR, maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return null; } };
const vjet = t => { const m = {}; for (const x of String(t).matchAll(/['"](?:\.\/)?([\w./-]+)\?v=(\d+)['"]/g)) m[x[1]] = +x[2]; return m; };
const sw = fs.readFileSync(RR + 'sw.js', 'utf8'), tani = vjet(sw), para = vjet(git('sw.js') || ''), keq = [], ndryshe = [];
ok(Object.keys(tani).length > 20, 'lista e sw.js u lexua', Object.keys(tani).length);
if (!Object.keys(para).length) ok(false, 'versioni i publikuar (' + BAZA + ') s\'u lexua: git fetch origin main');
for (const f of Object.keys(tani)) { const v = git(f); if (v && !v.equals(fs.readFileSync(RR + f)) && !(tani[f] > (para[f] || 0))) keq.push(f + '?v=' + tani[f]); }
ok(!keq.length, 'çdo skedar i ndryshuar e ka "?v=" të rritur', keq.length ? keq : undefined);
for (const h of ['index.html', 'pc.html']) { const m = vjet(fs.readFileSync(RR + h, 'utf8')); for (const f of Object.keys(m)) if (tani[f] && tani[f] !== m[f]) ndryshe.push(h + ': ' + f); }
ok(!ndryshe.length, 'numrat njësoj te HTML dhe sw.js', ndryshe.length ? ndryshe : undefined);
const nr = t => +(/stoku-v(\d+)/.exec(t) || [])[1]; const ndr = Object.keys(tani).some(f => tani[f] !== para[f]);
ok(!ndr || nr(sw) > nr(git('sw.js')), 'CACHE u rrit', nr(sw));
console.log(g ? '\n' + g + ' GABIME' : '\nKREJT OK'); process.exit(g ? 1 : 0);
