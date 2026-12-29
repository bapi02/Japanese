"""0권 낱말 그림 자르기: img/sheets/<단원>.png (3×2) → img/<단원>_<1..6>.jpg
칸 사이 흰 띠를 찾아서 자르고(그림이 고르게 놓이지 않아도 됨), 각 그림은 여백을 다듬어 저장.
사용법: python3 slice-pics.py H01 K01 ...   (없으면 sheets 안의 전부)"""
import sys, os, glob
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); SH = os.path.join(HERE, 'img', 'sheets'); OUT = os.path.join(HERE, 'img')

def gutters(profile, n, lo, hi):
    """profile: 줄마다 그림 픽셀 수. n-1 개의 가장 넓은 빈 띠의 가운데를 돌려줌 (lo~hi 구간 안에서)."""
    empty = profile <= max(2, profile.max() * 0.004)
    runs = []; s = None
    for i in range(lo, hi):
        if empty[i] and s is None: s = i
        if (not empty[i] or i == hi - 1) and s is not None:
            runs.append((i - s, (s + i) // 2)); s = None
    runs.sort(reverse=True)
    return sorted(c for _, c in runs[:n - 1]) if len(runs) >= n - 1 else None

def cut(no):
    src = os.path.join(SH, no + '.png')
    im = Image.open(src).convert('RGB'); a = np.asarray(im).astype(int)
    ink = (a.min(axis=2) < 236)                       # 흰 바탕이 아닌 픽셀
    H, W = ink.shape; notes = []
    ys = gutters(ink.sum(axis=1), 2, int(H * 0.3), int(H * 0.7)) or [H // 2]
    if ys == [H // 2]: notes.append('row split by half')
    rows = [(0, ys[0]), (ys[0], H)]; k = 0
    for (y0, y1) in rows:
        xs = gutters(ink[y0:y1].sum(axis=0), 3, int(W * 0.15), int(W * 0.85))
        if not xs or xs[0] > W * 0.5 or xs[1] < W * 0.5: xs = [W // 3, 2 * W // 3]; notes.append('columns split evenly')
        for (x0, x1) in [(0, xs[0]), (xs[0], xs[1]), (xs[1], W)]:
            k += 1; cell = ink[y0:y1, x0:x1]
            yy = np.where(cell.sum(axis=1) > 1)[0]; xx = np.where(cell.sum(axis=0) > 1)[0]
            if not len(yy) or not len(xx): notes.append(f'cell {k} empty'); continue
            m = 14
            box = (max(0, x0 + xx[0] - m), max(0, y0 + yy[0] - m), min(W, x0 + xx[-1] + m), min(H, y0 + yy[-1] + m))
            if cell[:, :3].sum() + cell[:, -3:].sum() > 40: notes.append(f'cell {k} touches a column line')
            piece = im.crop(box); piece.thumbnail((420, 420))
            piece.save(os.path.join(OUT, f'{no}_{k}.jpg'), quality=88)
    return notes

ids = sys.argv[1:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(os.path.join(SH, '*.png')))
for no in ids:
    if not os.path.exists(os.path.join(SH, no + '.png')): print(no, 'no sheet'); continue
    n = cut(no); print(no, 'sliced', ('| CHECK: ' + ', '.join(n)) if n else '')
