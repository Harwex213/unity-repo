/**
 * The data model of the links editor. Ids and labels come from
 * `javascript/ostrov-prototype/src/core/types.ts`. Everything here is plain
 * data: the store keeps it inside signals, and nothing here imports React.
 */

/** The 16 hex biomes, spelled exactly as the spec spells them. */
type TBiomeId =
  | "grassland"
  | "plains"
  | "forrest"
  | "savanna"
  | "rainforest"
  | "taiga"
  | "tundra"
  | "desert"
  | "polar_desert"
  | "swamp"
  | "badlands"
  | "crater"
  | "volcano"
  | "hills"
  | "mountains"
  | "cliffs";

/** Resources a building die can roll. Power is not on any die: it changes a rolled face. */
type TYieldResourceId =
  "food" | "stone" | "wood" | "population" | "mechanisms" | "microprocessors" | "science" | "electricity" | "mana";

type TBuildingId =
  | "survivors_outpost"
  | "farm"
  | "water_tower"
  | "forge"
  | "mine"
  | "sawmill"
  | "village"
  | "masons_guild"
  | "observatory"
  | "university"
  | "converter"
  | "electric_station"
  | "artillery_tower"
  | "barricades"
  | "cyberpsycho_ghetto";

type TBiome = {
  readonly id: TBiomeId;
  readonly label: string;
  readonly description: string;
  readonly color: string;
  /** A small picture of the biome for the biome cards. */
  readonly art: string;
};

type TResource = {
  readonly id: TYieldResourceId;
  readonly label: string;
  readonly icon: string;
};

/** The five outcomes of a work shift, from the worst to the best. Each one falls with the same chance. */
type TShiftId = "terrible" | "bad" | "normal" | "good" | "excellent";

/** One number for every shift outcome. */
type TShiftValues = Readonly<Record<TShiftId, number>>;

/**
 * One resource of the work shift. The building gives `values[shift]` of the resource.
 * `biomes` is the condition: the resource comes only on these biomes. Null means any biome.
 */
type TProductionRow = {
  readonly resource: TYieldResourceId;
  readonly biomes: readonly TBiomeId[] | null;
  readonly values: TShiftValues;
};

/** The fixed part of a building: the editor does not change it. */
type TBuildingInfo = {
  readonly id: TBuildingId;
  readonly label: string;
  readonly art: string;
  /** Design intention: one sentence on why the building exists. */
  readonly intention: string;
  /** A building without a work shift does not produce resources itself: a booster or a defense. */
  readonly hasShift: boolean;
};

/** The editable part of a building: where it stands and what its work shift gives. */
type TBuildingLinks = {
  readonly id: TBuildingId;
  /** The biomes that can host the building. */
  readonly biomes: readonly TBiomeId[];
  /** The resources of the work shift. Empty for a building without a shift. */
  readonly production: readonly TProductionRow[];
  /** The contamination the work shift leaves on the hex. Zeros for a building without a shift. */
  readonly contamination: TShiftValues;
};

type TLinks = Readonly<Record<TBuildingId, TBuildingLinks>>;

export type {
  TBiome,
  TBiomeId,
  TBuildingId,
  TBuildingInfo,
  TBuildingLinks,
  TLinks,
  TProductionRow,
  TResource,
  TShiftId,
  TShiftValues,
  TYieldResourceId,
};

/** The modules a building can hold, besides its own die. */
type TModuleId =
  | "greenhouse"
  | "assembly_shop"
  | "saw_frame"
  | "stone_crusher"
  | "resonator"
  | "dynamo"
  | "turret"
  | "tripwire"
  | "hedonistic_paradise";

/** One block of the module card: a title and a list of rules. */
type TModuleSection = {
  readonly title: string;
  readonly icon?: string;
  readonly rules: readonly string[];
};

/**
 * A module sits in one of the four slots of a building. The player usually
 * buys a module for stone, wood, mechanisms or microprocessors. Some modules
 * appear by themselves. The fields are plain text for now: the numbers of
 * the module are not designed yet.
 */
type TModule = {
  readonly id: TModuleId;
  readonly label: string;
  readonly art: string;
  /** Design intention: one sentence on why the module exists. */
  readonly intention: string;
  readonly sections: readonly TModuleSection[];
};

export type { TModule, TModuleId, TModuleSection };

/** Every building needs one technology. */
type TTechnologyId =
  | "survival"
  | "agriculture"
  | "settlement"
  | "logging"
  | "mining"
  | "irrigation"
  | "mechanics"
  | "smithing"
  | "education"
  | "fortification"
  | "electrification"
  | "ballistics"
  | "quarantine"
  | "astronomy"
  | "mana_conversion"
  | "horticulture"
  | "sawing"
  | "stone_crushing"
  | "assembly"
  | "resonance"
  | "generators"
  | "marksmanship"
  | "traps"
  | "psychiatry";

/** The card of the buildings graph that a technology opens: a building or a module. */
type TTechnologyUnlock =
  { readonly kind: "building"; readonly id: TBuildingId } | { readonly kind: "module"; readonly id: TModuleId };

type TTechnology = {
  readonly id: TTechnologyId;
  readonly label: string;
  /** A small icon for lists. For now it is the icon of the building or the module the technology opens. */
  readonly icon: string;
  /** A big picture for the technology card. */
  readonly art: string;
  /** One line for lists. */
  readonly summary: string;
  readonly description: string;
  /** How much science the technology costs. */
  readonly science: number;
  /** The building or the module the technology opens. */
  readonly unlocks: TTechnologyUnlock;
};

export type { TTechnology, TTechnologyId, TTechnologyUnlock };

/**
 * Every unit, copied from `ostrov-prototype/src/core/units.ts`. The editor has one
 * list: the old player units and the old enemies (now the faction Твари) are all units.
 */
type TUnitId =
  | "militia"
  | "spearman"
  | "swordsman"
  | "halberdier"
  | "knight"
  | "slinger"
  | "archer"
  | "longbowman"
  | "musketeer"
  | "cavalry_slinger"
  | "cavalry_archer"
  | "cavalry_longbowman"
  | "cavalry_musketeer"
  | "crow"
  | "great_eagle"
  | "griffin"
  | "wolf"
  | "spider"
  | "leech"
  | "skeleton"
  | "zombie"
  | "ogre"
  | "witch"
  | "vampire"
  | "moth"
  | "bat"
  | "swarm_mother"
  | "swamp_leviathan"
  | "bone_king"
  | "night_mother"
  | "plague_lord"
  | "sentinel_drone"
  | "assault_android"
  | "pulse_trooper"
  | "aegis_guardian"
  | "hover_skimmer"
  | "solar_interceptor";

type TUnitClass = "melee" | "ranged" | "cavalry" | "air";

/** A rider is faster than a walker. A flyer crosses open water and ignores hex paths. */
type TUnitMovement = "foot" | "mount" | "air";

/**
 * The numbers of a fighter, all whole. Distances use the size of a building:
 * a building and a hex are 100.
 */
type TCombatStats = {
  /** Damage of one hit, before the ±15% roll. */
  readonly damage: number;
  /** Reach: 100 is one hex step. Melee is 100: it hits the same or a neighbouring hex. */
  readonly range: number;
  /** Hits per minute. */
  readonly attackSpeed: number;
  readonly hp: number;
  /** Distance per second: 100 is one hex step. */
  readonly speed: number;
  /** A building is 100. */
  readonly size: number;
  readonly movement: TUnitMovement;
};

type TCombatStat = Exclude<keyof TCombatStats, "movement">;

/** The fixed part of a unit. The editor changes `stats` and the faction. */
type TCombatant = {
  readonly label: string;
  /** A small icon for lists and the star. */
  readonly icon: string;
  /** A big picture for the card. */
  readonly art: string;
  /** The numbers the editor starts from. */
  readonly stats: TCombatStats;
  /** The faction the editor starts from. */
  readonly faction: TFactionId;
};

/** The first raid where a creature of the wild islands appears. A boss lives only in its lair. */
type TRaidGroup = "tier1" | "tier2" | "tier4" | "boss";

type TUnit = TCombatant & {
  readonly id: TUnitId;
  readonly unitClass: TUnitClass;
  /** A creature of the wild islands only: the first raid it appears in. */
  readonly raidGroup?: TRaidGroup;
  /** A boss only: 1 is the easiest boss, 5 is the hardest. */
  readonly difficulty?: number;
};

export type {
  TCombatant,
  TCombatStat,
  TCombatStats,
  TRaidGroup,
  TUnit,
  TUnitClass,
  TUnitId,
  TUnitMovement,
};

/** The full design text of a faction: paragraphs, bullets, the strength and the weakness. */
type TFactionLore = {
  readonly paragraphs: readonly string[];
  readonly bullets: readonly string[];
  readonly strength: string;
  readonly weakness: string;
};

/**
 * The factions. Six come from `ostrov-prototype/src/core/factions.ts`. Игрок and Твари are new.
 * Every unit belongs to one faction.
 */
type TFactionId =
  | "player"
  | "children_of_roots"
  | "azure_concordat"
  | "iron_frontier"
  | "white_spark"
  | "crimson_tide"
  | "helios"
  | "beasts";

type TFaction = {
  readonly id: TFactionId;
  readonly label: string;
  /** Two or three sentences. */
  readonly description: string;
  /** How the faction treats the player. Null for a faction in TBD. */
  readonly attitude: string | null;
  /** True: the design does not use the faction for now. No unit can join it. */
  readonly isTbd: boolean;
  readonly slogan?: string;
  /** The full text of the design map, kept for later. Null when the design map has no text. */
  readonly lore: TFactionLore | null;
  /** The banner: 64x64 for lists. Null for a faction without a logo. */
  readonly icon: string | null;
  /** The banner: 256x256 for the faction card. Null for a faction without a logo. */
  readonly banner: string | null;
};

export type { TFaction, TFactionId, TFactionLore };

/** The negative events, written for the editor from the design map. */
type TNegativeEventId =
  | "rat_plague"
  | "warehouse_collapse"
  | "rust_bloom"
  | "power_surge"
  | "tool_shortage"
  | "builders_strike"
  | "library_fire"
  | "false_theory"
  | "barracks_fever"
  | "damp_powder"
  | "horse_plague"
  | "fortune_slot"
  | "night_of_nightmares"
  | "spore_bloom"
  | "acid_rain"
  | "toxic_vein"
  | "dead_water"
  | "workers_riot"
  | "boiler_burst"
  | "blackout"
  | "dead_calm"
  | "jammed_engine"
  | "bat_swarm"
  | "moth_migration"
  | "toxic_storm"
  | "wind_shift"
  | "cursed_hex";

/** What the event hits. The first nine come from the design map; "global" hits every player. */
type TNegativeEventCategory =
  | "resources"
  | "build_cost"
  | "tech_cost"
  | "units"
  | "madness"
  | "contamination"
  | "shutdown"
  | "paralysis"
  | "air_raid"
  | "global";

/**
 * Whom the event reaches. "player" hits one player. A global event reaches every player
 * through an object they share: "map" is the place on the world map, "global_hexes" are the global hexes.
 */
type TNegativeEventScope = "player" | "map" | "global_hexes";

type TNegativeEvent = {
  readonly id: TNegativeEventId;
  readonly label: string;
  readonly category: TNegativeEventCategory;
  readonly scope: TNegativeEventScope;
  /** The effect. N marks a number the design has not set yet. */
  readonly description: string;
  readonly icon: string;
};

export type { TNegativeEvent, TNegativeEventCategory, TNegativeEventId, TNegativeEventScope };

/** The artifacts: trophies of the bosses and of the special enemy buildings. */
type TArtifactId =
  "chitin_crown" | "bog_heart" | "bone_crown" | "night_chalice" | "plague_lantern" | "current_compass" | "master_seal";

/** Where the player takes the artifact: a boss, or a special enemy building. */
type TArtifactSource =
  { readonly kind: "boss"; readonly unitId: TUnitId } | { readonly kind: "building"; readonly label: string };

type TArtifact = {
  readonly id: TArtifactId;
  readonly label: string;
  /** The effect. N marks a number the design has not set yet. */
  readonly description: string;
  readonly source: TArtifactSource;
  readonly icon: string;
};

export type { TArtifact, TArtifactId, TArtifactSource };
