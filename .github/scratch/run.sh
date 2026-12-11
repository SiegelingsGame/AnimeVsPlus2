#!/usr/bin/env bash
# usage: run.sh <repo dir> <label> <tests...>
dir=$1; label=$2; shift 2
cd "$dir"
python3 -m http.server 8765 >/dev/null 2>&1 & srv=$!
sleep 2
pass=(); fail=()
for t in "$@"; do
  out=$(timeout 300 node tools/$t 2>&1); code=$?
  echo "=== $t ($code)"; printf '%s\n' "$out" | tail -40
  if [ $code -eq 0 ]; then pass+=("$t"); else fail+=("$t"); msg=$(printf '%s' "$out" | tail -25 | sed 's/%/%25/g' | awk '{printf "%s%%0A", $0}'); echo "::error title=$label FAIL $t::$msg"; fi
done
kill $srv
echo "::notice title=$label summary::PASS (${#pass[@]}): ${pass[*]}%0AFAIL (${#fail[@]}): ${fail[*]}"
