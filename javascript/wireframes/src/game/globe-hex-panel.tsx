import type { ReactNode } from "react";
import { Box } from "../common/stage";
import { hexDistance } from "./hex";
import { HUD } from "./hud";
import { KIND_LABEL, describeCell } from "./world";
import type { TCell } from "./world";

// The panel of the selected cell of the globe, in the bottom slot of the HUD.
// A page shows it only while the globe is in the center and a cell is selected.
// - `lines` replaces the description of the cell (the phase of scouting tells the trail of the own island).
// - `children`: the actions on the right; only the phase of scouting has them («Разведать гекс», «Перелететь сюда»).

const cellTitle = (cell: TCell) =>
  cell.fog ? "Туман" : cell.kind === "own" ? "Ваш остров" : (cell.label ?? KIND_LABEL[cell.kind]);

const GlobeHexPanel = ({ cell, own, lines, children }: {
  cell: TCell;
  own: TCell | undefined;
  lines?: string[];
  children?: ReactNode;
}) => (
  <Box rect={HUD.hexPanel} className="panel" guide="hex-panel" style={{ display: "flex", padding: "10px 14px", gap: 14 }}>
    <div style={{ flex: 1, minWidth: 0 }}>
      <div className="bold" style={{ fontSize: 16 }}>
        {cellTitle(cell)}
        <span className="small muted" style={{ fontWeight: 400 }}>
          {" "}
          · {cell.q}, {cell.r} · {hexDistance(cell, own ?? cell)} гекс. от острова
        </span>
      </div>
      {(lines ?? (cell.kind === "own" && !cell.fog ? ["Здесь стоит ваш остров."] : describeCell(cell))).map((line) => (
        <div key={line} className="small">
          {line}
        </div>
      ))}
    </div>
    {children}
  </Box>
);

export { GlobeHexPanel };
