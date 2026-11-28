import type { TGlyphName } from "../common/glyphs";

// Game data for realistic content, copied from ostrov-prototype/src/core (biomes.ts, buildings.ts,
// stronghold.ts, resources.ts, factions.ts). Never imported across packages.

// ---------- Contamination ----------

// Every hex holds at most CONTAMINATION_MAX points of contamination, the same for every biome.
// A hex shows its contamination as «☣ X/20», never in percent.
const CONTAMINATION_MAX = 20;
// Above this value food does not grow on the hex.
const CONTAMINATION_NO_FOOD = CONTAMINATION_MAX / 2;

// The island flask: points of contamination of the whole island, with marks at 250, 500 and 800.
const FLASK_MAX = 1000;
const FLASK_MARKS = [250, 500, 800];
const flaskZone = (value: number) => {
  if (value < 250) return "Нет последствий";
  if (value < 500) return "Малые";
  if (value < 800) return "Значительные";
  return "Катастрофические";
};

// ---------- Resources ----------

type TResourceId =
  | "food"
  | "wood"
  | "stone"
  | "population"
  | "mad"
  | "hammers"
  | "power"
  | "scouting"
  | "science"
  | "mana";

type TResource = { id: TResourceId; label: string; hint: string; glyph: TGlyphName };

const RESOURCES: Record<TResourceId, TResource> = {
  food: { id: "food", label: "Еда", hint: "Кормит население и сумасшедших", glyph: "food" },
  wood: { id: "wood", label: "Дерево", hint: "Даёт здания", glyph: "wood" },
  stone: { id: "stone", label: "Камень", hint: "Даёт здания", glyph: "stone" },
  population: { id: "population", label: "Свободные жители", hint: "Работают в зданиях и служат в армии", glyph: "population" },
  mad: { id: "mad", label: "Сумасшедшие", hint: "Не работают, съедают еду", glyph: "mad" },
  hammers: { id: "hammers", label: "Молотки", hint: "Даёт здания", glyph: "hammers" },
  power: { id: "power", label: "Власть", hint: "Меняет выпавшую грань здания", glyph: "power" },
  scouting: { id: "scouting", label: "Разведка", hint: "Платит за открытие гексов на карте мира", glyph: "scouting" },
  science: { id: "science", label: "Наука", hint: "Даёт технологии", glyph: "science" },
  mana: { id: "mana", label: "Мана", hint: "Даёт активные навыки в бою", glyph: "mana" },
};

const MAIN_RESOURCES: TResourceId[] = ["food", "wood", "stone", "population", "mad", "hammers"];
const SPECIAL_RESOURCES: TResourceId[] = ["power", "scouting", "science", "mana"];

type TPool = Record<TResourceId, number>;

const STARTING_POOL: TPool = {
  food: 10,
  wood: 6,
  stone: 5,
  population: 2,
  mad: 0,
  hammers: 3,
  power: 1,
  scouting: 2,
  science: 0,
  mana: 4,
};

// ---------- Biomes ----------

type TBiomeId =
  | "grassland"
  | "plains"
  | "forrest"
  | "taiga"
  | "tundra"
  | "swamp"
  | "hills"
  | "mountains"
  | "cliffs";

type TBiome = { id: TBiomeId; label: string; description: string };

const BIOMES: Record<TBiomeId, TBiome> = {
  grassland: {
    id: "grassland",
    label: "Умеренные луга",
    description: "Жирная трава по пояс и ровная почва. Здесь растёт всё, и людям тут хорошо живётся.",
  },
  plains: {
    id: "plains",
    label: "Равнина",
    description: "Сухая ровная степь. Родит скупо, зато на ней легко строить что угодно.",
  },
  forrest: { id: "forrest", label: "Лес", description: "Прямые стволы в два обхвата. Главный источник дерева на острове." },
  taiga: { id: "taiga", label: "Хвойный лес", description: "Смолистые ели на вечной мерзлоте. Ровный, надёжный лесоповал." },
  tundra: { id: "tundra", label: "Тундра", description: "Мох, лишайник и ветер. Людям тут тяжело, но жить можно." },
  swamp: {
    id: "swamp",
    label: "Болото",
    description: "Тёплая жижа, мошка и пузыри газа. Отдаёт много и травит сильнее всего.",
  },
  hills: { id: "hills", label: "Холмы", description: "Пологие склоны с хорошей землёй в распадках." },
  mountains: { id: "mountains", label: "Горы", description: "Серый камень и снег на макушках. Лучшая порода на острове." },
  cliffs: { id: "cliffs", label: "Утёсы", description: "Обрыв по краю острова. Камень рядом, места мало." },
};

// ---------- Buildings ----------

type TBuildingId =
  | "stronghold"
  | "farm"
  | "mine"
  | "sawmill"
  | "village"
  | "masons_guild"
  | "observatory"
  | "university"
  | "converter";

// A face of the die: `amount` of `resource`, and `contamination` points the face adds to the hex.
type TFace = { resource: TResourceId; amount: number; contamination: number };
type TCost = { stone: number; wood: number; hammers: number };

// The sections a building window shows, in this order.
type TSectionId =
  | "modules"
  | "launch"
  | "workers"
  | "population"
  | "army"
  | "resources"
  | "passiveDefense"
  | "activeDefense"
  | "soilCleanse";

type TBuilding = {
  id: TBuildingId;
  label: string;
  glyph: TGlyphName;
  yields: TResourceId;
  hp: number;
  cost: TCost;
  baseFaces: TFace[];
  biomeFaces: Partial<Record<TBiomeId, TFace>>;
  sections: TSectionId[];
  // The work shift outcomes from the best to the worst: the resource and the contamination.
  shifts: { amount: number; contamination: number }[];
  // What the building pays every turn without a roll.
  everyTurn: { resource: TResourceId; amount: number; contamination: number };
  manualLaunch?: boolean;
  trophy?: boolean;
};

const face = (resource: TResourceId, amount: number, contamination: number): TFace => ({ resource, amount, contamination });

const settlementBaseFaces = (resource: TResourceId) => [
  face(resource, 1, 0),
  face(resource, 2, 2),
  face(resource, 3, 3),
  face(resource, 1, 1),
];
const settlementBiomeFaces = (resource: TResourceId): Partial<Record<TBiomeId, TFace>> => ({
  grassland: face(resource, 3, 1),
  plains: face(resource, 2, 1),
  tundra: face(resource, 2, 2),
  swamp: face(resource, 2, 3),
  cliffs: face(resource, 1, 0),
});

const BIG_SHIFTS = [
  { amount: 5, contamination: 0 },
  { amount: 4, contamination: 1 },
  { amount: 3, contamination: 2 },
  { amount: 2, contamination: 3 },
  { amount: 1, contamination: 4 },
];
const SMALL_SHIFTS = [
  { amount: 3, contamination: 0 },
  { amount: 3, contamination: 1 },
  { amount: 2, contamination: 2 },
  { amount: 1, contamination: 3 },
  { amount: 1, contamination: 4 },
];

const WORKER_SECTIONS: TSectionId[] = ["modules", "workers", "resources", "passiveDefense"];

const BUILDINGS: Record<TBuildingId, TBuilding> = {
  stronghold: {
    id: "stronghold",
    label: "Твердыня",
    glyph: "stronghold",
    yields: "power",
    hp: 400,
    cost: { stone: 0, wood: 0, hammers: 0 },
    baseFaces: [face("wood", 3, 3), face("stone", 3, 3), face("food", 3, 3), face("hammers", 2, 2)],
    biomeFaces: {},
    sections: ["army", "resources", "activeDefense", "soilCleanse"],
    shifts: [],
    everyTurn: { resource: "power", amount: 1, contamination: 0 },
  },
  farm: {
    id: "farm",
    label: "Ферма",
    glyph: "farm",
    yields: "food",
    hp: 120,
    cost: { stone: 1, wood: 3, hammers: 1 },
    baseFaces: [face("food", 1, 5), face("food", 5, 3), face("food", 3, 0), face("food", 3, 3)],
    biomeFaces: {
      grassland: face("food", 4, 1),
      plains: face("food", 2, 0),
      tundra: face("food", 2, 0),
      swamp: face("food", 5, 3),
      hills: face("food", 3, 1),
    },
    sections: WORKER_SECTIONS,
    shifts: BIG_SHIFTS,
    everyTurn: { resource: "food", amount: 1, contamination: 1 },
  },
  mine: {
    id: "mine",
    label: "Рудник",
    glyph: "mine",
    yields: "stone",
    hp: 180,
    cost: { stone: 3, wood: 2, hammers: 2 },
    baseFaces: [face("stone", 1, 0), face("stone", 5, 3), face("stone", 3, 2), face("stone", 3, 1)],
    biomeFaces: { mountains: face("stone", 7, 3), cliffs: face("stone", 4, 1), swamp: face("stone", 2, 1) },
    sections: WORKER_SECTIONS,
    shifts: BIG_SHIFTS,
    everyTurn: { resource: "stone", amount: 1, contamination: 1 },
  },
  sawmill: {
    id: "sawmill",
    label: "Лесопилка",
    glyph: "sawmill",
    yields: "wood",
    hp: 120,
    cost: { stone: 2, wood: 3, hammers: 1 },
    baseFaces: [face("wood", 1, 0), face("wood", 5, 3), face("wood", 3, 2), face("wood", 3, 1)],
    biomeFaces: { forrest: face("wood", 5, 1), taiga: face("wood", 5, 2) },
    sections: WORKER_SECTIONS,
    shifts: BIG_SHIFTS,
    everyTurn: { resource: "wood", amount: 1, contamination: 1 },
  },
  village: {
    id: "village",
    label: "Деревня",
    glyph: "village",
    yields: "population",
    hp: 150,
    cost: { stone: 3, wood: 3, hammers: 1 },
    baseFaces: settlementBaseFaces("population"),
    biomeFaces: settlementBiomeFaces("population"),
    sections: ["modules", "launch", "population", "resources", "passiveDefense"],
    shifts: SMALL_SHIFTS,
    everyTurn: { resource: "population", amount: 1, contamination: 1 },
    manualLaunch: true,
  },
  masons_guild: {
    id: "masons_guild",
    label: "Гильдия масонов",
    glyph: "masons_guild",
    yields: "hammers",
    hp: 150,
    cost: { stone: 4, wood: 2, hammers: 2 },
    baseFaces: settlementBaseFaces("hammers"),
    biomeFaces: settlementBiomeFaces("hammers"),
    sections: WORKER_SECTIONS,
    shifts: SMALL_SHIFTS,
    everyTurn: { resource: "hammers", amount: 1, contamination: 1 },
  },
  observatory: {
    id: "observatory",
    label: "Обсерватория",
    glyph: "observatory",
    yields: "scouting",
    hp: 130,
    cost: { stone: 3, wood: 3, hammers: 3 },
    baseFaces: settlementBaseFaces("scouting"),
    biomeFaces: settlementBiomeFaces("scouting"),
    sections: WORKER_SECTIONS,
    shifts: SMALL_SHIFTS,
    everyTurn: { resource: "scouting", amount: 1, contamination: 1 },
  },
  university: {
    id: "university",
    label: "Университет",
    glyph: "university",
    yields: "science",
    hp: 160,
    cost: { stone: 4, wood: 4, hammers: 3 },
    baseFaces: settlementBaseFaces("science"),
    biomeFaces: settlementBiomeFaces("science"),
    sections: WORKER_SECTIONS,
    shifts: SMALL_SHIFTS,
    everyTurn: { resource: "science", amount: 1, contamination: 1 },
  },
  converter: {
    id: "converter",
    label: "Центральный конвертер",
    glyph: "converter",
    yields: "mana",
    hp: 300,
    cost: { stone: 10, wood: 10, hammers: 6 },
    baseFaces: [face("mana", 1, 0), face("mana", 2, 0), face("mana", 3, 0), face("mana", 2, 0)],
    biomeFaces: Object.fromEntries(Object.keys(BIOMES).map((id) => [id, face("mana", 2, 0)])),
    sections: ["resources"],
    shifts: [],
    everyTurn: { resource: "mana", amount: 1, contamination: 0 },
    trophy: true,
  },
};

// The eight cards of the building panel, in the order of the spec.
const BUILDING_BAR: TBuildingId[] = [
  "farm",
  "mine",
  "sawmill",
  "village",
  "masons_guild",
  "observatory",
  "university",
  "converter",
];

const canBuildOn = (building: TBuilding, biome: TBiomeId) =>
  building.id !== "stronghold" && building.biomeFaces[biome] !== undefined;

const facesOn = (building: TBuilding, biome: TBiomeId): TFace[] => {
  const extra = building.biomeFaces[biome];
  return extra ? [...building.baseFaces, extra] : building.baseFaces;
};

const averageAmount = (faces: TFace[]) =>
  faces.length === 0 ? 0 : faces.reduce((sum, item) => sum + item.amount, 0) / faces.length;

// The regular buildings a biome can host, the richest die first.
const buildingsForBiome = (biome: TBiomeId) =>
  BUILDING_BAR.map((id) => BUILDINGS[id])
    .filter((building) => !building.trophy && canBuildOn(building, biome))
    .sort((a, b) => averageAmount(facesOn(b, biome)) - averageAmount(facesOn(a, biome)));

const canAfford = (pool: TPool, cost: TCost) =>
  pool.stone >= cost.stone && pool.wood >= cost.wood && pool.hammers >= cost.hammers;

const SHIFT_NAMES = ["отличная", "хорошая", "обычная", "плохая", "крайне плохая"];

// ---------- Factions ----------

type TFaction = { id: string; name: string; tagline: string; strength: string; weakness: string; letter: string };

const FACTIONS: TFaction[] = [
  {
    id: "children_of_roots",
    name: "Дети Корней",
    tagline: "Союз независимых племён",
    strength: "численность",
    weakness: "примитивное оружие и отсутствие тяжёлых укреплений",
    letter: "К",
  },
  {
    id: "azure_concordat",
    name: "Лазурный Конкордат",
    tagline: "Федерация портовых городов",
    strength: "деньги, флот и дипломатия",
    weakness: "слабая сухопутная армия и зависимость от портов",
    letter: "Л",
  },
  {
    id: "iron_frontier",
    name: "Железный Предел",
    tagline: "Государство шахтёров и заводов",
    strength: "производство, укрепления и тяжёлая армия",
    weakness: "нехватка еды, медленное перемещение и загрязнение земель",
    letter: "Ж",
  },
  {
    id: "white_spark",
    name: "Белая Искра",
    tagline: "Союз учёных и исследователей",
    strength: "технологии, разведка и особые устройства",
    weakness: "малое население и дорогое производство",
    letter: "Б",
  },
  {
    id: "crimson_tide",
    name: "Алый Прилив",
    tagline: "Совет пиратских капитанов",
    strength: "мобильность, грабежи и внезапные атаки",
    weakness: "плохая дисциплина, слабые города и внутренние конфликты",
    letter: "А",
  },
  {
    id: "helios",
    name: "Гелиос",
    tagline: "Остров-город под властью ИИ",
    strength: "абсолютно всё — технологии, оборона и армия",
    weakness: "зависимость от единого энергетического ядра и центрального ИИ",
    letter: "Г",
  },
];

const PLAYER_NAMES = ["Вы", "Соперник 1", "Соперник 2", "Соперник 3"];

export {
  BIOMES,
  BUILDINGS,
  BUILDING_BAR,
  CONTAMINATION_MAX,
  CONTAMINATION_NO_FOOD,
  FACTIONS,
  FLASK_MARKS,
  FLASK_MAX,
  MAIN_RESOURCES,
  PLAYER_NAMES,
  RESOURCES,
  SHIFT_NAMES,
  SPECIAL_RESOURCES,
  STARTING_POOL,
  buildingsForBiome,
  canAfford,
  canBuildOn,
  facesOn,
  flaskZone,
};
export type { TBiomeId, TBuilding, TBuildingId, TCost, TFace, TPool, TResourceId, TSectionId };
