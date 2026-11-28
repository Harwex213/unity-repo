import { effect } from "@preact/signals-react";
import { isArtifactId } from "../core/artifacts";
import { isBuildingId } from "../core/buildings";
import { isEnemyId } from "../core/enemies";
import { isFactionId } from "../core/factions";
import { isModuleId } from "../core/modules";
import { isTechnologyId } from "../core/technologies";
import { isUnitId } from "../core/units";
import type { TRosterId } from "../core/combat";
import type { TStore } from "../store/store";
import type { TSection } from "../store/ui-state";

/**
 * The URL hash keeps the open tab and the selected item, so a reload opens the
 * same screen:
 *
 *   #/buildings/building/<building id>
 *   #/buildings/module/<module id>
 *   #/technologies/<technology id>
 *   #/units/player/<unit id>
 *   #/units/enemy/<enemy id>
 *   #/negative-events
 *   #/factions/<faction id>
 *   #/artifacts/<artifact id>
 *
 * Old links of the removed sub-tabs (#/buildings/buildings/<id>, #/buildings/modules/<id>,
 * #/buildings/graph) still open the tab.
 */

const SECTIONS: readonly TSection[] = [
  "buildings",
  "technologies",
  "negative-events",
  "units",
  "factions",
  "artifacts",
];

const isSection = (value: string | undefined): value is TSection => SECTIONS.includes(value as TSection);

const routeOf = (store: TStore) => {
  const {
    section,
    buildingsSelection,
    selectedBuildingId,
    selectedModuleId,
    selectedTechnologyId,
    selectedUnitId,
    selectedEnemyId,
    unitsRoster,
    selectedFactionId,
    selectedArtifactId,
  } = store.ui;

  switch (section.value) {
    case "buildings":
      return buildingsSelection.value === "module"
        ? `/buildings/module/${selectedModuleId.value}`
        : `/buildings/building/${selectedBuildingId.value}`;
    case "technologies":
      return `/technologies/${selectedTechnologyId.value}`;
    case "units":
      return unitsRoster.value === "enemies"
        ? `/units/enemy/${selectedEnemyId.value}`
        : `/units/player/${selectedUnitId.value}`;
    case "factions":
      return `/factions/${selectedFactionId.value}`;
    case "artifacts":
      return selectedArtifactId.value ? `/artifacts/${selectedArtifactId.value}` : "/artifacts";
    default:
      return `/${section.value}`;
  }
};

/** The tab of the list and, unless the star shows both, the star. */
const setRoster = (store: TStore, roster: TRosterId) => {
  store.ui.unitsRoster.value = roster;
  if (store.ui.starView.value !== "both") {
    store.ui.starView.value = roster;
  }
};

/** Applies a hash to the UI state. An unknown part is skipped: the screen keeps its current value. */
const applyRoute = (store: TStore, hash: string) => {
  const [section, second, third] = hash.replace(/^#?\/?/, "").split("/");

  // The old tab "Враги" is a roster of "Юниты" now: #/enemies/<enemy id>.
  if (section === "enemies") {
    if (isEnemyId(second)) {
      store.ui.selectedEnemyId.value = second;
    }
    store.ui.section.value = "units";
    setRoster(store, "enemies");
    return;
  }

  if (!isSection(section)) {
    return;
  }

  store.ui.section.value = section;

  if (section === "buildings" && (second === "building" || second === "buildings") && isBuildingId(third)) {
    store.ui.selectedBuildingId.value = third;
    store.ui.buildingsSelection.value = "building";
  }

  if (section === "buildings" && (second === "module" || second === "modules") && isModuleId(third)) {
    store.ui.selectedModuleId.value = third;
    store.ui.buildingsSelection.value = "module";
  }

  if (section === "technologies" && isTechnologyId(second)) {
    store.ui.selectedTechnologyId.value = second;
  }

  if (section === "units" && second === "player" && isUnitId(third)) {
    store.ui.selectedUnitId.value = third;
    setRoster(store, "units");
  }

  if (section === "units" && second === "enemy" && isEnemyId(third)) {
    store.ui.selectedEnemyId.value = third;
    setRoster(store, "enemies");
  }

  // An old link without the roster: #/units/<unit id>.
  if (section === "units" && isUnitId(second)) {
    store.ui.selectedUnitId.value = second;
    setRoster(store, "units");
  }

  // #/artifacts highlights no card, #/artifacts/<id> highlights that card.
  if (section === "artifacts") {
    store.ui.selectedArtifactId.value = isArtifactId(second) ? second : null;
  }

  if (section === "factions" && isFactionId(second)) {
    store.ui.selectedFactionId.value = second;
  }
};

/**
 * Reads the hash once, then keeps it in sync both ways. A new tab adds a history
 * entry, so "Назад" returns to the previous screen. A new selection
 * replaces the entry, so clicking through a list does not flood the history.
 */
const startRouteSyncAction = (store: TStore) => {
  applyRoute(store, window.location.hash);

  let screen = store.ui.section.peek();

  effect(() => {
    const route = `#${routeOf(store)}`;
    const nextScreen = store.ui.section.value;

    if (window.location.hash !== route) {
      if (nextScreen === screen) {
        window.history.replaceState(null, "", route);
      } else {
        window.history.pushState(null, "", route);
      }
    }

    screen = nextScreen;
  });

  window.addEventListener("popstate", () => applyRoute(store, window.location.hash));
};

export { startRouteSyncAction };
