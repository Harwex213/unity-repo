import { useSignals } from "@preact/signals-react/runtime";
import { UNIT_STATUS_LABELS, UNIT_STATUSES } from "../../core/combat";
import { useStore } from "../../store/store";
import type { FC } from "react";
import type { TUnitStatus } from "../../core/combat";
import type { TUnitId } from "../../core/types";
import type { TSetUnitBossAction, TSetUnitStatusAction } from "../../domain/registry";

type TUnitStatusProps = {
  id: TUnitId;
  registry: { setUnitBossAction: TSetUnitBossAction; setUnitStatusAction: TSetUnitStatusAction };
};

/**
 * The status of one unit: ГОТОВ or НЕ ГОТОВ, and the flag "Босс".
 * The list of units shows the same status and flag.
 */
const UnitStatus: FC<TUnitStatusProps> = ({ id, registry }) => {
  useSignals();
  const store = useStore();
  const { statuses, bosses } = store.combat.combat.value;
  const status = statuses[id];

  return (
    <section className="technology-block">
      <h2>Состояние</h2>
      <div className="unit-status-row">
        <select
          className={`stat-select unit-status unit-status--${status}`}
          value={status}
          aria-label="Состояние"
          onChange={(event) => registry.setUnitStatusAction(id, event.target.value as TUnitStatus)}
        >
          {UNIT_STATUSES.map((item) => (
            <option key={item} value={item}>
              {UNIT_STATUS_LABELS[item]}
            </option>
          ))}
        </select>
        <label className="unit-boss-toggle">
          <input
            type="checkbox"
            checked={bosses[id]}
            onChange={(event) => registry.setUnitBossAction(id, event.target.checked)}
          />
          Босс
        </label>
      </div>
    </section>
  );
};

export { UnitStatus };
