#!/usr/bin/env python3
"""Writes play/pixel.woff2 from the 5x7 letters in play/game.js (GLY). One letter cell = 100 units, 8 cells to the em.
Run again after changing a letter: python3 tools/play_font.py"""
import pathlib, re
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

ROOT = pathlib.Path(__file__).resolve().parent.parent
src = (ROOT / 'play/game.js').read_text()
body = src[src.index('const GLY = {'):src.index('for (const k in GLY)')]
glyphs = {}
for q, k1, k2, rows in re.findall(r"""(?:(['"])(.+?)\1|(\w)):\s*'([X./]+)'""", body):
    glyphs[k1 or k2] = rows.split('/')
U = 100
order, cmap, out, adv = ['.notdef', 'space'], {32: 'space', 160: 'space'}, {}, {}


def draw(rows):
    pen = TTGlyphPen(None)
    for r, row in enumerate(rows):
        for m in re.finditer('X+', row):
            x0, x1, y0, y1 = m.start() * U, m.end() * U, (6 - r) * U, (7 - r) * U
            pen.moveTo((x0, y0)); pen.lineTo((x0, y1)); pen.lineTo((x1, y1)); pen.lineTo((x1, y0)); pen.closePath()
    return pen.glyph()


out['.notdef'] = out['space'] = TTGlyphPen(None).glyph()
for ch, rows in glyphs.items():
    assert len(rows) == 7 and all(len(r) == 5 for r in rows), ch
    n = 'u%04X' % ord(ch)
    order.append(n); out[n] = draw(rows); cmap[ord(ch)] = n
    if ch.isalpha():
        cmap[ord(ch.lower())] = n
cmap[0x2019] = cmap[ord("'")]
adv = {n: (6 * U, 0) for n in order}
fb = FontBuilder(8 * U, isTTF=True)
fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap); fb.setupGlyf(out); fb.setupHorizontalMetrics(adv)
fb.setupHorizontalHeader(ascent=8 * U, descent=-2 * U)
fb.setupNameTable({'familyName': 'GC Pixel', 'styleName': 'Regular'})
fb.setupOS2(sTypoAscender=8 * U, sTypoDescender=-2 * U, usWinAscent=8 * U, usWinDescent=2 * U)
fb.setupPost()
fb.font.flavor = 'woff2'
dst = ROOT / 'play/pixel.woff2'
fb.font.save(dst)
print(dst.name, dst.stat().st_size, 'bytes,', len(glyphs), 'letters')
