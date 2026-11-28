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
import { stats } from "./units";
import type { TEnemy, TEnemyGroup, TEnemyId } from "./types";

/**
 * The creatures of the wild islands. The combat numbers are copied from
 * `ostrov-prototype/src/core/units.ts`; size and movement are new.
 * The groups and the raids come from `ostrov-prototype/src/core/cleanup-level.ts`.
 * The prototype has one boss, the Plague Lord. The other four bosses are new: five bosses
 * from difficulty 1 to 5, each in its own lair, each with its own artifact.
 */

const GROUP_LABELS: Readonly<Record<TEnemyGroup, string>> = {
  tier1: "С 1 уровня набегов",
  tier2: "Со 2 уровня набегов",
  tier4: "С 4 уровня набегов",
  boss: "Боссы",
};

const ENEMY_GROUPS: readonly TEnemyGroup[] = ["tier1", "tier2", "tier4", "boss"];

/* The table is wide on purpose: one row is one enemy, so rows compare at a glance. */
// stats(hp, damage, cooldown s, range hexes, speed hexes/s, size, movement)
// prettier-ignore
const ENEMIES: readonly TEnemy[] = [
  { id: "wolf", label: "Волк", group: "tier1", icon: wolfIcon, art: wolfArt, stats: stats(32, 7, 0.8, 1, 1.6, 18, "foot") },
  { id: "spider", label: "Паук", group: "tier1", icon: spiderIcon, art: spiderArt, stats: stats(26, 6, 0.8, 1, 1.3, 15, "foot") },
  { id: "leech", label: "Пиявка", group: "tier1", icon: leechIcon, art: leechArt, stats: stats(40, 5, 0.7, 1, 0.7, 12, "foot") },
  { id: "bat", label: "Летучая мышь", group: "tier1", icon: batIcon, art: batArt, stats: stats(24, 5, 0.7, 1, 2.6, 12, "air") },
  { id: "skeleton", label: "Скелет", group: "tier2", icon: skeletonIcon, art: skeletonArt, stats: stats(44, 9, 1, 1, 1, 20, "foot") },
  { id: "zombie", label: "Зомби", group: "tier2", icon: zombieIcon, art: zombieArt, stats: stats(62, 9, 1.2, 1, 0.6, 20, "foot") },
  { id: "moth", label: "Моль", group: "tier2", icon: mothIcon, art: mothArt, stats: stats(30, 7, 0.9, 1, 2.2, 15, "air") },
  { id: "ogre", label: "Огр", group: "tier4", icon: ogreIcon, art: ogreArt, stats: stats(120, 24, 1.6, 1, 0.8, 45, "foot") },
  { id: "witch", label: "Ведьма", group: "tier4", icon: witchIcon, art: witchArt, stats: stats(46, 12, 1.6, 3, 0.9, 20, "foot") },
  { id: "vampire", label: "Вампир", group: "tier4", icon: vampireIcon, art: vampireArt, stats: stats(88, 16, 0.9, 1, 1.4, 22, "foot") },
  { id: "swarm_mother", label: "Матка роя", group: "boss", difficulty: 1, icon: swarmMotherIcon, art: swarmMotherArt, stats: stats(180, 10, 1.2, 1, 0.7, 60, "foot") },
  { id: "swamp_leviathan", label: "Болотный левиафан", group: "boss", difficulty: 2, icon: swampLeviathanIcon, art: swampLeviathanArt, stats: stats(260, 14, 1.5, 1.5, 0.5, 90, "foot") },
  { id: "bone_king", label: "Костяной король", group: "boss", difficulty: 3, icon: boneKingIcon, art: boneKingArt, stats: stats(320, 18, 1.3, 1, 0.8, 50, "foot") },
  { id: "night_mother", label: "Мать ночи", group: "boss", difficulty: 4, icon: nightMotherIcon, art: nightMotherArt, stats: stats(380, 22, 1.1, 2.5, 1.6, 45, "air") },
  { id: "plague_lord", label: "Повелитель Мора", group: "boss", difficulty: 5, icon: plagueLordIcon, art: plagueLordArt, stats: stats(450, 20, 1.5, 2.5, 0.55, 80, "foot") },
];

/** Who a fight throws at the player. Raids have 6 tiers: the turn and the toxic trail raise the tier. */
const ENEMY_POOLS: readonly { readonly label: string; readonly ids: readonly TEnemyId[] }[] = [
  { label: "Набег 1 уровня", ids: ["wolf", "spider", "leech", "bat"] },
  { label: "Набег 2–3 уровня", ids: ["wolf", "spider", "skeleton", "zombie", "bat", "moth"] },
  { label: "Набег 4–6 уровня", ids: ["skeleton", "zombie", "ogre", "witch", "vampire", "moth", "bat"] },
  { label: "Логово: Матка роя", ids: ["swarm_mother", "spider", "wolf", "bat"] },
  { label: "Логово: Болотный левиафан", ids: ["swamp_leviathan", "leech", "zombie", "moth"] },
  { label: "Логово: Костяной король", ids: ["bone_king", "skeleton", "zombie", "witch"] },
  { label: "Логово: Мать ночи", ids: ["night_mother", "vampire", "bat", "witch"] },
  { label: "Логово: Повелитель Мора", ids: ["plague_lord", "ogre", "vampire", "witch", "zombie", "skeleton"] },
];

const ENEMY_BY_ID = new Map(ENEMIES.map((enemy) => [enemy.id, enemy]));

const getEnemy = (id: TEnemyId) => {
  const enemy = ENEMY_BY_ID.get(id);
  if (!enemy) {
    throw new Error(`Unknown enemy: ${id}`);
  }

  return enemy;
};

const isEnemyId = (value: unknown): value is TEnemyId => {
  return typeof value === "string" && ENEMY_BY_ID.has(value as TEnemyId);
};

/** The fights where the enemy appears. */
const poolsOf = (id: TEnemyId) => ENEMY_POOLS.filter((pool) => pool.ids.includes(id)).map((pool) => pool.label);

export { ENEMIES, ENEMY_GROUPS, getEnemy, GROUP_LABELS, isEnemyId, poolsOf };
