import { useContext, useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { Glyph } from "../../common/glyphs";
import { PageContext, usePreview } from "../../common/page-context";
import { Modal } from "../../common/ui";
import { TECHS, TECH_ROOT } from "../../game/techs";
import type { TTech, TTechGlyph } from "../../game/techs";

// «Технологии»: the tech tree as a snowflake. The root is in the centre, one branch per theme
// goes out on its spoke, deeper techs sit further out. The layout is computed from the data:
// - every tech hangs on its parent `requires[0]`; the other required techs are cross-link edges;
// - a branch gets an angle sector in proportion to the number of its leaves;
// - the distance from the centre grows with the depth; the snowflake is stretched sideways (`STRETCH_X`)
//   to use the wide viewport, and turned to the angle at which it fits the viewport at the largest zoom.
// Drag moves the plan, the wheel zooms around the cursor. At open the whole tree fits, the root in the centre.
// The plan is bounded: the zoom goes from "the whole tree fits" to `ZOOM.max`, and a drag never moves
// the tree out of the canvas. The side panel on the right shows the selected tech.
// The page action `tech:<id>` opens the modal with that tech selected.

const MODAL = { width: 1400 };
const PANEL = { width: 320, gap: 14, picture: 168 };
const VIEW = { width: MODAL.width - 48 - PANEL.width - PANEL.gap, height: 720 };
const RING = { first: 110, step: 92 };
const STRETCH_X = 1.3;
const TURNS = 72;
const NODE_R = 24;
const LABEL = { font: 13, line: 15, charWidth: 7.4, maxChars: 11 };
const ZOOM = { max: 2.5, wheel: 0.0015, margin: 16, button: 1.25 };
const DRAG_THRESHOLD = 4;

type TPlace = { tech: TTech; depth: number; x: number; y: number; lines: string[] };
type TState = "learned" | "available" | "locked";
type TView = { x: number; y: number; k: number };

const techById = new Map(TECHS.map((tech) => [tech.id, tech]));

// A long name is split into two lines at the space closest to its middle.
const labelLines = (label: string) => {
  if (label.length <= LABEL.maxChars || !label.includes(" ")) return [label];
  let best = -1;
  for (let index = 0; index < label.length; index += 1) {
    if (label[index] === " " && (best < 0 || Math.abs(index - label.length / 2) < Math.abs(best - label.length / 2))) {
      best = index;
    }
  }
  return [label.slice(0, best), label.slice(best + 1)];
};

const layoutSnowflake = (turn: number): Map<string, TPlace> => {
  const children = new Map<string, string[]>();
  for (const tech of TECHS) {
    const parent = tech.requires[0];
    if (parent) children.set(parent, [...(children.get(parent) ?? []), tech.id]);
  }
  const leafCount = new Map<string, number>();
  const leaves = (id: string): number => {
    const known = leafCount.get(id);
    if (known !== undefined) return known;
    const list = children.get(id) ?? [];
    const count = list.length === 0 ? 1 : list.reduce((sum, child) => sum + leaves(child), 0);
    leafCount.set(id, count);
    return count;
  };
  const places = new Map<string, TPlace>();
  const place = (id: string, depth: number, from: number, to: number) => {
    const tech = techById.get(id);
    if (!tech) return;
    const angle = (from + to) / 2;
    const radius = depth === 0 ? 0 : RING.first + (depth - 1) * RING.step;
    places.set(id, { tech, depth, x: Math.cos(angle) * radius * STRETCH_X, y: Math.sin(angle) * radius, lines: labelLines(tech.label) });
    const list = children.get(id) ?? [];
    const total = leaves(id);
    let start = from;
    for (const child of list) {
      const end = start + ((to - from) * leaves(child)) / total;
      place(child, depth + 1, start, end);
      start = end;
    }
  };
  // At turn 0 the first branch points straight up.
  const firstBranch = (children.get(TECH_ROOT) ?? [])[0];
  const firstShare = firstBranch ? leaves(firstBranch) / leaves(TECH_ROOT) : 0;
  const from = -Math.PI / 2 - Math.PI * firstShare + turn;
  place(TECH_ROOT, 0, from, from + Math.PI * 2);
  return places;
};

type TBounds = { minX: number; maxX: number; minY: number; maxY: number };

// The box of the tree around the root, labels included.
const boundsOf = (places: Map<string, TPlace>): TBounds => {
  const bounds = { minX: 0, maxX: 0, minY: 0, maxY: 0 };
  for (const item of places.values()) {
    const halfWidth = Math.max(NODE_R, (Math.max(...item.lines.map((line) => line.length)) * LABEL.charWidth) / 2);
    const bottom = item.y + NODE_R + 6 + (item.lines.length + 1) * LABEL.line;
    bounds.minX = Math.min(bounds.minX, item.x - halfWidth);
    bounds.maxX = Math.max(bounds.maxX, item.x + halfWidth);
    bounds.minY = Math.min(bounds.minY, item.y - NODE_R - 8);
    bounds.maxY = Math.max(bounds.maxY, bottom);
  }
  return bounds;
};

// The view at open: the root in the centre, the zoom at which the whole tree fits around it.
const fitView = (places: Map<string, TPlace>): TView => {
  const bounds = boundsOf(places);
  const reachX = Math.max(-bounds.minX, bounds.maxX);
  const reachY = Math.max(-bounds.minY, bounds.maxY);
  const k = Math.min(ZOOM.max, (VIEW.width / 2 - ZOOM.margin) / reachX, (VIEW.height / 2 - ZOOM.margin) / reachY);
  return { x: VIEW.width / 2, y: VIEW.height / 2, k };
};

// Keeps the zoom between the fit and `ZOOM.max`, and the tree box on the canvas:
// a box smaller than the canvas stays inside it, a larger box always covers it.
const clampView = (view: TView, bounds: TBounds, minK: number): TView => {
  const k = Math.min(ZOOM.max, Math.max(minK, view.k));
  const clampAxis = (value: number, min: number, max: number, size: number) => {
    const a = ZOOM.margin - min * k;
    const b = size - ZOOM.margin - max * k;
    return Math.min(Math.max(a, b), Math.max(Math.min(a, b), value));
  };
  return {
    k,
    x: clampAxis(view.x, bounds.minX, bounds.maxX, VIEW.width),
    y: clampAxis(view.y, bounds.minY, bounds.maxY, VIEW.height),
  };
};

// The turn of the snowflake that fits the viewport at the largest zoom.
const bestLayout = () => {
  let best = layoutSnowflake(0);
  for (let index = 1; index < TURNS; index += 1) {
    const candidate = layoutSnowflake((index * Math.PI * 2) / TURNS);
    if (fitView(candidate).k > fitView(best).k) best = candidate;
  }
  return best;
};

// ---------- Glyphs of techs: outline placeholders in a 24 × 24 box ----------

const PAPER = "var(--paper)";

const TECH_GLYPHS: Record<TTechGlyph, ReactNode> = {
  root: (
    <>
      <path d="M6 20 L12 8 L18 20 Z" fill={PAPER} />
      <path d="M12 8 V3 M9 5 L12 3 L15 5" />
    </>
  ),
  spear: <path d="M5 19 L16 8 M16 8 L14 5 L19 5 L19 10 L16 8" fill={PAPER} />,
  sword: (
    <>
      <path d="M17 4 L20 4 L20 7 L10 17 L7 14 Z" fill={PAPER} />
      <path d="M6 12 L12 18 M7.5 16.5 L4 20" />
    </>
  ),
  halberd: (
    <>
      <path d="M8 21 V3" />
      <path d="M8 5 C 14 5, 16 8, 16 11 C 13 11, 10 10, 8 9 Z" fill={PAPER} />
    </>
  ),
  helmet: (
    <>
      <path d="M5 19 V11 a7 7 0 0 1 14 0 V19 Z" fill={PAPER} />
      <path d="M8 13 H16 M12 13 V19" />
    </>
  ),
  sling: (
    <>
      <path d="M5 4 C 5 14, 12 16, 18 18" />
      <circle cx={18} cy={18} r={2.6} fill={PAPER} />
    </>
  ),
  bow: (
    <>
      <path d="M7 3 C 17 7, 17 17, 7 21 Z" fill={PAPER} />
      <path d="M4 12 H19 M16 9.5 L19 12 L16 14.5" />
    </>
  ),
  arrow: <path d="M4 20 L19 5 M13 5 H19 V11 M4 16 L8 20 M7 13 L11 17" />,
  horseshoe: <path d="M6 20 V11 a6 6 0 0 1 12 0 V20 H15 V11 a3 3 0 0 0 -6 0 V20 Z" fill={PAPER} />,
  horse: <path d="M6 20 L8 12 L6 8 L10 4 L14 6 L18 12 L16 14 L13 11 L13 20 Z" fill={PAPER} />,
  brick: (
    <>
      <rect x={3} y={6} width={18} height={12} fill={PAPER} />
      <path d="M3 12 H21 M9 6 V12 M15 6 V12 M12 12 V18" />
    </>
  ),
  tower: <path d="M6 21 V8 H8 V5 H10 V8 H14 V5 H16 V8 H18 V21 Z M10.5 21 V16 H13.5 V21" fill={PAPER} />,
  catapult: (
    <>
      <path d="M3 18 H21" />
      <path d="M6 18 L14 6" strokeWidth={2.2} />
      <circle cx={15} cy={5} r={2.2} fill={PAPER} />
      <circle cx={7} cy={19} r={2} fill={PAPER} />
      <circle cx={18} cy={19} r={2} fill={PAPER} />
    </>
  ),
  arch: <path d="M3 20 V8 H21 V20 H17 V14 a5 5 0 0 0 -10 0 V20 Z" fill={PAPER} />,
  wheat: (
    <>
      <path d="M12 21 V6" />
      <path d="M12 9 C 9 9, 8 7, 8 5 C 10 5, 12 6, 12 9 Z M12 9 C 15 9, 16 7, 16 5 C 14 5, 12 6, 12 9 Z" fill={PAPER} />
      <path d="M12 14 C 9 14, 8 12, 8 10 C 10 10, 12 11, 12 14 Z M12 14 C 15 14, 16 12, 16 10 C 14 10, 12 11, 12 14 Z" fill={PAPER} />
    </>
  ),
  drop: <path d="M12 3 C 16 9, 18 12, 18 15 a6 6 0 0 1 -12 0 C 6 12, 8 9, 12 3 Z" fill={PAPER} />,
  mill: (
    <>
      <path d="M9 21 L10 12 H14 L15 21 Z" fill={PAPER} />
      <path d="M12 10 L5 3 M12 10 L19 3 M12 10 L5 17 M12 10 L19 17" />
    </>
  ),
  cow: (
    <>
      <rect x={4} y={9} width={14} height={7} rx={2} fill={PAPER} />
      <path d="M6 16 V20 M16 16 V20 M18 10 L21 8 M18 12 H21" />
    </>
  ),
  filter: <path d="M3 4 H21 L14 12 V19 L10 21 V12 Z" fill={PAPER} />,
  cross: <path d="M9 3 H15 V9 H21 V15 H15 V21 H9 V15 H3 V9 H9 Z" fill={PAPER} />,
  flag: (
    <>
      <path d="M5 21 V3" />
      <path d="M5 4 H18 L15 8 L18 12 H5" fill={PAPER} />
    </>
  ),
  scroll: (
    <>
      <path d="M6 4 H18 V20 H6 Z" fill={PAPER} />
      <path d="M9 8 H15 M9 12 H15 M9 16 H13" />
    </>
  ),
  book: (
    <>
      <path d="M12 6 C 9 4, 6 4, 3 5 V19 C 6 18, 9 18, 12 20 C 15 18, 18 18, 21 19 V5 C 18 4, 15 4, 12 6 Z" fill={PAPER} />
      <path d="M12 6 V20" />
    </>
  ),
  star: <path d="M12 3 L14.6 9 L21 9.5 L16 13.6 L17.6 20 L12 16.5 L6.4 20 L8 13.6 L3 9.5 L9.4 9 Z" fill={PAPER} />,
  flask: (
    <>
      <path d="M10 3 V9 L4 19 a1.5 1.5 0 0 0 1.3 2 H18.7 a1.5 1.5 0 0 0 1.3 -2 L14 9 V3" fill={PAPER} />
      <path d="M8.5 3 H15.5 M7 15 H17" />
    </>
  ),
};

const TechGlyph = ({ name, x, y, size, opacity }: { name: TTechGlyph; x: number; y: number; size: number; opacity: number }) => (
  <g
    transform={`translate(${x - size / 2} ${y - size / 2}) scale(${size / 24})`}
    opacity={opacity}
    fill="none"
    stroke="var(--ink)"
    strokeWidth={1.7}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {TECH_GLYPHS[name]}
  </g>
);

// ---------- The side panel: the selected tech ----------

// A wireframe picture: a framed square, crossed like an image placeholder, the tech glyph in the middle.
const TechPicture = ({ tech, dim }: { tech: TTech; dim: boolean }) => {
  const size = PANEL.picture;
  return (
    <svg width={size} height={size} style={{ display: "block", margin: "0 auto" }}>
      <rect x={1} y={1} width={size - 2} height={size - 2} rx={6} fill="var(--soft)" stroke="var(--ink)" strokeWidth={1.5} />
      <path d={`M1 1 L${size - 1} ${size - 1} M${size - 1} 1 L1 ${size - 1}`} stroke="var(--line)" strokeWidth={1} />
      <circle cx={size / 2} cy={size / 2} r={size * 0.3} fill="var(--paper)" stroke="var(--ink)" strokeWidth={2} />
      <TechGlyph name={tech.glyph} x={size / 2} y={size / 2} size={size * 0.38} opacity={dim ? 0.45 : 1} />
    </svg>
  );
};

const TechPanel = ({ tech, state, canLearn, reason, onLearn, onSelect }: {
  tech: TTech;
  state: TState;
  canLearn: boolean;
  reason: string;
  onLearn: () => void;
  onSelect: (id: string) => void;
}) => (
  <div className="panel-soft col" style={{ width: PANEL.width, flex: "none", padding: 16, gap: 10, height: VIEW.height, boxSizing: "border-box" }}>
    <TechPicture tech={tech} dim={state === "locked"} />
    <div style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}>{tech.label}</div>
    <div className="small" style={{ lineHeight: 1.4 }}>{tech.description}</div>
    <div className="row" style={{ gap: 8, alignItems: "center" }}>
      <span
        className="num bold"
        title="Цена в науке"
        style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 10px", border: "1.5px solid var(--ink)", borderRadius: 999, background: "var(--paper)", fontSize: 16 }}
      >
        <Glyph name="science" size={18} />
        {tech.cost}
      </span>
      <span className="small muted">{state === "learned" ? "изучено" : "науки"}</span>
    </div>
    {tech.requires.length > 0 ? (
      <div className="col" style={{ gap: 6 }}>
        <span className="tiny muted">Требуется</span>
        <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
          {tech.requires.map((id) => (
            <button
              key={id}
              type="button"
              className="btn btn-small"
              onClick={() => onSelect(id)}
              style={{ borderRadius: 999 }}
            >
              {techById.get(id)?.label}
            </button>
          ))}
        </div>
      </div>
    ) : null}
    <div style={{ flex: 1 }} />
    <button type="button" className="btn btn-primary" disabled={!canLearn} onClick={onLearn}>
      Изучить
    </button>
    <div className={`small ${canLearn ? "muted" : ""}`} style={{ textAlign: "center", minHeight: 18 }}>
      {reason}
    </div>
  </div>
);

// ---------- The modal ----------

const stateOf = (tech: TTech, learned: Set<string>): TState => {
  if (learned.has(tech.id)) return "learned";
  return tech.requires.every((id) => learned.has(id)) ? "available" : "locked";
};

const EDGE_STYLE: Record<"learned" | "open" | "locked", { stroke: string; width: number; dash?: string }> = {
  learned: { stroke: "var(--ink)", width: 4 },
  open: { stroke: "var(--ink)", width: 1.6 },
  locked: { stroke: "var(--faint)", width: 1.4, dash: "5 4" },
};

const TechModal = ({ science, onClose }: { science: number; onClose: () => void }) => {
  const preview = usePreview();
  const places = useMemo(bestLayout, []);
  const [learned, setLearned] = useState(() => new Set(TECHS.filter((tech) => tech.learned).map((tech) => tech.id)));
  const [spent, setSpent] = useState(0);
  const { action } = useContext(PageContext);
  const [selected, setSelected] = useState(() => {
    const asked = action?.startsWith("tech:") ? action.slice("tech:".length) : null;
    return asked && techById.has(asked) ? asked : TECH_ROOT;
  });
  const fit = useMemo(() => fitView(places), [places]);
  const bounds = useMemo(() => boundsOf(places), [places]);
  const [view, setRawView] = useState<TView>(fit);
  const setView = (next: TView | ((current: TView) => TView)) =>
    setRawView((current) => clampView(typeof next === "function" ? next(current) : next, bounds, fit.k));
  const viewportRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ startX: number; startY: number; view: TView; moved: boolean; techId: string | null } | null>(null);
  const left = science - spent;

  // Pointer position in stage units inside the viewport (the stage itself may be scaled).
  const toLocal = (clientX: number, clientY: number) => {
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return { x: 0, y: 0, ratio: 1 };
    const ratio = VIEW.width / rect.width;
    return { x: (clientX - rect.left) * ratio, y: (clientY - rect.top) * ratio, ratio };
  };

  const zoomAt = (localX: number, localY: number, factor: number) =>
    setView((current) => {
      const k = Math.min(ZOOM.max, Math.max(fit.k, current.k * factor));
      const applied = k / current.k;
      return { k, x: localX - (localX - current.x) * applied, y: localY - (localY - current.y) * applied };
    });

  // The wheel listener is not passive, so the page does not scroll while the tree zooms.
  useEffect(() => {
    const element = viewportRef.current;
    if (preview || !element) return undefined;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const local = toLocal(event.clientX, event.clientY);
      zoomAt(local.x, local.y, Math.exp(-event.deltaY * ZOOM.wheel));
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [preview]);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button")) return;
    const node = (event.target as Element).closest("[data-tech]");
    drag.current = { startX: event.clientX, startY: event.clientY, view, moved: false, techId: node?.getAttribute("data-tech") ?? null };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current) return;
    const { ratio } = toLocal(event.clientX, event.clientY);
    const dx = (event.clientX - current.startX) * ratio;
    const dy = (event.clientY - current.startY) * ratio;
    if (!current.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    current.moved = true;
    setView({ ...current.view, x: current.view.x + dx, y: current.view.y + dy });
  };
  const onPointerUp = () => {
    const current = drag.current;
    drag.current = null;
    if (current && !current.moved && current.techId) setSelected(current.techId);
  };

  const tech = techById.get(selected);
  const techState = tech ? stateOf(tech, learned) : "locked";
  const missing = tech ? tech.requires.filter((id) => !learned.has(id)) : [];
  const reason = !tech
    ? ""
    : techState === "learned"
      ? "Уже изучено"
      : techState === "locked"
        ? `Нужны: ${missing.map((id) => techById.get(id)?.label).join(", ")}`
        : left < tech.cost
          ? `Не хватает науки: нужно ${tech.cost}, есть ${left}`
          : `Останется ${left - tech.cost} науки`;
  const canLearn = Boolean(tech) && techState === "available" && tech !== undefined && left >= tech.cost;
  const learn = () => {
    if (!tech || !canLearn) return;
    setLearned((set) => new Set([...set, tech.id]));
    setSpent((value) => value + tech.cost);
  };

  const edges = TECHS.flatMap((item) =>
    item.requires.map((required) => {
      const from = places.get(required);
      const to = places.get(item.id);
      if (!from || !to) return null;
      const kind = learned.has(item.id) ? "learned" : learned.has(required) ? "open" : "locked";
      const style = EDGE_STYLE[kind];
      return (
        <line
          key={`${required}-${item.id}`}
          x1={from.x}
          y1={from.y}
          x2={to.x}
          y2={to.y}
          stroke={style.stroke}
          strokeWidth={style.width}
          strokeDasharray={style.dash}
          strokeLinecap="round"
        />
      );
    }),
  );

  const nodes = [...places.values()].map((item) => {
    const state = stateOf(item.tech, learned);
    const isSelected = item.tech.id === selected;
    const dim = state === "locked";
    const textColor = dim ? "var(--muted)" : "var(--ink)";
    const costText = state === "learned" ? "изучено" : `наука ${item.tech.cost}`;
    const labelTop = item.y + NODE_R + 6 + LABEL.font;
    const labelWidth = Math.max(...item.lines.map((line) => line.length), costText.length) * LABEL.charWidth * 0.92 + 6;
    return (
      <g key={item.tech.id} data-tech={item.tech.id} style={{ cursor: "pointer" }}>
        {isSelected ? <circle cx={item.x} cy={item.y} r={NODE_R + 8} fill="none" stroke="var(--ink)" strokeWidth={3} /> : null}
        {state === "available" ? (
          <circle cx={item.x} cy={item.y} r={NODE_R + 4} fill="var(--paper)" stroke="var(--ink)" strokeWidth={1.2} />
        ) : null}
        <circle
          cx={item.x}
          cy={item.y}
          r={NODE_R}
          fill={state === "learned" ? "var(--soft-2)" : state === "available" ? "var(--paper)" : "var(--soft)"}
          stroke={dim ? "var(--faint)" : "var(--ink)"}
          strokeWidth={state === "learned" ? 3 : dim ? 1.4 : 2}
          strokeDasharray={dim ? "4 3" : undefined}
        />
        <TechGlyph name={item.tech.glyph} x={item.x} y={item.y} size={26} opacity={dim ? 0.4 : 1} />
        <rect
          x={item.x - labelWidth / 2}
          y={item.y + NODE_R + 5}
          width={labelWidth}
          height={(item.lines.length + 1) * LABEL.line + 3}
          rx={4}
          fill="var(--paper)"
          opacity={0.92}
        />
        <text
          x={item.x}
          y={labelTop}
          textAnchor="middle"
          fontSize={LABEL.font}
          fontWeight={state === "locked" ? 500 : 700}
          fill={textColor}
          stroke="var(--paper)"
          strokeWidth={5}
          strokeLinejoin="round"
          style={{ paintOrder: "stroke" }}
        >
          {item.lines.map((line, index) => (
            <tspan key={line} x={item.x} dy={index === 0 ? 0 : LABEL.line}>
              {line}
            </tspan>
          ))}
          <tspan x={item.x} dy={LABEL.line} fontSize={LABEL.font - 2} fontWeight={400} fill="var(--muted)">
            {costText}
          </tspan>
        </text>
      </g>
    );
  });

  return (
    <Modal onClose={onClose} width={MODAL.width} guide="tech-tree">
      {/* The title with a compact counter of the science that is left. */}
      <div className="row" style={{ alignItems: "baseline", gap: 12 }}>
        <h2 className="modal-title">Технологии</h2>
        <span className="small bold num">Наука: {left}</span>
      </div>
      <div style={{ display: "flex", gap: PANEL.gap, alignItems: "stretch" }}>
        <div
          ref={viewportRef}
          className="panel-soft"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            drag.current = null;
          }}
          style={{
            position: "relative",
            width: VIEW.width,
            height: VIEW.height,
            overflow: "hidden",
            background: "var(--paper)",
            touchAction: "none",
            userSelect: "none",
            cursor: "grab",
          }}
        >
          <svg width={VIEW.width} height={VIEW.height} style={{ display: "block" }}>
            <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
              {edges}
              {nodes}
            </g>
          </svg>
          <div style={{ position: "absolute", top: 8, right: 8, display: "flex", gap: 6 }}>
            <button
              type="button"
              className="btn btn-small"
              disabled={view.k >= ZOOM.max - 0.001}
              onClick={() => zoomAt(VIEW.width / 2, VIEW.height / 2, ZOOM.button)}
            >
              +
            </button>
            <button
              type="button"
              className="btn btn-small"
              disabled={view.k <= fit.k + 0.001}
              onClick={() => zoomAt(VIEW.width / 2, VIEW.height / 2, 1 / ZOOM.button)}
            >
              −
            </button>
            <button type="button" className="btn btn-small" onClick={() => setView(fit)}>
              По центру
            </button>
          </div>
        </div>
        {tech ? (
          <TechPanel
            tech={tech}
            state={techState}
            canLearn={canLearn}
            reason={reason}
            onLearn={learn}
            onSelect={setSelected}
          />
        ) : null}
      </div>
    </Modal>
  );
};

export { TechModal };
