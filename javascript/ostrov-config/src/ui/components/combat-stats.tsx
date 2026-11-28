import { useSignals } from "@preact/signals-react/runtime";
import { MOVEMENTS, STAT_DEFS } from "../../core/combat";
import { MOVEMENT_LABELS } from "../../core/units";
import { useStore } from "../../store/store";
import type { FC } from "react";
import type { TRosterId } from "../../core/combat";
import type { TCombatStats, TUnitMovement } from "../../core/types";
import type { TOpenBoundsModalAction, TSetCombatStatsAction } from "../../domain/registry";

type TCombatStatsProps = {
  roster: TRosterId;
  id: string;
  stats: TCombatStats;
  registry: {
    openBoundsModalAction: TOpenBoundsModalAction;
    setCombatStatsAction: TSetCombatStatsAction;
  };
};

/**
 * The stats of one unit or enemy. A number has a slider between the bounds of
 * its roster and a field for an exact value. "МИН / МАКС" opens the bounds.
 */
const CombatStats: FC<TCombatStatsProps> = ({ roster, id, stats, registry }) => {
  useSignals();
  const store = useStore();
  const bounds = store.combat.combat.value.bounds[roster];

  return (
    <section className="technology-block">
      <div className="combat-stats-head">
        <h2>Характеристики</h2>
        <button type="button" className="button" onClick={() => registry.openBoundsModalAction(roster)}>
          МИН / МАКС
        </button>
      </div>
      <dl className="unit-stats">
        {STAT_DEFS.map((def) => {
          const value = stats[def.stat];
          const { min, max } = bounds[def.stat];
          const isOutside = value < min || value > max;
          const change = (next: number) => registry.setCombatStatsAction(roster, id, { [def.stat]: next });

          return (
            <div key={def.stat} className="unit-stat">
              <dt>
                {def.label}
                <span className="muted"> · {def.text(value)}</span>
              </dt>
              <dd className="stat-slider">
                <span className="stat-bound muted">{min}</span>
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={1}
                  value={Math.min(max, Math.max(min, value))}
                  aria-label={def.label}
                  onChange={(event) => change(Number(event.target.value))}
                />
                <span className="stat-bound muted">{max}</span>
                <input
                  className="stat-number"
                  type="number"
                  min={0}
                  step={1}
                  value={value}
                  aria-label={`${def.label}, число`}
                  onChange={(event) => {
                    if (event.target.value !== "") {
                      change(Number(event.target.value));
                    }
                  }}
                />
              </dd>
              {isOutside ? (
                <span className="shift-warning">
                  Значение вне границ {min}–{max}.
                </span>
              ) : null}
            </div>
          );
        })}
        <div className="unit-stat">
          <dt>Способ передвижения</dt>
          <dd>
            <select
              className="stat-select"
              value={stats.movement}
              onChange={(event) =>
                registry.setCombatStatsAction(roster, id, { movement: event.target.value as TUnitMovement })
              }
            >
              {MOVEMENTS.map((movement) => (
                <option key={movement} value={movement}>
                  {MOVEMENT_LABELS[movement]}
                </option>
              ))}
            </select>
          </dd>
        </div>
      </dl>
    </section>
  );
};

export { CombatStats };
