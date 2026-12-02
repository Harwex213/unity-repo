#!/bin/bash
# Step 5: the scene without the HUD (scene.png), the background of the screen.
set -euo pipefail
EDIT=target.png ASPECT=landscape bash ~/.claude/skills/local-image-gen/scripts/gen-image.sh scene.png "Remove ALL user-interface elements from this game screenshot: the players panel, the turn plaque, the contamination flask, the resource panels, the tool buttons, the category buttons, the globe button, the phase wheel and the Ready button, and also the small white plaques with numbers above the buildings. Paint the dark stormy sea, rocks, lava-lit cliffs and sky where they were. Keep the hex island, its tiles and its buildings exactly as they are, in the same place and size. No text anywhere. 16:9."
