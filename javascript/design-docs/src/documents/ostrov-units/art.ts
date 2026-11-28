import { createImageAsset } from "../../kit/image";
import archerIcon from "./assets/archer.png";
import bossIcon from "./assets/boss.png";
import cavalryIcon from "./assets/cavalry.png";
import griffinIcon from "./assets/griffin.png";
import knightIcon from "./assets/knight.png";
import militiaIcon from "./assets/militia.png";
import observatoryArt from "./assets/observatory.png";
import ogreIcon from "./assets/ogre.png";
import skeletonIcon from "./assets/skeleton.png";
import spearmanIcon from "./assets/spearman.png";
import stoneIcon from "./assets/stone.png";
import strongholdArt from "./assets/stronghold.png";
import swordsmanIcon from "./assets/swordsman.png";
import witchIcon from "./assets/witch.png";
import wolfIcon from "./assets/wolf.png";
import woodIcon from "./assets/wood.png";
import type { TImageAsset } from "../../kit/image";

// Every image of the document.
// The unit icons come from ostrov-prototype (src/assets/icons): the 64px pictograms
// that the cleanup phase draws over each unit (cleanup-render.ts).
// The boss is "Повелитель Мора" of the prototype (src/core/units.ts).
// The stronghold is the 256px hex sprite of ostrov-prototype (src/assets/hex-buildings), the same file as in Ostrov 1.
// The observatory is a hex sprite of the same folder. The wood and the stone are resource icons of the prototype.

const UNIT_ICONS = {
  militia: createImageAsset(militiaIcon),
  spearman: createImageAsset(spearmanIcon),
  swordsman: createImageAsset(swordsmanIcon),
  archer: createImageAsset(archerIcon),
  knight: createImageAsset(knightIcon),
  cavalry: createImageAsset(cavalryIcon),
  griffin: createImageAsset(griffinIcon),
  wolf: createImageAsset(wolfIcon),
  skeleton: createImageAsset(skeletonIcon),
  witch: createImageAsset(witchIcon),
  ogre: createImageAsset(ogreIcon),
  boss: createImageAsset(bossIcon),
};
type TUnitIcon = keyof typeof UNIT_ICONS;

const STRONGHOLD_ART = createImageAsset(strongholdArt);
const OBSERVATORY_ART = createImageAsset(observatoryArt);

const RESOURCE_ICONS = {
  wood: createImageAsset(woodIcon),
  stone: createImageAsset(stoneIcon),
};

const ART_ASSETS: TImageAsset[] = [
  ...Object.values(UNIT_ICONS),
  STRONGHOLD_ART,
  OBSERVATORY_ART,
  ...Object.values(RESOURCE_ICONS),
];

export { ART_ASSETS, OBSERVATORY_ART, RESOURCE_ICONS, STRONGHOLD_ART, UNIT_ICONS };
export type { TUnitIcon };
