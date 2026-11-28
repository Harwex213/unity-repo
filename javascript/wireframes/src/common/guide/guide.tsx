import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { TGuideStep } from "./types";

// The guide tour: the page is dimmed, the element of the step is cut out of the dim layer
// with a numbered badge, and a popover tells «k. Name» and what the element does.
// The element is found by its `data-guide` attribute. Miniatures on the home graph are skipped.
// The element can move or appear late (a card slides in after the step opens it),
// so the guide measures it on every animation frame.

type TBox = { left: number; top: number; width: number; height: number };

const HOLE_PADDING = 6;
const POPOVER_WIDTH = 340;
const GAP = 14;
const EDGE = 10;

const findTarget = (target: string): HTMLElement | null => {
  const candidates = document.querySelectorAll<HTMLElement>(`[data-guide="${target}"]`);
  for (const element of candidates) {
    if (!element.closest("[data-preview]")) {
      return element;
    }
  }
  return null;
};

const sameBox = (a: TBox | null, b: TBox | null) =>
  a === b ||
  (!!a &&
    !!b &&
    Math.abs(a.left - b.left) < 0.5 &&
    Math.abs(a.top - b.top) < 0.5 &&
    Math.abs(a.width - b.width) < 0.5 &&
    Math.abs(a.height - b.height) < 0.5);

const useTargetBox = (target: string | undefined) => {
  const [box, setBox] = useState<TBox | null>(null);
  useEffect(() => {
    let frame = 0;
    let last: TBox | null = null;
    const tick = () => {
      const element = target ? findTarget(target) : null;
      const rect = element?.getBoundingClientRect();
      const next =
        rect && rect.width > 0 && rect.height > 0
          ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
          : null;
      if (!sameBox(last, next)) {
        last = next;
        setBox(next);
      }
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return box;
};

// Puts the popover below the hole, else above, else right, else left; inside the window.
const placePopover = (hole: TBox | null, height: number) => {
  const viewWidth = window.innerWidth;
  const viewHeight = window.innerHeight;
  const clampX = (x: number) => Math.min(Math.max(EDGE, x), viewWidth - POPOVER_WIDTH - EDGE);
  const clampY = (y: number) => Math.min(Math.max(EDGE, y), viewHeight - height - EDGE);
  if (!hole) {
    return { left: clampX((viewWidth - POPOVER_WIDTH) / 2), top: clampY((viewHeight - height) / 2) };
  }
  const bottom = hole.top + hole.height;
  const right = hole.left + hole.width;
  if (viewHeight - bottom - GAP >= height + EDGE) {
    return { left: clampX(hole.left), top: bottom + GAP };
  }
  if (hole.top - GAP >= height + EDGE) {
    return { left: clampX(hole.left), top: hole.top - GAP - height };
  }
  if (viewWidth - right - GAP >= POPOVER_WIDTH + EDGE) {
    return { left: right + GAP, top: clampY(hole.top) };
  }
  if (hole.left - GAP >= POPOVER_WIDTH + EDGE) {
    return { left: hole.left - GAP - POPOVER_WIDTH, top: clampY(hole.top) };
  }
  // The element fills the window: the popover stands inside it, in the lower right corner.
  return { left: clampX(right - POPOVER_WIDTH - GAP), top: clampY(bottom - height - GAP) };
};

type TGuideProps = {
  steps: TGuideStep[];
  index: number;
  alwaysTag: string;
  onIndex: (index: number) => void;
  onClose: () => void;
};

const Guide = ({ steps, index, alwaysTag, onIndex, onClose }: TGuideProps) => {
  const step = steps[index];
  const box = useTargetBox(step?.target);
  const popover = useRef<HTMLDivElement>(null);
  const [popoverHeight, setPopoverHeight] = useState(200);
  const isLast = index === steps.length - 1;

  useLayoutEffect(() => {
    const height = popover.current?.offsetHeight;
    if (height && Math.abs(height - popoverHeight) > 1) {
      setPopoverHeight(height);
    }
  });

  // Arrows and Esc belong to the guide while it is open. The page does not get them.
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") {
        if (isLast) {
          onClose();
        } else {
          onIndex(index + 1);
        }
      } else if (event.key === "ArrowLeft") {
        if (index > 0) {
          onIndex(index - 1);
        }
      } else if (event.key === "Escape") {
        onClose();
      } else {
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    window.addEventListener("keydown", listener, true);
    return () => window.removeEventListener("keydown", listener, true);
  }, [index, isLast, onClose, onIndex]);

  if (!step) {
    return null;
  }

  const hole: TBox | null = box
    ? {
        left: box.left - HOLE_PADDING,
        top: box.top - HOLE_PADDING,
        width: box.width + HOLE_PADDING * 2,
        height: box.height + HOLE_PADDING * 2,
      }
    : null;
  const position = placePopover(hole, popoverHeight);
  const number = index + 1;

  return (
    <div className="guide-layer" role="dialog" aria-label="Гид по странице">
      {/* Clicks on the dimmed page do nothing while the guide is open. */}
      <div className="guide-blocker" />
      {hole ? (
        <>
          <div className="guide-hole" style={hole} />
          <div className="guide-badge" style={{ left: hole.left - 14, top: hole.top - 14 }}>
            {number}
          </div>
        </>
      ) : (
        <div className="guide-scrim-full" />
      )}
      <div ref={popover} className="guide-popover" style={position}>
        <div className="guide-head">
          <span className={step.kind === "action" ? "guide-tag guide-tag-action" : "guide-tag"}>
            {step.kind === "action" ? "по действию" : alwaysTag}
          </span>
          <span className="guide-counter">
            Шаг {number} из {steps.length}
          </span>
        </div>
        <div className="guide-title">
          {number}. {step.name}
        </div>
        <p className="guide-text">{step.text}</p>
        <div className="guide-actions">
          <button type="button" className="btn btn-small" disabled={index === 0} onClick={() => onIndex(index - 1)}>
            ← Назад
          </button>
          <button
            type="button"
            className="btn btn-small btn-primary"
            onClick={() => (isLast ? onClose() : onIndex(index + 1))}
          >
            {isLast ? "Готово" : "Далее →"}
          </button>
          <span className="spacer" />
          <button type="button" className="btn btn-small" onClick={onClose}>
            Закрыть
          </button>
        </div>
        <div className="guide-keys">Клавиши: ← → листают шаги, Esc закрывает</div>
      </div>
    </div>
  );
};

export { Guide };
