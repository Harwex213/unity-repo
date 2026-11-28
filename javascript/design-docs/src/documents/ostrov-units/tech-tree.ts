import { FONT_FAMILY } from "../../kit/palette";
import { drawText } from "../../kit/shapes";
import { drawArtifactGlyph } from "./artifacts";
import { NOTE_PADDING, NOTE_TEXT } from "./notes";
import { PALETTE } from "./palette";
import { STYLE, circle, line, rect } from "./wire";
import type { TPoint, TRect } from "../../core/types";

// The block "Артефакты нужны…": the text and the tech "snowflake".
// The snowflake is the tech tree of ostrov-links-prototype (data/tech-tree.json):
// the same nodes, links and places, scaled down. The names come from its src/core/technologies.ts.
// "Выживание" in the middle is learned. Two technologies need an artifact:
// they have a purple ring and a gem at their top right. Both are examples.

// Word for word from the request.
const TEXT = ["Артефакты нужны для исследования определённых технологий"];

type TTech = {
  name: string;
  // The place in data/tech-tree.json.
  at: TPoint;
  isLearned?: boolean;
  needsArtifact?: boolean;
};

const TECHS = {
  survival: { name: "Выживание", at: { x: -75, y: -65 }, isLearned: true },
  agriculture: { name: "Земледелие", at: { x: -75, y: -295 } },
  settlement: { name: "Оседлость", at: { x: -303, y: -148 } },
  logging: { name: "Лесозаготовка", at: { x: 60, y: 121 } },
  mining: { name: "Горное дело", at: { x: 144, y: -136 } },
  irrigation: { name: "Ирригация", at: { x: -63, y: -518 } },
  mechanics: { name: "Механика", at: { x: 362, y: -207 } },
  smithing: { name: "Кузнечное дело", at: { x: 195, y: 307 } },
  education: { name: "Образование", at: { x: -518, y: -204 } },
  fortification: { name: "Фортификация", at: { x: -210, y: 121 } },
  electrification: { name: "Электрификация", at: { x: 581, y: -278 } },
  ballistics: { name: "Баллистика", at: { x: -345, y: 307 } },
  quarantine: { name: "Карантин", at: { x: -395, y: -396 } },
  astronomy: { name: "Астрономия", at: { x: -731, y: -278 }, needsArtifact: true },
  manaConversion: { name: "Преобразование\nманы", at: { x: 800, y: -349 }, needsArtifact: true },
} satisfies Record<string, TTech>;
type TTechId = keyof typeof TECHS;

const LINKS: [TTechId, TTechId][] = [
  ["agriculture", "survival"],
  ["agriculture", "irrigation"],
  ["mining", "survival"],
  ["mechanics", "mining"],
  ["electrification", "mechanics"],
  ["electrification", "manaConversion"],
  ["logging", "survival"],
  ["logging", "smithing"],
  ["fortification", "survival"],
  ["ballistics", "fortification"],
  ["settlement", "survival"],
  ["education", "settlement"],
  ["astronomy", "education"],
  ["quarantine", "settlement"],
];

const TREE_SCALE = 0.45;
const TREE_BOUNDS = { left: -731, right: 800, top: -518, bottom: 307 };
const NODE_RADIUS = 11;
const NAME = { size: 14, lineHeight: 17 };
const NAME_GAP = 4;
// Room for the names at the sides of the tree and under its lowest nodes.
const TREE_SIDE = 60;
const TREE_BOTTOM = 2 * NAME.lineHeight + NAME_GAP;
const TREE_GAP = 24;
const GEM_SIZE = 18;

const TEXT_HEIGHT = TEXT.length * NOTE_TEXT.lineHeight;
const TREE_TOP = NOTE_PADDING + TEXT_HEIGHT + TREE_GAP;
const TREE_WIDTH = (TREE_BOUNDS.right - TREE_BOUNDS.left) * TREE_SCALE;
const TREE_HEIGHT = (TREE_BOUNDS.bottom - TREE_BOUNDS.top) * TREE_SCALE;

const TECH_WIDTH = 2 * (NOTE_PADDING + TREE_SIDE) + TREE_WIDTH;
const TECH_HEIGHT = TREE_TOP + TREE_HEIGHT + TREE_BOTTOM + NOTE_PADDING;

// The place of a node from the top left corner of the block.
const nodeOffset = (id: TTechId): TPoint => ({
  x: NOTE_PADDING + TREE_SIDE + (TECHS[id].at.x - TREE_BOUNDS.left) * TREE_SCALE,
  y: TREE_TOP + (TECHS[id].at.y - TREE_BOUNDS.top) * TREE_SCALE,
});

const nodeIn = (box: TRect, id: TTechId): TPoint => {
  const offset = nodeOffset(id);
  return { x: box.x + offset.x, y: box.y + offset.y };
};

const drawTechNode = (ctx: CanvasRenderingContext2D, center: TPoint, tech: TTech) => {
  if (tech.needsArtifact) {
    circle(ctx, center, NODE_RADIUS, { fill: PALETTE.artifactFill, stroke: PALETTE.artifact, width: 4 });
    drawArtifactGlyph(ctx, { x: center.x + NODE_RADIUS + 4, y: center.y - NODE_RADIUS - 2 }, GEM_SIZE);
  } else {
    circle(ctx, center, NODE_RADIUS, { fill: tech.isLearned ? PALETTE.learned : PALETTE.paper, ...STYLE.ink });
  }
};

const nameTop = (center: TPoint) => center.y + NODE_RADIUS + NAME_GAP;

// A paper band under each line of a name keeps the name readable over the links.
const drawNameHalo = (ctx: CanvasRenderingContext2D, center: TPoint, tech: TTech) => {
  ctx.font = `400 ${NAME.size}px ${FONT_FAMILY}`;
  tech.name.split("\n").forEach((part, index) => {
    const width = ctx.measureText(part).width + 6;
    const top = nameTop(center) + index * NAME.lineHeight;
    rect(ctx, { x: center.x - width / 2, y: top, width, height: NAME.lineHeight }, 3, { fill: PALETTE.paper });
  });
};

const drawTechBlock = (ctx: CanvasRenderingContext2D, box: TRect) => {
  rect(ctx, box, 8, STYLE.block);
  drawText(ctx, TEXT.join("\n"), box.x + NOTE_PADDING, box.y + NOTE_PADDING, NOTE_TEXT);
  const ids = Object.keys(TECHS) as TTechId[];
  // The links first, then the bands of the names, then the nodes over both and the names last.
  LINKS.forEach(([from, to]) => line(ctx, nodeIn(box, from), nodeIn(box, to), STYLE.ink));
  ids.forEach((id) => drawNameHalo(ctx, nodeIn(box, id), TECHS[id]));
  ids.forEach((id) => drawTechNode(ctx, nodeIn(box, id), TECHS[id]));
  ids.forEach((id) => {
    const center = nodeIn(box, id);
    drawText(ctx, TECHS[id].name, center.x, nameTop(center), { ...NAME, align: "center" });
  });
};

// The left edge of the node of "Астрономия", the technology that the arrow from the artifacts points at.
const ARROW_TECH: TTechId = "astronomy";
const ARROW_TECH_MIDDLE = nodeOffset(ARROW_TECH).y;

const arrowTechLeft = (box: TRect, gap: number): TPoint => {
  const center = nodeIn(box, ARROW_TECH);
  return { x: center.x - NODE_RADIUS - gap, y: center.y };
};

export { ARROW_TECH_MIDDLE, TECH_HEIGHT, TECH_WIDTH, arrowTechLeft, drawTechBlock };
