// Pjesët e përbashkëta të 20 pamjeve: të dhënat, ikonat, logoja, format
const lg = require('./logo.json');
const P = [
  { e: 'Kos Vita 500g', f: 'Vita', s: 1, d: -9, dt: '23.12.2026', dd: '23', mm: 'dhj', jv: 'mër', k: 'kos', bk: '3890010100014' },
  { e: 'Qumësht Vita 1L', f: 'Vita', s: 8, d: -5, dt: '27.12.2026', dd: '27', mm: 'dhj', jv: 'die', k: 'qumesht', bk: '3890010100120' },
  { e: 'Djathë i bardhë Sharri 400g', es: 'Djathë Sharri 400g', f: 'Sharri', s: 15, d: -1, dt: '31.12.2026', dd: '31', mm: 'dhj', jv: 'enj', k: 'djathe', bk: '3890010100236' },
  { e: 'Bukë e zezë me fara 500g', es: 'Bukë e zezë 500g', f: 'Elkos', s: 22, d: 3, dt: '04.01.2027', dd: '4', mm: 'jan', jv: 'hën', k: 'buke', bk: '3890010100342' },
  { e: 'Coca Cola 0.5L', f: 'Elkos', s: 6, d: 7, dt: '08.01.2027', dd: '8', mm: 'jan', jv: 'pre', k: 'pije', bk: '3890010100458' },
  { e: 'Ujë Rugove 1.5L', f: 'Rugove', s: 13, d: 11, dt: '12.01.2027', dd: '12', mm: 'jan', jv: 'mar', k: 'uje', bk: '3890010100564' },
  { e: 'Lëng portokalli Frutex 1L', es: 'Lëng Frutex 1L', f: 'Frutex', s: 20, d: 15, dt: '16.01.2027', dd: '16', mm: 'jan', jv: 'sht', k: 'leng', bk: '3890010100670' },
  { e: 'Miell Tip 500 1kg', f: 'Elkos', s: 4, d: 19, dt: '20.01.2027', dd: '20', mm: 'jan', jv: 'mër', k: 'miell', bk: '3890010100786' },
  { e: 'Sallam Pik 400g', f: 'Pik', s: 11, d: 23, dt: '24.01.2027', dd: '24', mm: 'jan', jv: 'die', k: 'sallam', bk: '3890010100892' },
  { e: 'Jogurt me dredhëza 150g', es: 'Jogurt dredhëz 150g', f: 'Bylmeti', s: 18, d: 27, dt: '28.01.2027', dd: '28', mm: 'jan', jv: 'enj', k: 'jogurt', bk: '3890010100908' },
  { e: 'Birra Peja 0.5L', f: 'Peja', s: 2, d: 31, dt: '01.02.2027', dd: '1', mm: 'shk', jv: 'hën', k: 'birre', bk: '3890010101011' },
  { e: 'Çokollatë Milka 100g', f: 'Milka', s: 9, d: 35, dt: '05.02.2027', dd: '5', mm: 'shk', jv: 'pre', k: 'cokollate', bk: '3890010101127' }
];
['Kos Vita', 'Qumësht Vita', 'Djathë Sharri', 'Bukë e zezë', 'Coca Cola', 'Ujë Rugove', 'Lëng Frutex', 'Miell Tip 500', 'Sallam Pik', 'Jogurt dredhëz', 'Birra Peja', 'Çokollatë Milka'].forEach((t, i) => { P[i].sh = t; });
P.forEach(p => { p.es = p.es || p.e; p.g = p.d < 0 ? 'sk' : p.d <= 30 ? 'af' : 'ok'; });
const MUAJT = [['Jan', 7], ['Shk', 7], ['Mar', 8], ['Pri', 8], ['Maj', 1], ['Qer', 0]];
const FURN = [['Vita', 3], ['Elkos', 3], ['Frutex', 2], ['Sharri', 2]];
const FOLD = [['Pije', 30], ['Bulmet', 30], ['Ushqimore', 30], ['Higjienë', 0]];
const KOL = [['agim', 'tani'], ['besa', '12 min'], ['blerta', '1 orë'], ['drini', 'dje']];
const AKT = ['besa e hoqi nga rafti Kos Vita 500g', 'drini shtoi 6 afate', 'blerta e ndryshoi Ujë Rugove 1.5L'];
// "para 9 ditësh" | "dje" | "sot" | "3 ditë"
const dite = d => d < -1 ? 'para ' + -d + ' ditësh' : d === -1 ? 'dje' : d === 0 ? 'sot' : d === 1 ? 'nesër' : d + ' ditë';
const skadon = d => d < -1 ? 'Skadoi para ' + -d + ' ditësh' : d === -1 ? 'Skadoi dje' : 'Skadon për ' + d + ' ditë';

const IK = {
  malli: '<path d="M21 8 12 3 3 8v8l9 5 9-5Z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  afatet: '<rect x="3" y="4" width="18" height="17" rx="2.5"/><path d="M16 2v4M8 2v4M3 9.5h18"/><path d="M12 13v3l2 1.2"/>',
  ballina: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  grupi: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  cilesimet: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  kerko: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
  kamera: '<path d="M3 8.5A1.5 1.5 0 0 1 4.500 7H7l1.500-2.500h7L17 7h2.500A1.500 1.500 0 0 1 21 8.500v9A1.500 1.500 0 0 1 19.500 19h-15A1.500 1.500 0 0 1 3 17.500z"/><circle cx="12" cy="13" r="3.500"/>',
  shto: '<path d="M12 5v14M5 12h14"/>',
  importo: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  eksporto: '<path d="M12 15V3M7 8l5-5 5 5"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  filter: '<path d="M4 7h16M7 12h10M10 17h4"/>',
  pershtat: '<path d="M4 7h9M19 7h1M4 17h3M13 17h7"/><circle cx="16" cy="7" r="2.500"/><circle cx="10" cy="17" r="2.500"/>',
  ok: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
  tutje: '<path d="m9 5 7 7-7 7"/>',
  dil: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'
};
// Ikonë me vija (sw = trashësia). Atributet e tjera (linecap, join) me `t`
const ik = (n, m = 24, sw = 2, t = '') => `<svg width="${m}" height="${m}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${t}>${IK[n]}</svg>`;
// Ikonat e plota (pa vija), për pamjet me forma
const IP = {
  malli: '<path d="M12 2.200 2.700 7.200v9.600L12 21.800l9.300-5V7.200zM5.200 8.300 12 4.600l6.800 3.700L12 12z" fill-rule="evenodd"/>',
  afatet: '<path d="M8 1.800a1.100 1.100 0 0 1 1.100 1.100V4h5.800V2.900a1.100 1.100 0 1 1 2.200 0V4H18a3.500 3.500 0 0 1 3.500 3.500v10.800a3.500 3.500 0 0 1-3.500 3.500H6a3.500 3.500 0 0 1-3.500-3.500V7.500A3.500 3.500 0 0 1 6 4h.900V2.900A1.100 1.100 0 0 1 8 1.800ZM12 11a1 1 0 0 0-1 1v3.300a1 1 0 0 0 .5.870l2.300 1.300a1 1 0 1 0 1-1.740L13 14.700V12a1 1 0 0 0-1-1Z" fill-rule="evenodd"/>',
  ballina: '<path d="M10.700 2.700a2 2 0 0 1 2.600 0l7.500 6.400A2 2 0 0 1 21.500 10.600V19a2.500 2.500 0 0 1-2.500 2.500h-3.500v-5a1.500 1.500 0 0 0-1.500-1.500h-4a1.500 1.500 0 0 0-1.500 1.500v5H5A2.500 2.500 0 0 1 2.500 19v-8.400a2 2 0 0 1 .700-1.500z"/>',
  grupi: '<circle cx="9" cy="7.500" r="4.300"/><path d="M1 19.500C1 16 4 13.800 9 13.800s8 2.200 8 5.700a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 1 19.500Z"/><path d="M15.300 3.400a4.300 4.300 0 0 1 0 8.200 6.300 6.300 0 0 0 0-8.200ZM18 14.200c3.200.600 5 2.500 5 5.300a1.500 1.500 0 0 1-1.500 1.500h-2.700c.200-.500.300-1 .300-1.500 0-2.100-.700-3.900-2-5.300Z"/>',
  cilesimet: '<path d="M10.300 2h3.400l.6 2.600 1.800.8 2.300-1.400 2.400 2.400-1.400 2.300.8 1.800 2.600.6v3.400l-2.600.6-.8 1.800 1.400 2.300-2.400 2.400-2.300-1.400-1.800.8-.6 2.600h-3.400l-.6-2.600-1.800-.8-2.300 1.400-2.400-2.400 1.400-2.300-.8-1.800-2.600-.6v-3.400l2.600-.6.800-1.800-1.400-2.300 2.400-2.400 2.300 1.400 1.800-.8zM12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7Z" fill-rule="evenodd"/>'
};
const ip = (n, m = 24, t = '') => `<svg width="${m}" height="${m}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" ${t}>${IP[n]}</svg>`;

// Logoja e vërtetë (vetëm ngjyrat ndryshojnë: --logo për shkronjat, --pika për pikën)
const logo = (h, k = '') => `<svg class="logo ${k}" height="${h}" viewBox="0 0 100.520 26.970" role="img" aria-label="stoku">${lg.p.map(([c, d]) => `<path fill="var(${/lg-t/.test(c) ? '--logo, currentColor' : '--pika, #16a34a'})" d="${d}"/>`).join('')}</svg>`;

// Shiriti i sistemit (ora, sinjali, bateria) me ngjyrën e tekstit
const sb = (k = '') => `<div class="sb ${k}"><span>12:42</span><svg width="62" height="13" viewBox="0 0 62 13" fill="currentColor" aria-hidden="true"><rect x="0" y="8" width="3" height="5" rx="1"/><rect x="4.500" y="5.500" width="3" height="7.500" rx="1"/><rect x="9" y="3" width="3" height="10" rx="1"/><rect x="13.500" y="0" width="3" height="13" rx="1"/><path d="M28 2.200c2.500 0 4.800 1 6.500 2.600l1.100-1.200A11 11 0 0 0 28 .600 11 11 0 0 0 20.400 3.600l1.100 1.200A9.400 9.400 0 0 1 28 2.200Zm0 3.700c1.500 0 2.900.600 3.900 1.500l1.200-1.200A7.400 7.400 0 0 0 28 4.200a7.400 7.400 0 0 0-5.100 2l1.200 1.200c1-.900 2.400-1.500 3.900-1.500Zm0 3.600-2.300 2.100 2.300 1.400 2.300-1.400z"/><rect x="39.600" y=".6" width="18.800" height="11.800" rx="3.200" fill="none" stroke="currentColor" stroke-width="1.200" opacity=".45"/><rect x="41.500" y="2.500" width="13" height="8" rx="1.800"/><rect x="59.600" y="4.200" width="1.900" height="4.600" rx=".9" opacity=".45"/></svg></div>`;
const SB = '.sb{position:relative;z-index:3;height:44px;padding:14px 26px 0;display:flex;justify-content:space-between;align-items:center;font-size:14px;font-weight:600;letter-spacing:0}';

// Forma me valë: n gjethe, a = thellësia (0..1); rrotullimi në gradë
const vale = (n, a, rrot = 0, m = 100) => { const p = []; for (let i = 0; i < 240; i++) { const t = i / 240 * 2 * Math.PI, r = (1 + a * Math.cos(n * t)) / (1 + a) * m / 2, u = t + rrot * Math.PI / 180; p.push((m / 2 + r * Math.sin(u)).toFixed(2) + ' ' + (m / 2 - r * Math.cos(u)).toFixed(2)); } return 'M' + p.join('L') + 'Z'; };

// Barkodi (vija nga shifrat; vetëm pamje)
const barkod = (t, w, h, ngj = 'currentColor') => { let x = 0, o = '';  const b = [1, 1, 1]; String(t).split('').forEach((c, i) => { ['3211', '2221', '2122', '1411', '1132', '1231', '1114', '1312', '1213', '3112'][+c].split('').forEach(d => b.push(+d)); if (i === 6) b.push(1, 1, 1, 1, 1); }); b.push(1, 1, 1); const gj = b.reduce((a, c) => a + c, 0), u = w / gj; b.forEach((d, i) => { if (i % 2 === 0) o += `<rect x="${(x * u).toFixed(2)}" y="0" width="${(d * u).toFixed(2)}" height="${h}"/>`; x += d; }); return `<svg class="bk" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="${ngj}" aria-hidden="true">${o}</svg>`; };

// Shifrat me 7 segmente
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', ' ': '' };
const seg7 = (t, h, ndez = 'currentColor', fik = 'transparent') => { const w = h * .56, s = h * .115, g = h * .018; let o = '', x = 0; const f = (a, b, c, d) => a === b ? '' : ''; 
  const hz = (x0, y, l) => `${x0 + g},${y} ${x0 + g + s / 2},${y - s / 2} ${x0 + l - g - s / 2},${y - s / 2} ${x0 + l - g},${y} ${x0 + l - g - s / 2},${y + s / 2} ${x0 + g + s / 2},${y + s / 2}`;
  const vt = (x0, y, l) => `${x0},${y + g} ${x0 + s / 2},${y + g + s / 2} ${x0 + s / 2},${y + l - g - s / 2} ${x0},${y + l - g} ${x0 - s / 2},${y + l - g - s / 2} ${x0 - s / 2},${y + g + s / 2}`;
  String(t).split('').forEach(c => { const l = x + s / 2, r = x + w - s / 2, a = s / 2, m = h / 2, b = h - s / 2, H = { a: hz(l, a, w - s), g: hz(l, m, w - s), d: hz(l, b, w - s), f: vt(l, a, m - a), e: vt(l, m, b - m), b: vt(r, a, m - a), c: vt(r, m, b - m) }; for (const k in H) { const on = (SEG[c] || '').includes(k); if (on || fik !== 'transparent') o += `<polygon points="${H[k]}" fill="${on ? ndez : fik}"/>`; } x += w + h * .16; });
  const W = x - h * .16; return `<svg class="s7" width="${W.toFixed(1)}" height="${h}" viewBox="0 0 ${W.toFixed(1)} ${h}" style="overflow:visible" aria-hidden="true"><g transform="skewX(-5)" transform-origin="0 ${h}">${o}</g></svg>`; };

// Pika me piksela: rreshtat si tekst, secila shkronjë një ngjyrë
const piksel = (rr, ngj, m) => { const w = Math.max(...rr.map(r => r.length)); let o = ''; rr.forEach((r, y) => { let x = 0; while (x < r.length) { const c = r[x]; let n = 1; while (r[x + n] === c) n++; if (ngj[c]) o += `<rect x="${x}" y="${y}" width="${n + .02}" height="1.020" fill="${ngj[c]}"/>`; x += n; } }); return `<svg width="${m}" height="${(m * rr.length / w).toFixed(1)}" viewBox="0 0 ${w} ${rr.length}" shape-rendering="crispEdges" aria-hidden="true">${o}</svg>`; };

// Navigimi: të njëjtat 5 faqe, e njëjta radhë si sot
const NAV = [['malli', 'Malli'], ['afatet', 'Afatet'], ['ballina', 'Ballina'], ['grupi', 'Grupi'], ['cilesimet', 'Cilësimet']];
const nav = (aktiv, f) => NAV.map(([k, t]) => `<button type="button" data-f="${k}" class="${k === aktiv ? 'on' : ''}"${k === aktiv ? ' aria-current="page"' : ''}>${f(k, t, k === aktiv)}</button>`).join('');

module.exports = { P, MUAJT, FURN, FOLD, KOL, AKT, dite, skadon, IK, ik, IP, ip, logo, sb, SB, vale, barkod, seg7, piksel, NAV, nav };
