# Isijeca okvire za avatar sa generisanog lista (Higgsfield, 3 kolone x 4 reda, tamnoplava pozadina)
# u assets/ui/okviri/<id>.webp. Pozadina se ukloni po udaljenosti od njene boje, a svaki okvir se
# poravna po unutrašnjem krugu: sredina rupe je u sredini slike, a poluprečnik rupe je uvijek
# HOLE * veličina slike. Tako avatar u svakom okviru sjedi isto (vidi FRAME_HOLE u game/profile.ts).
# Pokretanje: python tools/cut-avatar-frames.py <list.png>
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

IDS = ['drvo', 'bronza', 'srebro', 'zlato', 'platina', 'srebro-sapa',
       'zlato-sapa', 'zlato-lovor', 'platina-zvijezda', 'smaragd', 'kruna', 'dijamant']
COLS, ROWS = 3, 4
OUT = 256
HOLE = 0.27  # poluprečnik rupe / veličina slike (ostatak je za krila, krunu, lišće)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DST = os.path.join(ROOT, 'assets', 'ui', 'okviri')
os.makedirs(DST, exist_ok=True)

im = np.asarray(Image.open(sys.argv[1]).convert('RGB'), float)
H, W, _ = im.shape
bg = np.median(np.concatenate([im[:8].reshape(-1, 3), im[-8:].reshape(-1, 3)]), axis=0)
d = np.linalg.norm(im - bg, axis=2)
alpha = np.clip((d - 40) / (150 - 40), 0, 1)
A = np.asarray(Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7)), float) / 255
col = np.clip((im - (1 - alpha[..., None]) * bg) / np.maximum(alpha[..., None], 1e-3), 0, 255)
rgba = Image.fromarray(np.dstack([col, A * 255]).astype(np.uint8), 'RGBA')

cw, ch = W / COLS, H / ROWS
# 1) sredina i poluprečnik rupe svakog okvira (rupa = prazno polje oko sredine ćelije)
holes = []
for i in range(len(IDS)):
    c, r = i % COLS, i // COLS
    x0, y0, x1, y1 = int(c * cw), int(r * ch), int((c + 1) * cw), int((r + 1) * ch)
    m = Image.fromarray(((alpha[y0:y1, x0:x1] > 0.5) * 255).astype(np.uint8)).copy()  # copy: floodfill ne radi nad pogledom u numpy
    w_, h_ = m.size
    ImageDraw.floodfill(m, (w_ // 2, h_ // 2), 64)
    hole = np.asarray(m) == 64
    ys, xs = np.nonzero(hole)
    holes.append((x0 + xs.mean(), y0 + ys.mean(), np.sqrt(hole.sum() / np.pi)))

# 2) granice: na pola puta do sredine susjednog okvira (redovi na listu nisu jednako visoki)
colx = [np.mean([holes[r * COLS + c][0] for r in range(ROWS)]) for c in range(COLS)]
rowy = [np.mean([holes[r * COLS + c][1] for c in range(COLS)]) for r in range(ROWS)]
xb = [0] + [(colx[k] + colx[k + 1]) / 2 for k in range(COLS - 1)] + [W]
yb = [0] + [(rowy[k] + rowy[k + 1]) / 2 for k in range(ROWS - 1)] + [H]

for i, fid in enumerate(IDS):
    c, r = i % COLS, i // COLS
    cx, cy, rad = holes[i]
    x0, x1, y0, y1 = xb[c], xb[c + 1], yb[r], yb[r + 1]
    half = rad / HOLE / 2
    box = (int(round(cx - half)), int(round(cy - half)), int(round(cx + half)), int(round(cy + half)))
    tile = rgba.crop(box).resize((OUT, OUT), Image.LANCZOS)
    # ukloni ostatke susjednih okvira van granica
    tm = np.asarray(tile).copy()
    k = OUT / (2 * half)
    yy, xx = np.mgrid[0:OUT, 0:OUT]
    outside = (xx < (x0 - box[0]) * k) | (xx > (x1 - box[0]) * k) | (yy < (y0 - box[1]) * k) | (yy > (y1 - box[1]) * k)
    tm[outside, 3] = 0
    Image.fromarray(tm, 'RGBA').save(os.path.join(DST, f'{fid}.webp'), quality=90, method=6)
    print(fid, f'centar=({cx:.0f},{cy:.0f}) rupa r={rad:.1f}')
