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

/**
 * The MIN and MAX of every stat: the ends of the sliders. Every unit shares them.
 * Esc, a click outside or "Готово" closes the modal.
 */
const BoundsModal: FC<TBoundsModalProps> = ({ registry }) => {
  useSignals();
  const store = useStore();
  const isOpen = store.ui.isBoundsModalOpen.value;

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        registry.openBoundsModalAction(false);
      }
    };
    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, registry]);

  if (!isOpen) {
    return null;
  }

  const bounds = store.combat.combat.value.bounds;
  const close = () => registry.openBoundsModalAction(false);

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
          <h2 id="bounds-title">МИН и МАКС характеристик юнитов</h2>
          <button type="button" className="icon-button" aria-label="Закрыть" onClick={close}>
            ✕
          </button>
        </header>
        <p className="muted modal-text">Это концы слайдеров. Границы общие для всех юнитов.</p>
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
                      registry.setStatBoundAction(def.stat, { [side]: Number(event.target.value) });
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
