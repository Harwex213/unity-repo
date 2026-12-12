import { BIOMES, isBiomeId } from "./biomes";
import { BUILDINGS, getBuilding, hasShift, isBuildingId } from "./buildings";
import { readResourceId, RESOURCES } from "./resources";
import { SHIFT_IDS, ZERO_SHIFT_VALUES } from "./shifts";
import type {
  TBiomeId,
  TBuildingId,
  TBuildingLinks,
  TLinks,
  TProductionRow,
  TShiftId,
  TShiftValues,
  TYieldResourceId,
} from "./types";

/**
 * Pure operations on the links. Each one returns a new `TLinks` and leaves the
 * old one untouched, so the store can keep a plain undo-free signal.
 */

/** Shift numbers are whole and never negative. */
const normalizeNumber = (value: number) => {
  return Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
};

const updateBuilding = (
  links: TLinks,
  buildingId: TBuildingId,
  change: (building: TBuildingLinks) => TBuildingLinks,
): TLinks => {
  return { ...links, [buildingId]: change(links[buildingId]) };
};

const updateRow = (
  links: TLinks,
  buildingId: TBuildingId,
  index: number,
  change: (row: TProductionRow) => TProductionRow,
): TLinks => {
  return updateBuilding(links, buildingId, (building) => ({
    ...building,
    production: building.production.map((row, rowIndex) => (rowIndex === index ? change(row) : row)),
  }));
};

/** Keeps the order of `BIOMES`, so the file and the chips do not jump around. */
const sortBiomes = (ids: readonly TBiomeId[]) => BIOMES.map((biome) => biome.id).filter((id) => ids.includes(id));

const setBiomeAllowed = (links: TLinks, buildingId: TBuildingId, biomeId: TBiomeId, allowed: boolean) => {
  return updateBuilding(links, buildingId, (building) => {
    const others = building.biomes.filter((id) => id !== biomeId);

    return { ...building, biomes: sortBiomes(allowed ? [...others, biomeId] : others) };
  });
};

/** A new row takes the first resource the building does not give yet: 0 on every shift, any biome. */
const addProductionRow = (links: TLinks, buildingId: TBuildingId) => {
  return updateBuilding(links, buildingId, (building) => {
    const used = new Set(building.production.map((row) => row.resource));
    const resource = RESOURCES.find((item) => !used.has(item.id))?.id ?? "food";

    return {
      ...building,
      production: [...building.production, { resource, biomes: null, values: ZERO_SHIFT_VALUES }],
    };
  });
};

const removeProductionRow = (links: TLinks, buildingId: TBuildingId, index: number) => {
  return updateBuilding(links, buildingId, (building) => ({
    ...building,
    production: building.production.filter((_, rowIndex) => rowIndex !== index),
  }));
};

const setRowResource = (links: TLinks, buildingId: TBuildingId, index: number, resource: TYieldResourceId) => {
  return updateRow(links, buildingId, index, (row) => ({ ...row, resource }));
};

const setRowValue = (links: TLinks, buildingId: TBuildingId, index: number, shift: TShiftId, value: number) => {
  return updateRow(links, buildingId, index, (row) => ({
    ...row,
    values: { ...row.values, [shift]: normalizeNumber(value) },
  }));
};

/**
 * Null makes the resource come on any biome. A biome id switches that biome on or off
 * in the condition. The condition without biomes goes back to "any biome".
 */
const toggleRowBiome = (links: TLinks, buildingId: TBuildingId, index: number, biomeId: TBiomeId | null) => {
  return updateRow(links, buildingId, index, (row) => {
    if (biomeId === null) {
      return { ...row, biomes: null };
    }

    const current = row.biomes ?? [];
    const next = current.includes(biomeId) ? current.filter((id) => id !== biomeId) : [...current, biomeId];

    return { ...row, biomes: next.length === 0 ? null : sortBiomes(next) };
  });
};

const setContamination = (links: TLinks, buildingId: TBuildingId, shift: TShiftId, value: number) => {
  return updateBuilding(links, buildingId, (building) => ({
    ...building,
    contamination: { ...building.contamination, [shift]: normalizeNumber(value) },
  }));
};

/* Derived values */

const canBuildOn = (building: TBuildingLinks, biomeId: TBiomeId) => building.biomes.includes(biomeId);

const allowedBiomes = (building: TBuildingLinks) => BIOMES.filter((biome) => canBuildOn(building, biome.id));

/** The row gives its resource on the biome: the building stands there and the condition holds. */
const rowWorksOn = (building: TBuildingLinks, row: TProductionRow, biomeId: TBiomeId) => {
  return canBuildOn(building, biomeId) && (row.biomes === null || row.biomes.includes(biomeId));
};

/** The biomes where the row gives its resource. */
const rowBiomes = (building: TBuildingLinks, row: TProductionRow) => {
  return BIOMES.filter((biome) => rowWorksOn(building, row, biome.id));
};

/** The resources a building gives, each once, in the order of `RESOURCES`. */
const buildingResources = (building: TBuildingLinks): readonly TYieldResourceId[] => {
  return RESOURCES.map((resource) => resource.id).filter((id) =>
    building.production.some((row) => row.resource === id),
  );
};

/** The resources a building gives on one biome. */
const resourcesOn = (building: TBuildingLinks, biomeId: TBiomeId): readonly TYieldResourceId[] => {
  return buildingResources(building).filter((id) =>
    building.production.some((row) => row.resource === id && rowWorksOn(building, row, biomeId)),
  );
};

/* Export and import */

const LINKS_FORMAT = "ostrov-links";

/**
 * The file the editor writes. `buildings[]` has the shape of the game config.
 * The file names differ from the editor names: `validBiomesForBuilding` is `biomes`
 * of a building, `resourceId` is `resource` of a shift row.
 */
const serializeLinks = (links: TLinks) => {
  const file = {
    format: LINKS_FORMAT,
    buildings: BUILDINGS.map((info) => {
      const { id, biomes, production, contamination } = links[info.id];

      return {
        id,
        validBiomesForBuilding: biomes,
        production: production.map((row) => ({ resourceId: row.resource, biomes: row.biomes, values: row.values })),
        contamination,
      };
    }),
  };

  return `${JSON.stringify(file, null, 2)}\n`;
};

type TParseResult = { readonly ok: true; readonly links: TLinks } | { readonly ok: false; readonly error: string };

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === "object" && value !== null && !Array.isArray(value);
};

const isShiftNumber = (value: unknown): value is number => {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
};

const parseShiftValues = (value: unknown, where: string): TShiftValues => {
  if (!isRecord(value)) {
    throw new Error(`${where}: нужен объект с числом для каждой смены.`);
  }

  const result: Record<TShiftId, number> = { ...ZERO_SHIFT_VALUES };
  for (const id of SHIFT_IDS) {
    const number = value[id];
    if (!isShiftNumber(number)) {
      throw new Error(`${where}.${id}: нужно целое число от 0.`);
    }

    result[id] = number;
  }

  return result;
};

const parseBiomeList = (value: unknown, where: string): TBiomeId[] => {
  if (!Array.isArray(value)) {
    throw new Error(`${where}: нужен массив биомов.`);
  }

  for (const id of value) {
    if (!isBiomeId(id)) {
      throw new Error(`${where}: неизвестный биом ${JSON.stringify(id)}.`);
    }
  }

  return sortBiomes(value as TBiomeId[]);
};

const parseRow = (value: unknown, where: string): TProductionRow => {
  if (!isRecord(value)) {
    throw new Error(`${where}: строка смены должна быть объектом.`);
  }

  const resource = readResourceId(value.resourceId);
  if (resource === null) {
    throw new Error(`${where}.resourceId: неизвестный ресурс ${JSON.stringify(value.resourceId)}.`);
  }

  return {
    resource,
    biomes: value.biomes === null ? null : parseBiomeList(value.biomes, `${where}.biomes`),
    values: parseShiftValues(value.values, `${where}.values`),
  };
};

const parseBuilding = (value: unknown, index: number): TBuildingLinks => {
  const where = `buildings[${index}]`;
  if (!isRecord(value) || !isBuildingId(value.id)) {
    throw new Error(`${where}: неизвестное здание.`);
  }

  const id = value.id;
  const label = `${where} (${getBuilding(id).label})`;
  const biomes = parseBiomeList(value.validBiomesForBuilding, `${label}.validBiomesForBuilding`);

  // A building without a shift keeps only the allowed biomes.
  if (!hasShift(id)) {
    return { id, biomes, production: [], contamination: ZERO_SHIFT_VALUES };
  }

  if (!Array.isArray(value.production)) {
    throw new Error(`${label}: production должен быть массивом.`);
  }

  return {
    id,
    biomes,
    production: value.production.map((item, rowIndex) => parseRow(item, `${label}.production[${rowIndex}]`)),
    contamination: parseShiftValues(value.contamination, `${label}.contamination`),
  };
};

/**
 * Reads a file written by `serializeLinks`. A building missing from the file
 * keeps its links from `fallback`.
 */
const parseLinks = (text: string, fallback: TLinks): TParseResult => {
  try {
    const value: unknown = JSON.parse(text);
    if (!isRecord(value) || value.format !== LINKS_FORMAT) {
      return { ok: false, error: `Это не файл связей: нет поля "format": "${LINKS_FORMAT}".` };
    }

    if (!Array.isArray(value.buildings)) {
      return { ok: false, error: "Поле buildings должно быть массивом." };
    }

    const links: Record<TBuildingId, TBuildingLinks> = { ...fallback };
    value.buildings.forEach((item, index) => {
      const building = parseBuilding(item, index);
      links[building.id] = building;
    });

    return { ok: true, links };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
};

export {
  addProductionRow,
  allowedBiomes,
  buildingResources,
  canBuildOn,
  parseLinks,
  removeProductionRow,
  resourcesOn,
  rowBiomes,
  serializeLinks,
  setBiomeAllowed,
  setContamination,
  setRowResource,
  setRowValue,
  toggleRowBiome,
};
