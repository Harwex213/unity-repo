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
import batArt from "../assets/enemies/bat.jpg";
import boneKingArt from "../assets/enemies/bone-king.jpg";
import leechArt from "../assets/enemies/leech.jpg";
import mothArt from "../assets/enemies/moth.jpg";
import nightMotherArt from "../assets/enemies/night-mother.jpg";
import ogreArt from "../assets/enemies/ogre.jpg";
import plagueLordArt from "../assets/enemies/plague-lord.jpg";
import skeletonArt from "../assets/enemies/skeleton.jpg";
import spiderArt from "../assets/enemies/spider.jpg";
import swampLeviathanArt from "../assets/enemies/swamp-leviathan.jpg";
import swarmMotherArt from "../assets/enemies/swarm-mother.jpg";
import vampireArt from "../assets/enemies/vampire.jpg";
import witchArt from "../assets/enemies/witch.jpg";
import wolfArt from "../assets/enemies/wolf.jpg";
import zombieArt from "../assets/enemies/zombie.jpg";
import batIcon from "../assets/icons/bat.png";
import boneKingIcon from "../assets/icons/bone-king.png";
import leechIcon from "../assets/icons/leech.png";
import mothIcon from "../assets/icons/moth.png";
import nightMotherIcon from "../assets/icons/night-mother.png";
import ogreIcon from "../assets/icons/ogre.png";
import plagueLordIcon from "../assets/icons/plague-lord.png";
import skeletonIcon from "../assets/icons/skeleton.png";
import spiderIcon from "../assets/icons/spider.png";
import swampLeviathanIcon from "../assets/icons/swamp-leviathan.png";
import swarmMotherIcon from "../assets/icons/swarm-mother.png";
import vampireIcon from "../assets/icons/vampire.png";
import witchIcon from "../assets/icons/witch.png";
import wolfIcon from "../assets/icons/wolf.png";
import zombieIcon from "../assets/icons/zombie.png";
import sentinelDroneArt from "../assets/units/sentinel-drone.jpg";
import sentinelDroneIcon from "../assets/icons/sentinel-drone.png";
import assaultAndroidArt from "../assets/units/assault-android.jpg";
import assaultAndroidIcon from "../assets/icons/assault-android.png";
import pulseTrooperArt from "../assets/units/pulse-trooper.jpg";
import pulseTrooperIcon from "../assets/icons/pulse-trooper.png";
import aegisGuardianArt from "../assets/units/aegis-guardian.jpg";
import aegisGuardianIcon from "../assets/icons/aegis-guardian.png";
import hoverSkimmerArt from "../assets/units/hover-skimmer.jpg";
import hoverSkimmerIcon from "../assets/icons/hover-skimmer.png";
import solarInterceptorArt from "../assets/units/solar-interceptor.jpg";
import solarInterceptorIcon from "../assets/icons/solar-interceptor.png";
import type { TCombatStats, TRaidGroup, TUnit, TUnitClass, TUnitId, TUnitMovement } from "./types";

/**
 * Every unit: the old player units, the creatures of the wild islands (the faction
 * Твари) and the six units of Гелиос (new, not from the prototype). The combat numbers are copied from `ostrov-prototype/src/core/units.ts`.
 * Size and movement are new: the prototype only knows whether a unit flies.
 * Every stat is a whole number; see `TCombatStats`.
 *
 * The creatures and their raids come from `ostrov-prototype/src/core/cleanup-level.ts`.
 * The prototype has one boss, the Plague Lord. The other four bosses are new: five bosses
 * from difficulty 1 to 5, each in its own lair, each with its own artifact.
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

/** The first draft of the factions. The designer moves units between them in the editor. */
/** Every unit of the player starts in Игрок. */
const PLAYER = "player";
/** Every creature of the wild islands starts in Твари. */
const BEASTS = "beasts";
/** The units of the arcology Нексус: drones, robots, powered armour and aviation. */
const HELIOS = "helios";

/* The table is wide on purpose: one row is one unit, so rows compare at a glance. */
// stats(hp, damage, cooldown s, range hexes, speed hexes/s, size, movement)
// prettier-ignore
const UNITS: readonly TUnit[] = [
  { id: "militia", label: "Ополченец", unitClass: MELEE, icon: militiaIcon, art: militiaArt, faction: PLAYER, stats: stats(30, 6, 1, 1, 1.1, 20, "foot") },
  { id: "spearman", label: "Копейщик", unitClass: MELEE, icon: spearmanIcon, art: spearmanArt, faction: PLAYER, stats: stats(42, 8, 0.9, 1, 1.1, 20, "foot") },
  { id: "swordsman", label: "Мечник", unitClass: MELEE, icon: swordsmanIcon, art: swordsmanArt, faction: PLAYER, stats: stats(60, 12, 0.9, 1, 1.1, 20, "foot") },
  { id: "halberdier", label: "Алебардист", unitClass: MELEE, icon: halberdierIcon, art: halberdierArt, faction: PLAYER, stats: stats(74, 17, 1.1, 1, 1, 20, "foot") },
  { id: "knight", label: "Рыцарь", unitClass: MELEE, icon: knightIcon, art: knightArt, faction: PLAYER, stats: stats(110, 22, 1, 1, 1.2, 20, "foot") },
  { id: "slinger", label: "Пращник", unitClass: RANGED, icon: slingerIcon, art: slingerArt, faction: PLAYER, stats: stats(24, 5, 1.1, 2.2, 1, 20, "foot") },
  { id: "archer", label: "Лучник", unitClass: RANGED, icon: archerIcon, art: archerArt, faction: PLAYER, stats: stats(28, 7, 1.2, 3, 1, 20, "foot") },
  { id: "longbowman", label: "Длинный лучник", unitClass: RANGED, icon: longbowmanIcon, art: longbowmanArt, faction: PLAYER, stats: stats(32, 10, 1.4, 4, 0.95, 20, "foot") },
  { id: "musketeer", label: "Мушкетёр", unitClass: RANGED, icon: musketeerIcon, art: musketeerArt, faction: PLAYER, stats: stats(36, 19, 2.2, 3.5, 0.9, 20, "foot") },
  { id: "cavalry_slinger", label: "Конный пращник", unitClass: CAVALRY, icon: cavalryIcon, art: cavalrySlingerArt, faction: PLAYER, stats: stats(44, 6, 1.1, 2.2, 2, 35, "mount") },
  { id: "cavalry_archer", label: "Конный лучник", unitClass: CAVALRY, icon: cavalryIcon, art: cavalryArcherArt, faction: PLAYER, stats: stats(50, 8, 1.2, 3, 2, 35, "mount") },
  { id: "cavalry_longbowman", label: "Конный длинный лучник", unitClass: CAVALRY, icon: cavalryIcon, art: cavalryLongbowmanArt, faction: PLAYER, stats: stats(56, 11, 1.4, 4, 1.9, 35, "mount") },
  { id: "cavalry_musketeer", label: "Конный мушкетёр", unitClass: CAVALRY, icon: cavalryIcon, art: cavalryMusketeerArt, faction: PLAYER, stats: stats(62, 20, 2.2, 3.5, 1.9, 35, "mount") },
  { id: "crow", label: "Ворона", unitClass: AIR, icon: crowIcon, art: crowArt, faction: PLAYER, stats: stats(26, 6, 0.8, 1, 2.6, 10, "air") },
  { id: "great_eagle", label: "Великий орёл", unitClass: AIR, icon: greatEagleIcon, art: greatEagleArt, faction: PLAYER, stats: stats(54, 12, 0.9, 1, 2.8, 35, "air") },
  { id: "griffin", label: "Грифон", unitClass: AIR, icon: griffinIcon, art: griffinArt, faction: PLAYER, stats: stats(96, 20, 1, 1, 2.5, 60, "air") },
  { id: "wolf", label: "Волк", unitClass: MELEE, raidGroup: "tier1", icon: wolfIcon, art: wolfArt, faction: BEASTS, stats: stats(32, 7, 0.8, 1, 1.6, 18, "foot") },
  { id: "spider", label: "Паук", unitClass: MELEE, raidGroup: "tier1", icon: spiderIcon, art: spiderArt, faction: BEASTS, stats: stats(26, 6, 0.8, 1, 1.3, 15, "foot") },
  { id: "leech", label: "Пиявка", unitClass: MELEE, raidGroup: "tier1", icon: leechIcon, art: leechArt, faction: BEASTS, stats: stats(40, 5, 0.7, 1, 0.7, 12, "foot") },
  { id: "bat", label: "Летучая мышь", unitClass: AIR, raidGroup: "tier1", icon: batIcon, art: batArt, faction: BEASTS, stats: stats(24, 5, 0.7, 1, 2.6, 12, "air") },
  { id: "skeleton", label: "Скелет", unitClass: MELEE, raidGroup: "tier2", icon: skeletonIcon, art: skeletonArt, faction: BEASTS, stats: stats(44, 9, 1, 1, 1, 20, "foot") },
  { id: "zombie", label: "Зомби", unitClass: MELEE, raidGroup: "tier2", icon: zombieIcon, art: zombieArt, faction: BEASTS, stats: stats(62, 9, 1.2, 1, 0.6, 20, "foot") },
  { id: "moth", label: "Моль", unitClass: AIR, raidGroup: "tier2", icon: mothIcon, art: mothArt, faction: BEASTS, stats: stats(30, 7, 0.9, 1, 2.2, 15, "air") },
  { id: "ogre", label: "Огр", unitClass: MELEE, raidGroup: "tier4", icon: ogreIcon, art: ogreArt, faction: BEASTS, stats: stats(120, 24, 1.6, 1, 0.8, 45, "foot") },
  { id: "witch", label: "Ведьма", unitClass: RANGED, raidGroup: "tier4", icon: witchIcon, art: witchArt, faction: BEASTS, stats: stats(46, 12, 1.6, 3, 0.9, 20, "foot") },
  { id: "vampire", label: "Вампир", unitClass: MELEE, raidGroup: "tier4", icon: vampireIcon, art: vampireArt, faction: BEASTS, stats: stats(88, 16, 0.9, 1, 1.4, 22, "foot") },
  { id: "swarm_mother", label: "Матка роя", unitClass: MELEE, raidGroup: "boss", difficulty: 1, icon: swarmMotherIcon, art: swarmMotherArt, faction: BEASTS, stats: stats(180, 10, 1.2, 1, 0.7, 60, "foot") },
  { id: "swamp_leviathan", label: "Болотный левиафан", unitClass: MELEE, raidGroup: "boss", difficulty: 2, icon: swampLeviathanIcon, art: swampLeviathanArt, faction: BEASTS, stats: stats(260, 14, 1.5, 1.5, 0.5, 90, "foot") },
  { id: "bone_king", label: "Костяной король", unitClass: MELEE, raidGroup: "boss", difficulty: 3, icon: boneKingIcon, art: boneKingArt, faction: BEASTS, stats: stats(320, 18, 1.3, 1, 0.8, 50, "foot") },
  { id: "night_mother", label: "Мать ночи", unitClass: AIR, raidGroup: "boss", difficulty: 4, icon: nightMotherIcon, art: nightMotherArt, faction: BEASTS, stats: stats(380, 22, 1.1, 2.5, 1.6, 45, "air") },
  { id: "plague_lord", label: "Повелитель Мора", unitClass: RANGED, raidGroup: "boss", difficulty: 5, icon: plagueLordIcon, art: plagueLordArt, faction: BEASTS, stats: stats(450, 20, 1.5, 2.5, 0.55, 80, "foot") },
  { id: "sentinel_drone", label: "Дрон-страж", unitClass: AIR, icon: sentinelDroneIcon, art: sentinelDroneArt, faction: HELIOS, stats: stats(40, 8, 0.6, 2.5, 3, 10, "air") },
  { id: "assault_android", label: "Штурмовой андроид", unitClass: MELEE, icon: assaultAndroidIcon, art: assaultAndroidArt, faction: HELIOS, stats: stats(140, 24, 0.9, 1, 1.3, 22, "foot") },
  { id: "pulse_trooper", label: "Импульсный стрелок", unitClass: RANGED, icon: pulseTrooperIcon, art: pulseTrooperArt, faction: HELIOS, stats: stats(70, 18, 1, 4, 1.1, 20, "foot") },
  { id: "aegis_guardian", label: "Страж Эгиды", unitClass: MELEE, icon: aegisGuardianIcon, art: aegisGuardianArt, faction: HELIOS, stats: stats(260, 14, 1.3, 1, 0.8, 40, "foot") },
  { id: "hover_skimmer", label: "Скиммер", unitClass: CAVALRY, icon: hoverSkimmerIcon, art: hoverSkimmerArt, faction: HELIOS, stats: stats(150, 26, 1.4, 3, 2.4, 45, "mount") },
  { id: "solar_interceptor", label: "Солнечный перехватчик", unitClass: AIR, icon: solarInterceptorIcon, art: solarInterceptorArt, faction: HELIOS, stats: stats(120, 30, 1.2, 3.5, 3.4, 50, "air") },
];

const RAID_GROUP_LABELS: Readonly<Record<TRaidGroup, string>> = {
  tier1: "С 1 уровня набегов",
  tier2: "Со 2 уровня набегов",
  tier4: "С 4 уровня набегов",
  boss: "Боссы",
};

const RAID_GROUPS: readonly TRaidGroup[] = ["tier1", "tier2", "tier4", "boss"];

/** Who a fight throws at the player. Raids have 6 tiers: the turn and the toxic trail raise the tier. */
const RAID_POOLS: readonly { readonly label: string; readonly ids: readonly TUnitId[] }[] = [
  { label: "Набег 1 уровня", ids: ["wolf", "spider", "leech", "bat"] },
  { label: "Набег 2–3 уровня", ids: ["wolf", "spider", "skeleton", "zombie", "bat", "moth"] },
  { label: "Набег 4–6 уровня", ids: ["skeleton", "zombie", "ogre", "witch", "vampire", "moth", "bat"] },
  { label: "Логово: Матка роя", ids: ["swarm_mother", "spider", "wolf", "bat"] },
  { label: "Логово: Болотный левиафан", ids: ["swamp_leviathan", "leech", "zombie", "moth"] },
  { label: "Логово: Костяной король", ids: ["bone_king", "skeleton", "zombie", "witch"] },
  { label: "Логово: Мать ночи", ids: ["night_mother", "vampire", "bat", "witch"] },
  { label: "Логово: Повелитель Мора", ids: ["plague_lord", "ogre", "vampire", "witch", "zombie", "skeleton"] },
];

/** The fights where a creature appears. Empty for a unit outside the raids. */
const poolsOf = (id: TUnitId) => RAID_POOLS.filter((pool) => pool.ids.includes(id)).map((pool) => pool.label);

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

export {
  CLASS_LABELS,
  getUnit,
  isUnitId,
  MOVEMENT_LABELS,
  poolsOf,
  RAID_GROUP_LABELS,
  RAID_GROUPS,
  stats,
  UNIT_CLASSES,
  UNITS,
};
