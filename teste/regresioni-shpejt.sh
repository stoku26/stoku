#!/bin/bash
# Regresioni i plotë, shpejt: krejt testet e regresioni.sh në 8 pjesë njëkohësisht (rreth 15 minuta në vend të 30). Nga rrënja e repo-s:
#   bash teste/regresioni-shpejt.sh > teste/regresioni-vNNN.txt
#   PJESE=4 VETEM="v387.js wp/prova.mjs" bash teste/regresioni-shpejt.sh      (më pak pjesë; vetëm disa teste)
# - Provohet commit-i i fundit (HEAD), në kopje te $REG_DIR: skedarët e repo-s mund të ndryshohen ndërsa punon. Commit-o para se ta nisësh.
# - Secila pjesë ka rrjetin e vet (unshare -n), prandaj portat 8765/8766 s'përplasen, por testet s'kanë internet. Testi që s'kalon aty provohet
#   edhe një herë VETËM, te repo-ja, me internet: rreshti i tij merr "(vetëm)". v386, v252, v351 dhe skedaret-e2e-v229 duan internet; v263 (kamera,
#   1,5 sekonda) dështon ndonjëherë nga ngarkesa.
# - Rezultatet ndërsa punon: $REG_DIR/rez/*/. Radha e rreshtave është si te regresioni.sh, prandaj "diff" me versionin e kaluar punon njësoj.
cd "$(dirname "$0")/.." || exit 1
RR="$PWD"; N=${PJESE:-8}; D=${REG_DIR:-/tmp/stoku-regresioni}; PUNA="$D/rez/$(date +%s)-$$"
unshare -n true 2>/dev/null || { echo "Pa \"unshare -n\": nisu me teste/regresioni.sh" >&2; exit 2; }
lista() { grep -m1 "^for t in $1" teste/regresioni.sh | sed 's/^for t in //; s/; do.*//'; }
T=${VETEM:-"$(lista v) $(lista wp/)"}; export D PUNA T
mkdir -p "$PUNA/zene"

provo() { # testi → "testi exit=… ok=… gabim=…" (si regresioni.sh)
  local f="r5-$(basename "$1").txt" e g='^ *(GABIM|✗)|pageerror|^FAIL'
  if [ "${1#wp/}" = "$1" ]; then timeout 420 node "$1" > "$f" 2>&1; e=$?
  else g=GABIM; (cd wp && cp "$STOKU_DIR/worker/stoku-push.js" worker.mjs && cp "$STOKU_DIR/worker/stoku-afatet.js" afatet-worker.mjs && timeout 420 node "$(basename "$1")" > "../$f" 2>&1); e=$?; fi
  echo "$1 exit=$e ok=$(grep -cE '^OK|^✓|^  ✓' "$f") gabim=$(grep -cE "$g" "$f")"
}
pjesa() { # brenda unshare -n: lo ndizet, serverët e vet, pastaj merr testin e radhës që s'e ka marrë askush
  python3 -c "
import fcntl, socket, struct
s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); r = struct.pack('16sH14s', b'lo', 0, b'')
f = struct.unpack('16sH14s', fcntl.ioctl(s, 0x8913, r))[1]; fcntl.ioctl(s, 0x8914, struct.pack('16sH14s', b'lo', f | 1, b''))"
  cd "$D/k$1/teste" || exit 1; export STOKU_DIR="$D/k$1"
  python3 -m http.server 8766 --directory "$PWD/keq" > /dev/null 2>&1 & local a=$!
  python3 server-cloudflare.py 8765 "$STOKU_DIR" > /dev/null 2>&1 & local b=$!
  sleep 1
  for t in $T; do mkdir "$PUNA/zene/$(basename "$t")" 2>/dev/null && provo "$t" >> "$PUNA/p$1.txt"; done
  kill $a $b
}
export -f provo pjesa

for i in $(seq 1 "$N"); do (
  [ -d "$D/k$i" ] || git clone -q --shared "$RR" "$D/k$i"
  cd "$D/k$i" && git fetch -q "$RR" HEAD && git checkout -q --force --detach FETCH_HEAD && git fetch -q "$RR" +refs/remotes/origin/main:refs/remotes/origin/main
  ln -sfn "$RR/teste/npm/node_modules" teste/npm/node_modules; ln -sfn "$RR/teste/wp/node_modules" teste/wp/node_modules
) & done; wait
for i in $(seq 1 "$N"); do unshare -n bash -c "pjesa $i" & done; wait

cd teste || exit 1; export STOKU_DIR="$RR"
for t in $T; do
  r=$(grep -hF -- "$t exit=" "$PUNA"/p*.txt | grep "^$t " | head -1)
  if ! echo "$r" | grep -qE ' exit=0 ok=[0-9]+ gabim=0$'; then
    curl -s -o /dev/null http://localhost:8766/tel.html || (setsid nohup python3 -m http.server 8766 --directory "$PWD/keq" > /dev/null 2>&1 &)
    curl -s -o /dev/null http://127.0.0.1:8765/ || (setsid nohup python3 "$PWD/server-cloudflare.py" 8765 "$RR" > /dev/null 2>&1 &)
    sleep 0.5; r="$(provo "$t") (vetëm)"
  fi
  echo "$r"
done
echo FUND
