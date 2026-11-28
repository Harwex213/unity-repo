import { useSignals } from "@preact/signals-react/runtime";
import { unitNodeId } from "../../core/unit-star";
import { CLASS_LABELS, UNIT_CLASSES, UNITS } from "../../core/units";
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

/** Every unit, grouped by class. A click selects the unit and shows it on the star. */
const UnitList: FC<TUnitListProps> = ({ registry }) => {
  useSignals();
  const store = useStore();
  const selectedId = store.ui.selectedUnitId.value;
  const allStats = store.combat.combat.value.units;

  return (
    <nav className="building-list" aria-label="Юниты">
      {UNIT_CLASSES.map((unitClass) => (
        <div key={unitClass}>
          <div className="sidebar-title">{CLASS_LABELS[unitClass]}</div>
          {UNITS.filter((unit) => unit.unitClass === unitClass).map((unit) => {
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
                  <span className="building-item-label">{unit.label}</span>
                  <span className="building-item-meta muted">
                    ХП {stats.hp} · урон {stats.damage} · дальность {stats.range}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );
};

export { UnitList };
