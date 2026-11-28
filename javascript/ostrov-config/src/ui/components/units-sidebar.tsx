import { useSignals } from "@preact/signals-react/runtime";
import { useStore } from "../../store/store";
import { EnemyList } from "./enemy-list";
import { UnitList } from "./unit-list";
import type { FC } from "react";
import type { TRosterId } from "../../core/combat";
import type {
  TFocusBoardNodeAction,
  TSelectEnemyAction,
  TSelectUnitAction,
  TSetUnitsRosterAction,
} from "../../domain/registry";

type TUnitsSidebarProps = {
  registry: {
    focusBoardNodeAction: TFocusBoardNodeAction;
    selectEnemyAction: TSelectEnemyAction;
    selectUnitAction: TSelectUnitAction;
    setUnitsRosterAction: TSetUnitsRosterAction;
  };
};

const ROSTER_TABS: readonly { id: TRosterId; label: string }[] = [
  { id: "units", label: "Игрок" },
  { id: "enemies", label: "Враги" },
];

/** The left column of "Юниты": two tabs, the units of the player and the enemies. */
const UnitsSidebar: FC<TUnitsSidebarProps> = ({ registry }) => {
  useSignals();
  const store = useStore();
  const roster = store.ui.unitsRoster.value;

  return (
    <>
      <div className="sidebar-tabs" role="tablist">
        {ROSTER_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={tab.id === roster}
            className={tab.id === roster ? "sidebar-tab sidebar-tab--active" : "sidebar-tab"}
            onClick={() => registry.setUnitsRosterAction(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {roster === "enemies" ? <EnemyList registry={registry} /> : <UnitList registry={registry} />}
    </>
  );
};

export { UnitsSidebar };
