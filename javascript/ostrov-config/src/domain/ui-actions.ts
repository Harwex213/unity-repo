import type { TArtifactId, TBuildingId, TFactionId, TModuleId, TTechnologyId, TUnitId } from "../core/types";
import type { TStore } from "../store/store";
import type { TNotice, TSection } from "../store/ui-state";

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

/** Selects the unit: in the list, on the star, from a faction or an artifact. */
const selectUnitAction = (store: TStore, unitId: TUnitId) => {
  store.ui.selectedUnitId.value = unitId;
  store.ui.section.value = "units";
};

/** Opens "Артефакты" and highlights the card of the artifact. */
const selectArtifactAction = (store: TStore, artifactId: TArtifactId) => {
  store.ui.selectedArtifactId.value = artifactId;
  store.ui.section.value = "artifacts";
};

/** Selects the faction in the list. */
const selectFactionAction = (store: TStore, factionId: TFactionId) => {
  store.ui.selectedFactionId.value = factionId;
  store.ui.section.value = "factions";
};

export {
  selectArtifactAction,
  selectBuildingAction,
  selectFactionAction,
  selectModuleAction,
  selectTechnologyAction,
  selectUnitAction,
  setSectionAction,
  showNotice,
};
