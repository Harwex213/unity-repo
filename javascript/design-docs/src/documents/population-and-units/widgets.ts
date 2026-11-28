import { traceHex } from "../../kit/hex";
import { drawImageContain } from "../../kit/image";
import { FONT_FAMILY } from "../../kit/palette";
import { drawConnector, drawText, drawTextCenteredAt, drawTextInRect } from "../../kit/shapes";
import { BUILDING_ART, ICON_ART } from "./art";
import { drawResourceCell } from "./hud";
import { drawBuildingOnHex } from "./island";
import { PALETTE } from "./palette";
import { drawButton, drawPanel, drawSectionHeader } from "./primitives";
import { drawWrappedText } from "./text";
import { CARD_PLATE, drawWorkersPlate } from "./workers-plate";
import type { TBuildingId, TIconId } from "./art";
import type { THudState } from "./hud";
import type { TPoint, TRect } from "../../core/types";

// Wireframes of the prototype's interface, from the user's screenshots and ostrov-prototype.
// Every widget has a fixed size and draws from its top left corner.

const rightOf = (rect: TRect) => rect.x + rect.width;

const drawIcon = (ctx: CanvasRenderingContext2D, id: TIconId, x: number, y: number, size: number) => {
  drawImageContain(ctx, ICON_ART[id], { x, y, width: size, height: size });
};

const textWidth = (ctx: CanvasRenderingContext2D, text: string, size: number, weight = 400) => {
  ctx.font = `${weight} ${size}px ${FONT_FAMILY}`;
  return ctx.measureText(text).width;
};

const drawHexWithBuilding = (ctx: CanvasRenderingContext2D, id: TBuildingId, center: TPoint, size: number) => {
  traceHex(ctx, center, size);
  ctx.fillStyle = PALETTE.paper;
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  drawBuildingOnHex(ctx, id, center, size);
};

// ---------- Village section ----------

// The section of the village in the panel of the selected building (hex-modal.tsx, VillageSection).
const VILLAGE_SECTION_SIZE = { width: 380, height: 156 };

const drawVillageSection = (ctx: CanvasRenderingContext2D, topLeft: TPoint) => {
  const { x, y } = topLeft;
  const { width } = VILLAGE_SECTION_SIZE;
  drawPanel(ctx, { x, y, ...VILLAGE_SECTION_SIZE });
  drawSectionHeader(ctx, "ДЕРЕВНЯ", x + 18, y + 14, x + width - 18);
  drawButton(ctx, { x: x + 18, y: y + 44, width: width - 36, height: 42 }, "▶ Запустить", { size: 16 });
  drawWrappedText(ctx, "Сама кубик не бросает. Без запуска не даёт жителей", x + 18, y + 100, width - 36, {
    size: 14,
    lineHeight: 19,
    color: PALETTE.muted,
  });
};

// ---------- Population section ----------

// The section of a building where people live: how many live there and how many it holds.
// A bar of places under the line: a filled place is a resident.
// The drawing follows the section "НАСЕЛЕНИЕ" of the Ostrov 3 document (ostrov-buildings).
const RESIDENTS_SECTION_SIZE = { width: 380, height: 100 };
const RESIDENTS = { lives: 3, holds: 5 };
const PLACE = { height: 12, gap: 6 };

const drawResidentsSection = (ctx: CanvasRenderingContext2D, topLeft: TPoint) => {
  const { x, y } = topLeft;
  const { width } = RESIDENTS_SECTION_SIZE;
  drawPanel(ctx, { x, y, ...RESIDENTS_SECTION_SIZE });
  drawSectionHeader(ctx, "НАСЕЛЕНИЕ", x + 18, y + 14, x + width - 18);
  const lineY = y + 52;
  drawIcon(ctx, "population", x + 18, lineY - 12, 24);
  drawTextCenteredAt(ctx, `живёт ${RESIDENTS.lives} / вмещает ${RESIDENTS.holds}`, x + 50, lineY, { size: 18, weight: 500 });
  const placesWidth = width - 36;
  const placeWidth = (placesWidth - PLACE.gap * (RESIDENTS.holds - 1)) / RESIDENTS.holds;
  for (let index = 0; index < RESIDENTS.holds; index++) {
    const place: TRect = { x: x + 18 + index * (placeWidth + PLACE.gap), y: lineY + 22, width: placeWidth, height: PLACE.height };
    drawPanel(ctx, place, {
      fill: index < RESIDENTS.lives ? PALETTE.muted : PALETTE.paper,
      radius: 3,
      width: 1,
    });
  }
};

// ---------- Army section ----------

// The section of the military building (hex-modal.tsx, ArmySection).
// The recruit button is disabled: no idle people are left.
const ARMY_SECTION_SIZE = { width: 320, height: 166 };

const drawArmySection = (ctx: CanvasRenderingContext2D, topLeft: TPoint) => {
  const { x, y } = topLeft;
  const { width } = ARMY_SECTION_SIZE;
  drawPanel(ctx, { x, y, ...ARMY_SECTION_SIZE });
  drawSectionHeader(ctx, "АРМИЯ", x + 18, y + 14, x + width - 18);
  const statusY = y + 58;
  drawIcon(ctx, "militia", x + 18, statusY - 14, 28);
  drawTextCenteredAt(ctx, "3", x + 52, statusY, { size: 20, weight: 700, color: PALETTE.positive });
  drawTextCenteredAt(ctx, "· свободны: 0", x + 70, statusY, { size: 17, color: PALETTE.muted });
  drawButton(ctx, { x: x + 18, y: y + 84, width: 140, height: 36 }, "− Распустить");
  drawButton(ctx, { x: x + 168, y: y + 84, width: 126, height: 36 }, "+ Призвать", { disabled: true });
  drawText(ctx, "Вся армия идёт в бой в фазе зачистки", x + 18, y + 134, { size: 14, color: PALETTE.muted });
};

// ---------- Population tooltip ----------

// The hint of the population cell in the resources block (resources-panel.tsx), over a part of the block.
const TOOLTIP = { width: 330, height: 150 };
const TOOLTIP_CELLS: THudState = {
  amounts: { food: 0, wood: 0, stone: 0, population: 0, mad: 0, hammers: 3, power: 0, scouting: 0, science: 0, mana: 0 },
  bright: ["population"],
};
const TOOLTIP_CELL = { width: 88, height: 40 };
const POPULATION_TOOLTIP_SIZE = { width: TOOLTIP.width, height: TOOLTIP.height + 18 + TOOLTIP_CELL.height + 16 };

const drawPopulationTooltip = (ctx: CanvasRenderingContext2D, topLeft: TPoint) => {
  const { x, y } = topLeft;
  const rowY = y + TOOLTIP.height + 18;
  // The part of the block under the hint: population, mad people, hammers.
  drawPanel(ctx, { x, y: rowY, width: TOOLTIP_CELL.width * 3 + 16, height: TOOLTIP_CELL.height + 16 });
  (["population", "mad", "hammers"] as const).forEach((id, index) => {
    drawResourceCell(ctx, { x: x + 8 + index * TOOLTIP_CELL.width, y: rowY + 8, ...TOOLTIP_CELL }, id, TOOLTIP_CELLS);
  });

  drawPanel(ctx, { x, y, ...TOOLTIP }, { fill: PALETTE.paper, width: 2 });
  // The tail of the hint points at the population cell.
  const tailX = x + 40;
  ctx.beginPath();
  ctx.moveTo(tailX - 10, y + TOOLTIP.height);
  ctx.lineTo(tailX, y + TOOLTIP.height + 12);
  ctx.lineTo(tailX + 10, y + TOOLTIP.height);
  ctx.fillStyle = PALETTE.paper;
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.stroke();

  drawText(ctx, "Население", x + 16, y + 12, { size: 19, weight: 700 });
  drawText(ctx, "Работают в зданиях и служат в армии", x + 16, y + 42, { size: 14, color: PALETTE.muted });
  ["Свободно: 0", "Работают: 3", "Служат: 3"].forEach((row, index) => {
    drawText(ctx, row, x + 16, y + 66 + index * 24, { size: 15 });
  });
};

// ---------- Farm card ----------

// The farm with its popup (hex-tooltip.tsx) and the plate under the hex (hex-plates.tsx).
// The popup lists the outcomes of a work shift of the farm, the best on top, as in the Ostrov 3 document.
// A better shift gives more food and less contamination. The biome is already counted in the values.
// The contamination number takes the color of its row.
type TShift = { text: string; bold: boolean; fill: string; color: string; food: number; toxicity: number };

const SHIFTS: TShift[] = [
  { text: "отлично", bold: true, fill: PALETTE.shiftGoodFill, color: PALETTE.shiftGood, food: 5, toxicity: 0 },
  { text: "хорошо", bold: false, fill: PALETTE.shiftGoodFill, color: PALETTE.shiftGood, food: 4, toxicity: 1 },
  { text: "нормально", bold: false, fill: PALETTE.paper, color: PALETTE.ink, food: 3, toxicity: 2 },
  { text: "плохо", bold: false, fill: PALETTE.shiftBadFill, color: PALETTE.shiftBad, food: 2, toxicity: 3 },
  { text: "ужасно", bold: true, fill: PALETTE.shiftBadFill, color: PALETTE.shiftBad, food: 1, toxicity: 4 },
];
const SHIFTS_TOP = 54;
const SHIFT_ROW = { height: 26, gap: 4 };
const SHIFTS_HEIGHT = SHIFTS.length * SHIFT_ROW.height + (SHIFTS.length - 1) * SHIFT_ROW.gap;
const WORKERS_ROW = { top: SHIFTS_TOP + SHIFTS_HEIGHT + 8, height: 30 };
const ROW_ICON_SIDE = 18;
// The values stand at the right end of a row: the food, then the contamination.
const ROW_VALUE_X = { food: 104, toxicity: 50 };

const FARM_POPUP = { width: 380, height: WORKERS_ROW.top + WORKERS_ROW.height + 8 };
const FARM_HEX_SIZE = 58;
const FARM_CARD_SIZE = { width: FARM_POPUP.width, height: FARM_POPUP.height + 24 + FARM_HEX_SIZE * 2 + 18 };

// A small icon and a number, side by side. `x` is the left edge of the icon.
const drawRowValue = (ctx: CanvasRenderingContext2D, icon: TIconId, value: number, point: TPoint, color: string) => {
  drawIcon(ctx, icon, point.x, point.y - ROW_ICON_SIDE / 2, ROW_ICON_SIDE);
  drawTextCenteredAt(ctx, String(value), point.x + ROW_ICON_SIDE + 4, point.y, { size: 15, weight: 600, color });
};

// One row per outcome: the name on the left, the values on the right.
const drawShiftRows = (ctx: CanvasRenderingContext2D, x: number, top: number, width: number) => {
  SHIFTS.forEach((shift, index) => {
    const row: TRect = { x, y: top + index * (SHIFT_ROW.height + SHIFT_ROW.gap), width, height: SHIFT_ROW.height };
    drawPanel(ctx, row, { fill: shift.fill, color: shift.color, radius: 4, width: 1.25 });
    const y = row.y + row.height / 2;
    const right = row.x + row.width;
    drawTextCenteredAt(ctx, shift.text, row.x + 10, y, { size: 14, weight: shift.bold ? 700 : 500, color: shift.color });
    drawRowValue(ctx, "food", shift.food, { x: right - ROW_VALUE_X.food, y }, PALETTE.ink);
    drawRowValue(ctx, "toxicity", shift.toxicity, { x: right - ROW_VALUE_X.toxicity, y }, shift.color);
  });
};

const drawFarmCard = (ctx: CanvasRenderingContext2D, topLeft: TPoint) => {
  const { x, y } = topLeft;
  drawPanel(ctx, { x, y, ...FARM_POPUP });
  drawImageContain(ctx, BUILDING_ART.farm, { x: x + 12, y: y + 8, width: 36, height: 36 });
  drawTextCenteredAt(ctx, "Ферма", x + 56, y + 27, { size: 19, weight: 700 });
  drawTextCenteredAt(ctx, "Умеренные луга", x + 56 + textWidth(ctx, "Ферма", 19, 700) + 12, y + 27, {
    size: 15,
    color: PALETTE.muted,
  });

  drawShiftRows(ctx, x + 14, y + SHIFTS_TOP, FARM_POPUP.width - 28);

  // The workers row: the point of this card.
  const workersRow: TRect = { x: x + 8, y: y + WORKERS_ROW.top, width: FARM_POPUP.width - 16, height: WORKERS_ROW.height };
  ctx.fillStyle = PALETTE.highlightFill;
  ctx.fillRect(workersRow.x, workersRow.y, workersRow.width, workersRow.height);
  drawIcon(ctx, "population", x + 14, workersRow.y + 3, 24);
  drawTextCenteredAt(ctx, "Рабочие: 1/1", x + 46, workersRow.y + 15, { size: 15, weight: 700 });

  const hexCenter = { x: x + FARM_POPUP.width / 2, y: y + FARM_POPUP.height + 24 + FARM_HEX_SIZE };
  drawHexWithBuilding(ctx, "farm", hexCenter, FARM_HEX_SIZE);

  // The plate under the building: workers present of needed, and the growth of the hex toxicity.
  const plate: TRect = { x: hexCenter.x - 110, y: hexCenter.y + FARM_HEX_SIZE - 26, width: 220, height: CARD_PLATE.height };
  drawWorkersPlate(ctx, plate, CARD_PLATE);
};

// ---------- Barracks card ----------

// The military building on its hex, with its panel section to the right.
const BARRACKS_HEX_SIZE = 56;
const BARRACKS_GAP = 20;
const BARRACKS_CARD_SIZE = {
  width: Math.sqrt(3) * BARRACKS_HEX_SIZE + BARRACKS_GAP + ARMY_SECTION_SIZE.width,
  height: Math.max(BARRACKS_HEX_SIZE * 2, ARMY_SECTION_SIZE.height),
};

const drawBarracksCard = (ctx: CanvasRenderingContext2D, topLeft: TPoint) => {
  const hexHalfWidth = (Math.sqrt(3) / 2) * BARRACKS_HEX_SIZE;
  const middle = topLeft.y + BARRACKS_CARD_SIZE.height / 2;
  drawHexWithBuilding(ctx, "barracks", { x: topLeft.x + hexHalfWidth, y: middle }, BARRACKS_HEX_SIZE);
  drawArmySection(ctx, {
    x: topLeft.x + hexHalfWidth * 2 + BARRACKS_GAP,
    y: middle - ARMY_SECTION_SIZE.height / 2,
  });
};

// ---------- Slot modal ----------

// The toxicity slot when the collection phase ends (slot-modal.tsx).
// The event is "Испарения" from the catalog of ostrov-prototype (src/core/toxic-slot.ts):
// level "Малые", three bad symbols, two people go mad.
const SLOT_MODAL_SIZE = { width: 400, height: 450 };
const REEL_SIZE = 96;
const REEL_GAP = 16;
const SLOT_REELS: TIconId[] = ["dead", "poison", "dead"];
const SLOT_EVENT_TEXT = "Над стоками поднялся сладковатый дым. Двое жителей перестали узнавать своих.";
const SLOT_MAD_LINE = "2 жителя сошли с ума";

// The madness line inside the event block.
const slotMadLine = (topLeft: TPoint): TRect => ({
  x: topLeft.x + 28,
  y: topLeft.y + 326,
  width: SLOT_MODAL_SIZE.width - 56,
  height: 30,
});

const drawSlotModal = (ctx: CanvasRenderingContext2D, topLeft: TPoint) => {
  const { x, y } = topLeft;
  const { width } = SLOT_MODAL_SIZE;
  drawPanel(ctx, { x, y, ...SLOT_MODAL_SIZE }, { fill: PALETTE.paper, width: 2.5, radius: 10 });
  // The title is long, so it is a bit smaller than the other titles, and the level stands right of it.
  drawText(ctx, "Слот негативных ивентов", x + 20, y + 20, { size: 18, weight: 700 });
  drawText(ctx, "Малые последствия", x + width - 16, y + 23, { size: 12, color: PALETTE.muted, align: "right" });

  const reelsLeft = x + (width - (REEL_SIZE * 3 + REEL_GAP * 2)) / 2;
  SLOT_REELS.forEach((icon, index) => {
    const reel: TRect = { x: reelsLeft + index * (REEL_SIZE + REEL_GAP), y: y + 60, width: REEL_SIZE, height: REEL_SIZE };
    drawPanel(ctx, reel, { fill: PALETTE.negativeFill, color: PALETTE.negative, width: 2, radius: 8 });
    drawIcon(ctx, icon, reel.x + 18, reel.y + 18, REEL_SIZE - 36);
  });

  const event: TRect = { x: x + 20, y: y + 172, width: width - 40, height: 194 };
  drawPanel(ctx, event, { fill: PALETTE.paper, color: PALETTE.negative, width: 1.5 });
  drawIcon(ctx, "mad", event.x + 10, event.y + 10, 46);
  drawText(ctx, "Бедствие", event.x + 66, event.y + 12, { size: 13, weight: 700, color: PALETTE.negative });
  drawText(ctx, "Испарения", event.x + 66, event.y + 30, { size: 19, weight: 700 });
  drawWrappedText(ctx, SLOT_EVENT_TEXT, event.x + 12, event.y + 68, event.width - 24, { size: 14, lineHeight: 20 });

  // The line of the madness: healthy people become mad people for good.
  const line = slotMadLine(topLeft);
  ctx.fillStyle = PALETTE.negativeFill;
  ctx.fillRect(line.x, line.y, line.width, line.height);
  drawIcon(ctx, "mad", line.x + 6, line.y + 3, 24);
  drawTextInRect(ctx, SLOT_MAD_LINE, { ...line, x: line.x + 36, width: textWidth(ctx, SLOT_MAD_LINE, 15, 600) }, {
    size: 15,
    weight: 600,
    color: PALETTE.negative,
  });

  drawButton(ctx, { x: x + width / 2 - 130, y: y + 390, width: 260, height: 40 }, "Перейти к фазе разведки");
};

// ---------- Power options ----------

// The player raises the lowest outcome of a shift for power. A higher floor costs more.
// The costs are an example: the user has not set them yet.
const POWER_OPTIONS: { text: string; cost: number }[] = [
  { text: "минимум плохо", cost: 1 },
  { text: "минимум нормально", cost: 2 },
  { text: "минимум хорошо", cost: 3 },
  { text: "отлично", cost: 4 },
];
const POWER_ROW = { height: 30, gap: 6 };
const POWER_NOTE = "👑 цены — пример";
const POWER_OPTIONS_SIZE = {
  width: 330,
  height: POWER_OPTIONS.length * (POWER_ROW.height + POWER_ROW.gap) + 22,
};

const drawPowerOptions = (ctx: CanvasRenderingContext2D, topLeft: TPoint) => {
  const { x, y } = topLeft;
  POWER_OPTIONS.forEach((option, index) => {
    const row: TRect = {
      x,
      y: y + index * (POWER_ROW.height + POWER_ROW.gap),
      width: POWER_OPTIONS_SIZE.width,
      height: POWER_ROW.height,
    };
    drawPanel(ctx, row, { fill: PALETTE.paper, radius: 6, width: 1.25 });
    const middle = row.y + row.height / 2;
    drawTextCenteredAt(ctx, option.text, row.x + 12, middle, { size: 15, weight: 600 });
    drawIcon(ctx, "power", row.x + row.width - 52, middle - 10, 20);
    drawTextCenteredAt(ctx, String(option.cost), row.x + row.width - 26, middle, { size: 15, weight: 700 });
  });
  drawText(ctx, POWER_NOTE, x, y + POWER_OPTIONS.length * (POWER_ROW.height + POWER_ROW.gap) + 2, {
    size: 14,
    color: PALETTE.muted,
  });
};

// ---------- Shift yield ----------

// What one shift of the farm produces, as a scheme from left to right:
// the farm → the outcome of the shift → food into the stock of the player
// and contamination into the hex of the farm.
// The numbers are the "хорошо" row of the farm card: 4 food and 1 contamination.
const SHIFT_YIELD_SIZE = { width: 800, height: 130 };
const YIELD_HEX_SIZE = 44;
const YIELD_CHIP = { width: 96, height: 30 };
const YIELD_TARGET = { width: 170, height: 30 };
const YIELD_ROWS_Y = { food: 30, toxicity: 100 };
const YIELD_COLUMNS = { outcome: 148, split: 290, chip: 322, target: 470, label: 656 };
const YIELD_OUTCOME = { text: "хорошо", food: 4, toxicity: 1 };
const STOCK = { before: 10, after: 14 };
const HEX_TOXICITY = { value: 1, max: 20 };

const drawYieldChip = (ctx: CanvasRenderingContext2D, rect: TRect, value: number, icon: TIconId, color: string) => {
  drawPanel(ctx, rect, { fill: PALETTE.paper, radius: 6, width: 1.25 });
  const middle = rect.y + rect.height / 2;
  drawTextCenteredAt(ctx, `+${value}`, rect.x + 14, middle, { size: 16, weight: 700, color });
  drawIcon(ctx, icon, rect.x + 52, middle - 11, 22);
};

const drawShiftYield = (ctx: CanvasRenderingContext2D, topLeft: TPoint) => {
  const { x, y } = topLeft;
  const middle = y + SHIFT_YIELD_SIZE.height / 2;
  const hexCenter = { x: x + YIELD_HEX_SIZE, y: middle };
  drawHexWithBuilding(ctx, "farm", hexCenter, YIELD_HEX_SIZE);

  // The outcome of the shift, in the colors of its row in the farm card.
  const outcome: TRect = {
    x: x + YIELD_COLUMNS.outcome,
    y: middle - YIELD_CHIP.height / 2,
    width: 110,
    height: YIELD_CHIP.height,
  };
  drawConnector(ctx, [
    { x: hexCenter.x + YIELD_HEX_SIZE + 8, y: middle },
    { x: outcome.x - 8, y: middle },
  ]);
  drawPanel(ctx, outcome, { fill: PALETTE.shiftGoodFill, color: PALETTE.shiftGood, radius: 4, width: 1.25 });
  drawTextInRect(ctx, YIELD_OUTCOME.text, outcome, { size: 15, weight: 600, color: PALETTE.shiftGood });

  const rows: { y: number; value: number; icon: TIconId; color: string; label: string; target: (rect: TRect) => void }[] = [
    {
      y: y + YIELD_ROWS_Y.food,
      value: YIELD_OUTCOME.food,
      icon: "food",
      color: PALETTE.ink,
      label: "запас ресурса",
      target: (rect) => {
        const rowMiddle = rect.y + rect.height / 2;
        drawIcon(ctx, "food", rect.x + 8, rowMiddle - 11, 22);
        drawTextCenteredAt(ctx, `${STOCK.before} → ${STOCK.after}`, rect.x + 40, rowMiddle, { size: 16, weight: 700 });
      },
    },
    {
      y: y + YIELD_ROWS_Y.toxicity,
      value: YIELD_OUTCOME.toxicity,
      icon: "toxicity",
      color: PALETTE.shiftGood,
      label: "заражение гекса",
      target: (rect) => {
        const rowMiddle = rect.y + rect.height / 2;
        drawIcon(ctx, "toxicity", rect.x + 8, rowMiddle - 10, 20);
        const bar: TRect = { x: rect.x + 36, y: rowMiddle - 4, width: 70, height: 8 };
        drawPanel(ctx, bar, { fill: PALETTE.paper, radius: 4, width: 1 });
        ctx.fillStyle = PALETTE.shiftGood;
        ctx.fillRect(bar.x + 1, bar.y + 1, ((bar.width - 2) * HEX_TOXICITY.value) / HEX_TOXICITY.max, bar.height - 2);
        drawTextCenteredAt(ctx, `${HEX_TOXICITY.value}/${HEX_TOXICITY.max}`, bar.x + bar.width + 10, rowMiddle, {
          size: 15,
          weight: 700,
        });
      },
    },
  ];

  for (const row of rows) {
    // The outcome splits into two arrows: food goes up, contamination goes down.
    drawConnector(ctx, [
      { x: rightOf(outcome) + 8, y: middle },
      { x: x + YIELD_COLUMNS.split, y: middle },
      { x: x + YIELD_COLUMNS.split, y: row.y },
      { x: x + YIELD_COLUMNS.chip - 8, y: row.y },
    ]);
    const chip: TRect = { x: x + YIELD_COLUMNS.chip, y: row.y - YIELD_CHIP.height / 2, ...YIELD_CHIP };
    drawYieldChip(ctx, chip, row.value, row.icon, row.color);
    const target: TRect = { x: x + YIELD_COLUMNS.target, y: row.y - YIELD_TARGET.height / 2, ...YIELD_TARGET };
    drawConnector(ctx, [
      { x: rightOf(chip) + 8, y: row.y },
      { x: target.x - 8, y: row.y },
    ]);
    drawPanel(ctx, target, { fill: PALETTE.panelFill, radius: 6, width: 1.25 });
    row.target(target);
    drawTextCenteredAt(ctx, row.label, x + YIELD_COLUMNS.label, row.y, { size: 15, color: PALETTE.muted });
  }
};

// ---------- Becoming mad ----------

// A person becomes a mad person: the population icon, an arrow and the mad icon.
const BECOME_MAD_SIZE = { width: 220, height: 72 };

const drawBecomeMad = (ctx: CanvasRenderingContext2D, topLeft: TPoint) => {
  const { x, y } = topLeft;
  const icon = BECOME_MAD_SIZE.height;
  drawIcon(ctx, "population", x, y, icon);
  const middle = y + icon / 2;
  ctx.beginPath();
  ctx.moveTo(x + icon + 14, middle);
  ctx.lineTo(x + BECOME_MAD_SIZE.width - icon - 14, middle);
  ctx.moveTo(x + BECOME_MAD_SIZE.width - icon - 26, middle - 8);
  ctx.lineTo(x + BECOME_MAD_SIZE.width - icon - 14, middle);
  ctx.lineTo(x + BECOME_MAD_SIZE.width - icon - 26, middle + 8);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  drawIcon(ctx, "mad", x + BECOME_MAD_SIZE.width - icon, y, icon);
};

export {
  BARRACKS_CARD_SIZE,
  BECOME_MAD_SIZE,
  FARM_CARD_SIZE,
  POWER_OPTIONS_SIZE,
  SHIFT_YIELD_SIZE,
  RESIDENTS_SECTION_SIZE,
  POPULATION_TOOLTIP_SIZE,
  SLOT_MODAL_SIZE,
  VILLAGE_SECTION_SIZE,
  drawBarracksCard,
  drawBecomeMad,
  drawFarmCard,
  drawPowerOptions,
  drawShiftYield,
  drawResidentsSection,
  drawPopulationTooltip,
  drawSlotModal,
  drawVillageSection,
  slotMadLine,
};
