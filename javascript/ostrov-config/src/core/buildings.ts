import artilleryTowerIcon from "../assets/icons/artillery-tower.png";
import barricadesIcon from "../assets/icons/barricades.png";
import converterIcon from "../assets/icons/converter.png";
import cyberpsychoGhettoIcon from "../assets/icons/cyberpsycho-ghetto.png";
import electricStationIcon from "../assets/icons/electric-station.png";
import farmIcon from "../assets/icons/farm.png";
import forgeIcon from "../assets/icons/forge.png";
import masonsGuildIcon from "../assets/icons/masons-guild.png";
import mineIcon from "../assets/icons/mine.png";
import observatoryIcon from "../assets/icons/observatory.png";
import sawmillIcon from "../assets/icons/sawmill.png";
import survivorsOutpostIcon from "../assets/icons/survivors-outpost.png";
import universityIcon from "../assets/icons/university.png";
import villageIcon from "../assets/icons/village.png";
import waterTowerIcon from "../assets/icons/water-tower.png";
import { BIOMES } from "./biomes";
import { shiftValues, ZERO_SHIFT_VALUES } from "./shifts";
import type {
  TBiomeId,
  TBuildingId,
  TBuildingInfo,
  TBuildingLinks,
  TLinks,
  TShiftValues,
  TYieldResourceId,
} from "./types";

/** The order follows the design map. The list in the UI sorts the buildings by name. */
const BUILDINGS: readonly TBuildingInfo[] = [
  {
    id: "survivors_outpost",
    label: "Форпост выживших",
    art: survivorsOutpostIcon,
    intention: "Самое простое здание в начале, которое даёт ресурс в зависимости от биома.",
    hasShift: true,
  },
  { id: "farm", label: "Ферма", art: farmIcon, intention: "Здание на производство еды.", hasShift: true },
  {
    id: "water_tower",
    label: "Водонапорная башня",
    art: waterTowerIcon,
    intention: "Здание, что усиливает производство еды у зданий рядом.",
    hasShift: false,
  },
  {
    id: "forge",
    label: "Кузница",
    art: forgeIcon,
    intention: "Здание, что усиливает производство дерева, камня и механизмов у зданий рядом.",
    hasShift: false,
  },
  { id: "village", label: "Деревня", art: villageIcon, intention: "Здание на население.", hasShift: true },
  { id: "mine", label: "Рудник", art: mineIcon, intention: "Здание на производство камня.", hasShift: true },
  { id: "sawmill", label: "Лесопилка", art: sawmillIcon, intention: "Здание на производство дерева.", hasShift: true },
  {
    id: "masons_guild",
    label: "Гильдия масонов",
    art: masonsGuildIcon,
    intention: "Здание на производство механизмов.",
    hasShift: true,
  },
  {
    id: "electric_station",
    label: "Электростанция",
    art: electricStationIcon,
    intention: "Здание на производство электричества.",
    hasShift: true,
  },
  {
    id: "university",
    label: "Университет",
    art: universityIcon,
    intention: "Здание на производство науки.",
    hasShift: true,
  },
  {
    id: "observatory",
    label: "Обсерватория",
    art: observatoryIcon,
    intention: "Здание, что усиливает производство науки и маны у зданий рядом.",
    hasShift: false,
  },
  {
    id: "converter",
    label: "Центральный конвертер",
    art: converterIcon,
    intention: "Здание на производство маны.",
    hasShift: true,
  },
  {
    id: "artillery_tower",
    label: "Артиллерийская башня",
    art: artilleryTowerIcon,
    intention: "Здание на дальнобойную защиту.",
    hasShift: false,
  },
  {
    id: "barricades",
    label: "Заграждения",
    art: barricadesIcon,
    intention: "Здание на пассивную защиту: мины или ежи, которые затрудняют передвижение.",
    hasShift: false,
  },
  {
    id: "cyberpsycho_ghetto",
    label: "Гетто киберпсихов",
    art: cyberpsychoGhettoIcon,
    intention:
      "Здание, где сумасшедшие живут отдельно: там они не строят «Гедонистический рай» и дают меньше токсичности.",
    hasShift: true,
  },
];

const BUILDING_BY_ID = new Map(BUILDINGS.map((building) => [building.id, building]));

const getBuilding = (id: TBuildingId) => {
  const building = BUILDING_BY_ID.get(id);
  if (!building) {
    throw new Error(`Unknown building: ${id}`);
  }

  return building;
};

const isBuildingId = (value: unknown): value is TBuildingId => {
  return typeof value === "string" && BUILDING_BY_ID.has(value as TBuildingId);
};

const hasShift = (id: TBuildingId) => getBuilding(id).hasShift;

/** A resource on every biome that hosts the building. */
const row = (resource: TYieldResourceId, values: TShiftValues, biomes: readonly TBiomeId[] | null = null) => ({
  resource,
  biomes,
  values,
});

/**
 * Village, masons guild and university share the numbers; only the resource differs.
 * The cyberpsycho ghetto copies them too, until it gets its own numbers.
 */
const settlementLinks = (id: TBuildingId, resource: TYieldResourceId): TBuildingLinks => ({
  id,
  biomes: ["grassland", "plains", "desert", "tundra", "polar_desert", "swamp", "badlands", "cliffs"],
  production: [row(resource, shiftValues(1, 1, 2, 2, 3))],
  contamination: shiftValues(0, 1, 2, 2, 3),
});

/** A building without a work shift: the listed biomes allow it. */
const noShiftLinks = (id: TBuildingId, biomes: readonly TBiomeId[]): TBuildingLinks => ({
  id,
  biomes,
  production: [],
  contamination: ZERO_SHIFT_VALUES,
});

const ALL_BIOME_IDS = BIOMES.map((biome) => biome.id);

/** The survivors outpost gives the resource the biome is known for. */
const OUTPOST_FOOD_BIOMES: readonly TBiomeId[] = ["grassland", "plains", "savanna", "swamp", "tundra"];
const OUTPOST_WOOD_BIOMES: readonly TBiomeId[] = ["forrest", "rainforest", "taiga"];
const OUTPOST_STONE_BIOMES = ALL_BIOME_IDS.filter(
  (id) => !OUTPOST_FOOD_BIOMES.includes(id) && !OUTPOST_WOOD_BIOMES.includes(id),
);

/**
 * Draft numbers. They come from the old dice of `javascript/ostrov-prototype`:
 * four base faces and the middle biome face, sorted from the smallest to the biggest.
 * The editor starts from them, and "Сбросить" returns to them.
 */
const DEFAULT_LINKS: TLinks = {
  survivors_outpost: {
    id: "survivors_outpost",
    biomes: ALL_BIOME_IDS,
    production: [
      row("food", shiftValues(1, 1, 2, 2, 3), OUTPOST_FOOD_BIOMES),
      row("wood", shiftValues(1, 1, 2, 2, 3), OUTPOST_WOOD_BIOMES),
      row("stone", shiftValues(1, 1, 2, 2, 3), OUTPOST_STONE_BIOMES),
    ],
    contamination: ZERO_SHIFT_VALUES,
  },
  farm: {
    id: "farm",
    biomes: ["grassland", "plains", "tundra", "swamp", "hills"],
    production: [row("food", shiftValues(1, 3, 3, 3, 5))],
    contamination: shiftValues(0, 0, 0, 0, 1),
  },
  water_tower: noShiftLinks("water_tower", [
    "grassland",
    "plains",
    "savanna",
    "swamp",
    "tundra",
    "hills",
    "forrest",
    "rainforest",
  ]),
  forge: noShiftLinks("forge", [
    "hills",
    "mountains",
    "forrest",
    "taiga",
    "plains",
    "grassland",
    "cliffs",
    "crater",
    "badlands",
    "volcano",
  ]),
  village: settlementLinks("village", "population"),
  mine: {
    id: "mine",
    biomes: ["mountains", "volcano", "crater", "cliffs", "swamp"],
    production: [row("stone", shiftValues(1, 3, 3, 4, 5))],
    contamination: shiftValues(0, 1, 1, 2, 3),
  },
  sawmill: {
    id: "sawmill",
    biomes: ["forrest", "savanna", "rainforest", "taiga"],
    production: [row("wood", shiftValues(1, 3, 3, 5, 5))],
    contamination: shiftValues(0, 1, 2, 2, 3),
  },
  masons_guild: settlementLinks("masons_guild", "mechanisms"),
  electric_station: {
    id: "electric_station",
    biomes: ["plains", "grassland", "hills", "mountains", "cliffs", "desert", "tundra", "volcano"],
    production: [row("electricity", shiftValues(1, 2, 2, 3, 3))],
    contamination: shiftValues(1, 1, 1, 2, 3),
  },
  university: settlementLinks("university", "science"),
  observatory: noShiftLinks("observatory", [
    "hills",
    "mountains",
    "cliffs",
    "desert",
    "polar_desert",
    "tundra",
    "plains",
    "grassland",
  ]),
  converter: {
    id: "converter",
    biomes: ALL_BIOME_IDS,
    production: [row("mana", shiftValues(1, 2, 2, 2, 3))],
    contamination: ZERO_SHIFT_VALUES,
  },
  artillery_tower: noShiftLinks("artillery_tower", ALL_BIOME_IDS),
  barricades: noShiftLinks("barricades", ALL_BIOME_IDS),
  cyberpsycho_ghetto: settlementLinks("cyberpsycho_ghetto", "mechanisms"),
};

export { BUILDINGS, DEFAULT_LINKS, getBuilding, hasShift, isBuildingId };
