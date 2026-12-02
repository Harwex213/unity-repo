import { axialToPoint, traceHex } from "../../kit/hex";
import { drawImageContain } from "../../kit/image";
import { drawText } from "../../kit/shapes";
import { BUILDING_ART, STRONGHOLD_ART } from "./island";
import { PALETTE } from "./palette";
import type { TPoint, TRect } from "../../core/types";
import type { TAxial } from "../../kit/hex";

// The scheme of one island for the intro: hexes, each of one biome, with buildings on some of them.
// The biome names come from ostrov-prototype (src/core/biomes.ts).
// Each building stands on a biome that can host it in the prototype (biomeFaces in src/core/buildings.ts).

type TBiome = { name: string; fill: string };

const BIOMES = {
  grassland: { name: "Умеренные луга", fill: PALETTE.biomeGrassland },
  plains: { name: "Равнина", fill: PALETTE.biomePlains },
  forrest: { name: "Лес", fill: PALETTE.biomeForrest },
  hills: { name: "Холмы", fill: PALETTE.biomeHills },
  mountains: { name: "Горы", fill: PALETTE.biomeMountains },
  swamp: { name: "Болото", fill: PALETTE.biomeSwamp },
  tundra: { name: "Тундра", fill: PALETTE.biomeTundra },
} satisfies Record<string, TBiome>;
type TBiomeId = keyof typeof BIOMES;

type TSchemeBuilding = keyof typeof BUILDING_ART | "stronghold";
type TSchemeHex = { cell: TAxial; biome: TBiomeId; building?: TSchemeBuilding };

// A round island of radius 2: 19 hexes. The stronghold stands in the middle.
const SCHEME_HEXES: TSchemeHex[] = [
  { cell: { q: 0, r: 0 }, biome: "grassland", building: "stronghold" },
  { cell: { q: 1, r: -1 }, biome: "grassland", building: "village" },
  { cell: { q: 0, r: -1 }, biome: "plains", building: "farm" },
  { cell: { q: -1, r: 0 }, biome: "forrest", building: "sawmill" },
  { cell: { q: 1, r: 0 }, biome: "hills" },
  { cell: { q: 0, r: 1 }, biome: "plains", building: "university" },
  { cell: { q: -1, r: 1 }, biome: "swamp", building: "masonsGuild" },
  { cell: { q: 0, r: -2 }, biome: "plains" },
  { cell: { q: 1, r: -2 }, biome: "grassland" },
  { cell: { q: 2, r: -2 }, biome: "tundra", building: "observatory" },
  { cell: { q: 2, r: -1 }, biome: "hills" },
  { cell: { q: 2, r: 0 }, biome: "mountains", building: "mine" },
  { cell: { q: 1, r: 1 }, biome: "mountains" },
  { cell: { q: 0, r: 2 }, biome: "swamp" },
  { cell: { q: -1, r: 2 }, biome: "swamp" },
  { cell: { q: -2, r: 2 }, biome: "forrest" },
  { cell: { q: -2, r: 1 }, biome: "forrest" },
  { cell: { q: -2, r: 0 }, biome: "forrest" },
  { cell: { q: -1, r: -1 }, biome: "plains" },
];

// The art covers most of a hex, as on the islands of the phases.
const ART_SIZE = 1.35;
const ART_Y = -0.05;

const LEGEND_ROW = 26;
const LEGEND_HEX = 9;

// The island stands on the left of `area`, the legend of the biomes on the right.
const drawIslandScheme = (ctx: CanvasRenderingContext2D, area: TRect) => {
  const legendWidth = 185;
  const islandArea: TRect = { ...area, width: area.width - legendWidth };
  // Radius 2: the island is 5 hex widths wide and 8 hex sizes high.
  const size = Math.min(islandArea.width / (5 * Math.sqrt(3)), islandArea.height / 8) * 0.96;
  const center: TPoint = { x: islandArea.x + islandArea.width / 2, y: islandArea.y + islandArea.height / 2 };

  ctx.lineJoin = "round";
  for (const hex of SCHEME_HEXES) {
    const offset = axialToPoint(hex.cell, size);
    const at = { x: center.x + offset.x, y: center.y + offset.y };
    traceHex(ctx, at, size);
    ctx.fillStyle = BIOMES[hex.biome].fill;
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (hex.building) {
      const asset = hex.building === "stronghold" ? STRONGHOLD_ART : BUILDING_ART[hex.building];
      const side = ART_SIZE * size;
      drawImageContain(ctx, asset, { x: at.x - side / 2, y: at.y + ART_Y * size - side / 2, width: side, height: side });
    }
  }

  // The legend: a small hex of each biome and its name.
  const legendX = area.x + area.width - legendWidth + 10;
  const biomes = Object.values(BIOMES);
  const legendTop = center.y - (biomes.length * LEGEND_ROW) / 2;
  drawText(ctx, "Биомы", legendX, legendTop - 26, { size: 13, color: PALETTE.muted });
  biomes.forEach((biome, index) => {
    const rowY = legendTop + index * LEGEND_ROW + LEGEND_ROW / 2;
    traceHex(ctx, { x: legendX + LEGEND_HEX, y: rowY }, LEGEND_HEX);
    ctx.fillStyle = biome.fill;
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.25;
    ctx.stroke();
    drawText(ctx, biome.name, legendX + LEGEND_HEX * 2 + 10, rowY - 9, { size: 13 });
  });
  // The scheme shows only some of the biomes of the prototype. The full list is in the document "biomes".
  drawText(ctx, "…и другие\n(см. Ostrov 2 - Biomes)", legendX + LEGEND_HEX * 2 + 10, legendTop + biomes.length * LEGEND_ROW + 4, {
    size: 13,
    color: PALETTE.muted,
  });
};

export { drawIslandScheme };
