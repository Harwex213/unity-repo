import { Glyph } from "../../common/glyphs";
import { useKeydown } from "../../common/page-context";
import { Modal } from "../../common/ui";
import { BIOMES, BUILDINGS, CONTAMINATION_MAX, RESOURCES, facesOn } from "../../game/data";
import type { TIslandHex } from "../../game/island";

// The window of the dice faces: every face of the building on this biome and what it pays here.
// The rolled face is free, another face costs one power. The choice applies at once; the window stays open.
// The arrows, Home and End walk over the faces.

const FacetsModal = ({ hex, rolled, chosen, powerLeft, onChoose, onClose }: {
  hex: TIslandHex;
  rolled: number;
  chosen: number;
  powerLeft: number;
  onChoose: (index: number) => void;
  onClose: () => void;
}) => {
  const building = hex.building ? BUILDINGS[hex.building] : null;
  const faces = building ? facesOn(building, hex.biome) : [];
  const problemOf = (index: number) => {
    const face = faces[index];
    if (!face) return "Нет грани";
    if (hex.contamination + face.contamination >= CONTAMINATION_MAX) return "Гекс умрёт: заражение дойдёт до 20/20";
    if (index !== rolled && chosen === rolled && powerLeft < 1) return "Не хватает власти";
    return null;
  };
  const tryChoose = (index: number) => {
    if (index >= 0 && index < faces.length && problemOf(index) === null) {
      onChoose(index);
    }
  };

  useKeydown((event) => {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") tryChoose(chosen + 1);
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") tryChoose(chosen - 1);
    else if (event.key === "Home") tryChoose(0);
    else if (event.key === "End") tryChoose(faces.length - 1);
    else return;
    event.preventDefault();
  });

  if (!building) {
    return null;
  }
  return (
    <Modal title={`Грани кубика: ${building.label}`} onClose={onClose} width={760} guide="facets">
      <div className="muted" style={{ marginBottom: 14 }}>
        Биом «{BIOMES[hex.biome].label}», заражение гекса{" "}
        <b className="danger">
          <span className="biohazard">☣</span> {hex.contamination}/{CONTAMINATION_MAX}
        </b>
        . Выпавшая грань бесплатна, другая стоит 1 власти. Власти осталось: {powerLeft}.
      </div>
      <div className="row" style={{ gap: 10, alignItems: "stretch" }}>
        {faces.map((face, index) => {
          const problem = problemOf(index);
          const isChosen = index === chosen;
          return (
            <button
              key={index}
              type="button"
              onClick={() => tryChoose(index)}
              title={problem ?? undefined}
              style={{
                flex: 1,
                padding: "12px 6px",
                borderRadius: 10,
                // A constant 1.5px border; the chosen face gets an inset ring, so the faces never move.
                border: `1.5px ${problem ? "dashed" : "solid"} var(--ink)`,
                boxShadow: isChosen ? "inset 0 0 0 2px var(--ink)" : "none",
                background: isChosen ? "var(--soft-2)" : "var(--paper)",
                opacity: problem ? 0.5 : 1,
                cursor: problem ? "not-allowed" : "pointer",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 6,
              }}
            >
              <span className="tiny muted">грань {index + 1}</span>
              <span className="row" style={{ gap: 4 }}>
                <Glyph name={RESOURCES[face.resource].glyph} size={26} />
                <span style={{ fontSize: 24, fontWeight: 800 }}>{face.amount}</span>
              </span>
              <span className="bold danger small">
                <span className="biohazard">☣</span> +{face.contamination} → {Math.min(CONTAMINATION_MAX, hex.contamination + face.contamination)}/
                {CONTAMINATION_MAX}
              </span>
              <span className="tiny" style={{ fontWeight: 700 }}>
                {index === rolled ? "выпала · бесплатно" : "1 власть"}
              </span>
              {problem ? <span className="tiny danger">{problem}</span> : null}
            </button>
          );
        })}
      </div>
      <div className="tiny muted" style={{ marginTop: 12 }}>
        ← → Home End — ходить по граням. Новый выбор возвращает власть, потраченную на прежний. Esc закрывает окно.
      </div>
    </Modal>
  );
};

export { FacetsModal };
