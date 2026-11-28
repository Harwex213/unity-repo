import { createImageAsset, drawImageContain } from "../../kit/image";
import { drawText } from "../../kit/shapes";
import { PALETTE } from "./palette";
import azureConcordatArt from "./assets/faction-azure-concordat.png";
import childrenOfRootsArt from "./assets/faction-children-of-roots.png";
import crimsonTideArt from "./assets/faction-crimson-tide.png";
import ironFrontierArt from "./assets/faction-iron-frontier.png";
import type { TImageAsset } from "../../kit/image";
import type { TRect } from "../../core/types";

// Diplomacy between factions: each pair of factions is either in alliance or at war.
// The banners and the names come from ostrov-links-prototype (src/assets/factions/large, src/core/factions.ts).
// The banners stand in a row. Two blocs: the first two factions are allies, the last two are allies,
// and the blocs are at war. Neighbours are linked by straight lines, the outer pair by an arc above the row,
// so no line crosses another.

type TFaction = { name: string; art: TImageAsset };

const FACTIONS: TFaction[] = [
  { name: "Дети Корней", art: createImageAsset(childrenOfRootsArt) },
  { name: "Лазурный Конкордат", art: createImageAsset(azureConcordatArt) },
  { name: "Алый Прилив", art: createImageAsset(crimsonTideArt) },
  { name: "Железный Предел", art: createImageAsset(ironFrontierArt) },
];

type TRelation = "alliance" | "war";

// The relations of neighbours in the row, from left to right, and of the outer pair.
const NEIGHBOUR_RELATIONS: TRelation[] = ["alliance", "war", "alliance"];
const OUTER_RELATION: TRelation = "war";

const RELATION_STYLE: Record<TRelation, { text: string; color: string; dash: number[] }> = {
  alliance: { text: "союз", color: PALETTE.positive, dash: [] },
  war: { text: "война", color: PALETTE.negative, dash: [6, 4] },
};

const BANNER_SIZE = 56;
const BANNER_STEP = 130;
const BANNER_GAP = 6;
const ARC_HEIGHT = 58;

const strokeRelation = (ctx: CanvasRenderingContext2D, relation: TRelation) => {
  const style = RELATION_STYLE[relation];
  ctx.strokeStyle = style.color;
  ctx.lineWidth = 2.5;
  ctx.setLineDash(style.dash);
  ctx.stroke();
  ctx.setLineDash([]);
};

const drawRelationText = (ctx: CanvasRenderingContext2D, relation: TRelation, x: number, bottom: number) => {
  const style = RELATION_STYLE[relation];
  drawText(ctx, style.text, x, bottom - 15, { size: 12, weight: 600, color: style.color, align: "center" });
};

// The scheme fills `area`: the banners in a row in its lower part, the names under them,
// the arc of the outer pair in its upper part.
const drawDiplomacy = (ctx: CanvasRenderingContext2D, area: TRect) => {
  const centerY = area.y + area.height - 20 - BANNER_SIZE / 2;
  const firstX = area.x + area.width / 2 - ((FACTIONS.length - 1) * BANNER_STEP) / 2;
  const xOf = (index: number) => firstX + index * BANNER_STEP;

  // The lines first, so the banners cover their ends.
  NEIGHBOUR_RELATIONS.forEach((relation, index) => {
    const from = xOf(index) + BANNER_SIZE / 2 + BANNER_GAP;
    const to = xOf(index + 1) - BANNER_SIZE / 2 - BANNER_GAP;
    ctx.beginPath();
    ctx.moveTo(from, centerY);
    ctx.lineTo(to, centerY);
    strokeRelation(ctx, relation);
    drawRelationText(ctx, relation, (from + to) / 2, centerY - 3);
  });

  const left = xOf(0);
  const right = xOf(FACTIONS.length - 1);
  const top = centerY - BANNER_SIZE / 2 - BANNER_GAP;
  ctx.beginPath();
  ctx.moveTo(left, top);
  ctx.bezierCurveTo(left, top - ARC_HEIGHT, right, top - ARC_HEIGHT, right, top);
  strokeRelation(ctx, OUTER_RELATION);
  // A cubic curve with these controls rises to 3/4 of the control height.
  drawRelationText(ctx, OUTER_RELATION, (left + right) / 2, top - ARC_HEIGHT * 0.75 - 4);

  FACTIONS.forEach((faction, index) => {
    const x = xOf(index);
    drawImageContain(ctx, faction.art, {
      x: x - BANNER_SIZE / 2,
      y: centerY - BANNER_SIZE / 2,
      width: BANNER_SIZE,
      height: BANNER_SIZE,
    });
    drawText(ctx, faction.name, x, centerY + BANNER_SIZE / 2 + 3, { size: 12, align: "center" });
  });
};

const DIPLOMACY_ART_ASSETS = FACTIONS.map((faction) => faction.art);

export { DIPLOMACY_ART_ASSETS, drawDiplomacy };
