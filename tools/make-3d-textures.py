# Pravi kopije slika za 3D scene (škrinja, karta) u formatu koji expo-gl umije pročitati.
#
# Zašto: expo-gl na telefonu dekodira teksture preko stb_image, a on NE podržava WebP. Sve naše slike
# su .webp, pa su 3D škrinja i karta na telefonu bile prazne (na webu ih browser dekodira normalno).
# Slike bez providnosti idu u JPG, a sa providnošću u PNG. Rezultat: assets/3d/ i
# src/components/three/textures.ts (generisan — ne mijenjati ručno, nego ponovo pokrenuti ovaj alat).
#
# Pokretanje iz korijena repoa:  python tools/make-3d-textures.py

import glob
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', '3d')
TS = os.path.join(ROOT, 'src', 'components', 'three', 'textures.ts')
MAX = 512  # 3D-u ne treba više; parchment (1024) se smanji


def convert(src_rel):
    src = os.path.join(ROOT, src_rel)
    im = Image.open(src)
    im.load()
    if max(im.size) > MAX:
        im.thumbnail((MAX, MAX), Image.LANCZOS)
    has_alpha = im.mode in ('RGBA', 'LA') or 'transparency' in im.info
    base = os.path.splitext(os.path.relpath(src, os.path.join(ROOT, 'assets')))[0].replace('\\', '/')
    dst_rel = f'{base}.png' if has_alpha else f'{base}.jpg'
    dst = os.path.join(OUT, dst_rel)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    if has_alpha:
        im.convert('RGBA').save(dst, optimize=True)
    else:
        im.convert('RGB').save(dst, quality=88, optimize=True)
    return dst_rel


def req(dst_rel):
    return f"require('../../../assets/3d/{dst_rel}')"


def name(path):
    return os.path.splitext(os.path.basename(path))[0]


chest = {k: {s: convert(f'assets/ui/skrinja-{k}-{s}.webp') for s in ('zatvorena', 'otvorena')} for k in ('drvena', 'srebrna', 'zlatna')}
rar = ('obicna', 'rijetka', 'epska', 'legendarna')
back = {r: convert(f'assets/ui/karta-ledja-{r}.webp') for r in rar}
frame = {r: convert(f'assets/ui/okvir-{r}.webp') for r in rar}
tag = {r: {p: convert(f'assets/ui/rijetkost/{r}-{p}.webp') for p in ('lat', 'cyr')} for r in rar}
parchment = convert('assets/ui/tex-pergament-ravno.webp')
medal = convert('assets/ui/nivo-medalja.webp')
portraits = {name(f): convert(os.path.relpath(f, ROOT)) for f in sorted(glob.glob(os.path.join(ROOT, 'assets', 'karte', '*.webp')))}

lines = [
    '// GENERISANO alatom tools/make-3d-textures.py — ne mijenjati ručno.',
    '// Slike za 3D scene u PNG/JPG, jer expo-gl (stb_image) na telefonu ne čita WebP.',
    '',
    'export const CHEST_TEX = {',
    *[f"  {k}: {{ zatvorena: {req(v['zatvorena'])}, otvorena: {req(v['otvorena'])} }}," for k, v in chest.items()],
    '};',
    'export const CARD_BACK_TEX = {',
    *[f'  {r}: {req(v)},' for r, v in back.items()],
    '};',
    'export const CARD_FRAME_TEX = {',
    *[f'  {r}: {req(v)},' for r, v in frame.items()],
    '};',
    'export const RARITY_TAG_TEX = {',
    *[f"  {r}: {{ lat: {req(v['lat'])}, cyr: {req(v['cyr'])} }}," for r, v in tag.items()],
    '};',
    f'export const PARCHMENT_TEX = {req(parchment)};',
    f'export const MEDAL_TEX = {req(medal)};',
    'export const PORTRAIT_TEX: Record<string, number> = {',
    *[f'  {k}: {req(v)},' for k, v in portraits.items()],
    '};',
    '',
]
with open(TS, 'w', encoding='utf-8', newline='\n') as f:
    f.write('\n'.join(lines))

total = sum(os.path.getsize(p) for p in glob.glob(os.path.join(OUT, '**', '*.*'), recursive=True))
print(f'{len(glob.glob(os.path.join(OUT, "**", "*.*"), recursive=True))} slika, {total // 1024} KB -> assets/3d/, {os.path.relpath(TS, ROOT)}')
