import { useSignals } from "@preact/signals-react/runtime";
import { ACTIVE_FACTIONS, getFaction } from "../../core/factions";
import { useStore } from "../../store/store";
import { FactionIcon } from "./faction-icon";
import type { FC } from "react";
import type { TFactionId, TUnitId } from "../../core/types";
import type { TSelectFactionAction, TSetUnitFactionAction } from "../../domain/registry";

type TUnitFactionProps = {
  id: TUnitId;
  registry: {
    selectFactionAction: TSelectFactionAction;
    setUnitFactionAction: TSetUnitFactionAction;
  };
};

/** The faction of one unit: a choice among the factions outside TBD and a link to the faction card. */
const UnitFaction: FC<TUnitFactionProps> = ({ id, registry }) => {
  useSignals();
  const store = useStore();
  const faction = getFaction(store.combat.combat.value.factions[id]);

  return (
    <section className="technology-block">
      <h2>Фракция</h2>
      <div className="unit-faction">
        <button
          type="button"
          className="unit-faction-link"
          title="Открыть фракцию"
          onClick={() => registry.selectFactionAction(faction.id)}
        >
          <FactionIcon faction={faction} size="m" />
        </button>
        <select
          className="stat-select"
          value={faction.id}
          aria-label="Фракция"
          onChange={(event) => registry.setUnitFactionAction(id, event.target.value as TFactionId)}
        >
          {ACTIVE_FACTIONS.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </div>
    </section>
  );
};

export { UnitFaction };
