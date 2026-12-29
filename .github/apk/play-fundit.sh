#!/usr/bin/env bash
# Commit-i i versionit të fundit që Google Play e pranoi (puna "release" me sukses në main): shënimet e reja krahasohen me të (shenimet-play.py).
# Përdorimi: bash .github/apk/play-fundit.sh vendas-apk.yml  (GH_TOKEN me "actions: read"; shkruan PLAY_FUNDIT te GITHUB_ENV)
set -euo pipefail
R="repos/${GITHUB_REPOSITORY:-stoku26/stoku}"
while read -r id sha; do
  p=$(gh api "$R/actions/runs/$id/jobs" --jq '[.jobs[]|select(.name=="release")|.conclusion]|first')
  if [ "$p" = success ]; then
    git cat-file -e "$sha" 2>/dev/null || git fetch -q --depth=1 origin "$sha"
    echo "Versioni i fundit te Play: $sha"
    [ -z "${GITHUB_ENV:-}" ] || echo "PLAY_FUNDIT=$sha" >> "$GITHUB_ENV"
    exit 0
  fi
done < <(gh api "$R/actions/workflows/$1/runs?branch=main&status=completed&per_page=50" --jq '.workflow_runs[]|"\(.id) \(.head_sha)"')
echo "S'u gjet asnjë version i pranuar nga Play" >&2; exit 1
