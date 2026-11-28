import { useSignals } from "@preact/signals-react/runtime";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { boundsOf, centerOn, fitRect, unionRect, zoomAt } from "../../core/board";
import { BOARDS } from "../../core/boards";
import { useStore } from "../../store/store";
import type { FC, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import type { TCamera, TPoint, TRect } from "../../core/board";
import type { TBoardId } from "../../core/boards";
import type {
  TFocusBoardNodeAction,
  TMoveBoardNodeAction,
  TSaveBoardAction,
  TSetBoardCameraAction,
} from "../../domain/registry";
import type { TBoardSaveStatus } from "../../store/boards-state";

type TBoardCanvasProps = {
  boardId: TBoardId;
  registry: {
    focusBoardNodeAction: TFocusBoardNodeAction;
    moveBoardNodeAction: TMoveBoardNodeAction;
    saveBoardAction: TSaveBoardAction;
    setBoardCameraAction: TSetBoardCameraAction;
  };
  /** The content of a node box. The box itself has the size from `BOARDS`. */
  renderNode: (nodeId: string) => ReactNode;
  nodeClassName?: (nodeId: string) => string;
  /** Where links attach inside a node box. The middle of the box by default. */
  edgeAnchor?: TPoint;
  /** A link that touches this node is drawn brighter. */
  highlightNodeId?: string | null;
  /** A click without a drag. */
  onNodeClick?: (nodeId: string, modifiers: { readonly shiftKey: boolean }) => void;
  onNodeDoubleClick?: (nodeId: string) => void;
  /** Extra text at the right end of the board toolbar. */
  hint?: ReactNode;
  /** Controls in the board toolbar, after "Вписать". */
  toolbar?: ReactNode;
  /** Changes the place of a dragged node, for example to keep it inside the star. */
  constrainNode?: (position: TPoint) => TPoint;
  /** A hidden node is not drawn and "Вписать" skips it. Every node is visible by default. */
  isNodeVisible?: (nodeId: string) => boolean;
  /** SVG content under the links and the nodes, in board units. For example the star of units. */
  underlay?: ReactNode;
  /** "Вписать" shows this rect too, not only the nodes. */
  underlayBounds?: TRect;
  /**
   * Every node gets two pins: an in pin on the left side and an out pin on the
   * right side. A drag from a pin to another node calls this function. A drag
   * from an out pin makes the dragged node `from`; a drag from an in pin makes
   * it `to`. Without the function the nodes have no pins.
   */
  onConnect?: (from: string, to: string) => void;
  /** A double click on a link. The link is drawn brighter under the pointer. */
  onEdgeDoubleClick?: (from: string, to: string) => void;
};

type TPinSide = "in" | "out";

/** The link a pin drag is drawing. `targetId` is the node under the pointer, if any. */
type TLinkDraft = {
  readonly nodeId: string;
  readonly side: TPinSide;
  readonly pointer: TPoint;
  readonly targetId: string | null;
};

type TDrag =
  | {
      readonly kind: "pan";
      readonly start: TPoint;
      readonly camera: TCamera;
      /** The link under the pointer when the press started, as `from|to`. */
      readonly edgeKey: string | null;
      moved: boolean;
    }
  | { readonly kind: "link"; readonly start: TPoint; readonly nodeId: string; readonly side: TPinSide; moved: boolean }
  | { readonly kind: "node"; readonly start: TPoint; readonly nodeId: string; readonly origin: TPoint; moved: boolean };

/** A press that moves less than this is a click, not a drag. */
const DRAG_THRESHOLD_PX = 3;
/** Two clicks on the same target within this time are a double click. */
const DOUBLE_CLICK_MS = 350;
/** The click target of the background in `lastClickRef`. */
const BACKGROUND = "";
/** The height of the board toolbar with its margin, in screen pixels. */
const TOOLBAR_HEIGHT = 56;
/** The radius of a pin. The center of a pin sits on the border of the node box. */
const PIN_RADIUS = 8;
/** The length of an arrowhead, in board units. */
const ARROW_LENGTH = 14;
/** Half the width of an arrowhead, in board units. */
const ARROW_HALF_WIDTH = 8;
/** The background grid step in board units. */
const GRID_STEP = 40;

const STATUS_TEXT: Readonly<Record<TBoardSaveStatus, string>> = {
  loading: "Загружаю…",
  saved: "Сохранено",
  saving: "Сохраняю…",
  readonly: "Только чтение",
  error: "Ошибка",
};

/**
 * A Bézier curve from an out pin to the base of an arrowhead. Both ends run
 * horizontally, so the curve leaves an out pin to the right and enters an in
 * pin from the left.
 */
const curvePath = (start: TPoint, end: TPoint) => {
  const bend = Math.max(60, Math.abs(end.x - start.x) / 2);

  return `M ${start.x} ${start.y} C ${start.x + bend} ${start.y}, ${end.x - bend} ${end.y}, ${end.x} ${end.y}`;
};

/** An arrowhead that points right and ends at `tip`. */
const arrowHeadPoints = (tip: TPoint) => {
  const base = tip.x - ARROW_LENGTH;

  return `${tip.x},${tip.y} ${base},${tip.y - ARROW_HALF_WIDTH} ${base},${tip.y + ARROW_HALF_WIDTH}`;
};

/** The curve and the arrowhead of a link that ends at `tip`. */
const Arrow: FC<{ start: TPoint; tip: TPoint; className: string; edgeKey?: string }> = ({
  start,
  tip,
  className,
  edgeKey,
}) => {
  const d = curvePath(start, { x: tip.x - ARROW_LENGTH + 1, y: tip.y });

  return (
    <g className={className} data-edge={edgeKey}>
      {edgeKey ? <path className="board-link-hit" d={d} /> : null}
      <path className="board-link-line" d={d} />
      <polygon className="board-link-head" points={arrowHeadPoints(tip)} />
    </g>
  );
};

/**
 * A canvas with zoom and pan. The wheel and a trackpad pinch zoom around the
 * cursor. Dragging the background pans, dragging a node moves it. The board
 * saves itself when a drag ends.
 */
const BoardCanvas: FC<TBoardCanvasProps> = ({
  boardId,
  registry,
  renderNode,
  nodeClassName,
  edgeAnchor,
  highlightNodeId,
  onNodeClick,
  onNodeDoubleClick,
  hint,
  toolbar,
  constrainNode,
  isNodeVisible,
  underlay,
  underlayBounds,
  onConnect,
  onEdgeDoubleClick,
}) => {
  useSignals();
  const store = useStore();
  const board = store.boards[boardId];
  const { file, nodeIds, nodeSize } = BOARDS[boardId];
  const layout = board.layout.value;
  const camera = board.camera.value;
  const focusNodeId = board.focusNodeId.value;
  const saveStatus = board.saveStatus.value;
  const viewportRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<TDrag | null>(null);
  // Pointer capture sends click and dblclick to the board, not to the node, so the board detects double clicks itself.
  const lastClickRef = useRef<{ readonly target: string; readonly time: number } | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [linkDraft, setLinkDraft] = useState<TLinkDraft | null>(null);
  const { directed } = BOARDS[boardId];
  const anchor = edgeAnchor ?? { x: nodeSize.width / 2, y: nodeSize.height / 2 };

  /** Pointer capture keeps the events on the board, so the node under the pointer is found by its position. */
  const nodeUnder = (clientX: number, clientY: number) => {
    return document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>("[data-node-id]")?.dataset.nodeId ?? null;
  };

  const toBoardPoint = (clientX: number, clientY: number): TPoint => {
    const rect = viewportRef.current?.getBoundingClientRect();
    const current = board.camera.peek();
    if (!rect || !current) {
      return { x: 0, y: 0 };
    }

    return {
      x: (clientX - rect.left - current.x) / current.scale,
      y: (clientY - rect.top - current.y) / current.scale,
    };
  };

  const viewportSize = () => {
    const element = viewportRef.current;
    return element ? { width: element.clientWidth, height: element.clientHeight } : null;
  };

  const fit = () => {
    const size = viewportSize();
    const current = board.layout.peek();
    if (size && size.width > 0 && current) {
      const visible = Object.fromEntries(
        Object.entries(current.positions).filter(([nodeId]) => isNodeVisible?.(nodeId) ?? true),
      );
      const nodesRect = boundsOf(visible, nodeSize);
      const rect = underlayBounds ? unionRect(nodesRect, underlayBounds) : nodesRect;
      // The toolbar covers the top of the board, so the fit leaves room for the toolbar.
      const camera = fitRect(rect, { width: size.width, height: size.height - TOOLBAR_HEIGHT });
      registry.setBoardCameraAction(boardId, { ...camera, y: camera.y + TOOLBAR_HEIGHT });
    }
  };

  const zoomBy = (factor: number) => {
    const size = viewportSize();
    const current = board.camera.peek();
    if (size && current) {
      registry.setBoardCameraAction(boardId, zoomAt(current, { x: size.width / 2, y: size.height / 2 }, factor));
    }
  };

  // The first time the board is shown, fit every node into the viewport.
  useLayoutEffect(() => {
    if (layout && !camera) {
      fit();
    }
  });

  // A list asked to show a node: center it and keep the zoom.
  useLayoutEffect(() => {
    const size = viewportSize();
    if (!focusNodeId || !layout || !camera || !size) {
      return;
    }

    const position = layout.positions[focusNodeId];
    if (position) {
      registry.setBoardCameraAction(
        boardId,
        centerOn(camera, { x: position.x + anchor.x, y: position.y + anchor.y }, size),
      );
    }
    registry.focusBoardNodeAction(boardId, null);
  });

  // React attaches wheel listeners as passive, and a passive listener cannot stop the page zoom.
  useEffect(() => {
    const element = viewportRef.current;
    if (!element) {
      return;
    }

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const current = board.camera.peek();
      if (!current) {
        return;
      }

      const rect = element.getBoundingClientRect();
      // A pinch arrives as a wheel event with ctrlKey and small deltas.
      const factor = Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0015));
      registry.setBoardCameraAction(
        boardId,
        zoomAt(current, { x: event.clientX - rect.left, y: event.clientY - rect.top }, factor),
      );
    };

    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [board, boardId, registry]);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !layout || !camera) {
      return;
    }

    const start = { x: event.clientX, y: event.clientY };
    const pinElement = (event.target as Element).closest<HTMLElement>("[data-pin]");
    const pinNodeId = pinElement?.dataset.pin;
    if (onConnect && pinNodeId && layout.positions[pinNodeId]) {
      const side: TPinSide = pinElement?.dataset.pinSide === "in" ? "in" : "out";
      dragRef.current = { kind: "link", start, nodeId: pinNodeId, side, moved: false };
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }

    const nodeElement = (event.target as Element).closest<HTMLElement>("[data-node-id]");
    const nodeId = nodeElement?.dataset.nodeId;

    dragRef.current =
      nodeId && layout.positions[nodeId]
        ? { kind: "node", start, nodeId, origin: layout.positions[nodeId], moved: false }
        : {
            kind: "pan",
            start,
            camera,
            edgeKey: (event.target as Element).closest<SVGElement>("[data-edge]")?.dataset.edge ?? null,
            moved: false,
          };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) {
      return;
    }

    const dx = event.clientX - drag.start.x;
    const dy = event.clientY - drag.start.y;
    if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) {
      return;
    }

    drag.moved = true;
    if (drag.kind === "link") {
      const targetId = nodeUnder(event.clientX, event.clientY);
      setLinkDraft({
        nodeId: drag.nodeId,
        side: drag.side,
        pointer: toBoardPoint(event.clientX, event.clientY),
        targetId: targetId === drag.nodeId ? null : targetId,
      });
      return;
    }

    if (drag.kind === "pan") {
      registry.setBoardCameraAction(boardId, { ...drag.camera, x: drag.camera.x + dx, y: drag.camera.y + dy });
      return;
    }

    const scale = board.camera.peek()?.scale ?? 1;
    setDraggingId(drag.nodeId);
    const moved = { x: drag.origin.x + dx / scale, y: drag.origin.y + dy / scale };
    registry.moveBoardNodeAction(boardId, drag.nodeId, constrainNode ? constrainNode(moved) : moved);
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    dragRef.current = null;
    setDraggingId(null);
    setLinkDraft(null);
    if (!drag) {
      return;
    }

    if (drag.kind === "link") {
      const targetId = nodeUnder(event.clientX, event.clientY);
      if (targetId && targetId !== drag.nodeId) {
        if (drag.side === "out") {
          onConnect?.(drag.nodeId, targetId);
        } else {
          onConnect?.(targetId, drag.nodeId);
        }
      }
      return;
    }

    if (drag.moved) {
      lastClickRef.current = null;
      if (drag.kind === "node") {
        void registry.saveBoardAction(boardId);
      }
      return;
    }

    const target = drag.kind === "node" ? drag.nodeId : drag.edgeKey ? `edge:${drag.edgeKey}` : BACKGROUND;
    const last = lastClickRef.current;
    const isDouble = last !== null && last.target === target && event.timeStamp - last.time < DOUBLE_CLICK_MS;
    lastClickRef.current = isDouble ? null : { target, time: event.timeStamp };

    if (drag.kind === "node") {
      onNodeClick?.(drag.nodeId, { shiftKey: event.shiftKey });
      if (isDouble) {
        onNodeDoubleClick?.(drag.nodeId);
      }
    } else if (isDouble && drag.edgeKey) {
      const [from, to] = drag.edgeKey.split("|");
      if (from && to) {
        onEdgeDoubleClick?.(from, to);
      }
    } else if (isDouble) {
      fit();
    }
  };

  const onPointerCancel = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    setDraggingId(null);
    setLinkDraft(null);
    if (drag?.kind === "node" && drag.moved) {
      void registry.saveBoardAction(boardId);
    }
  };

  /** The center of the out pin: the middle of the right side. */
  const outPin = (position: TPoint): TPoint => ({
    x: position.x + nodeSize.width,
    y: position.y + nodeSize.height / 2,
  });

  /** The tip of an arrow that enters the in pin: the outer edge of the pin on the left side. */
  const inTip = (position: TPoint): TPoint => ({ x: position.x - PIN_RADIUS, y: position.y + nodeSize.height / 2 });

  /** The ends of the link a pin drag is drawing. A node under the pointer pulls the free end to its pin. */
  const draftEnds = (draft: TLinkDraft, positions: Readonly<Record<string, TPoint>>) => {
    const own = positions[draft.nodeId];
    const target = draft.targetId ? positions[draft.targetId] : undefined;
    if (!own) {
      return null;
    }

    return draft.side === "out"
      ? { start: outPin(own), tip: target ? inTip(target) : draft.pointer }
      : { start: target ? outPin(target) : draft.pointer, tip: inTip(own) };
  };

  /** The pin the draft will attach to is lit. */
  const pinClass = (nodeId: string, side: TPinSide) => {
    const isTarget =
      linkDraft !== null && linkDraft.targetId === nodeId && (linkDraft.side === "out" ? "in" : "out") === side;

    return isTarget ? `board-pin board-pin--${side} board-pin--target` : `board-pin board-pin--${side}`;
  };

  const draft = linkDraft && layout ? draftEnds(linkDraft, layout.positions) : null;
  const gridStep = GRID_STEP * (camera?.scale ?? 1);

  return (
    <div
      ref={viewportRef}
      className="board"
      style={{
        backgroundSize: `${gridStep}px ${gridStep}px`,
        backgroundPosition: `${camera?.x ?? 0}px ${camera?.y ?? 0}px`,
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
    >
      {layout && camera ? (
        <div
          className="board-world"
          style={{ transform: `translate(${camera.x}px, ${camera.y}px) scale(${camera.scale})` }}
        >
          {underlay ? (
            <svg className="board-edges" width="1" height="1" aria-hidden="true">
              {underlay}
            </svg>
          ) : null}
          <svg className="board-edges" width="1" height="1" aria-hidden="true">
            {layout.edges.map(([a, b]) => {
              const from = layout.positions[a];
              const to = layout.positions[b];
              if (!from || !to) {
                return null;
              }

              const isHighlighted = highlightNodeId === a || highlightNodeId === b;

              if (directed) {
                return (
                  <Arrow
                    key={`${a}|${b}`}
                    edgeKey={`${a}|${b}`}
                    className={isHighlighted ? "board-link board-link--highlighted" : "board-link"}
                    start={outPin(from)}
                    tip={inTip(to)}
                  />
                );
              }

              return (
                <line
                  key={`${a}|${b}`}
                  className={isHighlighted ? "board-edge board-edge--highlighted" : "board-edge"}
                  x1={from.x + anchor.x}
                  y1={from.y + anchor.y}
                  x2={to.x + anchor.x}
                  y2={to.y + anchor.y}
                />
              );
            })}
            {draft ? <Arrow className="board-link board-link--draft" start={draft.start} tip={draft.tip} /> : null}
          </svg>

          {nodeIds.map((nodeId) => {
            const position = layout.positions[nodeId];
            if (!position || !(isNodeVisible?.(nodeId) ?? true)) {
              return null;
            }

            const classes = ["board-node", nodeClassName?.(nodeId) ?? ""];
            if (nodeId === draggingId) {
              classes.push("board-node--dragging");
            }

            return (
              <div
                key={nodeId}
                data-node-id={nodeId}
                className={classes.join(" ")}
                style={{ left: position.x, top: position.y, width: nodeSize.width, height: nodeSize.height }}
              >
                {renderNode(nodeId)}
                {onConnect ? (
                  <>
                    <span
                      className={pinClass(nodeId, "in")}
                      data-pin={nodeId}
                      data-pin-side="in"
                      title="Тяни к предыдущей карточке"
                    />
                    <span
                      className={pinClass(nodeId, "out")}
                      data-pin={nodeId}
                      data-pin-side="out"
                      title="Тяни к следующей карточке"
                    />
                  </>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="board-loading muted">Загружаю доску…</div>
      )}

      <div className="board-toolbar" onPointerDown={(event) => event.stopPropagation()}>
        <button type="button" className="button" title="Отдалить" onClick={() => zoomBy(1 / 1.25)}>
          −
        </button>
        <button type="button" className="button" title="Приблизить" onClick={() => zoomBy(1.25)}>
          +
        </button>
        <button type="button" className="button" onClick={fit}>
          Вписать
        </button>
        {toolbar}
        <span className={`board-status board-status--${saveStatus}`} title={`data/${file}`}>
          {STATUS_TEXT[saveStatus]} · data/{file}
        </span>
        {hint ? (
          <span className="board-hint muted" title={typeof hint === "string" ? hint : undefined}>
            {hint}
          </span>
        ) : null}
      </div>
    </div>
  );
};

export { BoardCanvas };
