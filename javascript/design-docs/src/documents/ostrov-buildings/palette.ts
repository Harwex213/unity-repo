import { PALETTE as BASE_PALETTE } from "../../kit/palette";

// The base wireframe colors plus the colors of this document.
const PALETTE = {
  ...BASE_PALETTE,
  // The rest of the HUD is light grey: it stands nearby, but the document is not about it.
  dim: "#ced4da",
  dimText: "#adb5bd",
  // The quiet fill of a button, a chip, a filled slot.
  soft: "#f1f3f5",
  // The selected hex and its link to the selected building panel.
  selected: "#1971c2",
  // The full hp bar of the selected building panel in ostrov-prototype.
  hp: "#40c057",
  // The outcomes of a work shift, as the shift window of ostrov-core-cycle:
  // green for the good outcomes, white for the normal one, red for the bad ones.
  shiftGood: "#2f9e44",
  shiftGoodFill: "#b2f2bb",
  shiftBad: "#e03131",
  shiftBadFill: "#ffc9c9",
  // The contamination of a hex: the acid green tint of ostrov-prototype (island-canvas.tsx).
  contamination: "#9bff4f",
} as const;

export { PALETTE };
