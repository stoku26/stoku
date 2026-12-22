// v365 (pronari, 28.11.2026): "te malli o qajo e rrethekumja spo besoj qe duhet me kon qit tjeter qka heke ato te afateve":
// te Malli (telefoni web, PC, Android) "Të skaduara" → "Copë gjithsej" (sasia në stok). Edhe: _config.yml (teste/pages-config.js).
const fs = require('fs'), path = require('path'), RR = path.resolve(__dirname, '..');
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const lx = f => fs.readFileSync(RR + '/' + f, 'utf8');
const tel = lx('app-tel.js'), pc = lx('app-pc.js'), kt = lx('vendas/app/src/main/java/site/stoku/vendas/ui/MalliEkrani.kt');
ok(/\[copa, 'Copë gjithsej', ''\]/.test(tel) && !/numrat\.push\(\[skaduara, 'Të skaduara'/.test(tel), '1. telefoni web: "Copë gjithsej", pa "Të skaduara" te Malli');
const pcM = pc.slice(pc.indexOf("var r = $('kpiRrjeti')"), pc.indexOf('// Sipas folderave'));
ok(/kpi\('Copë gjithsej'/.test(pcM) && !/kpi\('Të skaduara në raft'/.test(pcM), '1. PC (Malli): "Copë gjithsej", pa "Të skaduara në raft"');
ok(/"Copë gjithsej"/.test(kt) && !/"Të skaduara"/.test(kt.replace(/\/\/.*$/gm, '')), '1. Android: "Copë gjithsej", pa "Të skaduara"');
ok(/"Copë gjithsej": "Total pieces"/.test(lx('perkthimi/en.json')), '1. anglisht: "Total pieces"');
const v = +/stoku-v(\d+)/.exec(lx('sw.js'))[1];
ok(v >= 365 && +/v: (\d+)/.exec(lx('versioni.js'))[1] === v && /app-tel.js\?v=3(6[5-9]|[7-9]\d)/.test(lx('index.html')) && /app-pc\.js\?v=3(6[5-9]|[7-9]\d)/.test(lx("pc.html")), '2. versioni 365', v);
ok(/\{ v: 365, versioni: '1\.76\.10'/.test(lx('teRejat.js')) && /Hyrja\(127, /.test(lx('vendas/app/src/main/java/site/stoku/vendas/TeRejat.kt')), '2. "Çfarë ka të re"');
console.log(g ? 'GABIME: ' + g : 'KREJT OK');
process.exit(g ? 1 : 0);
