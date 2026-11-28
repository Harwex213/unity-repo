import { drawImageContain } from "../../kit/image";
import { drawText } from "../../kit/shapes";
import { UNIT_ICONS } from "./art";
import { PALETTE } from "./palette";
import { STYLE, centerXOf, dashedLine, polygon, rect, squareAround } from "./wire";
import type { TUnitIcon } from "./art";
import type { TPoint, TRect } from "../../core/types";

// The star of the characteristics of a unit, as the user's sketch: two triangles.
// The upward triangle has its apex at the top and shares the bottom line with the downward triangle.
// The downward triangle has its top corners at the sides and its apex in the middle of the bottom line.
// Each corner of the star is one characteristic. Any unit can stand on the star:
// the closer it stands to a corner, the higher its maximum of that characteristic.
// Two examples: the archer near "Дальность Атаки", the knight near "ХП".
// A dashed blue line goes from each unit to its corner.
// The block, top to bottom: the caption, the star with its labels, the rule.

const STAR_WIDTH = 520;
const STAR_HEIGHT = 464;
// The top line of the downward triangle, as a share of the star height.
const CROSS_LINE = 0.355;

const LABEL = { size: 22, weight: 500, lineHeight: 30 };
// The widest label, "Передвижения", fits in this width.
const LABEL_WIDTH = 150;
const LABEL_GAP = 14;
const PADDING = 20;

const NOTE = { size: 20, lineHeight: 28 };
const NOTE_GAP = 24;
// Word for word from the request.
const CAPTION = [
  "Каждый юнит в игре (вражеский и свой или другого игрока) можно расположить",
  "на звезду, чтобы прикинуть его баланс характеристик",
];
const RULE = ["Чем ближе юнит к углу, тем выше его максимальное значение", "соответствующей характеристики"];

const LABELS_HEIGHT = 2 * LABEL.lineHeight + LABEL_GAP;
const STAR_TOP_OFFSET = PADDING + CAPTION.length * NOTE.lineHeight + NOTE_GAP + LABELS_HEIGHT;

const STAR_BLOCK_WIDTH = STAR_WIDTH + 2 * (LABEL_WIDTH + LABEL_GAP + PADDING);
const STAR_BLOCK_HEIGHT = STAR_TOP_OFFSET + STAR_HEIGHT + LABELS_HEIGHT + NOTE_GAP + RULE.length * NOTE.lineHeight + PADDING;

type TCorner = "attackSpeed" | "hp" | "range" | "damage" | "moveSpeed";

type TStarUnit = {
  icon: TUnitIcon;
  name: string;
  // The corner the unit stands close to.
  corner: TCorner;
};

const UNIT_ICON_SIZE = 50;
const UNIT_NAME = { size: 15, weight: 600 };
const UNIT_NAME_GAP = 4;
const LINK_GAP = { unit: 32, corner: 14 };

// Where a unit stands near each corner: a share of the star width from the middle line
// and a share of the star height from the apex.
// Each spot lies in the small triangle of its corner, with room for the name above the icon.
const CORNER_SPOTS: Record<TCorner, TPoint> = {
  attackSpeed: { x: 0, y: 0.27 },
  hp: { x: 0.317, y: 0.471 },
  range: { x: 0.275, y: 0.812 },
  damage: { x: -0.275, y: 0.812 },
  moveSpeed: { x: -0.317, y: 0.471 },
};

type TStar = {
  top: TPoint;
  bottomLeft: TPoint;
  bottomRight: TPoint;
  crossLeft: TPoint;
  crossRight: TPoint;
  bottomMiddle: TPoint;
};

const starIn = (block: TRect): TStar => {
  const centerX = centerXOf(block);
  const topY = block.y + STAR_TOP_OFFSET;
  const bottomY = topY + STAR_HEIGHT;
  const crossY = topY + STAR_HEIGHT * CROSS_LINE;
  const half = STAR_WIDTH / 2;
  return {
    top: { x: centerX, y: topY },
    bottomLeft: { x: centerX - half, y: bottomY },
    bottomRight: { x: centerX + half, y: bottomY },
    crossLeft: { x: centerX - half, y: crossY },
    crossRight: { x: centerX + half, y: crossY },
    bottomMiddle: { x: centerX, y: bottomY },
  };
};

const cornerPoint = (star: TStar, corner: TCorner): TPoint =>
  ({
    attackSpeed: star.top,
    hp: star.crossRight,
    range: star.bottomRight,
    damage: star.bottomLeft,
    moveSpeed: star.crossLeft,
  })[corner];

const drawLabels = (ctx: CanvasRenderingContext2D, star: TStar) => {
  // The labels, word for word from the sketch.
  drawText(ctx, "Скорость\nАтаки", star.top.x, star.top.y - LABELS_HEIGHT, { ...LABEL, align: "center" });
  drawText(ctx, "ХП", star.crossRight.x + LABEL_GAP, star.crossRight.y - LABEL.lineHeight / 2, LABEL);
  drawText(ctx, "Скорость\nПередвижения", star.crossLeft.x - LABEL_GAP, star.crossLeft.y - LABEL.lineHeight, {
    ...LABEL,
    align: "right",
  });
  drawText(ctx, "Урон", star.bottomLeft.x, star.bottomLeft.y + LABEL_GAP, { ...LABEL, align: "center" });
  drawText(ctx, "Дальность\nАтаки", star.bottomRight.x, star.bottomRight.y + LABEL_GAP, { ...LABEL, align: "center" });
};

// The unit icon with its name above, and a dashed line from the icon to its corner.
const drawStarUnit = (ctx: CanvasRenderingContext2D, star: TStar, unit: TStarUnit) => {
  const spot = CORNER_SPOTS[unit.corner];
  const center = { x: star.top.x + spot.x * STAR_WIDTH, y: star.top.y + spot.y * STAR_HEIGHT };
  const corner = cornerPoint(star, unit.corner);
  const length = Math.hypot(corner.x - center.x, corner.y - center.y);
  const direction = { x: (corner.x - center.x) / length, y: (corner.y - center.y) / length };
  dashedLine(
    ctx,
    { x: center.x + direction.x * LINK_GAP.unit, y: center.y + direction.y * LINK_GAP.unit },
    { x: corner.x - direction.x * LINK_GAP.corner, y: corner.y - direction.y * LINK_GAP.corner },
    { color: PALETTE.selected, width: 2.5 },
  );
  drawImageContain(ctx, UNIT_ICONS[unit.icon], squareAround(center, UNIT_ICON_SIZE));
  const nameTop = center.y - UNIT_ICON_SIZE / 2 - UNIT_NAME_GAP - Math.round(UNIT_NAME.size * 1.35);
  drawText(ctx, unit.name, center.x, nameTop, { ...UNIT_NAME, align: "center" });
};

const drawStarBlock = (ctx: CanvasRenderingContext2D, block: TRect, units: TStarUnit[]) => {
  rect(ctx, block, 8, STYLE.block);
  drawText(ctx, CAPTION.join("\n"), centerXOf(block), block.y + PADDING, { ...NOTE, align: "center" });

  const star = starIn(block);
  polygon(ctx, [star.top, star.bottomRight, star.bottomLeft], STYLE.star);
  polygon(ctx, [star.crossLeft, star.crossRight, star.bottomMiddle], STYLE.star);
  drawLabels(ctx, star);
  units.forEach((unit) => drawStarUnit(ctx, star, unit));

  // The rule is blue, as the lines from the units to the corners.
  const ruleTop = star.bottomMiddle.y + LABELS_HEIGHT + NOTE_GAP;
  drawText(ctx, RULE.join("\n"), centerXOf(block), ruleTop, { ...NOTE, align: "center", color: PALETTE.selected });
};

export { STAR_BLOCK_HEIGHT, STAR_BLOCK_WIDTH, drawStarBlock };
export type { TStarUnit };
