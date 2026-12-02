# Finds ornaments: places where the outline of a frame leaves the straight line of its edge.
#   python3 pipeline/profile.py clean/<name>.png ...
import sys
from collections import Counter
from PIL import Image
def runs(vals, base, tol):
    out = []; start = None
    for i, v in enumerate(vals + [base]):
        bad = abs(v - base) > tol
        if bad and start is None: start = i
        if not bad and start is not None: out.append((start, i - 1)); start = None
    return out
for n in sys.argv[1:]:
    a = Image.open(n).getchannel("A"); w, h = a.size; px = a.load()
    top = [next((y for y in range(h) if px[x, y] > 128), h) for x in range(w)]
    bot = [next((y for y in range(h - 1, -1, -1) if px[x, y] > 128), -1) for x in range(w)]
    lef = [next((x for x in range(w) if px[x, y] > 128), w) for y in range(h)]
    rig = [next((x for x in range(w - 1, -1, -1) if px[x, y] > 128), -1) for y in range(h)]
    print(f"== {n} {w}x{h}")
    for name, vals in [("top", top), ("bottom", bot), ("left", lef), ("right", rig)]:
        mid = vals[len(vals) // 5: len(vals) * 4 // 5]
        base = Counter(mid).most_common(1)[0][0]
        r = [x for x in runs(vals, base, 6) if x[1] - x[0] > 3]
        print(f"  {name}: edge at {base}; off-line runs {r}")
