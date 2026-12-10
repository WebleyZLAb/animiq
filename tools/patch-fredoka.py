"""Dodaje slova Č, Ć, Đ (i mala č, ć, đ ako fale) u Fredoka fontove.

Fredoka iz @expo-google-fonts ima Š i Ž, ali nema Č/Ć/Đ, pa ih telefon crta iz drugog fonta.
Slova se slažu kao kompoziti od postojećih glifova (C + kvačica/akcent, Đ = Eth), na isti način
kako font sam slaže Š. Izlaz: assets/fonts/Fredoka_<težina>.ttf (licenca OFL dozvoljava izmjene).
Pokretanje: python tools/patch-fredoka.py
"""
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import Glyph, GlyphComponent
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEIGHTS = ['500Medium', '600SemiBold', '700Bold']


def bbox(g, glyf, name):
    gl = glyf[name]
    gl.recalcBounds(glyf)
    return gl.xMin, gl.yMin, gl.xMax, gl.yMax


def ref_offset(t, composite, base, mark):
    """Pomjeraj akcenta iz postojećeg kompozita (npr. Scaron), preračunat na sredinu baze."""
    glyf = t['glyf']
    comp = glyf[composite].components
    m = [c for c in comp if c.glyphName == mark][0]
    bx0, _, bx1, _ = bbox(t, glyf, base)
    return m.x - (bx0 + bx1) / 2, m.y


def add(t, uni, name, parts):
    cmap = t.getBestCmap()
    if uni in cmap:
        return False
    glyf = t['glyf']
    g = Glyph()
    g.numberOfContours = -1
    g.components = []
    for part in parts:
        gname, x, y = part[:3]
        c = GlyphComponent()
        c.glyphName, c.x, c.y, c.flags = gname, int(round(x)), int(round(y)), 0
        if len(part) > 3:  # (sx, sy) skaliranje
            c.transform = [[part[3], 0], [0, part[4]]]
        g.components.append(c)
    g.components[0].flags = 0x0200  # USE_MY_METRICS
    glyf[name] = g
    if name not in t.getGlyphOrder():
        t.setGlyphOrder(t.getGlyphOrder() + [name])
    g.recalcBounds(glyf)
    t['hmtx'][name] = (t['hmtx'][parts[0][0]][0], g.xMin)
    for sub in t['cmap'].tables:
        if sub.isUnicode():
            sub.cmap[uni] = name
    return True


def accent(t, base, mark, ref_comp, ref_base):
    glyf = t['glyf']
    dx, y = ref_offset(t, ref_comp, ref_base, mark)
    bx0, _, bx1, _ = bbox(t, glyf, base)
    return [(base, 0, 0), (mark, (bx0 + bx1) / 2 + dx, y)]


for w in WEIGHTS:
    src = os.path.join(ROOT, 'node_modules/@expo-google-fonts/fredoka', w, f'Fredoka_{w}.ttf')
    t = TTFont(src)
    cmap = t.getBestCmap()
    car, acu = cmap[0x30C], cmap[0x301]
    # referenca za velika slova: Scaron; za mala: scaron. Akcent: Aacute / aacute.
    added = []
    if add(t, 0x10C, 'Ccaron', accent(t, 'C', car, 'Scaron', 'S')): added.append('Č')
    if add(t, 0x10D, 'ccaron', accent(t, 'c', car, 'scaron', 's')): added.append('č')
    up_acu = [c.glyphName for c in t['glyf'][cmap[0xC1]].components][1]
    lo_acu = [c.glyphName for c in t['glyf'][cmap[0xE1]].components][1]
    if add(t, 0x106, 'Cacute', accent(t, 'C', up_acu, cmap[0xC1], 'A')): added.append('Ć')
    if add(t, 0x107, 'cacute', accent(t, 'c', lo_acu, cmap[0xE1], 'a')): added.append('ć')
    if 0x110 not in cmap:
        add(t, 0x110, 'Dcroat', [(c.glyphName, c.x, c.y) for c in t['glyf'][cmap[0xD0]].components])
        added.append('Đ')
    if 0x111 not in cmap:
        # đ: d + skraćena i stanjena crtica preko desnog stuba, na visini ~60% ascendera
        glyf = t['glyf']
        dx0, _, dx1, dy1 = bbox(t, glyf, 'd')
        hx0, hy0, hx1, hy1 = bbox(t, glyf, 'hyphen')
        s_ = 0.7
        cx, cy = dx1 - 100, dy1 * 0.8
        add(t, 0x111, 'dcroat', [('d', 0, 0), ('hyphen', cx - (hx0 + hx1) / 2 * s_, cy - (hy0 + hy1) / 2 * s_, s_, s_)])
        added.append('đ')
    t['maxp'].recalc(t)
    out = os.path.join(ROOT, 'assets/fonts', f'Fredoka_{w}.ttf')
    t.save(out)
    print(w, 'dodano:', ' '.join(f'U+{ord(a):04X}' for a in added) or '-')
