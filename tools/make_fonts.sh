#!/bin/sh
# Subset the two OFL fonts to the characters the game uses.
# Usage: tools/make_fonts.sh <node_modules dir with @fontsource/huninn and @fontsource/mountains-of-christmas>
set -e
cd "$(dirname "$0")/.."
python3 - "$1" <<'PY'
import sys, glob, re, os
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.merge import Merger
nm = sys.argv[1]
text = ''.join(open(f, encoding='utf8').read() for f in ['index.html', *glob.glob('js/*.js'), *glob.glob('js/games/*.js'), *glob.glob('social/*.html')])
want = {ord(c) for c in text if ord(c) > 0x2000} | set(range(0x20, 0x7f)) | {ord(c) for c in '年月日上下午×'}
def sub(font, cps, out, flavor):
    o = subset.Options(); o.flavor = flavor; o.layout_features = ['*'] if flavor else []; o.hinting = False
    s = subset.Subsetter(o); s.populate(unicodes=cps); s.subset(font); subset.save_font(font, out, o)
left, parts = set(want), []
for f in sorted(glob.glob(f'{nm}/@fontsource/huninn/files/*400-normal.woff2')):
    t = TTFont(f); hit = left & set(t.getBestCmap())
    if hit:
        p = f'/tmp/_hun{len(parts)}.ttf'; sub(t, hit, p, None); parts.append(p); left -= hit
m = Merger().merge(parts); m.flavor = 'woff2'; m.save('assets/huninn.woff2')
[os.remove(p) for p in parts]
sub(TTFont(f'{nm}/@fontsource/mountains-of-christmas/files/mountains-of-christmas-latin-700-normal.woff2'), set(range(0x20, 0x7f)), 'assets/christmas.woff2', 'woff2')
print('missing:', ''.join(map(chr, sorted(left))))
PY
ls -la assets/*.woff2
