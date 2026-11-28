import { useSignals } from "@preact/signals-react/runtime";
import { CLASS_LABELS, getUnit } from "../../core/units";
import { useStore } from "../../store/store";
import { CombatStats } from "./combat-stats";
import { Icon } from "./icon";
import type { FC } from "react";
import type { TOpenBoundsModalAction, TSetCombatStatsAction } from "../../domain/registry";

type TUnitViewProps = {
  registry: {
    openBoundsModalAction: TOpenBoundsModalAction;
    setCombatStatsAction: TSetCombatStatsAction;
  };
};

/** The panel of the selected unit, right of the star: the picture and the stats with sliders. */
const UnitView: FC<TUnitViewProps> = ({ registry }) => {
  useSignals();
  const store = useStore();
  const unit = getUnit(store.ui.selectedUnitId.value);
  const stats = store.combat.combat.value.units[unit.id];

  return (
    <div className="technology-panel">
      <img className="technology-art" src={unit.art} alt="" draggable={false} />

      <header className="technology-panel-header">
        <Icon src={unit.icon} size="l" />
        <div>
          <h1 className="editor-title">{unit.label}</h1>
          <div className="muted">
            {CLASS_LABELS[unit.unitClass]} · id: {unit.id}
          </div>
        </div>
      </header>

      <CombatStats roster="units" id={unit.id} stats={stats} registry={registry} />
    </div>
  );
};

export { UnitView };
