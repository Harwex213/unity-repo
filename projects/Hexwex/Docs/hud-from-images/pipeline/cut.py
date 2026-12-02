# Step 2: cut every HUD element out of the target frame into src/.
# Run from hud-from-images/: python3 pipeline/cut.py
from PIL import Image

BOXES = {  # left, top, right, bottom in target.png (1536 x 1024)
    "players": (4, 4, 318, 312), "turn": (582, 2, 955, 120), "flask": (1352, 8, 1536, 566),
    "wheel": (1266, 658, 1536, 1024), "globe": (1166, 820, 1280, 958), "tab": (636, 852, 740, 952),
    "res-main": (2, 818, 256, 962), "res-special": (252, 818, 436, 962), "tools": (428, 818, 506, 962),
}
im = Image.open("target.png").convert("RGB")
for name, box in BOXES.items():
    im.crop(box).save(f"src/{name}.png")

# the icons: one collage of the panels with icons, twice as large, for one redraw run
parts = [im.crop(b) for b in [BOXES["res-main"], BOXES["res-special"], BOXES["tools"], (636, 852, 1012, 952)]]
collage = Image.new("RGB", (sum(p.width for p in parts) + 60, max(p.height for p in parts)), (20, 20, 20))
x = 0
for p in parts:
    collage.paste(p, (x, 0)); x += p.width + 20
collage.resize((collage.width * 2, collage.height * 2), Image.LANCZOS).save("src/icons-src.png")
