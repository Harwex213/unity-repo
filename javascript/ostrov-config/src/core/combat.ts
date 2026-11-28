import { ENEMIES } from "./enemies";
import { UNITS } from "./units";
import type { TCombatStat, TCombatStats, TEnemyId, TUnitId, TUnitMovement } from "./types";

/**
 * The editable numbers of the units and the enemies, and the slider bounds of
 * every stat. Every number is whole and never negative.
 */

type TRosterId = "units" | "enemies";

type TStatBound = { readonly min: number; readonly max: number };

type TStatBounds = Readonly<Record<TCombatStat, TStatBound>>;

type TCombatData = {
  readonly units: Readonly<Record<TUnitId, TCombatStats>>;
  readonly enemies: Readonly<Record<TEnemyId, TCombatStats>>;
  /** Every roster has its own bounds: the boss needs more ХП than any unit. */
  readonly bounds: Readonly<Record<TRosterId, TStatBounds>>;
};

type TStatDef = {
  readonly stat: TCombatStat;
  readonly label: string;
  /** The value with its unit, for the card. */
  readonly text: (value: number) => string;
};

const formatHexes = (value: number) => (value / 100).toLocaleString("ru-RU", { maximumFractionDigits: 2 });

/** The order of the card. */
const STAT_DEFS: readonly TStatDef[] = [
  { stat: "damage", label: "Урон", text: (value) => `${value} за удар` },
  {
    stat: "range",
    label: "Дальность атаки",
    text: (value) => (value <= 100 ? `${value} · ближний бой` : `${value} · ${formatHexes(value)} гекса`),
  },
  { stat: "attackSpeed", label: "Скорость атаки", text: (value) => `${value} ударов в минуту` },
  { stat: "hp", label: "ХП", text: (value) => String(value) },
  {
    stat: "speed",
    label: "Скорость передвижения",
    text: (value) => `${value} в секунду · ${formatHexes(value)} гекса/с`,
  },
  { stat: "size", label: "Размер", text: (value) => `${value} · здание = 100` },
];

const COMBAT_STATS = STAT_DEFS.map((def) => def.stat);

const MOVEMENTS: readonly TUnitMovement[] = ["foot", "mount", "air"];

const UNIT_BOUNDS: TStatBounds = {
  damage: { min: 0, max: 50 },
  range: { min: 100, max: 600 },
  attackSpeed: { min: 10, max: 120 },
  hp: { min: 1, max: 200 },
  speed: { min: 0, max: 400 },
  size: { min: 1, max: 200 },
};

const ENEMY_BOUNDS: TStatBounds = { ...UNIT_BOUNDS, hp: { min: 1, max: 500 } };

const DEFAULT_COMBAT: TCombatData = {
  units: Object.fromEntries(UNITS.map((unit) => [unit.id, unit.stats])) as Record<TUnitId, TCombatStats>,
  enemies: Object.fromEntries(ENEMIES.map((enemy) => [enemy.id, enemy.stats])) as Record<TEnemyId, TCombatStats>,
  bounds: { units: UNIT_BOUNDS, enemies: ENEMY_BOUNDS },
};

const wholeNumber = (value: number) => (Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0);

const statsOf = (data: TCombatData, roster: TRosterId, id: string): TCombatStats | undefined => {
  return roster === "units" ? data.units[id as TUnitId] : data.enemies[id as TEnemyId];
};

/** Changes the stats of one unit or enemy. An unknown id changes nothing. */
const setStats = (data: TCombatData, roster: TRosterId, id: string, patch: Partial<TCombatStats>): TCombatData => {
  const current = statsOf(data, roster, id);
  if (!current) {
    return data;
  }

  const next: Record<string, unknown> = { ...current };
  for (const [key, value] of Object.entries(patch)) {
    next[key] = typeof value === "number" ? wholeNumber(value) : value;
  }

  return { ...data, [roster]: { ...data[roster], [id]: next as TCombatStats } };
};

/** The max stays at least one above the min, so a slider never collapses. */
const setBound = (data: TCombatData, roster: TRosterId, stat: TCombatStat, patch: Partial<TStatBound>): TCombatData => {
  const current = data.bounds[roster][stat];
  const min = patch.min === undefined ? current.min : wholeNumber(patch.min);
  const max = Math.max(min + 1, patch.max === undefined ? current.max : wholeNumber(patch.max));

  return {
    ...data,
    bounds: { ...data.bounds, [roster]: { ...data.bounds[roster], [stat]: { min, max } } },
  };
};

/* The file part: `combat` in the export file and in the browser copy. */

const combatToJson = (data: TCombatData) => ({
  units: UNITS.map((unit) => ({ id: unit.id, ...data.units[unit.id] })),
  enemies: ENEMIES.map((enemy) => ({ id: enemy.id, ...data.enemies[enemy.id] })),
  bounds: data.bounds,
});

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === "object" && value !== null && !Array.isArray(value);
};

const isWhole = (value: unknown): value is number => {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
};

const parseStats = (value: unknown, where: string): TCombatStats => {
  if (!isRecord(value)) {
    throw new Error(`${where}: нужен объект.`);
  }

  for (const stat of COMBAT_STATS) {
    if (!isWhole(value[stat])) {
      throw new Error(`${where}.${stat}: нужно целое число от 0.`);
    }
  }

  if (!MOVEMENTS.includes(value.movement as TUnitMovement)) {
    throw new Error(`${where}.movement: неизвестный способ передвижения ${JSON.stringify(value.movement)}.`);
  }

  return {
    damage: value.damage as number,
    range: value.range as number,
    attackSpeed: value.attackSpeed as number,
    hp: value.hp as number,
    speed: value.speed as number,
    size: value.size as number,
    movement: value.movement as TUnitMovement,
  };
};

const parseRoster = <T extends string>(
  value: unknown,
  fallback: Readonly<Record<T, TCombatStats>>,
  where: string,
): Record<T, TCombatStats> => {
  const result: Record<T, TCombatStats> = { ...fallback };
  if (value === undefined) {
    return result;
  }

  if (!Array.isArray(value)) {
    throw new Error(`${where}: нужен массив.`);
  }

  value.forEach((item, index) => {
    if (!isRecord(item) || typeof item.id !== "string" || !(item.id in fallback)) {
      throw new Error(`${where}[${index}]: неизвестный id.`);
    }

    result[item.id as T] = parseStats(item, `${where}[${index}]`);
  });

  return result;
};

const parseBounds = (value: unknown, fallback: TStatBounds, where: string): TStatBounds => {
  if (value === undefined) {
    return fallback;
  }

  if (!isRecord(value)) {
    throw new Error(`${where}: нужен объект.`);
  }

  const result: Record<TCombatStat, TStatBound> = { ...fallback };
  for (const stat of COMBAT_STATS) {
    const bound = value[stat];
    if (bound === undefined) {
      continue;
    }

    if (!isRecord(bound) || !isWhole(bound.min) || !isWhole(bound.max) || bound.max <= bound.min) {
      throw new Error(`${where}.${stat}: нужно { min, max }, целые, max больше min.`);
    }

    result[stat] = { min: bound.min, max: bound.max };
  }

  return result;
};

/** Reads `combat` of a file. A missing part keeps its value from `fallback`. Throws on a broken part. */
const parseCombat = (value: unknown, fallback: TCombatData): TCombatData => {
  if (value === undefined) {
    return fallback;
  }

  if (!isRecord(value)) {
    throw new Error("combat: нужен объект.");
  }

  const bounds = isRecord(value.bounds) ? value.bounds : {};

  return {
    units: parseRoster(value.units, fallback.units, "combat.units"),
    enemies: parseRoster(value.enemies, fallback.enemies, "combat.enemies"),
    bounds: {
      units: parseBounds(bounds.units, fallback.bounds.units, "combat.bounds.units"),
      enemies: parseBounds(bounds.enemies, fallback.bounds.enemies, "combat.bounds.enemies"),
    },
  };
};

export type { TCombatData, TRosterId, TStatBound, TStatBounds, TStatDef };
export { combatToJson, DEFAULT_COMBAT, MOVEMENTS, parseCombat, setBound, setStats, STAT_DEFS };
