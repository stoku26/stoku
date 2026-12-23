// v200 → v372: te Cilësimet → Malli (PC) s'ka më karta që palosen as X të rrumbullakët: v375: krejt kartat shihen krah për krah (teste/v372.js).
const fs = require('fs'), lx = f => fs.readFileSync(__dirname + '/../' + f, 'utf8');
let g = 0; const ok = (k, m) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m); };
ok(!/ops-palos|palosKarten/.test(lx('pc.html') + lx('app-pc.js') + lx('css/stoku-pc.css')), 'pa mbetje të palosjes');
['opsKujPritjeSeksion', 'opsFurnPritjeSeksion', 'opsKujSeksion', 'opsFurnSeksion', 'opsRendi'].forEach(p => ok(lx('pc.html').includes('id="' + p + '"'), 'Malli: karta "' + p + '" te faqja'));
process.exit(g ? 1 : 0);
