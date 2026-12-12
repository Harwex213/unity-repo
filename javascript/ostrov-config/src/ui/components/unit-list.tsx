import { useSignals } from "@preact/signals-react/runtime";
import { UNIT_STATUS_LABELS } from "../../core/combat";
import { ACTIVE_FACTIONS } from "../../core/factions";
import { unitNodeId } from "../../core/unit-star";
import { UNITS } from "../../core/units";
import { useStore } from "../../store/store";
import { Icon } from "./icon";
import type { FC } from "react";
import type { TFocusBoardNodeAction, TSelectUnitAction } from "../../domain/registry";

type TUnitListProps = {
  registry: {
    focusBoardNodeAction: TFocusBoardNodeAction;
    selectUnitAction: TSelectUnitAction;
  };
};

/**
 * Every unit, grouped by faction. A unit moves to another group when its faction
 * changes. A click selects the unit and shows it on the star.
 */
const UnitList: FC<TUnitListProps> = ({ registry }) => {
  useSignals();
  const store = useStore();
  const selectedId = store.ui.selectedUnitId.value;
  const { units: allStats, factions, statuses, bosses } = store.combat.combat.value;

  return (
    <nav className="building-list" aria-label="Юниты">
      {ACTIVE_FACTIONS.map((faction) => {
        const members = UNITS.filter((unit) => factions[unit.id] === faction.id);

        return (
          <div key={faction.id}>
            <div className="sidebar-title">
              {faction.label} <span className="muted">· {members.length}</span>
            </div>
            {members.map((unit) => {
              const isActive = unit.id === selectedId;
              const stats = allStats[unit.id];

              return (
                <button
                  key={unit.id}
                  type="button"
                  className={isActive ? "building-item building-item--active" : "building-item"}
                  aria-current={isActive ? "true" : undefined}
                  onClick={() => {
                    registry.selectUnitAction(unit.id);
                    registry.focusBoardNodeAction("units", unitNodeId(unit.id));
                  }}
                >
                  <Icon src={unit.icon} size="l" />
                  <span className="building-item-text">
                    <span className="building-item-label">
                      {unit.label}{" "}
                      <span className={`unit-status-badge unit-status--${statuses[unit.id]}`}>
                        {UNIT_STATUS_LABELS[statuses[unit.id]]}
                      </span>
                      {bosses[unit.id] ? <span className="unit-status-badge unit-boss-badge">БОСС</span> : null}
                    </span>
                    <span className="building-item-meta muted">
                      ХП {stats.hp} · урон {stats.damage} · дальность {stats.range}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        );
      })}
    </nav>
  );
};

export { UnitList };
