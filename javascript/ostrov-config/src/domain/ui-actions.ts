import type { TArtifactId, TBuildingId, TEnemyId, TFactionId, TModuleId, TTechnologyId, TUnitId } from "../core/types";
import type { TStore } from "../store/store";
import type { TRosterId } from "../core/combat";
import type { TNotice, TSection, TStarView } from "../store/ui-state";

/** How long a notice stays under the toolbar. */
const NOTICE_LIFETIME_MS = 4000;

let noticeTimeoutId: ReturnType<typeof setTimeout> | null = null;

const showNotice = (store: TStore, notice: TNotice) => {
  store.ui.notice.value = notice;

  if (noticeTimeoutId !== null) {
    clearTimeout(noticeTimeoutId);
  }

  noticeTimeoutId = setTimeout(() => {
    store.ui.notice.value = null;
    noticeTimeoutId = null;
  }, NOTICE_LIFETIME_MS);
};

const setSectionAction = (store: TStore, section: TSection) => {
  store.ui.section.value = section;
};

/** Shows the building in the panel: from the list, the graph or a technology card. */
const selectBuildingAction = (store: TStore, buildingId: TBuildingId) => {
  store.ui.selectedBuildingId.value = buildingId;
  store.ui.section.value = "buildings";
  store.ui.buildingsSelection.value = "building";
};

/** Shows the module in the panel: from the list or the graph. */
const selectModuleAction = (store: TStore, moduleId: TModuleId) => {
  store.ui.selectedModuleId.value = moduleId;
  store.ui.section.value = "buildings";
  store.ui.buildingsSelection.value = "module";
};

/** Selects the technology: in the list, on the tree, or from the building editor. */
const selectTechnologyAction = (store: TStore, technologyId: TTechnologyId) => {
  store.ui.selectedTechnologyId.value = technologyId;
  store.ui.section.value = "technologies";
};

/**
 * Opens a roster in "Юниты": the tab of the list and the panel. The star shows
 * that roster too, unless it shows both.
 */
const setUnitsRosterAction = (store: TStore, roster: TRosterId) => {
  store.ui.section.value = "units";
  store.ui.unitsRoster.value = roster;
  if (store.ui.starView.value !== "both") {
    store.ui.starView.value = roster;
  }
};

/** A star of one roster opens that roster in the list too. */
const setStarViewAction = (store: TStore, view: TStarView) => {
  store.ui.starView.value = view;
  if (view !== "both") {
    store.ui.unitsRoster.value = view;
  }
};

/** Selects the unit: in the list or on the star. */
const selectUnitAction = (store: TStore, unitId: TUnitId) => {
  store.ui.selectedUnitId.value = unitId;
  setUnitsRosterAction(store, "units");
};

/** Opens "Артефакты" and highlights the card of the artifact. */
const selectArtifactAction = (store: TStore, artifactId: TArtifactId) => {
  store.ui.selectedArtifactId.value = artifactId;
  store.ui.section.value = "artifacts";
};

/** Selects the enemy: in the list or on the star. */
const selectEnemyAction = (store: TStore, enemyId: TEnemyId) => {
  store.ui.selectedEnemyId.value = enemyId;
  setUnitsRosterAction(store, "enemies");
};

/** Selects the faction in the list. */
const selectFactionAction = (store: TStore, factionId: TFactionId) => {
  store.ui.selectedFactionId.value = factionId;
  store.ui.section.value = "factions";
};

export {
  selectArtifactAction,
  selectBuildingAction,
  selectEnemyAction,
  selectFactionAction,
  selectModuleAction,
  selectTechnologyAction,
  selectUnitAction,
  setSectionAction,
  setStarViewAction,
  setUnitsRosterAction,
  showNotice,
};
