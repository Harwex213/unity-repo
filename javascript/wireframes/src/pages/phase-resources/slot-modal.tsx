import { Button } from "../../common/ui";
import { FLASK_MAX, flaskZone } from "../../game/data";

// «Слот заражения»: opens at the end of the phase when the flask shows 250 or more.
// Three reels stop from left to right, then the event and what it changed.
// The event is «Испарения» from ostrov-prototype (src/core/toxic-slot.ts), as in population-and-units.

const REELS = ["☣", "☠", "☣"];

const SlotModal = ({ flask, onNext }: { flask: number; onNext: () => void }) => (
  <div className="modal-scrim">
    <div className="modal" style={{ width: 520 }} data-guide="slot">
      <div className="row">
        <h2 className="modal-title" style={{ margin: 0 }}>
          Слот заражения
        </h2>
        <span className="spacer" />
        <span className="small muted">{flaskZone(flask)} последствия</span>
      </div>
      <div className="small muted" style={{ marginTop: 4 }}>
        Колба: {flask}/{FLASK_MAX}
      </div>
      <div className="row" style={{ gap: 12, justifyContent: "center", margin: "18px 0" }}>
        {REELS.map((symbol, index) => (
          <div
            key={index}
            className="panel"
            style={{ width: 96, height: 110, display: "grid", placeItems: "center", fontSize: 52, color: "var(--danger)" }}
          >
            <span className="biohazard">{symbol}</span>
          </div>
        ))}
      </div>
      <div className="panel-soft" style={{ padding: 14, background: "var(--paper)" }}>
        <div className="tiny bold danger">БЕДСТВИЕ</div>
        <div style={{ fontSize: 19, fontWeight: 800 }}>Испарения</div>
        <div className="small" style={{ marginTop: 4 }}>
          Над стоками поднялся сладковатый дым. Двое жителей перестали узнавать своих.
        </div>
        <div className="small bold danger" style={{ marginTop: 8 }}>
          2 жителя сошли с ума
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "center", marginTop: 18 }}>
        <Button variant="primary" onClick={onNext}>
          Перейти к фазе разведки
        </Button>
      </div>
    </div>
  </div>
);

export { SlotModal };
