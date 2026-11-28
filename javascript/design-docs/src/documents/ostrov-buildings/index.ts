import { drawConnector, drawSheet, drawText } from "../../kit/shapes";
import { ART_ASSETS } from "./art";
import {
  BUILDING_CONDITIONS,
  BUILDING_STATS,
  MODULE_CONDITIONS,
  MODULE_STATS,
  blockHeight,
  drawBlock,
} from "./blocks";
import { BUILDINGS_PANEL, drawBuildingsPanel } from "./buildings-panel";
import { drawDimHud } from "./hud";
import { drawIsland, selectedHexRight } from "./island";
import { PALETTE } from "./palette";
import { SCREEN } from "./screen";
import { SECTIONS_BLOCK_HEIGHT, SECTIONS_BLOCK_WIDTH, drawSectionsBlock } from "./sections-block";
import { HEADER_SECTION, MODULES_SECTION, SELECTED_PANEL, drawSelectedPanel } from "./selected-panel";
import { STYLE, bottomOf, centerXOf, dashedArrow, middleYOf, rect, rightOf } from "./wire";
import type { TDocument, TRect } from "../../core/types";

// Ostrov 3 - Здания.
// One HUD wireframe of the build phase and five blocks around it.
// Bright: the buildings panel, the island with hexes and buildings, the modules section of the selected building panel.
// The rest of the HUD is light grey.
// The blocks are numbered in reading order: the building blocks 1 and 2 stand under the screen, left to right,
// the module blocks 3 and 4 stand right of the screen, top to bottom.
// Block 1 points at the buildings panel, block 3 at the modules section of the selected building panel.
// A line goes from the selected building panel to block 5, the list of the possible sections of a panel.
// All coordinates are world units.

const MARGIN = 60;
const BLOCK_GAP = 40;
// The free strip between the screen and the blocks. The arrows of blocks 1 and 3 cross it.
const ARROW_SPAN = 110;
const ARROW_GAP = 6;

const CONDITIONS_WIDTH = 520;
const STATS_WIDTH = 550;

// Block 1 stands under the resources of the HUD, at the left edge of the screen.
// Its arrow bends in the free strip under the screen and goes up into the buildings panel.
const BUILDING_CONDITIONS_BOX: TRect = {
  x: SCREEN.x,
  y: bottomOf(SCREEN) + ARROW_SPAN,
  width: CONDITIONS_WIDTH,
  height: blockHeight(BUILDING_CONDITIONS),
};

// Block 2 stands right of block 1.
const BUILDING_STATS_BOX: TRect = {
  x: rightOf(BUILDING_CONDITIONS_BOX) + BLOCK_GAP,
  y: BUILDING_CONDITIONS_BOX.y,
  width: STATS_WIDTH,
  height: blockHeight(BUILDING_STATS),
};

// Block 3 stands right of the screen, level with the modules section, so its arrow goes straight left.
const MODULE_CONDITIONS_HEIGHT = blockHeight(MODULE_CONDITIONS);
const MODULE_CONDITIONS_BOX: TRect = {
  x: rightOf(SCREEN) + ARROW_SPAN,
  y: middleYOf(MODULES_SECTION) - MODULE_CONDITIONS_HEIGHT / 2,
  width: CONDITIONS_WIDTH,
  height: MODULE_CONDITIONS_HEIGHT,
};

// Block 4 stands under block 3.
const MODULE_STATS_BOX: TRect = {
  x: MODULE_CONDITIONS_BOX.x,
  y: bottomOf(MODULE_CONDITIONS_BOX) + BLOCK_GAP,
  width: STATS_WIDTH,
  height: blockHeight(MODULE_STATS),
};

// Block 5 stands right of blocks 3 and 4, level with the top of the screen.
// The line to it runs above block 3, through the free space right of the screen.
const SECTIONS_LINE_SPAN = 200;
const SECTIONS_BOX: TRect = {
  x: Math.max(rightOf(MODULE_CONDITIONS_BOX), rightOf(MODULE_STATS_BOX)) + SECTIONS_LINE_SPAN / 2,
  y: SCREEN.y,
  width: SECTIONS_BLOCK_WIDTH,
  height: SECTIONS_BLOCK_HEIGHT,
};

const SHEET: TRect = {
  x: 0,
  y: 0,
  width: rightOf(SECTIONS_BOX) + MARGIN,
  height:
    Math.max(
      bottomOf(BUILDING_CONDITIONS_BOX),
      bottomOf(BUILDING_STATS_BOX),
      bottomOf(MODULE_STATS_BOX),
      bottomOf(SECTIONS_BOX),
    ) + MARGIN,
};

const drawTitle = (ctx: CanvasRenderingContext2D) => {
  drawText(ctx, "Ostrov 3 - Здания", MARGIN, 40, { size: 36, weight: 500 });
};

const drawHud = (ctx: CanvasRenderingContext2D) => {
  rect(ctx, SCREEN, 6, STYLE.screen);
  drawDimHud(ctx);
  drawIsland(ctx);
  drawBuildingsPanel(ctx);
  drawSelectedPanel(ctx);

  // The selected hex is linked to its panel.
  const from = selectedHexRight(ARROW_GAP);
  dashedArrow(ctx, from, { x: SELECTED_PANEL.x - ARROW_GAP, y: from.y }, { color: PALETTE.selected, width: 2.5 });
};

const drawArrows = (ctx: CanvasRenderingContext2D) => {
  // Block 1: up from the block, right along the middle of the free strip, up into the buildings panel.
  const conditionsX = centerXOf(BUILDING_CONDITIONS_BOX);
  const bendY = bottomOf(SCREEN) + ARROW_SPAN / 2;
  const buildingsX = centerXOf(BUILDINGS_PANEL);
  drawConnector(ctx, [
    { x: conditionsX, y: BUILDING_CONDITIONS_BOX.y - ARROW_GAP },
    { x: conditionsX, y: bendY },
    { x: buildingsX, y: bendY },
    { x: buildingsX, y: bottomOf(BUILDINGS_PANEL) + ARROW_GAP },
  ]);
  const modulesY = middleYOf(MODULE_CONDITIONS_BOX);
  drawConnector(ctx, [
    { x: MODULE_CONDITIONS_BOX.x - ARROW_GAP, y: modulesY },
    { x: rightOf(MODULES_SECTION) + ARROW_GAP, y: modulesY },
  ]);

  // The panel is put together from sections: a line from the right edge of the panel,
  // level with its header, to block 5. The caption stands above the line, between the screen and block 5.
  const sectionsY = middleYOf(HEADER_SECTION);
  drawConnector(ctx, [
    { x: rightOf(SELECTED_PANEL) + ARROW_GAP, y: sectionsY },
    { x: SECTIONS_BOX.x - ARROW_GAP, y: sectionsY },
  ]);
  drawText(ctx, "Панель здания собирается из секций", (rightOf(SCREEN) + SECTIONS_BOX.x) / 2, sectionsY - 34, {
    size: 18,
    weight: 500,
    align: "center",
  });
};

const doc: TDocument = {
  id: "ostrov-buildings",
  order: 3,
  title: "Ostrov 3 - Здания",
  description: "Здания острова",
  bounds: SHEET,
  draw: (ctx) => {
    drawSheet(ctx, SHEET);
    drawTitle(ctx);
    drawHud(ctx);
    drawBlock(ctx, BUILDING_CONDITIONS, BUILDING_CONDITIONS_BOX);
    drawBlock(ctx, BUILDING_STATS, BUILDING_STATS_BOX);
    drawBlock(ctx, MODULE_CONDITIONS, MODULE_CONDITIONS_BOX);
    drawBlock(ctx, MODULE_STATS, MODULE_STATS_BOX);
    drawSectionsBlock(ctx, SECTIONS_BOX);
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
