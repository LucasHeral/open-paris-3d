#!/bin/bash
# Quick check: every script parses.
cd "$(dirname "$0")/.." || exit 1; bad=0
for f in js/*.js; do node --check "$f" || bad=1; done
python3 -c "import ast,glob;[ast.parse(open(f).read(),f) for f in glob.glob('tools/*.py')]" || bad=1
[ $bad = 0 ] && echo OK; exit $bad
