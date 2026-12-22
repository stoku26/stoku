// v200 → v372: te Cilësimet → Malli (PC) s'ka më karta që palosen as X të rrumbullakët: çdo listë hapet nga kolona e mesit (teste/v372.js).
const fs = require('fs'), lx = f => fs.readFileSync(__dirname + '/../' + f, 'utf8');
let g = 0; const ok = (k, m) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m); };
ok(!/ops-palos|palosKarten/.test(lx('pc.html') + lx('app-pc.js') + lx('css/stoku-pc.css')), 'pa mbetje të palosjes');
['produktet-reja', 'furnizuesit-rinj', 'produktet', 'furnizuesit', 'renditja'].forEach(p => ok(lx('pc.html').includes('data-p="' + p + '"') && lx('app-pc.js').includes("p: '" + p + "'"), 'Malli: pjesa "' + p + '" te faqja dhe te lista'));
process.exit(g ? 1 : 0);
