// v373 (pronari: "kshyr kunke harru fjale ose fjali pa i perkthy"): fjalitë e PËRBËRA (emra, numra dhe data brenda) në anglisht. Kontrolli
// `perkthimi-nxirr.py` i sheh vetëm copat; këtu provohet fjalia e plotë me motorin e vërtetë (perkthimi.js) dhe s'guxon të mbetet asnjë
// fjalë shqip. Fjalia e re me vlera brenda: shtoje te `anglishtja-fjali.json`. Pa shfletues, nën 1 sekondë.
const fs = require('fs'), vm = require('vm'), path = require('path');
const RR = process.env.STOKU_DIR || path.join(__dirname, '..');
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const w = { localStorage: { getItem: k => k === 'stoku:gjuha' ? 'en' : null, setItem() {} }, navigator: { language: 'en' }, addEventListener() {}, setTimeout, console,
  document: { documentElement: { setAttribute() {} }, write() {}, addEventListener() {}, readyState: 'loading' }, MutationObserver: function () { this.observe = () => {}; } };
w.window = w; w.self = w; vm.createContext(w);
['perkthimi-en.js', 'perkthimi.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(RR, f), 'utf8'), w));
const T = w.StokuGjuha;
const SHQIP = /[ëçËÇ]|(^|[^A-Za-z])(dhe|nga|per|nuk|ose|jane|Shto|Ruaj|Fshi|Hiq|Mbyll|Anulo|Krejt|Zgjidh|Afatet|Malli|Grupi|Sot|afat|afate|afati|afatin|rresht|rreshta|produkt|produkte|tani|para|pas|deri|lejet|gjithsej|tjera|skadon|skadoi|skaduar|hoqi|hoqe|shtoi|kolegu|kolege|kolegut|market|markete|ora|dje|sipas|kur|mos|ka|ke|del|jan|u|te|e|i|copa|kerkesa|raft|rafti|fton|grupin|kodin|telefoni|pritje)(?![A-Za-z'’.])/;
const EMRAT = /agim|Agim|besa|Kos|Vita Sh\.p\.k|Vita|Pije|duli96|Viva Fly/g;
const fjali = JSON.parse(fs.readFileSync(path.join(__dirname, 'anglishtja-fjali.json'), 'utf8'));
const keq = fjali.map(f => [f, T.t(f)]).filter(x => SHQIP.test(x[1].replace(EMRAT, '')));
ok(fjali.length > 200 && !keq.length, 'fjalitë e përbëra në anglisht: ' + fjali.length + ', me shqip brenda: ' + keq.length, keq.length ? keq.slice(0, 12) : undefined);
// Emrat e shkruar nga përdoruesi mbeten siç janë (lidhEmrat): "Mars 51g" s'është muaji mars; datat me muaj përkthehen
T.lidhEmrat(() => [[{ emri: 'Letra 10 copë', furnizuesi: 'Fundi i vitit' }, { emri: 'Sot 1L' }]]);
const p = [['Mars 51g', 'Mars 51g'], ['Mars 2026', 'March 2026'], ['Letra 10 copë', 'Letra 10 copë'], ['10 copë', '10 pcs'], ['Sot 1L', 'Sot 1L'], ['Sot', 'Today']];
const jo = p.filter(x => T.t(x[0]) !== x[1]).map(x => [x[0], T.t(x[0]), x[1]]);
ok(!jo.length, 'emrat e produkteve s\'përkthehen, muajt dhe sasitë po', jo.length ? jo : undefined);
// Kontrolli i copave i sheh edhe fjalitë që nisin me ". " (". Ftesa del këtu." mbeti shqip se hidhej bashkë me selektorët e CSS-it)
const nx = fs.readFileSync(path.join(__dirname, 'perkthimi-nxirr.py'), 'utf8');
ok(nx.includes('\\.(?=[\\w\\-:\\[#*/.])'), 'perkthimi-nxirr.py: ". Fjalia…" numërohet');
console.log(g ? '\n' + g + ' GABIME' : '\nKREJT OK'); process.exit(g ? 1 : 0);
