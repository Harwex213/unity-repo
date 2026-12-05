import { useSignals } from "@preact/signals-react/runtime";
import { isOverridden, isStarStat, MOVEMENTS, STAT_DEFS } from "../../core/combat";
import { MOVEMENT_LABELS } from "../../core/units";
import { useStore } from "../../store/store";
import type { FC } from "react";
import type { TCombatStats, TUnitId, TUnitMovement } from "../../core/types";
import type { TOpenBoundsModalAction, TSetCombatStatsAction, TSetStarOverrideAction } from "../../domain/registry";

type TCombatStatsProps = {
  id: TUnitId;
  stats: TCombatStats;
  registry: {
    openBoundsModalAction: TOpenBoundsModalAction;
    setCombatStatsAction: TSetCombatStatsAction;
    setStarOverrideAction: TSetStarOverrideAction;
  };
};

/**
 * The stats of one unit. A number has a slider between the bounds shared by all
 * units and a field for an exact value. "МИН / МАКС" opens the bounds.
 * Experiment: the place on the star sets the five star stats. The toggle left of
 * a star stat turns on the override, and the slider and the field work again.
 */
const CombatStats: FC<TCombatStatsProps> = ({ id, stats, registry }) => {
  useSignals();
  const store = useStore();
  const combat = store.combat.combat.value;
  const bounds = combat.bounds;

  return (
    <section className="technology-block">
      <div className="combat-stats-head">
        <h2>Характеристики</h2>
        <button type="button" className="button" onClick={() => registry.openBoundsModalAction(true)}>
          МИН / МАКС
        </button>
      </div>
      <dl className="unit-stats">
        {STAT_DEFS.map((def) => {
          const value = stats[def.stat];
          const { min, max } = bounds[def.stat];
          const isOutside = value < min || value > max;
          const change = (next: number) => registry.setCombatStatsAction(id, { [def.stat]: next });
          const starStat = isStarStat(def.stat) ? def.stat : null;
          const isMatched = starStat !== null && !isOverridden(combat, id, starStat);

          return (
            <div key={def.stat} className={isMatched ? "unit-stat unit-stat--matched" : "unit-stat"}>
              <dt>
                {starStat ? (
                  <input
                    type="checkbox"
                    className="stat-override"
                    checked={!isMatched}
                    title={isMatched ? "Задаётся местом на звезде. Включите, чтобы задать вручную" : "Задано вручную"}
                    aria-label={`${def.label}: задать вручную`}
                    onChange={(event) => registry.setStarOverrideAction(id, starStat, event.target.checked)}
                  />
                ) : null}
                {def.label}
                <span className="muted"> · {def.text(value)}</span>
                {isMatched ? <span className="stat-source muted"> · по звезде</span> : null}
              </dt>
              <dd className="stat-slider">
                <span className="stat-bound muted">{min}</span>
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={1}
                  value={Math.min(max, Math.max(min, value))}
                  disabled={isMatched}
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
                  disabled={isMatched}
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
              onChange={(event) => registry.setCombatStatsAction(id, { movement: event.target.value as TUnitMovement })}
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
