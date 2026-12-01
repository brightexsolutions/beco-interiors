#!/usr/bin/env bash
# Render a client document from Markdown to PDF: Pandoc, then WeasyPrint.
# Usage: docs/client/render.sh <name>   (reads <name>.md, writes <name>.pdf)
set -euo pipefail
cd "$(dirname "$0")"
name="${1:?usage: render.sh <name>}"
pandoc "$name.md" --from markdown+raw_html --to html5 --standalone \
  --template theme/template.html --css theme/client-doc.css \
  --output "$name.html"
weasyprint --base-url . "$name.html" "$name.pdf"
rm "$name.html"
echo "wrote docs/client/$name.pdf"
