#!/bin/bash
# Shkarkon shkronjat (npm, licenca OFL-1.1) dhe fonttools, pastaj e ndërton 20-pamje.html. Herën e parë në kontejner të ri: bash teste/pamjet/gati.sh
set -e
cd "$(dirname "$0")"; mkdir -p fonte/pk
merr() { local d="fonte/pk/$(echo "${1%@*}" | sed 's#^@#_#; s#/#_#')"; [ -d "$d/package" ] && return 0; mkdir -p "$d"; local t; t=$(npm pack --silent --pack-destination "$d" "$1"); tar xzf "$d/$t" -C "$d"; rm "$d/$t"; }
while read -r p; do merr "$p" & while [ "$(jobs -rp | wc -l)" -ge 6 ]; do wait -n; done; done < shkronjat.txt
wait
[ -x venv/bin/pyftsubset ] || { python3 -m venv venv; venv/bin/pip install -q fonttools brotli; }
node ndertimi.js; node mini.js; node ndertimi.js --final
