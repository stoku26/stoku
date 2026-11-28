// v366 (pronari): llojet e njoftimeve; pajisja me `fikur` s'i merr ato lloje (ditor dhe fjalekalimi gjithmonë)
import { llojiINjoftimit, llojiIFikur } from './worker.mjs';
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const R = [
  [{ lloji: 'kerkese', nl: 'kerkese-heqje', tag: 'ek-kerkese-1' }, 'kerkesa'], [{ lloji: 'kerkese', tag: 'ek-kerkese-1' }, 'kerkesa'],
  [{ lloji: 'njoftim', nl: 'hequr', tag: 'ek-nj-1' }, 'heqje'], [{ nl: 'heqje-refuzuar' }, 'heqje'], [{ nl: 'afat-dergim' }, 'afate'], [{ nl: 'afat-kthyer' }, 'afate'],
  [{ nl: 'admin-afat' }, 'admini'], [{ nl: 'lajmerim' }, 'admini'], [{ nl: 'ftese', tag: 'ek-ft-1' }, 'grupi'], [{ tag: 'ek-kr-1' }, 'grupi'], [{ nl: 'admin-i-ri' }, 'grupi'],
  [{ lloji: 'afatet', nl: 'ditor', tag: 'stoku-ditor' }, 'ditor'], [{ nl: 'fjalekalimi', titulli: 'Stoku · Fjalëkalimi' }, 'fjalekalimi'], [{ lloji: 'njoftim', tag: 'ek-nj-x' }, ''],
];
for (const [ng, e] of R) ok(llojiINjoftimit(ng) === e, 'lloji ' + JSON.stringify(ng), llojiINjoftimit(ng));
const a = { fikur: ['heqje', 'grupi', 'ditor', 'fjalekalimi'] };
ok(llojiIFikur(a, { nl: 'hequr' }) && llojiIFikur(a, { nl: 'ftese' }), 'pajisja me "heqje" e "grupi" fikur s\'i merr');
ok(!llojiIFikur(a, { nl: 'afat-dergim' }) && !llojiIFikur(a, { nl: 'kerkese-heqje' }), 'llojet e tjera dërgohen');
ok(!llojiIFikur(a, { lloji: 'afatet', tag: 'stoku-ditor' }) && !llojiIFikur(a, { nl: 'fjalekalimi' }), 'ditor dhe fjalekalimi s\'fiken kurrë');
ok(!llojiIFikur({}, { nl: 'hequr' }) && !llojiIFikur({ fikur: 'heqje' }, { nl: 'hequr' }), 'pa fikur (pajisje e vjetër): dërgohen të gjitha');
console.log(g ? 'GABIM ' + g : 'Krejt në rregull');
