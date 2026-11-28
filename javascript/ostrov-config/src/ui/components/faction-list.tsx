import { useSignals } from "@preact/signals-react/runtime";
import { FACTIONS } from "../../core/factions";
import { useStore } from "../../store/store";
import { Icon } from "./icon";
import type { FC } from "react";
import type { TSelectFactionAction } from "../../domain/registry";

type TFactionListProps = {
  registry: {
    selectFactionAction: TSelectFactionAction;
  };
};

/** The six factions in the order of the design map. */
const FactionList: FC<TFactionListProps> = ({ registry }) => {
  useSignals();
  const store = useStore();
  const selectedId = store.ui.selectedFactionId.value;

  return (
    <nav className="building-list" aria-label="Фракции">
      <div className="sidebar-title">Фракции</div>
      {FACTIONS.map((faction) => {
        const isActive = faction.id === selectedId;

        return (
          <button
            key={faction.id}
            type="button"
            className={isActive ? "building-item building-item--active" : "building-item"}
            aria-current={isActive ? "true" : undefined}
            onClick={() => registry.selectFactionAction(faction.id)}
          >
            <Icon src={faction.icon} size="l" />
            <span className="building-item-label">{faction.label}</span>
          </button>
        );
      })}
    </nav>
  );
};

export { FactionList };
