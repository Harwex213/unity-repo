import { useSignals } from "@preact/signals-react/runtime";
import { FACTIONS } from "../../core/factions";
import { useStore } from "../../store/store";
import { FactionIcon } from "./faction-icon";
import type { FC } from "react";
import type { TSelectFactionAction } from "../../domain/registry";

type TFactionListProps = {
  registry: {
    selectFactionAction: TSelectFactionAction;
  };
};

/** The factions of the design first, then the factions in TBD with a badge. */
const LIST_ORDER = [...FACTIONS].sort((a, b) => Number(a.isTbd) - Number(b.isTbd));

const FactionList: FC<TFactionListProps> = ({ registry }) => {
  useSignals();
  const store = useStore();
  const selectedId = store.ui.selectedFactionId.value;

  return (
    <nav className="building-list" aria-label="Фракции">
      <div className="sidebar-title">Фракции</div>
      {LIST_ORDER.map((faction) => {
        const isActive = faction.id === selectedId;

        return (
          <button
            key={faction.id}
            type="button"
            className={[
              "building-item",
              isActive ? "building-item--active" : "",
              faction.isTbd ? "faction-item--tbd" : "",
            ].join(" ")}
            aria-current={isActive ? "true" : undefined}
            onClick={() => registry.selectFactionAction(faction.id)}
          >
            <FactionIcon faction={faction} size="l" />
            <span className="building-item-label">{faction.label}</span>
            {faction.isTbd ? <span className="tbd-badge">TBD</span> : null}
          </button>
        );
      })}
    </nav>
  );
};

export { FactionList };
