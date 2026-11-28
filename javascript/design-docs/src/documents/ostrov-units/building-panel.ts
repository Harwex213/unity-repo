import { drawImageContain } from "../../kit/image";
import { drawText } from "../../kit/shapes";
import { OBSERVATORY_ART } from "./art";
import { SECTION_HEADER_HEIGHT, SECTION_PADDING, SLOT_SIZE, drawArtifactGlyph } from "./artifacts";
import { NOTE_PADDING, NOTE_TEXT } from "./notes";
import { PALETTE } from "./palette";
import { STYLE, centerXOf, rect } from "./wire";
import type { TRect } from "../../core/types";

// The block "Артефакты можно вставлять в здания": a snippet of the building panel of the observatory.
// The header has the sprite and the name of the building, as the selected building panel of Ostrov 3.
// The section "АРТЕФАКТ" has one slot with an inserted artifact and one empty slot.

// The second half of the request's sentence, with "Артефакты" in place of "их".
const CAPTION = "Артефакты можно вставлять в здания";
const BUILDING_NAME = "Обсерватория";

const HEADER_HEIGHT = 64;
const PANEL_PADDING = 12;
const PANEL_GAP = 10;
const SLOTS = [true, false];
const SLOT_GAP = 10;
const SECTION_WIDTH = 2 * SECTION_PADDING + SLOTS.length * SLOT_SIZE + (SLOTS.length - 1) * SLOT_GAP;
const SECTION_HEIGHT = SECTION_HEADER_HEIGHT + SLOT_SIZE + SECTION_PADDING;
const PANEL_WIDTH = 280;
const PANEL_HEIGHT = 2 * PANEL_PADDING + HEADER_HEIGHT + PANEL_GAP + SECTION_HEIGHT;
const CAPTION_GAP = 14;

const BUILDING_BLOCK_HEIGHT = 2 * NOTE_PADDING + NOTE_TEXT.lineHeight + CAPTION_GAP + PANEL_HEIGHT;

const drawBuildingBlock = (ctx: CanvasRenderingContext2D, box: TRect) => {
  rect(ctx, box, 8, STYLE.block);
  drawText(ctx, CAPTION, centerXOf(box), box.y + NOTE_PADDING, { ...NOTE_TEXT, align: "center" });

  const panel: TRect = {
    x: centerXOf(box) - PANEL_WIDTH / 2,
    y: box.y + NOTE_PADDING + NOTE_TEXT.lineHeight + CAPTION_GAP,
    width: PANEL_WIDTH,
    height: PANEL_HEIGHT,
  };
  rect(ctx, panel, 6, { fill: PALETTE.paper, stroke: PALETTE.ink, width: 1.5 });
  const art: TRect = { x: panel.x + PANEL_PADDING, y: panel.y + PANEL_PADDING, width: HEADER_HEIGHT, height: HEADER_HEIGHT };
  rect(ctx, art, 6, { fill: PALETTE.paper, stroke: PALETTE.ink, width: 1.5 });
  drawImageContain(ctx, OBSERVATORY_ART, art);
  drawText(ctx, BUILDING_NAME, art.x + art.width + 12, art.y + HEADER_HEIGHT / 2 - 12, { size: 18, weight: 700 });

  const section: TRect = {
    x: panel.x + PANEL_PADDING,
    y: art.y + HEADER_HEIGHT + PANEL_GAP,
    width: SECTION_WIDTH,
    height: SECTION_HEIGHT,
  };
  rect(ctx, section, 6, { fill: PALETTE.paper, stroke: PALETTE.ink, width: 1.5 });
  drawText(ctx, "АРТЕФАКТ", section.x + SECTION_PADDING, section.y + 8, { size: 13, weight: 700 });
  SLOTS.forEach((isFilled, index) => {
    const slot: TRect = {
      x: section.x + SECTION_PADDING + index * (SLOT_SIZE + SLOT_GAP),
      y: section.y + SECTION_HEADER_HEIGHT,
      width: SLOT_SIZE,
      height: SLOT_SIZE,
    };
    if (isFilled) {
      rect(ctx, slot, 6, { fill: PALETTE.paper, stroke: PALETTE.artifact, width: 3 });
      drawArtifactGlyph(ctx, { x: centerXOf(slot), y: slot.y + SLOT_SIZE / 2 }, SLOT_SIZE * 0.6);
    } else {
      rect(ctx, slot, 6, { fill: PALETTE.paper, stroke: PALETTE.ink, width: 1.5, dash: [5, 4] });
    }
  });
};

export { BUILDING_BLOCK_HEIGHT, drawBuildingBlock };
