#!/usr/bin/env bash
# Rebuilds ../Rajani-Group-Sales-Admin-Portal-Technical-Reference.docx from fragments/*.md.
# Two passes: the first render finds each heading's page, the second writes those numbers into the contents page.
# Needs: node, python3, LibreOffice (soffice), poppler-utils (pdfinfo, pdftotext).
set -euo pipefail
cd "$(dirname "$0")"
OUT="${OUT:-../Rajani-Group-Sales-Admin-Portal-Technical-Reference.docx}"
[ -d node_modules/docx ] || npm install --no-audit --no-fund --silent

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
export TOC_OUT="$tmp/toc.json"

render() { soffice --headless --convert-to pdf --outdir "$tmp" "$1" >/dev/null 2>&1; }

node build.js "$tmp/pass1.docx"
render "$tmp/pass1.docx"
python3 find_pages.py "$tmp/pass1.pdf" "$TOC_OUT" "$tmp/pages.json"

for i in 1 2 3; do
  node build.js "$tmp/final.docx" "$tmp/pages.json"
  render "$tmp/final.docx"
  python3 find_pages.py "$tmp/final.pdf" "$TOC_OUT" "$tmp/check.json"
  if cmp -s "$tmp/pages.json" "$tmp/check.json"; then break; fi
  cp "$tmp/check.json" "$tmp/pages.json"
done

python3 strip_props.py "$tmp/final.docx" "$OUT"
echo "Built $OUT ($(pdfinfo "$tmp/final.pdf" | awk '/^Pages/ {print $2}') pages)"
