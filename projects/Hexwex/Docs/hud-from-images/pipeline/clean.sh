#!/bin/bash
# Step 3: the generator cleans one cut element: keeps the frame, removes text and changing parts,
# makes the background transparent and draws it at a high resolution.
#   cd hud-from-images && bash pipeline/clean.sh <name> <square|landscape|portrait> "<what to remove>"
# All elements: pipeline/jobs.txt (name|aspect|what to remove), at most 4 runs at a time.
set -euo pipefail
name="$1"; aspect="$2"; remove="$3"
prompt="This is a low-resolution crop of one element of a game HUD. Produce a CLEAN, SHARP, HIGH-RESOLUTION version of the same element to be used as a UI sprite. Keep the element exactly: the same outline shape and proportions, the same materials (black obsidian, dark scratched iron), the same ornaments and spikes, the same colours, lighting, bevels, shadows and red glow. REMOVE: $remove Where removed things were, continue the same dark surface of the panel seamlessly. Everything outside the outer edge of the frame is fully transparent. The element fills the image with a small margin. No text, no letters, no digits anywhere."
mkdir -p clean
EDIT="src/$name.png" ASPECT="$aspect" ALPHA=1 bash ~/.claude/skills/local-image-gen/scripts/gen-image.sh "clean/$name.png" "$prompt"
