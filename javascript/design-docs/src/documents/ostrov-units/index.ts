import { drawConnector, drawSheet, drawText, drawTextInRect } from "../../kit/shapes";
import { ART_ASSETS } from "./art";
import {
  ARTIFACTS_HEIGHT,
  ARTIFACTS_WIDTH,
  SLOTS_MIDDLE,
  artifactsSectionLeft,
  artifactsSectionRight,
  drawArtifactsBlock,
} from "./artifacts";
import {
  SCREEN_SIZE,
  SELECTED_ICON,
  drawBattleScreen,
  enemyIslandTop,
  enemyTarget,
  ownIslandTop,
  selectedUnitLeft,
  strongholdBottom,
} from "./battle-screen";
import { BUILDING_BLOCK_HEIGHT, drawBuildingBlock } from "./building-panel";
import { NOTE_TEXT, drawNote, noteHeight } from "./notes";
import { PALETTE } from "./palette";
import { STAR_BLOCK_HEIGHT, STAR_BLOCK_WIDTH, drawStarBlock } from "./star";
import { ARROW_TECH_MIDDLE, TECH_HEIGHT, TECH_WIDTH, arrowTechLeft, drawTechBlock } from "./tech-tree";
import { STYLE, bottomOf, circle, dashedArrow, rect, rightOf } from "./wire";
import type { TEnemyTarget } from "./battle-screen";
import type { TStarUnit } from "./star";
import type { TDocument, TRect } from "../../core/types";

// Ostrov 5 - Бой, Юниты и Артефакты.
// Center: the battle phase of ostrov-prototype with the units of both sides on the islands.
// Above the screen: the WASD caption with an arrow to the own island,
// and the block about the approach of the enemy island with an arrow to it.
// Left column: the star of the characteristics and the list of the characteristics that every unit has.
// A dashed line goes from the selected unit to the star.
// The selected unit stands on the star near its corner, with a second example unit.
// Right of the screen: four notes about the enemy island, with arrows to the boss and to the three kinds of enemy buildings.
// Under the screen: the artifacts section of the stronghold, with an arrow from the stronghold.
// Purple arrows go from the artifacts to a technology that needs one (the tech snowflake right of the artifacts)
// and to a building with an inserted artifact (left of the artifacts).
// All coordinates are world units.

const MARGIN = 60;
const TITLE_Y = 40;
const TOP = 120;
// The free strip between the screen and a block. The arrows cross it.
const ARROW_SPAN = 90;
const ARROW_GAP = 6;
const BLOCK_GAP = 40;

// ---------- Characteristics list ----------

const STATS_TITLE = "Каждый юнит имеет характеристики:";
// Word for word from the request.
const STATS = [
  "Урон",
  "Дальность атаки",
  "Скорость атаки",
  "ХП",
  "Скорость передвижения",
  "Размер",
  "Способ передвижения",
];
const STATS_WIDTH = 480;
const STATS_PADDING = 28;
const STATS_TITLE_HEIGHT = 50;
const STATS_LINE_HEIGHT = 34;
const STATS_HEIGHT = 2 * STATS_PADDING + STATS_TITLE_HEIGHT + STATS.length * STATS_LINE_HEIGHT;

// ---------- Layout ----------

// The left column: the star block at the top, the list under it.
const STAR_BLOCK: TRect = {
  x: MARGIN,
  y: TOP,
  width: STAR_BLOCK_WIDTH,
  height: STAR_BLOCK_HEIGHT,
};

const STATS_BOX: TRect = {
  x: MARGIN,
  y: bottomOf(STAR_BLOCK) + BLOCK_GAP,
  width: STATS_WIDTH,
  height: STATS_HEIGHT,
};

// The selected archer has a long range, the knight has many hp.
const STAR_UNITS: TStarUnit[] = [
  { icon: SELECTED_ICON, name: "Лучник", corner: "range" },
  { icon: "knight", name: "Рыцарь", corner: "hp" },
];

// Word for word from the request.
// The word "WASD" is drawn as four keycaps in the middle line.
const WASD_FIRST = "В фазу боя игрок управляет островом";
const WASD_BEFORE_KEYS = "на";
const WASD_KEYS = ["W", "A", "S", "D"];
const WASD_AFTER_KEYS = ", может менять свою камеру";
const WASD_LAST = "(приближать и передвигать мышью)";
const WASD_LINES = 3;
// The lines of the caption stand wider than in a note, so the keycaps fit between them.
const WASD_LINE_HEIGHT = 32;
const WASD_TEXT = { ...NOTE_TEXT, lineHeight: WASD_LINE_HEIGHT };
const KEYCAP = { size: 26, gap: 4, margin: 6, depth: 3 };
const APPROACH_NOTE = [
  "Вражеский остров может сближаться с островом игрока",
  "с шансом (триггер_начала_хода * базовый_шанс * выпавший_дайс)",
  "и скоростью (базовая_скорость * выпавший_дайс *",
  "коэффициент_за_длительность_игры)",
];

// The notes about the enemy island, top to bottom in the order of their targets.
type TEnemyNote = {
  lines: string[];
  targets: TEnemyTarget[];
};

const ENEMY_NOTES: TEnemyNote[] = [
  { lines: ["Босс будет отображаться намного эпичнее,", "чем дефолтные юниты"], targets: ["bossLabel"] },
  {
    lines: ["Артефакты достаются игроку через", 'уничтожение "боссов" и специальных', "вражеских зданий"],
    targets: ["boss", "artifactBuilding"],
  },
  { lines: ["Будут вражеские здания,", "которые будут защищаться"], targets: ["defenseTower"] },
  {
    lines: ["Будут вражеские здания, за уничтожение", "которых игрок сможет получать ресурсы"],
    targets: ["resourceBuilding"],
  },
];

const APPROACH_WIDTH = 640;
const ENEMY_NOTE_WIDTH = 440;
const ENEMY_NOTE_GAP = 12;
// An arrow leaves a note at least this far from its top and bottom edges.
const ENEMY_NOTE_EDGE = 8;
// The top row holds the WASD caption and the approach block. Their arrows go down into the screen.
const TOP_ROW_SPAN = 80;
// The approach block starts right of the WASD caption.
const APPROACH_LEFT = 440;

// The screen stands right of the star block, under the top row.
const SCREEN: TRect = {
  x: rightOf(STAR_BLOCK) + ARROW_SPAN,
  y: TOP + noteHeight(APPROACH_NOTE) + TOP_ROW_SPAN,
  ...SCREEN_SIZE,
};

const APPROACH_BOX: TRect = {
  x: SCREEN.x + APPROACH_LEFT,
  y: TOP,
  width: APPROACH_WIDTH,
  height: noteHeight(APPROACH_NOTE),
};

// The caption ends level with the bottom of the approach block.
const WASD_TOP = bottomOf(APPROACH_BOX) - WASD_LINES * WASD_LINE_HEIGHT;
// The arrow of the caption starts under its middle and bends in the free strip above the screen.
const WASD_ARROW_X = SCREEN.x + 150;

// The notes stand right of the screen, one under another.
// Each note reaches down to its last target, so most arrows go straight left.
const ENEMY_NOTE_BOXES: TRect[] = ENEMY_NOTES.reduce<TRect[]>((boxes, note) => {
  const previous = boxes[boxes.length - 1];
  const height = noteHeight(note.lines);
  const lastTarget = enemyTarget(SCREEN, note.targets[note.targets.length - 1] as TEnemyTarget, 0);
  const y = Math.max(previous ? bottomOf(previous) + ENEMY_NOTE_GAP : TOP, lastTarget.y - height + ENEMY_NOTE_EDGE);
  return [...boxes, { x: rightOf(SCREEN) + ARROW_SPAN, y, width: ENEMY_NOTE_WIDTH, height }];
}, []);

// The artifacts block stands under the stronghold, so the arrow goes straight down.
const ARTIFACTS_BOX: TRect = {
  x: strongholdBottom(SCREEN, 0).x - ARTIFACTS_WIDTH / 2,
  y: bottomOf(SCREEN) + ARROW_SPAN,
  width: ARTIFACTS_WIDTH,
  height: ARTIFACTS_HEIGHT,
};

// The building block stands left of the artifacts block, level with its top, under the star block.
const BUILDING_BOX: TRect = {
  x: ARTIFACTS_BOX.x - ARROW_SPAN - ARTIFACTS_WIDTH,
  y: ARTIFACTS_BOX.y,
  width: ARTIFACTS_WIDTH,
  height: BUILDING_BLOCK_HEIGHT,
};

// The tech block stands right of the artifacts block. "Астрономия" is level with the artifact slots,
// so the arrow from the slots to it is straight.
const TECH_BOX: TRect = {
  x: rightOf(ARTIFACTS_BOX) + ARROW_SPAN,
  y: ARTIFACTS_BOX.y + SLOTS_MIDDLE - ARROW_TECH_MIDDLE,
  width: TECH_WIDTH,
  height: TECH_HEIGHT,
};

const drawStatsList = (ctx: CanvasRenderingContext2D) => {
  rect(ctx, STATS_BOX, 8, STYLE.block);
  const left = STATS_BOX.x + STATS_PADDING;
  const top = STATS_BOX.y + STATS_PADDING;
  drawText(ctx, STATS_TITLE, left, top, { size: 22, weight: 700 });
  const listTop = top + STATS_TITLE_HEIGHT;
  STATS.forEach((_, index) => {
    circle(ctx, { x: left + 6, y: listTop + (index + 0.5) * STATS_LINE_HEIGHT }, 3.5, { fill: PALETTE.ink });
  });
  // The items go after the bullets, so the lines form one text block.
  drawText(ctx, STATS.join("\n"), left + 22, listTop, { size: 20, lineHeight: STATS_LINE_HEIGHT });
};

// ---------- Sheet ----------

const SHEET: TRect = {
  x: 0,
  y: 0,
  width: Math.max(...ENEMY_NOTE_BOXES.map(rightOf), rightOf(TECH_BOX)) + MARGIN,
  height: Math.max(bottomOf(STATS_BOX), bottomOf(BUILDING_BOX), bottomOf(TECH_BOX)) + MARGIN,
};

const drawTitle = (ctx: CanvasRenderingContext2D) => {
  drawText(ctx, "Ostrov 5 - Бой, Юниты и Артефакты", MARGIN, TITLE_Y, { size: 36, weight: 500 });
};

// A keyboard key: a rounded square on a darker base, with the letter in the middle.
const drawKeycap = (ctx: CanvasRenderingContext2D, area: TRect, letter: string) => {
  rect(ctx, { ...area, y: area.y + KEYCAP.depth }, 5, { fill: PALETTE.dim, stroke: PALETTE.ink, width: 1.5 });
  rect(ctx, area, 5, { fill: PALETTE.soft, stroke: PALETTE.ink, width: 1.5 });
  drawTextInRect(ctx, letter, area, { size: 14, weight: 700 });
};

const drawWasdCaption = (ctx: CanvasRenderingContext2D) => {
  drawText(ctx, WASD_FIRST, SCREEN.x, WASD_TOP, WASD_TEXT);
  const middleTop = WASD_TOP + WASD_LINE_HEIGHT;
  drawText(ctx, WASD_BEFORE_KEYS, SCREEN.x, middleTop, WASD_TEXT);
  let x = SCREEN.x + ctx.measureText(WASD_BEFORE_KEYS).width + KEYCAP.margin;
  const keyTop = middleTop + (WASD_LINE_HEIGHT - KEYCAP.size - KEYCAP.depth) / 2;
  WASD_KEYS.forEach((letter) => {
    drawKeycap(ctx, { x, y: keyTop, width: KEYCAP.size, height: KEYCAP.size }, letter);
    x += KEYCAP.size + KEYCAP.gap;
  });
  drawText(ctx, WASD_AFTER_KEYS, x - KEYCAP.gap + 2, middleTop, WASD_TEXT);
  drawText(ctx, WASD_LAST, SCREEN.x, middleTop + WASD_LINE_HEIGHT, WASD_TEXT);
};

const drawArrows = (ctx: CanvasRenderingContext2D) => {
  // The selected unit is linked to its star.
  const unit = selectedUnitLeft(SCREEN, ARROW_GAP);
  dashedArrow(ctx, unit, { x: rightOf(STAR_BLOCK) + ARROW_GAP, y: unit.y }, { color: PALETTE.selected, width: 2.5 });

  // The WASD caption: down from the caption, right along the free strip above the screen, down to the own island.
  const own = ownIslandTop(SCREEN, ARROW_GAP);
  const bendY = SCREEN.y - TOP_ROW_SPAN / 2;
  drawConnector(ctx, [
    { x: WASD_ARROW_X, y: bottomOf(APPROACH_BOX) + ARROW_GAP },
    { x: WASD_ARROW_X, y: bendY },
    { x: own.x, y: bendY },
    own,
  ]);

  const enemy = enemyIslandTop(SCREEN, ARROW_GAP);
  drawConnector(ctx, [{ x: enemy.x, y: bottomOf(APPROACH_BOX) + ARROW_GAP }, enemy]);

  // Each note points at its targets on the enemy island. An arrow bends in the middle of the free strip
  // when its target is not level with the note.
  ENEMY_NOTES.forEach((note, index) => {
    const box = ENEMY_NOTE_BOXES[index] as TRect;
    note.targets.forEach((target) => {
      const tip = enemyTarget(SCREEN, target, ARROW_GAP);
      const startY = Math.min(Math.max(tip.y, box.y + ENEMY_NOTE_EDGE), bottomOf(box) - ENEMY_NOTE_EDGE);
      const start = { x: box.x - ARROW_GAP, y: startY };
      const bendX = box.x - ARROW_SPAN / 2;
      drawConnector(
        ctx,
        startY === tip.y ? [start, tip] : [start, { x: bendX, y: startY }, { x: bendX, y: tip.y }, tip],
      );
    });
  });

  const stronghold = strongholdBottom(SCREEN, ARROW_GAP);
  drawConnector(ctx, [stronghold, { x: stronghold.x, y: ARTIFACTS_BOX.y - ARROW_GAP }]);

  // The artifacts are needed for a technology, and they can be inserted into a building.
  const slots = artifactsSectionRight(ARTIFACTS_BOX, ARROW_GAP);
  drawConnector(ctx, [slots, arrowTechLeft(TECH_BOX, ARROW_GAP)], { color: PALETTE.artifact });
  const section = artifactsSectionLeft(ARTIFACTS_BOX, ARROW_GAP);
  drawConnector(ctx, [section, { x: rightOf(BUILDING_BOX) + ARROW_GAP, y: section.y }], { color: PALETTE.artifact });
};

const doc: TDocument = {
  id: "ostrov-units",
  order: 5,
  title: "Ostrov 5 - Бой, Юниты и Артефакты",
  description: "Бой, юниты и артефакты",
  bounds: SHEET,
  draw: (ctx) => {
    drawSheet(ctx, SHEET);
    drawTitle(ctx);
    drawBattleScreen(ctx, SCREEN);
    drawWasdCaption(ctx);
    drawNote(ctx, APPROACH_BOX, APPROACH_NOTE);
    ENEMY_NOTES.forEach((note, index) => drawNote(ctx, ENEMY_NOTE_BOXES[index] as TRect, note.lines));
    drawStarBlock(ctx, STAR_BLOCK, STAR_UNITS);
    drawStatsList(ctx);
    drawArtifactsBlock(ctx, ARTIFACTS_BOX);
    drawBuildingBlock(ctx, BUILDING_BOX);
    drawTechBlock(ctx, TECH_BOX);
    drawArrows(ctx);
  },
  subscribe: (onChange) => {
    const stops = ART_ASSETS.map((asset) => asset.subscribe(onChange));
    return () => {
      for (const stop of stops) {
        stop();
      }
    };
  },
};

export { doc };
