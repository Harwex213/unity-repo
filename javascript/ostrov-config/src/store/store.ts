import { computed } from "@preact/signals-react";
import { createContext, useContext } from "react";
import { createBoardsState } from "./boards-state";
import { createCombatState } from "./combat-state";
import { createConfigState } from "./config-state";
import { createLinksState } from "./links-state";
import { createUiState } from "./ui-state";
import type { TLinksState } from "./links-state";
import type { TUiState } from "./ui-state";

/** Anything a component would otherwise `useMemo` lives here. */
const createDerived = (links: TLinksState, ui: TUiState) => {
  return {
    selectedBuilding: computed(() => links.links.value[ui.selectedBuildingId.value]),
  };
};

/**
 * The store is a plain object of slices, and every slice is a plain object of
 * signals. The UI only reads signals; the domain layer owns every write.
 */
const createStore = () => {
  const links = createLinksState();
  const combat = createCombatState();
  const ui = createUiState();

  return {
    links,
    combat,
    config: createConfigState(),
    ui,
    boards: createBoardsState(),
    derived: createDerived(links, ui),
  };
};

type TStore = ReturnType<typeof createStore>;

const StoreProvider = createContext<TStore>(null!);

const useStore = () => useContext(StoreProvider);

export type { TStore };
export { createStore, StoreProvider, useStore };
