import { signal } from "@preact/signals-react";
import type { TRosterId } from "../core/combat";
import type { TArtifactId, TBuildingId, TEnemyId, TFactionId, TModuleId, TTechnologyId, TUnitId } from "../core/types";

/** A top-level tab of the toolbar. */
type TSection = "buildings" | "technologies" | "negative-events" | "units" | "factions" | "artifacts";

/** What the star of "Юниты" shows: the units of the player, the enemies or both. */
type TStarView = TRosterId | "both";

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
    selectedEnemyId: signal<TEnemyId>("wolf"),
    /** The roster whose slider bounds the modal edits. Null when the modal is closed. */
    boundsModal: signal<TRosterId | null>(null),
    /** The tab of the list in "Юниты": "Игрок" or "Враги". The panel shows the selected one of this roster. */
    unitsRoster: signal<TRosterId>("units"),
    starView: signal<TStarView>("units"),
    selectedFactionId: signal<TFactionId>("children_of_roots"),
    notice: signal<TNotice | null>(null),
  };
};

type TUiState = ReturnType<typeof createUiState>;

export type { TBuildingsSelection, TNotice, TSection, TStarView, TUiState };
export { createUiState };
