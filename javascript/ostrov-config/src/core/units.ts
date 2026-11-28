import archerArt from "../assets/units/archer.jpg";
import cavalryArcherArt from "../assets/units/cavalry-archer.jpg";
import cavalryLongbowmanArt from "../assets/units/cavalry-longbowman.jpg";
import cavalryMusketeerArt from "../assets/units/cavalry-musketeer.jpg";
import cavalrySlingerArt from "../assets/units/cavalry-slinger.jpg";
import crowArt from "../assets/units/crow.jpg";
import greatEagleArt from "../assets/units/great-eagle.jpg";
import griffinArt from "../assets/units/griffin.jpg";
import halberdierArt from "../assets/units/halberdier.jpg";
import knightArt from "../assets/units/knight.jpg";
import longbowmanArt from "../assets/units/longbowman.jpg";
import militiaArt from "../assets/units/militia.jpg";
import musketeerArt from "../assets/units/musketeer.jpg";
import slingerArt from "../assets/units/slinger.jpg";
import spearmanArt from "../assets/units/spearman.jpg";
import swordsmanArt from "../assets/units/swordsman.jpg";
import archerIcon from "../assets/icons/archer.png";
import cavalryIcon from "../assets/icons/cavalry.png";
import crowIcon from "../assets/icons/crow.png";
import greatEagleIcon from "../assets/icons/great-eagle.png";
import griffinIcon from "../assets/icons/griffin.png";
import halberdierIcon from "../assets/icons/halberdier.png";
import knightIcon from "../assets/icons/knight.png";
import longbowmanIcon from "../assets/icons/longbowman.png";
import militiaIcon from "../assets/icons/militia.png";
import musketeerIcon from "../assets/icons/musketeer.png";
import slingerIcon from "../assets/icons/slinger.png";
import spearmanIcon from "../assets/icons/spearman.png";
import swordsmanIcon from "../assets/icons/swordsman.png";
import type { TCombatStats, TUnit, TUnitClass, TUnitId, TUnitMovement } from "./types";

/**
 * The player's units. The combat numbers are copied from
 * `ostrov-prototype/src/core/units.ts`. Size and movement are new: the prototype
 * only knows whether a unit flies. Every stat is a whole number; see `TCombatStats`.
 */

const CLASS_LABELS: Readonly<Record<TUnitClass, string>> = {
  melee: "Ближний бой",
  ranged: "Дальний бой",
  cavalry: "Кавалерия",
  air: "Воздух",
};

const MOVEMENT_LABELS: Readonly<Record<TUnitMovement, string>> = {
  foot: "Пешком",
  mount: "Верхом",
  air: "По воздуху",
};

/**
 * The stats from the numbers of the prototype: hit damage, seconds between hits,
 * reach and speed in hex steps. The editor keeps whole numbers: hits per minute,
 * and 100 for one hex step.
 */
const stats = (
  hp: number,
  damage: number,
  cooldown: number,
  range: number,
  speed: number,
  size: number,
  movement: TUnitMovement,
): TCombatStats => ({
  damage,
  range: Math.round(range * 100),
  attackSpeed: Math.round(60 / cooldown),
  hp,
  speed: Math.round(speed * 100),
  size,
  movement,
});

const MELEE = "melee";
const RANGED = "ranged";
const CAVALRY = "cavalry";
const AIR = "air";

/* The table is wide on purpose: one row is one unit, so rows compare at a glance. */
// stats(hp, damage, cooldown s, range hexes, speed hexes/s, size, movement)
// prettier-ignore
const UNITS: readonly TUnit[] = [
  { id: "militia", label: "Ополченец", unitClass: MELEE, icon: militiaIcon, art: militiaArt, stats: stats(30, 6, 1, 1, 1.1, 20, "foot") },
  { id: "spearman", label: "Копейщик", unitClass: MELEE, icon: spearmanIcon, art: spearmanArt, stats: stats(42, 8, 0.9, 1, 1.1, 20, "foot") },
  { id: "swordsman", label: "Мечник", unitClass: MELEE, icon: swordsmanIcon, art: swordsmanArt, stats: stats(60, 12, 0.9, 1, 1.1, 20, "foot") },
  { id: "halberdier", label: "Алебардист", unitClass: MELEE, icon: halberdierIcon, art: halberdierArt, stats: stats(74, 17, 1.1, 1, 1, 20, "foot") },
  { id: "knight", label: "Рыцарь", unitClass: MELEE, icon: knightIcon, art: knightArt, stats: stats(110, 22, 1, 1, 1.2, 20, "foot") },
  { id: "slinger", label: "Пращник", unitClass: RANGED, icon: slingerIcon, art: slingerArt, stats: stats(24, 5, 1.1, 2.2, 1, 20, "foot") },
  { id: "archer", label: "Лучник", unitClass: RANGED, icon: archerIcon, art: archerArt, stats: stats(28, 7, 1.2, 3, 1, 20, "foot") },
  { id: "longbowman", label: "Длинный лучник", unitClass: RANGED, icon: longbowmanIcon, art: longbowmanArt, stats: stats(32, 10, 1.4, 4, 0.95, 20, "foot") },
  { id: "musketeer", label: "Мушкетёр", unitClass: RANGED, icon: musketeerIcon, art: musketeerArt, stats: stats(36, 19, 2.2, 3.5, 0.9, 20, "foot") },
  { id: "cavalry_slinger", label: "Конный пращник", unitClass: CAVALRY, icon: cavalryIcon, art: cavalrySlingerArt, stats: stats(44, 6, 1.1, 2.2, 2, 35, "mount") },
  { id: "cavalry_archer", label: "Конный лучник", unitClass: CAVALRY, icon: cavalryIcon, art: cavalryArcherArt, stats: stats(50, 8, 1.2, 3, 2, 35, "mount") },
  { id: "cavalry_longbowman", label: "Конный длинный лучник", unitClass: CAVALRY, icon: cavalryIcon, art: cavalryLongbowmanArt, stats: stats(56, 11, 1.4, 4, 1.9, 35, "mount") },
  { id: "cavalry_musketeer", label: "Конный мушкетёр", unitClass: CAVALRY, icon: cavalryIcon, art: cavalryMusketeerArt, stats: stats(62, 20, 2.2, 3.5, 1.9, 35, "mount") },
  { id: "crow", label: "Ворона", unitClass: AIR, icon: crowIcon, art: crowArt, stats: stats(26, 6, 0.8, 1, 2.6, 10, "air") },
  { id: "great_eagle", label: "Великий орёл", unitClass: AIR, icon: greatEagleIcon, art: greatEagleArt, stats: stats(54, 12, 0.9, 1, 2.8, 35, "air") },
  { id: "griffin", label: "Грифон", unitClass: AIR, icon: griffinIcon, art: griffinArt, stats: stats(96, 20, 1, 1, 2.5, 60, "air") },
];

const UNIT_CLASSES: readonly TUnitClass[] = ["melee", "ranged", "cavalry", "air"];

const UNIT_BY_ID = new Map(UNITS.map((unit) => [unit.id, unit]));

const getUnit = (id: TUnitId) => {
  const unit = UNIT_BY_ID.get(id);
  if (!unit) {
    throw new Error(`Unknown unit: ${id}`);
  }

  return unit;
};

const isUnitId = (value: unknown): value is TUnitId => {
  return typeof value === "string" && UNIT_BY_ID.has(value as TUnitId);
};

export { CLASS_LABELS, getUnit, isUnitId, MOVEMENT_LABELS, stats, UNIT_CLASSES, UNITS };
