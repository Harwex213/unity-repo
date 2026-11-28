import bogHeartIcon from "../assets/artifacts/bog-heart.png";
import boneCrownIcon from "../assets/artifacts/bone-crown.png";
import chitinCrownIcon from "../assets/artifacts/chitin-crown.png";
import currentCompassIcon from "../assets/artifacts/current-compass.png";
import masterSealIcon from "../assets/artifacts/master-seal.png";
import nightChaliceIcon from "../assets/artifacts/night-chalice.png";
import plagueLanternIcon from "../assets/artifacts/plague-lantern.png";
import type { TArtifact, TArtifactId, TEnemyId } from "./types";

/**
 * Seven artifacts. The player takes them by destroying a boss or a special enemy
 * building. Every boss keeps one artifact. The stronghold holds the artifacts
 * the player has taken. The numbers are not set yet: N.
 */
const ARTIFACTS: readonly TArtifact[] = [
  {
    id: "chitin_crown",
    label: "Хитиновый венец",
    description: "Юниты ближнего боя получают +N ХП.",
    source: { kind: "boss", enemyId: "swarm_mother" },
    icon: chitinCrownIcon,
  },
  {
    id: "bog_heart",
    label: "Сердце трясины",
    description: "Каждый ход заражение всех гексов острова падает на N.",
    source: { kind: "boss", enemyId: "swamp_leviathan" },
    icon: bogHeartIcon,
  },
  {
    id: "bone_crown",
    label: "Костяная корона",
    description: "После боя N павших юнитов возвращаются в армию.",
    source: { kind: "boss", enemyId: "bone_king" },
    icon: boneCrownIcon,
  },
  {
    id: "night_chalice",
    label: "Кубок ночи",
    description: "Юниты лечат себя на N% от урона, который нанесли.",
    source: { kind: "boss", enemyId: "night_mother" },
    icon: nightChaliceIcon,
  },
  {
    id: "plague_lantern",
    label: "Чумной фонарь",
    description: "Враги рядом с твердыней теряют N ХП в секунду.",
    source: { kind: "boss", enemyId: "plague_lord" },
    icon: plagueLanternIcon,
  },
  {
    id: "current_compass",
    label: "Компас течений",
    description: "Остров движется на N% быстрее, и «Мёртвый штиль» его не останавливает.",
    source: { kind: "building", label: "Вражеский маяк" },
    icon: currentCompassIcon,
  },
  {
    id: "master_seal",
    label: "Печать мастера",
    description: "Постройка зданий стоит на N% меньше.",
    source: { kind: "building", label: "Вражеская кузня" },
    icon: masterSealIcon,
  },
];

const ARTIFACT_BY_ID = new Map(ARTIFACTS.map((artifact) => [artifact.id, artifact]));

const getArtifact = (id: TArtifactId) => {
  const artifact = ARTIFACT_BY_ID.get(id);
  if (!artifact) {
    throw new Error(`Unknown artifact: ${id}`);
  }

  return artifact;
};

const isArtifactId = (value: unknown): value is TArtifactId => {
  return typeof value === "string" && ARTIFACT_BY_ID.has(value as TArtifactId);
};

/** The artifact a boss keeps, if any. */
const artifactOfBoss = (enemyId: TEnemyId) => {
  return ARTIFACTS.find((artifact) => artifact.source.kind === "boss" && artifact.source.enemyId === enemyId);
};

export { artifactOfBoss, ARTIFACTS, getArtifact, isArtifactId };
