import { page as continueGame } from "./continue";
import { page as gameStart } from "./game-start";
import { page as home } from "./home";
import { page as lobby } from "./lobby";
import { page as main } from "./main";
import { page as network } from "./network";
import { page as newGame } from "./new-game";
import { page as phaseBattle } from "./phase-battle";
import { page as phaseBuild } from "./phase-build";
import { page as phaseMovement } from "./phase-movement";
import { page as phaseResources } from "./phase-resources";
import { page as settings } from "./settings";
import type { TPage } from "./types";

// Every page of the app. The home graph is the first one.
const PAGES: TPage[] = [
  home,
  main,
  newGame,
  continueGame,
  network,
  lobby,
  settings,
  gameStart,
  phaseBuild,
  phaseResources,
  phaseMovement,
  phaseBattle,
];

const findPage = (path: string) => PAGES.find((page) => page.path === path);

export { PAGES, findPage };
