#!/bin/bash
# 使い方: tests/render.sh <sample.json> <出力名>  … 本番の画面で印刷したPDFとPNGを作る
set -e
ROOT=$(cd "$(dirname "$0")/.." && pwd); OUT=${2:-sample}
W=$(mktemp -d); cp "$ROOT"/web/* "$W"/
python3 -I -c "
import json,sys
d=json.load(open(sys.argv[1]))
open(sys.argv[2]+'/seed.js','w').write('localStorage.setItem(\"kt_draft_v1\",'+json.dumps(json.dumps(d,ensure_ascii=False),ensure_ascii=False)+');')
p=sys.argv[2]+'/index.html'; s=open(p).read().replace('<script src=\"config.js\"></script>','<script src=\"seed.js\"></script><script src=\"config.js\"></script>'); open(p,'w').write(s)
" "$1" "$W"
PORT=8799; python3 -m http.server $PORT --bind 127.0.0.1 --directory "$W" >/dev/null 2>&1 & SP=$!; sleep 1
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --no-pdf-header-footer --user-data-dir="$W/prof" --print-to-pdf="$ROOT/tests/$OUT.pdf" --virtual-time-budget=3000 http://127.0.0.1:$PORT/ 2>/dev/null
kill $SP; rm -rf "$W"
pdfinfo "$ROOT/tests/$OUT.pdf" | grep Pages
pdftoppm -r 110 -png -singlefile "$ROOT/tests/$OUT.pdf" "$ROOT/tests/$OUT"
