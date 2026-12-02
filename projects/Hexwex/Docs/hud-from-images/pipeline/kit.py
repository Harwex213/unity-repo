# Step 6: builds the modular HUD kit from the cleaned crops in clean/ into kit/.
# Run from hud-from-images/: python3 pipeline/kit.py. Coordinates are pixels of the clean/ images.
import numpy as np
from PIL import Image
from collections import deque
C, K = "clean", "kit"

def load(n):
    im = Image.open(f"{C}/{n}.png").convert("RGBA")
    a = np.array(im); a[..., 3][a[..., 3] < 24] = 0
    return a

def save(a, n):
    Image.fromarray(a).save(f"{K}/{n}.png"); print(n, a.shape[1], "x", a.shape[0])

def copy_cols(a, src_x, dst_x, w, y0, y1):
    a[y0:y1, dst_x:dst_x + w] = a[y0:y1, src_x:src_x + w].copy()

def feather(a, px=14, sides="lrtb"):
    a = a.copy(); h, w = a.shape[:2]; m = np.ones((h, w))
    r = np.linspace(0, 1, px)
    if "l" in sides: m[:, :px] *= r
    if "r" in sides: m[:, -px:] *= r[::-1]
    if "t" in sides: m[:px, :] *= r[:, None]
    if "b" in sides: m[-px:, :] *= r[::-1][:, None]
    a[..., 3] = (a[..., 3] * m).astype(np.uint8); return a

def clear_background(a, lum_max=62):
    """Flood-fill the dark plate from the image border and make it transparent."""
    a = a.copy(); h, w = a.shape[:2]
    rgb = a[..., :3].astype(int); lum = rgb.mean(axis=2); red = rgb[..., 0] - rgb[..., 1]
    plate = (lum < lum_max) & (red < 22)
    seen = np.zeros((h, w), bool); q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if plate[y, x]: seen[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if plate[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and plate[ny, nx] and not seen[ny, nx]:
                seen[ny, nx] = True; q.append((ny, nx))
    a[..., 3][seen] = 0
    # soften the cut: pixels next to the cleared area get half alpha
    edge = np.zeros_like(seen); edge[1:] |= seen[:-1]; edge[:-1] |= seen[1:]; edge[:, 1:] |= seen[:, :-1]; edge[:, :-1] |= seen[:, 1:]
    edge &= ~seen; a[..., 3][edge] = (a[..., 3][edge] * 0.5).astype(np.uint8)
    return a

players = load("players")
# Plain metal for the middle of the dark frame: the inside of the button, brought to the brightness of the rows.
tab = Image.open(f"{C}/tab.png").convert("RGBA").crop((150, 150, 950, 940)).resize((1191 - 50, 1068 - 98), Image.LANCZOS)
metal = np.array(tab).astype(float); rows = players[135:305, 100:1100, :3].astype(float).mean()
metal[..., :3] *= rows / metal[..., :3].mean(); metal = np.clip(metal, 0, 255).astype(np.uint8); metal[..., 3] = 255
save(metal, "metal")

# Dark frame: the players frame with the rows removed and the ornaments moved into decals.
save(feather(players[0:140, 640:890].copy(), 16, "lrb"), "decal-top")
save(feather(players[1060:1213, 600:810].copy(), 16, "lrt"), "decal-bottom")
save(players[102:334, 56:1187].copy(), "row")
frame = players.copy()
frame[98:1068, 50:1191] = metal
copy_cols(frame, 300, 650, 230, 0, 98)
copy_cols(frame, 300, 600, 220, 1068, 1213)
save(frame, "frame-dark")

# Turn plaque: stretches in width only; the big diamond and the bottom spike become decals.
turn = load("turn")
save(feather(turn[0:235, 600:920].copy(), 18, "lrb"), "plaque-decal-top")
save(feather(turn[430:527, 690:830].copy(), 12, "lrt"), "plaque-decal-bottom")
plaque = turn.copy()
copy_cols(plaque, 445, 605, 160, 0, 200); copy_cols(plaque, 445, 765, 160, 0, 200)
copy_cols(plaque, 480, 690, 140, 430, 527)
save(plaque, "plaque")

# Flask tube: top cap, a clean strip that repeats, bottom cap.
flask = load("flask")
tube = np.concatenate([flask[195:520, 155:505], flask[770:850, 155:505], flask[1080:1335, 155:505]])
save(clear_background(tube), "tube")

# Phase wheel: the ring with the cross, and the plate of the Ready button.
wheel = load("wheel")
save(clear_background(wheel[303:1168, 65:930].copy()), "ring")
save(wheel[105:290, 130:865].copy(), "plate")

# Bronze frame and button as they came out of the cleaning.
save(load("res-main"), "frame-bronze")
save(load("tab"), "button")

# Icons: a 4x4 sheet.
ic = np.array(Image.open(f"{C}/icons.png").convert("RGBA")); ic[..., 3][ic[..., 3] < 24] = 0
ys, xs = np.nonzero(ic[..., 3]); L, T, R, B = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
names = ["food", "wood", "stone", "villager", "madman", "hammer", "power", "scouting",
         "science", "mana", "demolish", "tech", "basic", "advanced", "attack", "defense"]
cw, ch = (R - L) / 4, (B - T) / 4
for i, n in enumerate(names):
    c = ic[int(T + i // 4 * ch):int(T + (i // 4 + 1) * ch), int(L + i % 4 * cw):int(L + (i % 4 + 1) * cw)]
    yy, xx = np.nonzero(c[..., 3]); c = c[yy.min():yy.max() + 1, xx.min():xx.max() + 1]
    Image.fromarray(c).save(f"{K}/icon-{n}.png")
glob = clear_background(load("globe"), 70)
yy, xx = np.nonzero(glob[..., 3])
save(glob, "globe-button")
