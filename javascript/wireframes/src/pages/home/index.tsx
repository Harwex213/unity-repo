import { useMemo } from "react";
import { PageContext } from "../../common/page-context";
import { navigate } from "../../common/router";
import { MiniStage } from "../../common/stage";
import { PAGES } from "../registry";
import { EDGES, NODE, NODES, PREVIEW_SCALE, edgePoints, rectOf } from "./graph";
import { steps } from "./steps";
import type { TPageContext } from "../../common/page-context";
import type { TPoint } from "../../common/geometry";
import type { TPage } from "../types";

// The home page: the graph of pages. A node is a card with the title and a live miniature of the page.

const PREVIEW_CONTEXT: TPageContext = { action: null, key: 0, preview: true };

const pathOf = (points: TPoint[]) => points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x} ${point.y}`).join(" ");

// The label of an edge stands at the middle of its longest segment.
const labelAt = (points: TPoint[]) => {
  let best = { length: -1, middle: { x: 0, y: 0 } };
  for (let index = 1; index < points.length; index++) {
    const a = points[index - 1];
    const b = points[index];
    if (!a || !b) continue;
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (length > best.length) {
      best = { length, middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
    }
  }
  return best;
};

const Node = ({ page, x, y }: { page: TPage; x: number; y: number }) => (
  <button
    type="button"
    data-guide={`node-${page.id}`}
    onClick={() => navigate(page.path)}
    className="panel"
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: NODE.width,
      height: NODE.height,
      padding: 0,
      cursor: "pointer",
      overflow: "hidden",
      display: "flex",
      flexDirection: "column",
      textAlign: "left",
      background: "var(--paper)",
    }}
    title={`Открыть «${page.title}»`}
  >
    <div style={{ padding: "6px 10px", fontWeight: 800, fontSize: 14, borderBottom: "1.5px solid var(--ink)", width: "100%" }}>
      {page.title}
    </div>
    <div style={{ flex: 1, display: "grid", placeItems: "center", width: "100%", background: "var(--bg)" }}>
      <MiniStage scale={PREVIEW_SCALE}>
        <page.Component />
      </MiniStage>
    </div>
  </button>
);

const HomePage = () => {
  const pages = useMemo(() => new Map(PAGES.map((page) => [page.id, page])), []);
  const cycle = ["phase-build", "phase-resources", "phase-movement", "phase-battle"].map((id) => NODES.find((node) => node.id === id));
  const menu = ["new-game", "continue", "network", "settings"].map((id) => NODES.find((node) => node.id === id));
  const boxOf = (list: typeof cycle) => {
    const rects = list.filter((node) => !!node).map((node) => rectOf(node));
    const left = Math.min(...rects.map((rect) => rect.x));
    const top = Math.min(...rects.map((rect) => rect.y));
    return {
      left: left - 14,
      top: top - 14,
      width: Math.max(...rects.map((rect) => rect.x + rect.w)) - left + 28,
      height: Math.max(...rects.map((rect) => rect.y + rect.h)) - top + 28,
    };
  };
  const cycleBox = boxOf(cycle);

  return (
    <div style={{ position: "absolute", inset: 0, background: "var(--paper)" }}>
      <div style={{ position: "absolute", left: 40, top: 26 }}>
        <div style={{ fontSize: 28, fontWeight: 800 }}>Остров: граф страниц</div>
        <div className="muted">Клик по карточке открывает страницу. «? Гид» на каждой странице объясняет её элементы.</div>
      </div>

      <div data-guide="menu-column" style={{ position: "absolute", ...boxOf(menu), pointerEvents: "none" }} />
      <div
        data-guide="turn-cycle"
        style={{
          position: "absolute",
          ...cycleBox,
          border: "1.5px dashed var(--line)",
          borderRadius: 14,
          pointerEvents: "none",
        }}
      />
      <div
        className="muted bold"
        style={{
          position: "absolute",
          left: cycleBox.left + cycleBox.width / 2 - 80,
          top: cycleBox.top + cycleBox.height / 2 - 26,
          width: 160,
          textAlign: "center",
          fontSize: 15,
        }}
      >
        Ход игры
        <div className="small" style={{ fontWeight: 400 }}>
          ↻ четыре фазы по кругу
        </div>
      </div>

      <svg style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }} width={1600} height={900}>
        <defs>
          <marker id="home-arrow" viewBox="0 0 10 10" refX={9} refY={5} markerWidth={9} markerHeight={9} orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 Z" fill="var(--ink)" />
          </marker>
        </defs>
        {EDGES.map((edge) => {
          const points = edgePoints(edge);
          const label = edge.label ? labelAt(points) : null;
          return (
            <g key={`${edge.from}-${edge.to}`} data-guide={edge.guide}>
              <path d={pathOf(points)} fill="none" stroke="var(--ink)" strokeWidth={2} markerEnd="url(#home-arrow)" />
              {label && edge.label ? (
                <g transform={`translate(${label.middle.x} ${label.middle.y})`}>
                  <rect
                    x={-edge.label.length * 3.9 - 8}
                    y={-11}
                    width={edge.label.length * 7.8 + 16}
                    height={22}
                    rx={11}
                    fill="var(--paper)"
                    stroke="var(--ink)"
                    strokeWidth={1.2}
                  />
                  <text textAnchor="middle" y={4.5} fontSize={12.5} fontWeight={700} fill="var(--ink)">
                    {edge.label}
                  </text>
                </g>
              ) : null}
            </g>
          );
        })}
      </svg>

      <PageContext.Provider value={PREVIEW_CONTEXT}>
        {NODES.map((node) => {
          const page = pages.get(node.id);
          return page ? <Node key={node.id} page={page} x={node.x} y={node.y} /> : null;
        })}
      </PageContext.Provider>
    </div>
  );
};

const page: TPage = {
  id: "home",
  path: "/",
  title: "Граф страниц",
  Component: HomePage,
  steps,
  alwaysTag: "на экране",
};

export { page };
