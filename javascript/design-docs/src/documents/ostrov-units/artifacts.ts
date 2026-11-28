import { drawText } from "../../kit/shapes";
import { NOTE_PADDING, NOTE_TEXT } from "./notes";
import { PALETTE } from "./palette";
import { STYLE, centerXOf, polygon, line, rect } from "./wire";
import type { TPoint, TRect } from "../../core/types";

// The block "Артефакты": the caption and the artifacts section of the stronghold panel.
// The stronghold keeps the artifacts the player has won.
// The section looks like the sections of the building panel in Ostrov 3: a small header in capitals and a row of slots.
// Filled slots hold an artifact, empty slots are dashed.
// ostrov-prototype has no artifact icons, so an artifact is a schematic gem.

// Word for word from the request.
const CAPTION = ['Здание "твердыня" является хранилищем', "для добытых артефактов"];

const SLOT_SIZE = 56;
const SLOT_GAP = 10;
const SLOTS = [true, true, true, false, false];
const SECTION_PADDING = 14;
const SECTION_HEADER_HEIGHT = 30;
const SECTION_GAP = 16;

const SECTION_WIDTH = 2 * SECTION_PADDING + SLOTS.length * SLOT_SIZE + (SLOTS.length - 1) * SLOT_GAP;
const SECTION_HEIGHT = SECTION_HEADER_HEIGHT + SLOT_SIZE + SECTION_PADDING;

const ARTIFACTS_WIDTH = 2 * NOTE_PADDING + SECTION_WIDTH + 60;
const CAPTION_HEIGHT = CAPTION.length * NOTE_TEXT.lineHeight;
const SECTION_TOP = NOTE_PADDING + CAPTION_HEIGHT + SECTION_GAP;
const ARTIFACTS_HEIGHT = SECTION_TOP + SECTION_HEIGHT + NOTE_PADDING;
// The middle of the slot row, from the top of the block.
const SLOTS_MIDDLE = SECTION_TOP + SECTION_HEADER_HEIGHT + SLOT_SIZE / 2;

// A gem: a flat crown and a point at the bottom. `size` is its width.
const drawArtifactGlyph = (ctx: CanvasRenderingContext2D, center: TPoint, size: number) => {
  const half = size / 2;
  const girdle = center.y - size * 0.12;
  const top = center.y - size * 0.4;
  const bottom = center.y + size * 0.45;
  const style = { fill: PALETTE.artifactFill, stroke: PALETTE.artifact, width: Math.max(1.5, size * 0.06) };
  polygon(
    ctx,
    [
      { x: center.x - half, y: girdle },
      { x: center.x - half * 0.55, y: top },
      { x: center.x + half * 0.55, y: top },
      { x: center.x + half, y: girdle },
      { x: center.x, y: bottom },
    ],
    style,
  );
  line(ctx, { x: center.x - half, y: girdle }, { x: center.x + half, y: girdle }, style);
  line(ctx, { x: center.x - half * 0.2, y: girdle }, { x: center.x, y: bottom }, style);
  line(ctx, { x: center.x + half * 0.2, y: girdle }, { x: center.x, y: bottom }, style);
};

const sectionOf = (box: TRect): TRect => ({
  x: centerXOf(box) - SECTION_WIDTH / 2,
  y: box.y + SECTION_TOP,
  width: SECTION_WIDTH,
  height: SECTION_HEIGHT,
});

const drawArtifactsBlock = (ctx: CanvasRenderingContext2D, box: TRect) => {
  rect(ctx, box, 8, STYLE.block);
  drawText(ctx, CAPTION.join("\n"), centerXOf(box), box.y + NOTE_PADDING, { ...NOTE_TEXT, align: "center" });

  const section = sectionOf(box);
  rect(ctx, section, 6, { fill: PALETTE.paper, stroke: PALETTE.ink, width: 1.5 });
  drawText(ctx, "АРТЕФАКТЫ", section.x + SECTION_PADDING, section.y + 8, { size: 13, weight: 700 });
  SLOTS.forEach((isFilled, index) => {
    const slot: TRect = {
      x: section.x + SECTION_PADDING + index * (SLOT_SIZE + SLOT_GAP),
      y: section.y + SECTION_HEADER_HEIGHT,
      width: SLOT_SIZE,
      height: SLOT_SIZE,
    };
    if (isFilled) {
      rect(ctx, slot, 6, { fill: PALETTE.paper, stroke: PALETTE.ink, width: 1.5 });
      drawArtifactGlyph(ctx, { x: centerXOf(slot), y: slot.y + SLOT_SIZE / 2 }, SLOT_SIZE * 0.6);
    } else {
      rect(ctx, slot, 6, { fill: PALETTE.paper, stroke: PALETTE.ink, width: 1.5, dash: [5, 4] });
    }
  });
};

// The left edge of the section, level with the slots.
const artifactsSectionLeft = (box: TRect, gap: number): TPoint => {
  const section = sectionOf(box);
  return { x: section.x - gap, y: box.y + SLOTS_MIDDLE };
};

// The right edge of the section, level with the slots.
const artifactsSectionRight = (box: TRect, gap: number): TPoint => {
  const section = sectionOf(box);
  return { x: section.x + section.width + gap, y: box.y + SLOTS_MIDDLE };
};

export {
  ARTIFACTS_HEIGHT,
  ARTIFACTS_WIDTH,
  SECTION_HEADER_HEIGHT,
  SECTION_PADDING,
  SLOT_GAP,
  SLOT_SIZE,
  SLOTS_MIDDLE,
  artifactsSectionLeft,
  artifactsSectionRight,
  drawArtifactGlyph,
  drawArtifactsBlock,
};
