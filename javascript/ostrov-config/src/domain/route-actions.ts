import { effect } from "@preact/signals-react";
import { isArtifactId } from "../core/artifacts";
import { isBuildingId } from "../core/buildings";
import { isFactionId } from "../core/factions";
import { isModuleId } from "../core/modules";
import { isTechnologyId } from "../core/technologies";
import { isUnitId } from "../core/units";
import type { TStore } from "../store/store";
import type { TSection } from "../store/ui-state";

/**
 * The URL hash keeps the open tab and the selected item, so a reload opens the
 * same screen:
 *
 *   #/buildings/building/<building id>
 *   #/buildings/module/<module id>
 *   #/technologies/<technology id>
 *   #/units/<unit id>
 *   #/negative-events
 *   #/factions/<faction id>
 *   #/artifacts/<artifact id>
 *
 * Old links of the removed sub-tabs (#/buildings/buildings/<id>, #/buildings/modules/<id>,
 * #/buildings/graph) still open the tab. The old links of the units
 * (#/units/player/<id>, #/units/enemy/<id>, #/enemies/<id>) open the unit.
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
      return `/units/${selectedUnitId.value}`;
    case "factions":
      return `/factions/${selectedFactionId.value}`;
    case "artifacts":
      return selectedArtifactId.value ? `/artifacts/${selectedArtifactId.value}` : "/artifacts";
    default:
      return `/${section.value}`;
  }
};

/** Applies a hash to the UI state. An unknown part is skipped: the screen keeps its current value. */
const applyRoute = (store: TStore, hash: string) => {
  const [section, second, third] = hash.replace(/^#?\/?/, "").split("/");

  // The old tab "Враги": #/enemies/<id>. The enemies are units now.
  if (section === "enemies") {
    if (isUnitId(second)) {
      store.ui.selectedUnitId.value = second;
    }
    store.ui.section.value = "units";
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

  if (section === "units") {
    // #/units/<id>, or an old link with the roster: #/units/player/<id>, #/units/enemy/<id>.
    const id = second === "player" || second === "enemy" ? third : second;
    if (isUnitId(id)) {
      store.ui.selectedUnitId.value = id;
    }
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
