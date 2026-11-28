import type { TBuildingId, TCost, TResourceId } from "./data";

// A mock catalogue of building modules. The fields follow «Характеристики модулей»
// (design-docs, ostrov-buildings/blocks.ts): the buildings a module fits, a bonus to the shifts,
// the mine attack level, a fixed income every turn and a fixed contamination every turn.
// A building has MODULE_SLOTS slots (island.ts); a module is built once per building.

type TModuleId =
  | "irrigation"
  | "greenhouse"
  | "drill"
  | "ore_sorter"
  | "saw_frame"
  | "drying_shed"
  | "well"
  | "watchtower"
  | "mine_field"
  | "hedonist_paradise";

type TModule = {
  id: TModuleId;
  label: string;
  // One line for the list of modules to build.
  effect: string;
  // What the module does, 1–2 sentences for its window.
  description: string;
  buildings: TBuildingId[];
  cost: TCost;
  // Added to every shift outcome of the building.
  shiftBonus?: number;
  // Added to the mine attack level of the hex.
  mineAttack?: number;
  everyTurn?: { resource: TResourceId; amount: number };
  // Contamination points the module adds to the hex every turn.
  contamination?: number;
  // A module the player cannot build: it appears by itself.
  auto?: boolean;
};

const WORKER_BUILDINGS: TBuildingId[] = ["farm", "mine", "sawmill", "masons_guild", "observatory", "university"];

const MODULES: TModule[] = [
  {
    id: "irrigation",
    label: "Оросительные каналы",
    effect: "+1 к каждой смене",
    description: "Каналы поят поле в засуху. Каждая смена фермы даёт на 1 еду больше.",
    buildings: ["farm"],
    cost: { stone: 2, wood: 1, hammers: 0 },
    shiftBonus: 1,
  },
  {
    id: "greenhouse",
    label: "Теплица",
    effect: "+1 еда каждый ход, ☣ +1",
    description: "Стекло и печка под ним. Даёт еду каждый ход без броска, но печка коптит гекс.",
    buildings: ["farm"],
    cost: { stone: 1, wood: 3, hammers: 1 },
    everyTurn: { resource: "food", amount: 1 },
    contamination: 1,
  },
  {
    id: "drill",
    label: "Бур",
    effect: "+1 к каждой смене, ☣ +1",
    description: "Паровой бур идёт глубже в породу. Каждая смена шахты даёт на 1 камень больше.",
    buildings: ["mine", "masons_guild"],
    cost: { stone: 1, wood: 1, hammers: 2 },
    shiftBonus: 1,
    contamination: 1,
  },
  {
    id: "ore_sorter",
    label: "Сортировка руды",
    effect: "+1 молоток каждый ход",
    description: "Из пустой породы выбирают годные куски. Даёт 1 молоток каждый ход без броска.",
    buildings: ["mine"],
    cost: { stone: 2, wood: 2, hammers: 0 },
    everyTurn: { resource: "hammers", amount: 1 },
  },
  {
    id: "saw_frame",
    label: "Пильная рама",
    effect: "+1 к каждой смене",
    description: "Рама пилит несколько брёвен за раз. Каждая смена лесопилки даёт на 1 дерево больше.",
    buildings: ["sawmill"],
    cost: { stone: 1, wood: 2, hammers: 1 },
    shiftBonus: 1,
  },
  {
    id: "drying_shed",
    label: "Сушильный навес",
    effect: "+1 дерево каждый ход",
    description: "Под навесом сохнет запас досок. Даёт 1 дерево каждый ход без броска.",
    buildings: ["sawmill"],
    cost: { stone: 0, wood: 3, hammers: 0 },
    everyTurn: { resource: "wood", amount: 1 },
  },
  {
    id: "well",
    label: "Колодец",
    effect: "+1 еда каждый ход",
    description: "Чистая вода для жителей. Деревня даёт 1 еду каждый ход без броска.",
    buildings: ["village"],
    cost: { stone: 2, wood: 1, hammers: 0 },
    everyTurn: { resource: "food", amount: 1 },
  },
  {
    id: "watchtower",
    label: "Сторожевая вышка",
    effect: "Уровень атаки мин +1",
    description: "Дозорный видит врага издалека и подрывает мины вовремя. Уровень атаки мин гекса растёт на 1.",
    buildings: [...WORKER_BUILDINGS, "village"],
    cost: { stone: 2, wood: 2, hammers: 1 },
    mineAttack: 1,
  },
  {
    id: "mine_field",
    label: "Минное поле",
    effect: "Уровень атаки мин +2, ☣ +1",
    description: "Мины по краю гекса. Уровень атаки мин растёт на 2, но порох травит землю.",
    buildings: [...WORKER_BUILDINGS, "village"],
    cost: { stone: 1, wood: 0, hammers: 3 },
    mineAttack: 2,
    contamination: 1,
  },
  {
    id: "hedonist_paradise",
    label: "Гедонистический рай",
    effect: "☣ +2 каждый ход",
    description:
      "Сумасшедшие строят его сами в фазе строительства, если в здании есть свободный слот. Всегда добавляет гексу заражение.",
    buildings: ["village"],
    cost: { stone: 0, wood: 0, hammers: 0 },
    contamination: 2,
    auto: true,
  },
];

const MODULE_BY_ID = Object.fromEntries(MODULES.map((module) => [module.id, module])) as Record<TModuleId, TModule>;

// The modules a building can have, the ones a player can build first.
const modulesFor = (building: TBuildingId) =>
  MODULES.filter((module) => module.buildings.includes(building)).sort((a, b) => Number(!!a.auto) - Number(!!b.auto));

// The modules a hex starts with: the island keeps only their count, so the first buildable ones stand in.
const startingModules = (building: TBuildingId, count: number): TModuleId[] =>
  modulesFor(building)
    .filter((module) => !module.auto)
    .slice(0, count)
    .map((module) => module.id);

export { MODULES, MODULE_BY_ID, modulesFor, startingModules };
export type { TModule, TModuleId };
