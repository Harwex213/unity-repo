import { isActiveFactionId, isFactionId } from "./factions";
import { isUnitId, UNITS } from "./units";
import type { TCombatStat, TCombatStats, TFactionId, TUnitId, TUnitMovement } from "./types";

/**
 * The editable numbers of the units, and the slider bounds of every stat.
 * Every number is whole and never negative. All units share one set of bounds.
 */

type TStatBound = { readonly min: number; readonly max: number };

type TStatBounds = Readonly<Record<TCombatStat, TStatBound>>;

/** The stats of the star corners. The place on the star sets them, unless the designer overrides one. */
type TStarStat = "attackSpeed" | "hp" | "range" | "damage" | "speed";

/** How far the unit is in work. A new unit is not ready. */
type TUnitStatus = "ready" | "not_ready";

const UNIT_STATUSES: readonly TUnitStatus[] = ["ready", "not_ready"];

const UNIT_STATUS_LABELS: Readonly<Record<TUnitStatus, string>> = { ready: "ГОТОВ", not_ready: "НЕ ГОТОВ" };

const isUnitStatus = (value: unknown): value is TUnitStatus => UNIT_STATUSES.includes(value as TUnitStatus);

type TCombatData = {
  readonly units: Readonly<Record<TUnitId, TCombatStats>>;
  readonly bounds: TStatBounds;
  /** Experiment: the place on the star sets the star stats. An override keeps a stat by hand. A missing id overrides nothing. */
  readonly overrides: Readonly<Partial<Record<TUnitId, readonly TStarStat[]>>>;
  /** The faction of every unit. A unit is in one faction at a time. */
  readonly factions: Readonly<Record<TUnitId, TFactionId>>;
  readonly statuses: Readonly<Record<TUnitId, TUnitStatus>>;
  /** Whether the unit is a boss. The designer marks any unit as a boss. */
  readonly bosses: Readonly<Record<TUnitId, boolean>>;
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

const STAR_STATS: readonly TStarStat[] = ["attackSpeed", "hp", "range", "damage", "speed"];

const isStarStat = (stat: string): stat is TStarStat => STAR_STATS.includes(stat as TStarStat);

const MOVEMENTS: readonly TUnitMovement[] = ["foot", "mount", "air"];

/** The boss needs more ХП than any other unit. */
const DEFAULT_BOUNDS: TStatBounds = {
  damage: { min: 0, max: 50 },
  range: { min: 100, max: 600 },
  attackSpeed: { min: 10, max: 120 },
  hp: { min: 1, max: 500 },
  speed: { min: 0, max: 400 },
  size: { min: 1, max: 200 },
};

const DEFAULT_COMBAT: TCombatData = {
  units: Object.fromEntries(UNITS.map((unit) => [unit.id, unit.stats])) as Record<TUnitId, TCombatStats>,
  bounds: DEFAULT_BOUNDS,
  overrides: {},
  factions: Object.fromEntries(UNITS.map((unit) => [unit.id, unit.faction])) as Record<TUnitId, TFactionId>,
  statuses: Object.fromEntries(UNITS.map((unit) => [unit.id, "not_ready"])) as Record<TUnitId, TUnitStatus>,
  bosses: Object.fromEntries(UNITS.map((unit) => [unit.id, unit.raidGroup === "boss"])) as Record<TUnitId, boolean>,
};

const wholeNumber = (value: number) => (Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0);

/** Changes the stats of one unit. An unknown id changes nothing. */
const setStats = (data: TCombatData, id: TUnitId, patch: Partial<TCombatStats>): TCombatData => {
  const current = data.units[id];
  if (!current) {
    return data;
  }

  const next: Record<string, unknown> = { ...current };
  for (const [key, value] of Object.entries(patch)) {
    next[key] = typeof value === "number" ? wholeNumber(value) : value;
  }

  return { ...data, units: { ...data.units, [id]: next as TCombatStats } };
};

/** The max stays at least one above the min, so a slider never collapses. */
const setBound = (data: TCombatData, stat: TCombatStat, patch: Partial<TStatBound>): TCombatData => {
  const current = data.bounds[stat];
  const min = patch.min === undefined ? current.min : wholeNumber(patch.min);
  const max = Math.max(min + 1, patch.max === undefined ? current.max : wholeNumber(patch.max));

  return { ...data, bounds: { ...data.bounds, [stat]: { min, max } } };
};

const isOverridden = (data: TCombatData, id: TUnitId, stat: TStarStat) => {
  return data.overrides[id]?.includes(stat) ?? false;
};

/** Turns the override of one star stat on or off. */
const setOverride = (data: TCombatData, id: TUnitId, stat: TStarStat, isOn: boolean): TCombatData => {
  const current = data.overrides[id] ?? [];
  const next = STAR_STATS.filter((item) => (item === stat ? isOn : current.includes(item)));
  const overrides: Partial<Record<TUnitId, readonly TStarStat[]>> = { ...data.overrides };
  if (next.length === 0) {
    delete overrides[id];
  } else {
    overrides[id] = next;
  }

  return { ...data, overrides };
};

/** Moves one unit to `faction`. A faction in TBD takes nobody. */
const setFaction = (data: TCombatData, id: TUnitId, faction: TFactionId): TCombatData => {
  if (!isActiveFactionId(faction) || !(id in data.factions)) {
    return data;
  }

  return { ...data, factions: { ...data.factions, [id]: faction } };
};

const setStatus = (data: TCombatData, id: TUnitId, status: TUnitStatus): TCombatData => {
  if (!isUnitStatus(status) || !(id in data.statuses) || data.statuses[id] === status) {
    return data;
  }

  return { ...data, statuses: { ...data.statuses, [id]: status } };
};

const setBoss = (data: TCombatData, id: TUnitId, isBoss: boolean): TCombatData => {
  if (!(id in data.bosses) || data.bosses[id] === isBoss) {
    return data;
  }

  return { ...data, bosses: { ...data.bosses, [id]: isBoss } };
};

/* The file part: `combat` in the config version. */

/** `override` is written only when the unit has one. */
const combatToJson = (data: TCombatData) => ({
  units: UNITS.map((unit) => {
    const override = data.overrides[unit.id];
    const row = {
      id: unit.id,
      faction: data.factions[unit.id],
      status: data.statuses[unit.id],
      boss: data.bosses[unit.id],
      ...data.units[unit.id],
    };

    return override && override.length > 0 ? { ...row, override } : row;
  }),
  bounds: data.bounds,
});

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === "object" && value !== null && !Array.isArray(value);
};

const isWhole = (value: unknown): value is number => {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
};

const parseStats = (value: Record<string, unknown>, where: string): TCombatStats => {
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

const parseOverride = (value: unknown, where: string): readonly TStarStat[] => {
  if (!Array.isArray(value) || !value.every((stat) => typeof stat === "string" && isStarStat(stat))) {
    throw new Error(`${where}.override: нужен список из ${STAR_STATS.join(", ")}.`);
  }

  return STAR_STATS.filter((stat) => value.includes(stat));
};

/** Reads the rows of `combat.units` into `result`. Rows of the old `combat.enemies` use the same shape. */
const parseRows = (value: unknown, where: string, result: TCombatData): TCombatData => {
  if (value === undefined) {
    return result;
  }

  if (!Array.isArray(value)) {
    throw new Error(`${where}: нужен массив.`);
  }

  const units: Record<TUnitId, TCombatStats> = { ...result.units };
  const factions: Record<TUnitId, TFactionId> = { ...result.factions };
  const overrides: Partial<Record<TUnitId, readonly TStarStat[]>> = { ...result.overrides };
  const statuses: Record<TUnitId, TUnitStatus> = { ...result.statuses };
  const bosses: Record<TUnitId, boolean> = { ...result.bosses };
  value.forEach((item, index) => {
    const at = `${where}[${index}]`;
    if (!isRecord(item) || !isUnitId(item.id)) {
      throw new Error(`${at}: неизвестный id.`);
    }

    units[item.id] = parseStats(item, at);
    // A faction in TBD takes nobody: such a unit keeps its faction from `result`.
    if (item.faction !== undefined && !isFactionId(item.faction)) {
      throw new Error(`${at}.faction: неизвестная фракция ${JSON.stringify(item.faction)}.`);
    }
    if (isActiveFactionId(item.faction)) {
      factions[item.id] = item.faction;
    }

    if (item.status !== undefined) {
      if (!isUnitStatus(item.status)) {
        throw new Error(`${at}.status: нужно ${UNIT_STATUSES.join(" или ")}.`);
      }
      statuses[item.id] = item.status;
    }

    if (item.boss !== undefined) {
      if (typeof item.boss !== "boolean") {
        throw new Error(`${at}.boss: нужно true или false.`);
      }
      bosses[item.id] = item.boss;
    }

    const override = item.override === undefined ? [] : parseOverride(item.override, at);
    if (override.length > 0) {
      overrides[item.id] = override;
    } else {
      delete overrides[item.id];
    }
  });

  return { ...result, units, factions, overrides, statuses, bosses };
};

const parseBound = (value: unknown, where: string): TStatBound => {
  if (!isRecord(value) || !isWhole(value.min) || !isWhole(value.max) || value.max <= value.min) {
    throw new Error(`${where}: нужно { min, max }, целые, max больше min.`);
  }

  return { min: value.min, max: value.max };
};

/**
 * Reads `combat.bounds`. The old file keeps two sets, `units` and `enemies`:
 * the shared bound takes the smaller min and the bigger max of the two.
 */
const parseBounds = (value: unknown, fallback: TStatBounds): TStatBounds => {
  if (!isRecord(value)) {
    return fallback;
  }

  const isOld = isRecord(value.units) || isRecord(value.enemies);
  const result: Record<TCombatStat, TStatBound> = { ...fallback };
  for (const stat of COMBAT_STATS) {
    if (!isOld) {
      if (value[stat] !== undefined) {
        result[stat] = parseBound(value[stat], `combat.bounds.${stat}`);
      }
      continue;
    }

    const parts = (["units", "enemies"] as const).flatMap((roster) => {
      const set = value[roster];
      return isRecord(set) && set[stat] !== undefined ? [parseBound(set[stat], `combat.bounds.${roster}.${stat}`)] : [];
    });
    if (parts.length > 0) {
      result[stat] = {
        min: Math.min(...parts.map((part) => part.min)),
        max: Math.max(...parts.map((part) => part.max)),
      };
    }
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

  let result: TCombatData = { ...fallback, bounds: parseBounds(value.bounds, fallback.bounds) };
  result = parseRows(value.units, "combat.units", result);
  // The old file keeps the enemies apart. They are units now.
  result = parseRows(value.enemies, "combat.enemies", result);

  return result;
};

export type { TCombatData, TStarStat, TStatBound, TStatBounds, TStatDef, TUnitStatus };
export {
  combatToJson,
  DEFAULT_COMBAT,
  isOverridden,
  isStarStat,
  MOVEMENTS,
  parseCombat,
  setBoss,
  setBound,
  setFaction,
  setOverride,
  setStats,
  setStatus,
  STAR_STATS,
  STAT_DEFS,
  UNIT_STATUS_LABELS,
  UNIT_STATUSES,
};
