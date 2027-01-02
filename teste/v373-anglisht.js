// v373 (pronari: "kshyr kunke harru fjale ose fjali pa i perkthy"): fjalitë e PËRBËRA (emra, numra dhe data brenda) në anglisht. Kontrolli
// `perkthimi-nxirr.py` i sheh vetëm copat; këtu provohet fjalia e plotë me motorin e vërtetë (perkthimi.js) dhe s'guxon të mbetet asnjë
// fjalë shqip. Fjalia e re me vlera brenda: shtoje te `anglishtja-fjali.json`. Pa shfletues, nën 1 sekondë.
const fs = require('fs'), vm = require('vm'), path = require('path');
const RR = process.env.STOKU_DIR || path.join(__dirname, '..');
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const w = { localStorage: { getItem: k => k === 'stoku:gjuha' ? 'en' : null, setItem() {} }, navigator: { language: 'en' }, addEventListener() {}, setTimeout, console,
  document: { documentElement: { setAttribute() {} }, write() {}, addEventListener() {}, readyState: 'loading' }, MutationObserver: function () { this.observe = () => {}; } };
w.window = w; w.self = w; vm.createContext(w);
// Fjalori nga burimi (perkthimi/en.json), jo nga perkthimi-en.js: tekstet vetëm të orës/telefonit hyjnë te ai me versionin e radhës të web-it
vm.runInContext('window.STOKU_FJALORI_EN = ' + fs.readFileSync(path.join(RR, 'perkthimi/en.json'), 'utf8'), w);
vm.runInContext(fs.readFileSync(path.join(RR, 'perkthimi.js'), 'utf8'), w);
const T = w.StokuGjuha;
const SHQIP = /[ëçËÇ]|(^|[^A-Za-z])(dhe|nga|per|nuk|ose|jane|Shto|Ruaj|Fshi|Hiq|Mbyll|Anulo|Krejt|Zgjidh|Afatet|Malli|Grupi|Sot|afat|afate|afati|afatin|rresht|rreshta|produkt|produkte|tani|para|pas|deri|lejet|gjithsej|tjera|skadon|skadoi|skaduar|hoqi|hoqe|shtoi|kolegu|kolege|kolegut|markete|ora|dje|sipas|kur|mos|ka|ke|del|jan|u|te|e|i|copa|kerkesa|raft|rafti|fton|grupin|kodin|telefoni|pritje)(?![A-Za-z'’.])/;
const EMRAT = /agim|Agim|besa|Kos|Vita Sh\.p\.k|Vita|Pije|duli96|Viva Fly/g;
const fjali = JSON.parse(fs.readFileSync(path.join(__dirname, 'anglishtja-fjali.json'), 'utf8'));
// Fjalë që ishte te teksti shqip, doli e njëjtë dhe s'gjendet në asnjë përkthim anglisht = mbeti pa u përkthyer ("Rreshti 5", "Kolona 3")
const ANGLISHT = new Set(['xlsx', 'pdf', 'csv', 'sm', 'gb', 'ram', 'mp', 'e4b', 'auth', 'xyz', 'stoku', 'gemma']);
Object.values(w.STOKU_FJALORI_EN.fjalet).forEach(v => (v.match(/[A-Za-z]{2,}/g) || []).forEach(x => ANGLISHT.add(x.toLowerCase())));
const mbeti = (sq, en) => { en = en.replace(/\S+\.(pdf|xlsx|csv)/g, ''); const f = new Set(sq.match(/[A-Za-zËÇëç]{2,}/g) || []); return (en.replace(EMRAT, '').match(/[A-Za-zËÇëç]{2,}/g) || []).filter(x => f.has(x) && !ANGLISHT.has(x.toLowerCase())); };
const keq = fjali.map(f => [f, T.t(f)]).filter(x => SHQIP.test(x[1].replace(EMRAT, '')) || /(^|· )[EU] [a-z]/.test(x[1]) || mbeti(x[0], x[1]).length);
ok(fjali.length > 200 && !keq.length, 'fjalitë e përbëra në anglisht: ' + fjali.length + ', me shqip brenda: ' + keq.length, keq.length ? keq.slice(0, 12) : undefined);
// Tekstet që dalin VETË (nyje teksti te HTML-ja, createTextNode('Muajt: '), textContent = '…'): motori i krahason pa hapësirat anash, prandaj
// çelësi "Muajt: " te fjalori s'mjafton (kontrolli i copave s'e shihte: "Muajt: ", "Foldera të rinj: " dhe "shtyp" mbeteshin shqip)
const NJESOJ = new Set(['Excel', 'Stoku', 'Galaxy Watch, Apple Watch', 'Aa', 'SQ', 'EN', 'English', 'Galaxy Watch', 'Apple Watch', 'Galaxy Wearable', 'stoku.site',
  'Safari', 'Watch', '(Add to Home Screen) →', 'Ctrl K', 'PDF', 'Ctrl F', 'Excel (.xlsx)']);
const pare = new Set(), pa = [], shiko = (f, t) => { if (!/[A-Za-zëç]{2}/.test(t) || pare.has(t)) return; pare.add(t); if (T.t(t) === t && !NJESOJ.has(t.trim())) pa.push([f, t]); };
['app-tel.js', 'app-pc.js', 'porta.js', 'emaili.js', 'ekipa.js', 'marketet.js', 'afatet.js'].forEach(f => {
  const js = fs.readFileSync(path.join(RR, f), 'utf8'), re = /(createTextNode\(|(?:el|blEl|ekEl|adEl)\('[a-z0-9]+', (?:null|'[^']*'), |textContent = )('(?:[^'\\\n]|\\.)*')(\)|;| \?| :)/g; let m;
  while ((m = re.exec(js))) shiko(f, vm.runInNewContext(m[2]));
});
const HTML = { nbsp: '\u00a0', amp: '&', quot: '"', lt: '<', gt: '>' };
['index.html', 'pc.html'].forEach(f => {
  const h = fs.readFileSync(path.join(RR, f), 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)[\s\S]*?<\/\1>/g, ''), re = />([^<>]+)</g; let m;
  while ((m = re.exec(h))) shiko(f, m[1].replace(/&(\w+);/g, (x, k) => HTML[k] || x).replace(/\s+/g, ' ').trim());
});
ok(pare.size > 450 && !pa.length, 'tekstet që dalin vetë: ' + pare.size + ', pa përkthim: ' + pa.length, pa.length ? pa.slice(0, 12) : undefined);
// v374: numri që mbaron me 1 është shumës: "11 ditë" dilte "11 day" dhe "91 produkte" → "91 producte" ("1 ditë" / "1 produkt" kapte fundin)
const NJ = ['ditë', 'ditësh', 'orësh', 'min', 'minuta', 'produkte', 'afate', 'copë', 'foldera', 'rreshta', 'kolegë', 'markete', 'furnizues', 'llogari', 'fletë', 'të skaduara', 'njoftime', 'kërkesa', 'ftesa', 'skadojnë sot'];
const sh = []; NJ.forEach(u => ['# ' + u, 'Kos · # ' + u, '# ' + u + ' · Kos', 'Kos (# ' + u + ')', 'para # ' + u].forEach(f => { const r = n => T.t(f.replace('#', n)).replace(String(n), '#'); [11, 21, 71, 101].forEach(n => { if (r(n) !== r(7)) sh.push([f.replace('#', n), T.t(f.replace('#', n))]); }); }));
ok(!sh.length, 'numrat që mbarojnë me 1 në shumës', sh.length ? sh.slice(0, 8) : undefined);
// Emrat e shkruar nga përdoruesi mbeten siç janë (lidhEmrat): "Mars 51g" s'është muaji mars; datat me muaj përkthehen
T.lidhEmrat(() => [[{ emri: 'Letra 10 copë', furnizuesi: 'Fundi i vitit' }, { emri: 'Sot 1L' }]]);
const p = [['Mars 51g', 'Mars 51g'], ['Mars 2026', 'March 2026'], ['Letra 10 copë', 'Letra 10 copë'], ['10 copë', '10 pcs'], ['Sot 1L', 'Sot 1L'], ['Sot', 'Today']];
const jo = p.filter(x => T.t(x[0]) !== x[1]).map(x => [x[0], T.t(x[0]), x[1]]);
ok(!jo.length, 'emrat e produkteve s\'përkthehen, muajt dhe sasitë po', jo.length ? jo : undefined);
// Kontrolli i copave i sheh edhe fjalitë që nisin me ". " (". Ftesa del këtu." mbeti shqip se hidhej bashkë me selektorët e CSS-it)
const nx = fs.readFileSync(path.join(__dirname, 'perkthimi-nxirr.py'), 'utf8');
ok(nx.includes('\\.(?=[\\w\\-:\\[#*/.])'), 'perkthimi-nxirr.py: ". Fjalia…" numërohet');
console.log(g ? '\n' + g + ' GABIME' : '\nKREJT OK'); process.exit(g ? 1 : 0);
