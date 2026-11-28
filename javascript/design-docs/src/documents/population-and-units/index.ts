import { drawImageContain } from "../../kit/image";
import { drawBox, drawConnector, drawSheet, drawText } from "../../kit/shapes";
import { ART_ASSETS, ICON_ART, MAD_PERSON_ART } from "./art";
import { HUD_SIZE, cellRect, drawHud } from "./hud";
import { BARRACKS, FARM, ISLAND_SIZE, VILLAGE, drawIsland, hexBottom, workersPlateRect } from "./island";
import { PALETTE } from "./palette";
import { drawWrappedText } from "./text";
import {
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
} from "./widgets";
import type { TDocument, TPoint, TRect } from "../../core/types";
import type { TImageAsset } from "../../kit/image";
import type { THudState } from "./hud";

// Система населения и юнитов.
// The sheet shows the population on two phase screens of the game: build and collection.
// Each property of a unit of population is a fragment around the screens, with an arrow to its place.
// The column right of the collection screen shows how a unit of population turns mad and what the mad people do.
// All coordinates are world units.

const rightOf = (rect: TRect) => rect.x + rect.width;
const bottomOf = (rect: TRect) => rect.y + rect.height;
const middleYOf = (rect: TRect) => rect.y + rect.height / 2;

// Arrow tips stop this far from the drawing they point at.
const GAP = 8;

// ---------- Phase screens ----------

const POPULATION_HEADING_Y = 120;
// Two fragments stand above the collection screen, next to the title and the heading:
// the population hint and the food text. The taller hint sets where the screens start.
const TOP_FRAGMENTS_Y = 50;
const HINT_FRAGMENT_HEIGHT = POPULATION_TOOLTIP_SIZE.height + 36;
const TOP_FRAGMENTS_BOTTOM = TOP_FRAGMENTS_Y + HINT_FRAGMENT_HEIGHT;
const SCREEN_SIZE = { width: 1060, height: 640 };
const SCREENS_Y = TOP_FRAGMENTS_BOTTOM + 50;
const BUILD_SCREEN: TRect = { x: 80, y: SCREENS_Y, ...SCREEN_SIZE };
const COLLECT_SCREEN: TRect = { x: rightOf(BUILD_SCREEN) + 160, y: SCREENS_Y, ...SCREEN_SIZE };
// The resources block stands in the top left corner of a screen, as in the prototype.
const HUD_OFFSET = { x: 24, y: 60 };
const ISLAND_Y = 190;

const hudTopLeft = (screen: TRect): TPoint => ({ x: screen.x + HUD_OFFSET.x, y: screen.y + HUD_OFFSET.y });

// The build screen has the island in the middle.
const BUILD_ISLAND: TPoint = {
  x: BUILD_SCREEN.x + (BUILD_SCREEN.width - ISLAND_SIZE.width) / 2,
  y: BUILD_SCREEN.y + ISLAND_Y,
};
// The collection screen has the island on the left and the toxicity slot on the right.
const COLLECT_ISLAND: TPoint = { x: COLLECT_SCREEN.x + 40, y: COLLECT_SCREEN.y + ISLAND_Y };
const SLOT_MODAL: TPoint = {
  x: rightOf(COLLECT_SCREEN) - 30 - SLOT_MODAL_SIZE.width,
  y: COLLECT_SCREEN.y + 90,
};

// The resources of the build screen: only food and population are bright.
// The amounts are the starting pool of ostrov-prototype (src/core/resources.ts).
const BUILD_HUD: THudState = {
  amounts: { food: 10, wood: 12, stone: 12, population: 6, mad: 0, hammers: 6, power: 2, scouting: 2, science: 0, mana: 4 },
  bright: ["food", "population"],
};
// The collection screen after the slot: two people went mad, and the food to eat waits next to the food.
const COLLECT_HUD: THudState = {
  amounts: { ...BUILD_HUD.amounts, population: 4, mad: 2 },
  bright: ["food", "population", "mad"],
  foodPending: "−N",
};

const SCREENS: { rect: TRect; caption: string; draw: (ctx: CanvasRenderingContext2D) => void }[] = [
  {
    rect: BUILD_SCREEN,
    caption: "Фаза строительства",
    draw: (ctx) => {
      drawHud(ctx, hudTopLeft(BUILD_SCREEN), BUILD_HUD);
      // The village is selected: its panel has the population section of its fragment.
      drawIsland(ctx, BUILD_ISLAND, { selected: VILLAGE, staffed: [FARM] });
    },
  },
  {
    rect: COLLECT_SCREEN,
    caption: "Фаза сбора ресурсов",
    draw: (ctx) => {
      drawHud(ctx, hudTopLeft(COLLECT_SCREEN), COLLECT_HUD);
      // The village is selected: its panel has the section of fragment 1.
      drawIsland(ctx, COLLECT_ISLAND, { selected: VILLAGE, staffed: [FARM] });
      drawSlotModal(ctx, SLOT_MODAL);
    },
  },
];

// ---------- Fragments ----------

// A fragment: the text of one property at the top, the wireframe under it.
const CAPTION_TOP = 18;
const CAPTION_STYLE = { size: 18, weight: 600, lineHeight: 25 };
// Two lines of caption and a gap.
const CONTENT_TOP = CAPTION_TOP + CAPTION_STYLE.lineHeight * 2 + 16;
const FRAGMENT_PADDING = 20;
const FRAGMENT_BOTTOM = 20;

type TFragment = {
  rect: TRect;
  caption: string;
  contentWidth: number;
  draw: (ctx: CanvasRenderingContext2D, topLeft: TPoint) => void;
  // The arrow from the fragment to its place on a screen.
  arrow: TPoint[];
};

const fragmentHeight = (contentHeight: number) => CONTENT_TOP + contentHeight + FRAGMENT_BOTTOM;

const FRAGMENTS_Y = bottomOf(BUILD_SCREEN) + 100;
const FRAGMENT_WIDTH = 480;

// The arrows from the fragments under the screens go up to a building of the bottom row.
// An arrow that starts beside its target goes up to `turnY`, then along to the target, then up.
const upArrow = (start: TPoint, tip: TPoint, turnY?: number): TPoint[] =>
  turnY === undefined || start.x === tip.x
    ? [{ x: tip.x, y: start.y }, { x: tip.x, y: tip.y + GAP }]
    : [start, { x: start.x, y: turnY }, { x: tip.x, y: turnY }, { x: tip.x, y: tip.y + GAP }];

const SECTION_NOTE = "Секция в выбранном здании";
const SECTION_NOTE_HEIGHT = 34;

const drawSectionNote = (ctx: CanvasRenderingContext2D, topLeft: TPoint, sectionHeight: number) => {
  drawText(ctx, SECTION_NOTE, topLeft.x, topLeft.y + sectionHeight + 10, { size: 15, color: PALETTE.muted });
};

// The farm arrow ends under the workers plate: the plate hangs below the hex.
const FARM_TIP: TPoint = { x: hexBottom(BUILD_ISLAND, FARM).x, y: bottomOf(workersPlateRect(BUILD_ISLAND, FARM)) };
const BUILD_VILLAGE_TIP = hexBottom(BUILD_ISLAND, VILLAGE);
const BARRACKS_TIP = hexBottom(BUILD_ISLAND, BARRACKS);
const COLLECT_VILLAGE_TIP = hexBottom(COLLECT_ISLAND, VILLAGE);
// The shifts block points at the farm of the collection screen, under its workers plate.
const COLLECT_FARM_TIP: TPoint = {
  x: hexBottom(COLLECT_ISLAND, FARM).x,
  y: bottomOf(workersPlateRect(COLLECT_ISLAND, FARM)),
};

// Three fragments stand under the build screen in the order of their buildings in the bottom row:
// farm, village, barracks. The farm and the residents fragments stand right under their buildings.
// The barracks fragment starts further right, so its arrow turns above the fragments,
// right of the village arrow, and crosses no other arrow.
const FARM_FRAGMENT: TRect = {
  x: BUILD_SCREEN.x,
  y: FRAGMENTS_Y,
  width: FRAGMENT_WIDTH,
  height: fragmentHeight(FARM_CARD_SIZE.height),
};
const RESIDENTS_FRAGMENT: TRect = {
  x: rightOf(FARM_FRAGMENT) + 20,
  y: FRAGMENTS_Y,
  width: RESIDENTS_SECTION_SIZE.width + FRAGMENT_PADDING * 2,
  height: fragmentHeight(RESIDENTS_SECTION_SIZE.height + SECTION_NOTE_HEIGHT),
};
const BARRACKS_FRAGMENT: TRect = {
  x: rightOf(RESIDENTS_FRAGMENT) + 20,
  y: FRAGMENTS_Y,
  width: BARRACKS_CARD_SIZE.width + FRAGMENT_PADDING * 2,
  height: fragmentHeight(BARRACKS_CARD_SIZE.height),
};
const BARRACKS_TURN_Y = FRAGMENTS_Y - 40;

// The launch fragment stands under the village of the collection screen, right of the barracks fragment
// and clear of the shifts arrow to the farm.
const LAUNCH_FRAGMENT: TRect = {
  x: Math.max(COLLECT_VILLAGE_TIP.x - FRAGMENT_WIDTH / 2, rightOf(BARRACKS_FRAGMENT) + 40, COLLECT_FARM_TIP.x + 50),
  y: FRAGMENTS_Y,
  width: FRAGMENT_WIDTH,
  height: fragmentHeight(VILLAGE_SECTION_SIZE.height + SECTION_NOTE_HEIGHT),
};

// The population hint stands left of the food fragment, over the gap between the screens.
// Its arrow goes down left of the collection screen and enters the population cell from the left,
// so it does not cross the food cell above it.
const POPULATION_CELL = cellRect(hudTopLeft(COLLECT_SCREEN), "population");
const HINT_ARROW_X = COLLECT_SCREEN.x - 30;
const HINT_FRAGMENT_WIDTH = POPULATION_TOOLTIP_SIZE.width + FRAGMENT_PADDING * 2;
const HINT_FRAGMENT: TRect = {
  x: COLLECT_SCREEN.x - HINT_FRAGMENT_WIDTH,
  y: TOP_FRAGMENTS_Y,
  width: HINT_FRAGMENT_WIDTH,
  height: HINT_FRAGMENT_HEIGHT,
};

// The food fragment has only its text. It stands right above the food cell, and its arrow goes straight down.
const FOOD_CELL = cellRect(hudTopLeft(COLLECT_SCREEN), "food");
const FOOD_ARROW_X = FOOD_CELL.x + FOOD_CELL.width / 2;
const FOOD_FRAGMENT_HEIGHT = CAPTION_TOP * 2 + CAPTION_STYLE.lineHeight * 3;
const FOOD_FRAGMENT: TRect = {
  x: COLLECT_SCREEN.x + 20,
  y: TOP_FRAGMENTS_BOTTOM - FOOD_FRAGMENT_HEIGHT,
  width: 340,
  height: FOOD_FRAGMENT_HEIGHT,
};

// The column right of the collection screen is about the mad people:
// the madness fragment at the top, the mad person and the description under it.
const RIGHT_COLUMN_X = rightOf(COLLECT_SCREEN) + 80;
const RIGHT_COLUMN_WIDTH = POPULATION_TOOLTIP_SIZE.width + FRAGMENT_PADDING * 2 + 100;

// The madness arrow leaves the fragment to the left, goes down in the gap between the screen and the column,
// and enters the slot level with its madness line.
const MAD_LINE = slotMadLine(SLOT_MODAL);
const MAD_FRAGMENT: TRect = {
  x: RIGHT_COLUMN_X,
  y: SCREENS_Y,
  width: RIGHT_COLUMN_WIDTH,
  height: fragmentHeight(BECOME_MAD_SIZE.height),
};
const MAD_ARROW_X = RIGHT_COLUMN_X - 40;
// The event block ends 8 units right of the madness line.
const MAD_TIP: TPoint = { x: rightOf(MAD_LINE) + 8 + GAP, y: middleYOf(MAD_LINE) };

// The properties of a unit of population, from the user's list, word for word.
// The residents fragment is the section the user asked for later: people live in the building.
const FRAGMENTS: TFragment[] = [
  {
    rect: LAUNCH_FRAGMENT,
    caption: "появляется принудительно в здании где может располагаться население",
    contentWidth: VILLAGE_SECTION_SIZE.width,
    draw: (ctx, topLeft) => {
      drawVillageSection(ctx, topLeft);
      drawSectionNote(ctx, topLeft, VILLAGE_SECTION_SIZE.height);
    },
    arrow: upArrow({ x: COLLECT_VILLAGE_TIP.x, y: FRAGMENTS_Y }, COLLECT_VILLAGE_TIP),
  },
  {
    rect: HINT_FRAGMENT,
    caption: "",
    contentWidth: POPULATION_TOOLTIP_SIZE.width,
    draw: drawPopulationTooltip,
    arrow: [
      { x: HINT_ARROW_X, y: bottomOf(HINT_FRAGMENT) },
      { x: HINT_ARROW_X, y: middleYOf(POPULATION_CELL) },
      { x: POPULATION_CELL.x, y: middleYOf(POPULATION_CELL) },
    ],
  },
  {
    rect: FOOD_FRAGMENT,
    caption: "потребляет N количества 🍗 еды после фазы сбора ресурсов",
    contentWidth: 0,
    draw: () => {},
    arrow: [
      { x: FOOD_ARROW_X, y: bottomOf(FOOD_FRAGMENT) },
      { x: FOOD_ARROW_X, y: FOOD_CELL.y },
    ],
  },
  {
    rect: MAD_FRAGMENT,
    caption: "может превратиться в сумасшедшего навсегда",
    contentWidth: BECOME_MAD_SIZE.width,
    draw: drawBecomeMad,
    arrow: [
      { x: MAD_FRAGMENT.x, y: MAD_FRAGMENT.y + 50 },
      { x: MAD_ARROW_X, y: MAD_FRAGMENT.y + 50 },
      { x: MAD_ARROW_X, y: MAD_TIP.y },
      MAD_TIP,
    ],
  },
  {
    rect: FARM_FRAGMENT,
    caption: "назначается в здание как рабочий чтобы здание начинало приносить пользу",
    contentWidth: FARM_CARD_SIZE.width,
    draw: drawFarmCard,
    arrow: upArrow({ x: FARM_TIP.x, y: FRAGMENTS_Y }, FARM_TIP),
  },
  {
    rect: RESIDENTS_FRAGMENT,
    caption: "в здании располагается население (макс и текущее)",
    contentWidth: RESIDENTS_SECTION_SIZE.width,
    draw: (ctx, topLeft) => {
      drawResidentsSection(ctx, topLeft);
      drawSectionNote(ctx, topLeft, RESIDENTS_SECTION_SIZE.height);
    },
    arrow: upArrow({ x: BUILD_VILLAGE_TIP.x, y: FRAGMENTS_Y }, BUILD_VILLAGE_TIP),
  },
  {
    rect: BARRACKS_FRAGMENT,
    caption: "может конвертироваться в юнита в здании найма юнитов",
    contentWidth: BARRACKS_CARD_SIZE.width,
    draw: drawBarracksCard,
    arrow: upArrow({ x: BARRACKS_FRAGMENT.x + 40, y: FRAGMENTS_Y }, BARRACKS_TIP, BARRACKS_TURN_Y),
  },
];

// ---------- Notes ----------

// A note: a frame with titled groups of bullets. The texts are the user's, word for word.
type TNoteGroup = { title: string; items: string[]; columns?: number };

const NOTE_PADDING = 20;
const NOTE_TITLE_STYLE = { size: 18, weight: 700, lineHeight: 25 };
const NOTE_TEXT_STYLE = { size: 18, lineHeight: 25 };
const NOTE_ITEM_STYLE = { size: 17, lineHeight: 23 };
const NOTE_ITEM_GAP = 4;
const NOTE_COLUMN_GAP = 20;

// ---------- Shifts ----------

// The shifts block stands under the collection screen, below the fragments.
// Its arrow goes straight up to the farm of the collection screen, between the barracks and the launch fragments.
// The text wraps at draw time and takes 9 lines; the height leaves room for them.
const SHIFTS_TITLE = "Смены";
// The user's text, word for word except the typo "за власть за власть" → "за 👑 власть".
const SHIFTS_TEXT =
  'В фазу сбора ресурсов рабочие в каждом здании отрабатывают "смену". По её результатам здание производит N ресурса и может выработать некоторое количество ☣️\u00a0заражения. Была ли смена удачной или не очень, решает случай - всего существует 5 вариантов: ужасно, плохо, нормально, хорошо, отлично. На результат смены можно повлиять за 👑\u00a0власть (минимум плохо, минимум нормально, минимум хорошо, отлично)';
const SHIFTS_TEXT_WIDTH = 440;
const SHIFTS_BODY_TOP = 58;
// The scheme of the shift yield is a row under the text and the power options.
const SHIFT_YIELD_TOP = SHIFTS_BODY_TOP + 9 * NOTE_TEXT_STYLE.lineHeight + 24;
const SHIFTS_BLOCK: TRect = {
  x: COLLECT_FARM_TIP.x - 30,
  y: Math.max(bottomOf(BARRACKS_FRAGMENT), bottomOf(LAUNCH_FRAGMENT)) + 60,
  width: NOTE_PADDING * 2 + SHIFTS_TEXT_WIDTH + 30 + POWER_OPTIONS_SIZE.width,
  height: SHIFT_YIELD_TOP + SHIFT_YIELD_SIZE.height + 20,
};
const SHIFTS_ARROW = upArrow({ x: COLLECT_FARM_TIP.x, y: SHIFTS_BLOCK.y }, COLLECT_FARM_TIP);

// ---------- Negative events ----------

// The block of the negative events stands above the slot, right of the food fragment.
// The arrow goes up from the slot window to the block.
// The first group has its nine bullets in two columns, so the block fits above the screens.
const NEGATIVE_GROUPS: TNoteGroup[] = [
  {
    title: "Негативные ивенты могут аффектать ценности игрока:",
    columns: 2,
    items: [
      "все ресурсы",
      "увеличить стоимость постройки зданий",
      "увеличить стоимость технологии",
      "ослабить юнитов",
      "произвести сумасшедших",
      "дать заражение гексам",
      "прекращать работу зданий",
      "парализовать движение острова",
      "провоцировать налёт воздушных тварей",
    ],
  },
  {
    title:
      'Некоторые негативные ивенты могут создавать "глобальные негативные эффекты", что влияют на всех игроков через объекты с общим доступом:',
    items: ["местоположение на карте", "глобальные гексы"],
  },
];
const NEGATIVE_COLUMN_WIDTHS = [640, 420];
const NEGATIVE_BLOCK_HEIGHT = 226;
const NEGATIVE_BLOCK: TRect = {
  x: rightOf(FOOD_FRAGMENT) + 40,
  y: SCREENS_Y - 50 - NEGATIVE_BLOCK_HEIGHT,
  width: NOTE_PADDING * 2 + NEGATIVE_COLUMN_WIDTHS.reduce((sum, width) => sum + width, 0) + 40,
  height: NEGATIVE_BLOCK_HEIGHT,
};
const NEGATIVE_ARROW: TPoint[] = [
  { x: SLOT_MODAL.x + SLOT_MODAL_SIZE.width / 2, y: SLOT_MODAL.y },
  { x: SLOT_MODAL.x + SLOT_MODAL_SIZE.width / 2, y: bottomOf(NEGATIVE_BLOCK) + GAP },
];

// ---------- Mad people ----------

// The mad person and the description of the mad people stand right under the madness fragment.
const MAD_BLOCK_Y = bottomOf(MAD_FRAGMENT) + 40;
// The image is 541×881 px; the rect keeps its aspect.
const MAD_PICTURE_WIDTH = 300;
const MAD_PICTURE_HEIGHT = Math.round((MAD_PICTURE_WIDTH * 881) / 541);
const MAD_PICTURE: TRect = { x: RIGHT_COLUMN_X, y: MAD_BLOCK_Y, width: MAD_PICTURE_WIDTH, height: MAD_PICTURE_HEIGHT };
// The description wraps at draw time. Its three groups take about 920 units, more than the picture.
const MAD_DESCRIPTION_HEIGHT = 920;

// ---------- Description of the mad people ----------

// A description block: groups of bullets with a title each.
type TDescription = {
  // The top left corner and the width of the block.
  rect: TRect;
  groups: { title: string; items: string[] }[];
};

const ICON_SIZE = 56;
const GROUP_TITLE_STYLE = { size: 21, weight: 700, lineHeight: 28 };
const ITEM_STYLE = { size: 20, lineHeight: 29 };
const ITEM_GAP = 18;
const GROUP_GAP = 14;
const BULLET_INDENT = 22;

// The description of the mad people stands right of the mad picture, from its top.
// The user's list, word for word except the typos: "в качественно" → "в качестве",
// "общее количества" → "общего количества", the trailing ";" of the ghetto item.
// The user renamed "токсичность" to "заражение" everywhere, shortened the item about the cure,
// split the list into three groups and asked for the power emoji, as the Ostrov core cycle writes it.
// A no-break space keeps an emoji on the line of its word.
const MAD_DESCRIPTION: TDescription = {
  rect: { x: rightOf(MAD_PICTURE) + 40, y: MAD_PICTURE.y, width: 760, height: 0 },
  groups: [
    {
      title: "Описание",
      items: [
        "сумасшедшие это люди которые не сумели преодолеть невзгоды жизни и потеряли контроль над собственной волей, свалившись в нескончаемый гедонизм",
        "не могут быть излечены до конца игры",
      ],
    },
    {
      title: "Последствия (в качестве рабочего или юнита)",
      items: [
        "сумасшедший может быть назначен в производственный посёлок или призван в армию как обычный человек",
        "сумасшедший в качестве призванного юнита не будет стремиться к приказам к атаке, но будет атаковать врагов (защищать себя)",
        "сумасшедшие будут увеличивать количество вырабатываемого ☣️\u00a0заражения у гекса",
        "сумасшедшие будут добавлять зданию в котором живут фикс N ☣️\u00a0заражения",
      ],
    },
    {
      title: "Гедонистический рай",
      items: [
        'сумасшедшие самопроизвольно строят модуль "гедонистический рай" в здании где живут, который всегда даёт гексу ☣️\u00a0заражение',
        'Сумасшедшие строят модуль "гедонистический рай" по формуле (кол-во сумасшедших в здании / общего количества населения * коэффициент появления = шанс появления), если есть свободные места под модули, появляется автоматически в фазе строительства, игроку должно прийти об этом уведомление',
        '"гедонистический рай" можно разогнать за N ресурса 👑\u00a0власти',
        'можно построить "гетто киберпсихов", куда можно селить только сумасшедших; они не строят при этом гедонистический рай и вырабатывают меньше фикс ☣️\u00a0заражения',
      ],
    },
  ],
};

const SHEET: TRect = {
  x: 0,
  y: 0,
  width: Math.max(rightOf(MAD_DESCRIPTION.rect), rightOf(NEGATIVE_BLOCK)) + 80,
  height:
    Math.max(
      ...FRAGMENTS.map((fragment) => bottomOf(fragment.rect)),
      bottomOf(SHIFTS_BLOCK),
      MAD_BLOCK_Y + Math.max(MAD_PICTURE_HEIGHT, MAD_DESCRIPTION_HEIGHT),
    ) + 80,
};

// ---------- Drawing ----------

const drawHeading = (ctx: CanvasRenderingContext2D, icon: TImageAsset, text: string, x: number, y: number) => {
  const iconRect: TRect = { x, y, width: ICON_SIZE, height: ICON_SIZE };
  drawImageContain(ctx, icon, iconRect);
  drawText(ctx, text, rightOf(iconRect) + 14, middleYOf(iconRect) - 18, { size: 26, weight: 600 });
};

const drawDescription = (ctx: CanvasRenderingContext2D, description: TDescription) => {
  const { rect } = description;
  let top = rect.y;
  for (const group of description.groups) {
    top = drawWrappedText(ctx, group.title, rect.x, top, rect.width, GROUP_TITLE_STYLE) + 10;
    for (const item of group.items) {
      drawText(ctx, "•", rect.x + 4, top, ITEM_STYLE);
      top = drawWrappedText(ctx, item, rect.x + BULLET_INDENT, top, rect.width - BULLET_INDENT, ITEM_STYLE) + ITEM_GAP;
    }
    top += GROUP_GAP;
  }
};

const drawScreen = (ctx: CanvasRenderingContext2D, screen: (typeof SCREENS)[number]) => {
  drawBox(ctx, screen.rect, { width: 2.5 });
  // The caption stands right of the resources block, so the arrows down to the block do not cross it.
  drawText(ctx, screen.caption, hudTopLeft(screen.rect).x + HUD_SIZE.width + 24, screen.rect.y + 16, {
    size: 20,
    weight: 700,
  });
  screen.draw(ctx);
};

const drawFragment = (ctx: CanvasRenderingContext2D, fragment: TFragment) => {
  const { rect } = fragment;
  drawBox(ctx, rect, { color: PALETTE.muted, width: 1.5 });
  // A fragment without a caption has only its wireframe.
  if (!fragment.caption) {
    fragment.draw(ctx, { x: rect.x + (rect.width - fragment.contentWidth) / 2, y: rect.y + CAPTION_TOP });
    return;
  }
  drawWrappedText(ctx, fragment.caption, rect.x + FRAGMENT_PADDING, rect.y + CAPTION_TOP, rect.width - FRAGMENT_PADDING * 2, CAPTION_STYLE);
  fragment.draw(ctx, { x: rect.x + (rect.width - fragment.contentWidth) / 2, y: rect.y + CONTENT_TOP });
};

const drawPopulationSection = (ctx: CanvasRenderingContext2D) => {
  drawHeading(ctx, ICON_ART.population, "Единица ресурса население", BUILD_SCREEN.x, POPULATION_HEADING_Y);

  for (const screen of SCREENS) {
    drawScreen(ctx, screen);
  }
  // The build phase comes before the collection phase.
  drawConnector(
    ctx,
    [
      { x: rightOf(BUILD_SCREEN) + 14, y: middleYOf(BUILD_SCREEN) },
      { x: COLLECT_SCREEN.x - 14, y: middleYOf(COLLECT_SCREEN) },
    ],
    { width: 4 },
  );

  for (const fragment of FRAGMENTS) {
    drawFragment(ctx, fragment);
  }
  for (const fragment of FRAGMENTS) {
    drawConnector(ctx, fragment.arrow);
  }
};

// A titled group of bullets. Returns the bottom of the group.
const drawNoteGroup = (ctx: CanvasRenderingContext2D, group: TNoteGroup, x: number, y: number, width: number) => {
  const top = drawWrappedText(ctx, group.title, x, y, width, NOTE_TITLE_STYLE) + 8;
  const columns = group.columns ?? 1;
  const perColumn = Math.ceil(group.items.length / columns);
  const columnWidth = (width - NOTE_COLUMN_GAP * (columns - 1)) / columns;
  let bottom = top;
  for (let column = 0; column < columns; column++) {
    const columnX = x + column * (columnWidth + NOTE_COLUMN_GAP);
    let itemTop = top;
    for (const item of group.items.slice(column * perColumn, (column + 1) * perColumn)) {
      drawText(ctx, "•", columnX + 4, itemTop, NOTE_ITEM_STYLE);
      itemTop =
        drawWrappedText(ctx, item, columnX + BULLET_INDENT, itemTop, columnWidth - BULLET_INDENT, NOTE_ITEM_STYLE) +
        NOTE_ITEM_GAP;
    }
    bottom = Math.max(bottom, itemTop);
  }
  return bottom;
};

const drawNegativeEvents = (ctx: CanvasRenderingContext2D) => {
  drawBox(ctx, NEGATIVE_BLOCK, { color: PALETTE.muted, width: 1.5 });
  let x = NEGATIVE_BLOCK.x + NOTE_PADDING;
  NEGATIVE_GROUPS.forEach((group, index) => {
    const width = NEGATIVE_COLUMN_WIDTHS[index] ?? 0;
    drawNoteGroup(ctx, group, x, NEGATIVE_BLOCK.y + NOTE_PADDING, width);
    x += width + 40;
  });
  drawConnector(ctx, NEGATIVE_ARROW);
};

const drawShifts = (ctx: CanvasRenderingContext2D) => {
  const { x, y } = SHIFTS_BLOCK;
  drawBox(ctx, SHIFTS_BLOCK, { color: PALETTE.muted, width: 1.5 });
  drawText(ctx, SHIFTS_TITLE, x + NOTE_PADDING, y + 18, { size: 22, weight: 700 });
  drawWrappedText(ctx, SHIFTS_TEXT, x + NOTE_PADDING, y + SHIFTS_BODY_TOP, SHIFTS_TEXT_WIDTH, NOTE_TEXT_STYLE);
  drawPowerOptions(ctx, { x: x + NOTE_PADDING + SHIFTS_TEXT_WIDTH + 30, y: y + SHIFTS_BODY_TOP });
  drawShiftYield(ctx, { x: x + NOTE_PADDING, y: y + SHIFT_YIELD_TOP });
  drawConnector(ctx, SHIFTS_ARROW);
};

const drawMadSection = (ctx: CanvasRenderingContext2D) => {
  drawImageContain(ctx, MAD_PERSON_ART, MAD_PICTURE);
  drawDescription(ctx, MAD_DESCRIPTION);
};

const doc: TDocument = {
  id: "population-and-units",
  order: 4,
  title: "Ostrov 4 - Население и смены",
  description: "Население, смены и сумасшедшие",
  bounds: SHEET,
  draw: (ctx) => {
    drawSheet(ctx, SHEET);
    drawText(ctx, "Ostrov 4 - Население и смены", 50, 50, { size: 36, weight: 500 });
    drawPopulationSection(ctx);
    drawShifts(ctx);
    drawNegativeEvents(ctx);
    drawMadSection(ctx);
  },
  subscribe: (onChange) => {
    const unsubscribers = ART_ASSETS.map((asset) => asset.subscribe(onChange));
    return () => {
      for (const unsubscribe of unsubscribers) {
        unsubscribe();
      }
    };
  },
};

export { doc };
