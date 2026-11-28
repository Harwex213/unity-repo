import { PALETTE as BASE_PALETTE } from "../../kit/palette";

// The base wireframe colors plus the colors of this document.
const PALETTE = {
  ...BASE_PALETTE,
  // The HUD of the battle phase is light grey: it stands nearby, but the document is not about it.
  dim: "#ced4da",
  dimText: "#adb5bd",
  // The quiet fill of a keycap.
  soft: "#f1f3f5",
  // The team rings of ostrov-prototype (cleanup-render.ts): blue for the player, red for the enemy.
  ally: "#1971c2",
  enemy: "#e03131",
  enemyFill: "#ffc9c9",
  // The selected unit and its link to the star of characteristics.
  selected: "#1971c2",
  // The hp bar of a unit.
  hp: "#40c057",
  // An artifact and the technologies that need one.
  artifact: "#ae3ec9",
  artifactFill: "#f3d9fa",
  // A learned technology.
  learned: "#ced4da",
} as const;

export { PALETTE };
