import { signal } from "@preact/signals-react";
import type { TArtifactId, TBuildingId, TFactionId, TModuleId, TTechnologyId, TUnitId } from "../core/types";

/** A top-level tab of the toolbar. */
type TSection = "buildings" | "technologies" | "negative-events" | "units" | "factions" | "artifacts";

/** What the panel of "Здания" shows: the selected building or the selected module. */
type TBuildingsSelection = "building" | "module";

/** A short message under the toolbar: an import error or a confirmation. */
type TNotice = {
  readonly kind: "ok" | "error";
  readonly text: string;
};

const createUiState = () => {
  return {
    section: signal<TSection>("buildings"),
    buildingsSelection: signal<TBuildingsSelection>("building"),
    selectedBuildingId: signal<TBuildingId>("farm"),
    selectedModuleId: signal<TModuleId>("greenhouse"),
    selectedTechnologyId: signal<TTechnologyId>("survival"),
    selectedUnitId: signal<TUnitId>("militia"),
    /** The highlighted card in "Артефакты". Null when no card is highlighted. */
    selectedArtifactId: signal<TArtifactId | null>(null),
    /** The modal with the slider bounds of the unit stats. */
    isBoundsModalOpen: signal(false),
    selectedFactionId: signal<TFactionId>("children_of_roots"),
    notice: signal<TNotice | null>(null),
  };
};

type TUiState = ReturnType<typeof createUiState>;

export type { TBuildingsSelection, TNotice, TSection, TUiState };
export { createUiState };
