import { drawImageContain } from "../../kit/image";
import { axialToPoint, hatchHex, hexCorners } from "../../kit/hex";
import { drawText, drawTextInRect } from "../../kit/shapes";
import { RESOURCE_ICONS, STRONGHOLD_ART, UNIT_ICONS } from "./art";
import { drawArtifactGlyph } from "./artifacts";
import { PALETTE } from "./palette";
import { STYLE, centerXOf, circle, dashedArrow, ellipse, hex, line, paint, polygon, rect, squareAround } from "./wire";
import type { TUnitIcon } from "./art";
import type { TAxial } from "../../kit/hex";
import type { TPoint, TRect } from "../../core/types";

// The battle phase of ostrov-prototype (the cleanup phase, battle-page.tsx):
// the player steers the own island into the enemy hex islands, and the units fight on their own.
// The own island is plain, the enemy island is hatched.
// A unit is its prototype icon over a team ring, with an hp bar above: blue rings are the player's, red rings the enemy's.
// The stronghold of the own island is the sprite of Ostrov 1.
// The enemy island has a boss and three kinds of enemy buildings: one holds an artifact, one defends itself,
// one gives resources when the player destroys it.
// The HUD is light grey. Its places follow the battle phase scheme in docs/spec/ui-phase-4-battle.html.
// The screen is drawn in screen units, 1600 × 900, and scaled down to the sheet.
// The sheet places the screen: every function gets the screen rect in world units.

const SCREEN_WIDTH = 1600;
const SCREEN_HEIGHT = 900;
const SCREEN_SCALE = 0.7;

// The size of the screen in world units.
const SCREEN_SIZE = { width: SCREEN_WIDTH * SCREEN_SCALE, height: SCREEN_HEIGHT * SCREEN_SCALE };

const toWorld = (screen: TRect, point: TPoint): TPoint => ({
  x: screen.x + point.x * SCREEN_SCALE,
  y: screen.y + point.y * SCREEN_SCALE,
});

const DIM_TEXT = { color: PALETTE.dimText };

// ---------- HUD ----------

const ARMY: TRect = { x: 13, y: 13, width: 300, height: 200 };
const ARMY_ROWS = ["Постройки", "Ополченец", "Лучник"];
const TURN: TRect = { x: 680, y: 13, width: 240, height: 80 };
const ENEMY_ISLANDS: TRect = { x: 1378, y: 13, width: 208, height: 95 };
const CONTROLS: TRect = { x: 13, y: 777, width: 300, height: 110 };
const SPEED_BUTTONS = [
  { label: "1×", x: 30, width: 50 },
  { label: "2×", x: 88, width: 50 },
  { label: "Пауза", x: 146, width: 84 },
];
const SKILLS: TRect = { x: 667, y: 777, width: 267, height: 110 };
const WHEEL_PANEL: TRect = { x: 1380, y: 682, width: 207, height: 205 };
const WHEEL_RADIUS = 58;

const drawArmyPanel = (ctx: CanvasRenderingContext2D) => {
  rect(ctx, ARMY, 8, STYLE.dimPanel);
  drawText(ctx, "Армия", ARMY.x + 18, ARMY.y + 14, { ...DIM_TEXT, size: 22, weight: 700 });
  drawText(ctx, "6 / 6", ARMY.x + ARMY.width - 18, ARMY.y + 14, { ...DIM_TEXT, size: 22, weight: 700, align: "right" });
  ARMY_ROWS.forEach((label, index) => {
    const top = ARMY.y + 62 + index * 44;
    rect(ctx, { x: ARMY.x + 18, y: top, width: 32, height: 32 }, 5, STYLE.dimLine);
    drawText(ctx, label, ARMY.x + 62, top + 4, { ...DIM_TEXT, size: 18 });
    line(ctx, { x: ARMY.x + 240, y: top + 16 }, { x: ARMY.x + 280, y: top + 16 }, STYLE.dimLine);
  });
};

const drawTurnBox = (ctx: CanvasRenderingContext2D) => {
  rect(ctx, TURN, 8, STYLE.dimPanel);
  drawText(ctx, "Ход 3", centerXOf(TURN), TURN.y + 10, { ...DIM_TEXT, size: 26, weight: 700, align: "center" });
  drawText(ctx, "Фаза зачистки", centerXOf(TURN), TURN.y + 48, { ...DIM_TEXT, size: 16, align: "center" });
};

const drawEnemyIslands = (ctx: CanvasRenderingContext2D) => {
  const { x, y, width } = ENEMY_ISLANDS;
  rect(ctx, ENEMY_ISLANDS, 8, STYLE.dimPanel);
  drawText(ctx, "Острова врага", x + 16, y + 14, { ...DIM_TEXT, size: 16, weight: 700 });
  drawText(ctx, "1 / 1", x + width - 16, y + 14, { ...DIM_TEXT, size: 16, weight: 700, align: "right" });
  drawText(ctx, "Остров 1", x + 16, y + 52, { ...DIM_TEXT, size: 16 });
  line(ctx, { x: x + width - 66, y: y + 63 }, { x: x + width - 16, y: y + 63 }, STYLE.dimLine);
};

const drawControls = (ctx: CanvasRenderingContext2D) => {
  rect(ctx, CONTROLS, 8, STYLE.dimPanel);
  SPEED_BUTTONS.forEach((button) => {
    const area = { x: button.x, y: CONTROLS.y + 16, width: button.width, height: 34 };
    rect(ctx, area, 5, STYLE.dimLine);
    drawTextInRect(ctx, button.label, area, { ...DIM_TEXT, size: 16 });
  });
  [70, 92].forEach((top, index) => {
    const y = CONTROLS.y + top;
    line(ctx, { x: CONTROLS.x + 18, y }, { x: CONTROLS.x + 270 - index * 60, y }, STYLE.dimLine);
  });
};

// The mana and the one skill of the prototype: "Разрушить землю" on Q.
const drawSkills = (ctx: CanvasRenderingContext2D) => {
  rect(ctx, SKILLS, 8, STYLE.dimPanel);
  rect(ctx, { x: SKILLS.x + 22, y: SKILLS.y + 22, width: 34, height: 34 }, 5, STYLE.dimLine);
  drawText(ctx, "мана", SKILLS.x + 39, SKILLS.y + 66, { ...DIM_TEXT, size: 14, align: "center" });
  const slot = { x: SKILLS.x + 92, y: SKILLS.y + 14, width: 66, height: 66 };
  rect(ctx, slot, 6, STYLE.dimLine);
  drawTextInRect(ctx, "Q", slot, { ...DIM_TEXT, size: 20, weight: 700 });
  drawText(ctx, "Разрушить землю", centerXOf(SKILLS), SKILLS.y + 84, { ...DIM_TEXT, size: 14, align: "center" });
};

// Four phases on a circle. The current phase is the bottom quarter.
const drawPhaseWheel = (ctx: CanvasRenderingContext2D) => {
  rect(ctx, WHEEL_PANEL, 8, STYLE.dimPanel);
  const button: TRect = { x: centerXOf(WHEEL_PANEL) - 50, y: WHEEL_PANEL.y + 10, width: 100, height: 30 };
  rect(ctx, button, 6, STYLE.dimLine);
  drawTextInRect(ctx, "Готов", button, { ...DIM_TEXT, size: 16, weight: 700 });
  const center = { x: centerXOf(WHEEL_PANEL), y: WHEEL_PANEL.y + 104 };
  circle(ctx, center, WHEEL_RADIUS, STYLE.dimLine);
  paint(ctx, STYLE.dimFill, () => {
    ctx.moveTo(center.x, center.y);
    ctx.arc(center.x, center.y, WHEEL_RADIUS, Math.PI / 4, (3 * Math.PI) / 4);
    ctx.closePath();
  });
  const reach = WHEEL_RADIUS * Math.SQRT1_2;
  line(ctx, { x: center.x - reach, y: center.y - reach }, { x: center.x + reach, y: center.y + reach }, STYLE.dimLine);
  line(ctx, { x: center.x + reach, y: center.y - reach }, { x: center.x - reach, y: center.y + reach }, STYLE.dimLine);
  drawText(ctx, "Зачистка", center.x, WHEEL_PANEL.y + 172, { ...DIM_TEXT, size: 15, align: "center" });
};

// ---------- Islands ----------

const HEX_SIZE = 64;

type TUnitPlace = {
  icon: TUnitIcon;
  cell: TAxial;
};

const FLOWER: TAxial[] = [
  { q: 0, r: 0 },
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
];

const OWN_CENTER: TPoint = { x: 560, y: 470 };
const OWN_CELLS = FLOWER;
// The top cell of the own island. The arrow of the WASD caption points at its top corner.
const OWN_TOP_CELL: TAxial = { q: 0, r: -1 };
// The stronghold stands in the bottom cell of the own island, so the arrow to the artifacts goes straight down.
const STRONGHOLD_CELL: TAxial = { q: 0, r: 1 };
// The archer stands at the left edge, so the line to the star goes left over the empty water.
const SELECTED_UNIT: TUnitPlace = { icon: "archer", cell: { q: -1, r: 0 } };
const OWN_UNITS: TUnitPlace[] = [
  SELECTED_UNIT,
  { icon: "knight", cell: { q: 1, r: -1 } },
  { icon: "swordsman", cell: { q: 0, r: -1 } },
  { icon: "militia", cell: { q: 1, r: 0 } },
  { icon: "spearman", cell: { q: -1, r: 1 } },
  { icon: "cavalry", cell: { q: 0, r: 0 } },
];
// A flyer crosses open water: the griffin is on its way to the enemy island.
const FLYER: { icon: TUnitIcon; at: TPoint } = { icon: "griffin", at: { x: 815, y: 290 } };

const ENEMY_CENTER: TPoint = { x: 1100, y: 300 };
const ENEMY_CELLS: TAxial[] = [
  ...FLOWER,
  { q: 2, r: -1 },
  { q: 2, r: 0 },
  { q: 1, r: 1 },
  { q: -1, r: 2 },
  { q: 0, r: 2 },
];
// The top cell of the enemy island. The arrow of the approach block points at its top corner.
const ENEMY_TOP_CELL: TAxial = { q: 0, r: -1 };
// The boss stands over three hexes at the top right of the enemy island.
const BOSS_CELLS: TAxial[] = [
  { q: 1, r: -1 },
  { q: 2, r: -1 },
  { q: 1, r: 0 },
];
// The enemy buildings stand down the right edge of the enemy island, one under another,
// so the arrows of the notes right of the screen come to them straight from the right.
const ARTIFACT_BUILDING_CELL: TAxial = { q: 2, r: 0 };
const DEFENSE_TOWER_CELL: TAxial = { q: 1, r: 1 };
const RESOURCE_BUILDING_CELL: TAxial = { q: 0, r: 2 };
const ENEMY_UNITS: TUnitPlace[] = [
  { icon: "witch", cell: { q: 0, r: -1 } },
  { icon: "ogre", cell: { q: 0, r: 0 } },
  { icon: "wolf", cell: { q: -1, r: 0 } },
  { icon: "skeleton", cell: { q: -1, r: 1 } },
  { icon: "wolf", cell: { q: 0, r: 1 } },
];

const cellOf = (center: TPoint) => (cell: TAxial): TPoint => {
  const offset = axialToPoint(cell, HEX_SIZE);
  return { x: center.x + offset.x, y: center.y + offset.y };
};
const ownHex = cellOf(OWN_CENTER);
const enemyHex = cellOf(ENEMY_CENTER);

// The stronghold sprite of Ostrov 1 (ostrov-core-cycle): a little larger than the hex, a little higher than its middle.
const STRONGHOLD_ART_SIZE = 1.45;
const STRONGHOLD_ART_RISE = 0.05;

const drawStronghold = (ctx: CanvasRenderingContext2D, center: TPoint) => {
  const side = HEX_SIZE * STRONGHOLD_ART_SIZE;
  drawImageContain(ctx, STRONGHOLD_ART, squareAround({ x: center.x, y: center.y - HEX_SIZE * STRONGHOLD_ART_RISE }, side));
};

// ---------- Enemy buildings ----------
// All enemy buildings are drawn in the enemy color on a paper disc.

const BUILDING_STYLE = { fill: PALETTE.enemyFill, stroke: PALETTE.enemy, width: 3 };
const BUILDING_DISC = HEX_SIZE * 0.62;
// The right wall of every building is this far right of the hex center.
const BUILDING_HALF_WIDTH = 22;

// A building that holds an artifact: a tower with a pointed roof and a gate, and a gem over its roof.
const ARTIFACT_BUILDING = { wallTop: -6, roofTop: -32, bottom: 28, gemSize: 26 };

const drawArtifactBuilding = (ctx: CanvasRenderingContext2D, center: TPoint) => {
  const { wallTop, roofTop, bottom, gemSize } = ARTIFACT_BUILDING;
  const half = BUILDING_HALF_WIDTH;
  polygon(
    ctx,
    [
      { x: center.x - half, y: center.y + bottom },
      { x: center.x - half, y: center.y + wallTop },
      { x: center.x, y: center.y + roofTop },
      { x: center.x + half, y: center.y + wallTop },
      { x: center.x + half, y: center.y + bottom },
    ],
    BUILDING_STYLE,
  );
  rect(ctx, { x: center.x - 7, y: center.y + bottom - 18, width: 14, height: 18 }, 7, { stroke: PALETTE.enemy, width: 3 });
  drawArtifactGlyph(ctx, { x: center.x, y: center.y + roofTop - gemSize * 0.55 }, gemSize);
};

// A building that defends itself: a tower with merlons, its attack range and two shots towards the own island.
const DEFENSE_TOWER = { top: -34, bottom: 28, merlon: 9, range: HEX_SIZE };

const drawDefenseTower = (ctx: CanvasRenderingContext2D, center: TPoint) => {
  const { top, bottom, merlon } = DEFENSE_TOWER;
  const half = BUILDING_HALF_WIDTH * 0.8;
  circle(ctx, center, DEFENSE_TOWER.range, { stroke: PALETTE.enemy, width: 2, dash: [8, 6] });
  circle(ctx, center, BUILDING_DISC, { fill: PALETTE.paper });
  polygon(
    ctx,
    [
      { x: center.x - half, y: center.y + bottom },
      { x: center.x - half, y: center.y + top },
      { x: center.x - half + merlon, y: center.y + top },
      { x: center.x - half + merlon, y: center.y + top + merlon },
      { x: center.x + half - merlon, y: center.y + top + merlon },
      { x: center.x + half - merlon, y: center.y + top },
      { x: center.x + half, y: center.y + top },
      { x: center.x + half, y: center.y + bottom },
    ],
    BUILDING_STYLE,
  );
  // An arrow slit.
  line(ctx, { x: center.x, y: center.y - 6 }, { x: center.x, y: center.y + 10 }, { stroke: PALETTE.enemy, width: 3 });
};

// A building that gives resources when the player destroys it: a storehouse with a wood and a stone icon over it.
const RESOURCE_BUILDING = { wallTop: -4, roofTop: -22, bottom: 28, icon: 28 };

const drawResourceBuilding = (ctx: CanvasRenderingContext2D, center: TPoint) => {
  const { wallTop, roofTop, bottom, icon } = RESOURCE_BUILDING;
  const half = BUILDING_HALF_WIDTH;
  polygon(
    ctx,
    [
      { x: center.x - half - 4, y: center.y + bottom },
      { x: center.x - half - 4, y: center.y + wallTop },
      { x: center.x, y: center.y + roofTop },
      { x: center.x + half, y: center.y + wallTop },
      { x: center.x + half, y: center.y + bottom },
    ],
    BUILDING_STYLE,
  );
  line(ctx, { x: center.x - half - 4, y: center.y + 12 }, { x: center.x + half, y: center.y + 12 }, BUILDING_STYLE);
  const iconY = center.y + roofTop - icon / 2 - 4;
  drawImageContain(ctx, RESOURCE_ICONS.wood, squareAround({ x: center.x - icon / 2, y: iconY }, icon));
  drawImageContain(ctx, RESOURCE_ICONS.stone, squareAround({ x: center.x + icon / 2, y: iconY }, icon));
};

// ---------- Units ----------

const ICON_SIZE = 60;
const RING = { below: 20, radiusX: 24, radiusY: 9 };
const HP_BAR = { width: 40, height: 6, gap: 6 };
// A flyer hangs this high over its shadow.
const FLYER_LIFT = 34;
// The center of the selection circle is the middle of the icon.
const SELECTION_RADIUS = 44;

// The middle of the icon. The icon stands on the team ring.
const iconCenterOf = (ground: TPoint, lift: number, size = ICON_SIZE): TPoint => ({
  x: ground.x,
  y: ground.y + RING.below + 4 - size / 2 - lift,
});

type TUnitLook = {
  // A flyer hangs over its shadow.
  lift?: number;
  size?: number;
};

const drawUnit = (ctx: CanvasRenderingContext2D, ground: TPoint, icon: TUnitIcon, isEnemy: boolean, look: TUnitLook = {}) => {
  const lift = look.lift ?? 0;
  const size = look.size ?? ICON_SIZE;
  const color = isEnemy ? PALETTE.enemy : PALETTE.ally;
  const ring = { x: ground.x, y: ground.y + RING.below };
  const center = iconCenterOf(ground, lift, size);
  if (lift > 0) {
    // The shadow of a flyer on the water.
    ellipse(ctx, ring, RING.radiusX, RING.radiusY, STYLE.dimFill);
  } else {
    ellipse(ctx, ring, RING.radiusX, RING.radiusY, { stroke: color, width: 3 });
  }
  // A paper disc keeps the icon apart from the hatching under it.
  circle(ctx, center, size * 0.45, { fill: PALETTE.paper });
  drawImageContain(ctx, UNIT_ICONS[icon], squareAround(center, size));

  const bar: TRect = {
    x: center.x - HP_BAR.width / 2,
    y: center.y - size / 2 - HP_BAR.gap - HP_BAR.height,
    width: HP_BAR.width,
    height: HP_BAR.height,
  };
  rect(ctx, bar, 1, { fill: isEnemy ? PALETTE.enemy : PALETTE.hp, stroke: PALETTE.ink, width: 1.5 });
};

// ---------- Boss ----------
// The boss is far more epic than the other units: it stands over three hexes in a red glow,
// it is drawn almost three times larger, and it has a long hp bar with the label "БОСС".

const BOSS = {
  icon: "boss" as TUnitIcon,
  size: 150,
  glow: 94,
  bar: { width: 150, height: 12, gap: 8 },
  labelGap: 4,
};

const bossCenter = (): TPoint => {
  const centers = BOSS_CELLS.map(enemyHex);
  return {
    x: centers.reduce((sum, point) => sum + point.x, 0) / centers.length,
    y: centers.reduce((sum, point) => sum + point.y, 0) / centers.length,
  };
};

const bossBar = (): TRect => {
  const center = bossCenter();
  return {
    x: center.x - BOSS.bar.width / 2,
    y: center.y - BOSS.size / 2 - BOSS.bar.gap - BOSS.bar.height,
    width: BOSS.bar.width,
    height: BOSS.bar.height,
  };
};

const drawBoss = (ctx: CanvasRenderingContext2D) => {
  const center = bossCenter();
  ctx.save();
  const glow = ctx.createRadialGradient(center.x, center.y, BOSS.size * 0.2, center.x, center.y, BOSS.glow);
  glow.addColorStop(0, "rgba(224, 49, 49, 0.35)");
  glow.addColorStop(1, "rgba(224, 49, 49, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(center.x, center.y, BOSS.glow, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  circle(ctx, center, BOSS.glow, { stroke: PALETTE.enemy, width: 3, dash: [10, 6] });
  drawImageContain(ctx, UNIT_ICONS[BOSS.icon], squareAround(center, BOSS.size));

  const bar = bossBar();
  rect(ctx, bar, 2, { fill: PALETTE.enemy, stroke: PALETTE.ink, width: 2 });
  drawText(ctx, "БОСС", center.x, bar.y - BOSS.labelGap - 30, { size: 22, weight: 800, color: PALETTE.enemy, align: "center" });
};

// The enemy island can move closer to the own island: a dashed arrow from the lower left corner of the enemy island
// to the upper right corner of the own island. It runs under the griffin's shadow and misses the units.
const APPROACH_FROM: { cell: TAxial; corner: number } = { cell: { q: -1, r: 1 }, corner: 3 };
const APPROACH_TO: { cell: TAxial; corner: number } = { cell: { q: 1, r: 0 }, corner: 0 };
const APPROACH_GAP = 14;
const APPROACH_STYLE = { color: PALETTE.ink, width: 3.5 };

const drawApproach = (ctx: CanvasRenderingContext2D) => {
  const from = hexCorners(enemyHex(APPROACH_FROM.cell), HEX_SIZE)[APPROACH_FROM.corner] as TPoint;
  const to = hexCorners(ownHex(APPROACH_TO.cell), HEX_SIZE)[APPROACH_TO.corner] as TPoint;
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const direction = { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
  dashedArrow(
    ctx,
    { x: from.x + direction.x * APPROACH_GAP, y: from.y + direction.y * APPROACH_GAP },
    { x: to.x - direction.x * APPROACH_GAP, y: to.y - direction.y * APPROACH_GAP },
    APPROACH_STYLE,
  );
};

const drawField = (ctx: CanvasRenderingContext2D) => {
  ENEMY_CELLS.forEach((cell) => {
    ctx.strokeStyle = PALETTE.ink;
    hatchHex(ctx, enemyHex(cell), HEX_SIZE, 9);
    hex(ctx, enemyHex(cell), HEX_SIZE, STYLE.hex);
  });
  OWN_CELLS.forEach((cell) => hex(ctx, ownHex(cell), HEX_SIZE, STYLE.hex));
  drawStronghold(ctx, ownHex(STRONGHOLD_CELL));

  drawDefenseTower(ctx, enemyHex(DEFENSE_TOWER_CELL));
  [ARTIFACT_BUILDING_CELL, RESOURCE_BUILDING_CELL].forEach((cell) =>
    circle(ctx, enemyHex(cell), BUILDING_DISC, { fill: PALETTE.paper }),
  );
  drawArtifactBuilding(ctx, enemyHex(ARTIFACT_BUILDING_CELL));
  drawResourceBuilding(ctx, enemyHex(RESOURCE_BUILDING_CELL));
  ENEMY_UNITS.forEach((unit) => drawUnit(ctx, enemyHex(unit.cell), unit.icon, true));
  drawBoss(ctx);
  OWN_UNITS.forEach((unit) => drawUnit(ctx, ownHex(unit.cell), unit.icon, false));
  drawUnit(ctx, FLYER.at, FLYER.icon, false, { lift: FLYER_LIFT });

  circle(ctx, iconCenterOf(ownHex(SELECTED_UNIT.cell), 0), SELECTION_RADIUS, STYLE.selected);
  drawApproach(ctx);
};

const drawBattleScreen = (ctx: CanvasRenderingContext2D, screen: TRect) => {
  rect(ctx, screen, 6, STYLE.screen);
  ctx.save();
  ctx.translate(screen.x, screen.y);
  ctx.scale(SCREEN_SCALE, SCREEN_SCALE);
  drawArmyPanel(ctx);
  drawTurnBox(ctx);
  drawEnemyIslands(ctx);
  drawControls(ctx);
  drawSkills(ctx);
  drawPhaseWheel(ctx);
  drawField(ctx);
  ctx.restore();
};

// ---------- Arrow tips in world units ----------
// `gap` moves a tip away from the drawing, towards the arrow.

// The left edge of the selection circle of the selected unit.
const selectedUnitLeft = (screen: TRect, gap: number): TPoint => {
  const center = iconCenterOf(ownHex(SELECTED_UNIT.cell), 0);
  const point = toWorld(screen, { x: center.x - SELECTION_RADIUS, y: center.y });
  return { x: point.x - gap, y: point.y };
};

// The top corner of a hex.
const hexTop = (screen: TRect, center: TPoint, gap: number): TPoint => {
  const point = toWorld(screen, { x: center.x, y: center.y - HEX_SIZE });
  return { x: point.x, y: point.y - gap };
};

const ownIslandTop = (screen: TRect, gap: number) => hexTop(screen, ownHex(OWN_TOP_CELL), gap);
const enemyIslandTop = (screen: TRect, gap: number) => hexTop(screen, enemyHex(ENEMY_TOP_CELL), gap);

// The bottom corner of the stronghold hex.
const strongholdBottom = (screen: TRect, gap: number): TPoint => {
  const center = ownHex(STRONGHOLD_CELL);
  const point = toWorld(screen, { x: center.x, y: center.y + HEX_SIZE });
  return { x: point.x, y: point.y + gap };
};

// The targets of the notes right of the screen. An arrow comes to each target from the right.
type TEnemyTarget = "bossLabel" | "boss" | "artifactBuilding" | "defenseTower" | "resourceBuilding";

const buildingRight = (cell: TAxial): TPoint => {
  const center = enemyHex(cell);
  return { x: center.x + BUILDING_HALF_WIDTH, y: center.y };
};

const enemyTargetsOnScreen = (): Record<TEnemyTarget, TPoint> => {
  const bar = bossBar();
  const center = bossCenter();
  // The boss hexes end at the right side of their right hex. The arrow to the boss ends there, over the glow.
  const bossHex = enemyHex(BOSS_CELLS[1] as TAxial);
  return {
    bossLabel: { x: bar.x + bar.width, y: bar.y + bar.height / 2 },
    boss: { x: bossHex.x + (HEX_SIZE * Math.sqrt(3)) / 2, y: center.y - 18 },
    artifactBuilding: buildingRight(ARTIFACT_BUILDING_CELL),
    // The arrow to the tower ends at its range circle.
    defenseTower: { x: enemyHex(DEFENSE_TOWER_CELL).x + DEFENSE_TOWER.range, y: enemyHex(DEFENSE_TOWER_CELL).y },
    resourceBuilding: buildingRight(RESOURCE_BUILDING_CELL),
  };
};

const enemyTarget = (screen: TRect, target: TEnemyTarget, gap: number): TPoint => {
  const point = toWorld(screen, enemyTargetsOnScreen()[target]);
  return { x: point.x + gap, y: point.y };
};

const SELECTED_ICON = SELECTED_UNIT.icon;

export {
  SCREEN_SIZE,
  SELECTED_ICON,
  drawBattleScreen,
  enemyIslandTop,
  enemyTarget,
  ownIslandTop,
  selectedUnitLeft,
  strongholdBottom,
};
export type { TEnemyTarget };
