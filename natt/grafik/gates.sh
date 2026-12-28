#!/bin/bash
# Alla grindar for ett grafiksteg. Skriver sammanfattning till natt/grafik/gates-<steg>.txt
cd "$(dirname "$0")/../.."
S=${1:-x}; OUT=natt/grafik/gates-$S.txt; : > $OUT
run() { n="$1"; shift; r=$("$@" 2>&1 | tail -2 | tr '\n' ' '); echo "$n :: $r" | tee -a $OUT; }
run audit node quizcli.js audit
run smoke node quizcli.js smoke --all
run prov node quizcli.js prov
run pro-prov node natt/pro-prov.js
run miljonar-prov node natt/miljonar-prov.js
run varld-prov node natt/varld-prov.js
run repris-prov node natt/repris-prov.js
echo KLAR >> $OUT
