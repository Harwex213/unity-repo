import { useSignals } from "@preact/signals-react/runtime";
import { useEffect } from "react";
import { STAT_DEFS } from "../../core/combat";
import { useStore } from "../../store/store";
import type { FC } from "react";
import type { TOpenBoundsModalAction, TSetStatBoundAction } from "../../domain/registry";

type TBoundsModalProps = {
  registry: {
    openBoundsModalAction: TOpenBoundsModalAction;
    setStatBoundAction: TSetStatBoundAction;
  };
};

const ROSTER_TITLES = { units: "юнитов", enemies: "врагов" } as const;

/**
 * The MIN and MAX of every stat: the ends of the sliders. The bounds belong to a
 * roster: every unit shares them, every enemy shares them.
 * Esc, a click outside or "Готово" closes the modal.
 */
const BoundsModal: FC<TBoundsModalProps> = ({ registry }) => {
  useSignals();
  const store = useStore();
  const roster = store.ui.boundsModal.value;

  useEffect(() => {
    if (roster === null) {
      return undefined;
    }

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        registry.openBoundsModalAction(null);
      }
    };
    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [roster, registry]);

  if (roster === null) {
    return null;
  }

  const bounds = store.combat.combat.value.bounds[roster];
  const close = () => registry.openBoundsModalAction(null);

  return (
    <div className="modal-backdrop" onClick={close}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bounds-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="modal-header">
          <h2 id="bounds-title">МИН и МАКС характеристик {ROSTER_TITLES[roster]}</h2>
          <button type="button" className="icon-button" aria-label="Закрыть" onClick={close}>
            ✕
          </button>
        </header>
        <p className="muted modal-text">Это концы слайдеров. Границы общие для всех {ROSTER_TITLES[roster]}.</p>
        <div className="bounds-table">
          <span className="muted">Характеристика</span>
          <span className="muted">МИН</span>
          <span className="muted">МАКС</span>
          {STAT_DEFS.map((def) => (
            <div key={def.stat} className="bounds-row">
              <span>{def.label}</span>
              {(["min", "max"] as const).map((side) => (
                <input
                  key={side}
                  className="stat-number"
                  type="number"
                  min={0}
                  step={1}
                  value={bounds[def.stat][side]}
                  aria-label={`${def.label}, ${side === "min" ? "МИН" : "МАКС"}`}
                  onChange={(event) => {
                    if (event.target.value !== "") {
                      registry.setStatBoundAction(roster, def.stat, { [side]: Number(event.target.value) });
                    }
                  }}
                />
              ))}
            </div>
          ))}
        </div>
        <footer className="modal-footer">
          <button type="button" className="button button--primary" onClick={close}>
            Готово
          </button>
        </footer>
      </div>
    </div>
  );
};

export { BoundsModal };
