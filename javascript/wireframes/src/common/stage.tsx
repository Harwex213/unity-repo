import { createContext, useContext, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { STAGE } from "./geometry";
import type { TAnchor, TPoint, TRect } from "./geometry";

// The stage of a page: STAGE.height units high, as wide as the window allows (STAGE.width…STAGE.maxWidth).
// The page draws in a design area of STAGE.width × STAGE.height in the middle of the stage.
// `extra` is the width of the stage beyond the design area, on each side.
type TStageFrame = { width: number; extra: number };

const StageContext = createContext<TStageFrame>({ width: STAGE.width, extra: 0 });

const useStageFrame = () => useContext(StageContext);

// The x of the design area for a point that sticks to an edge of the stage.
const anchorX = (x: number, anchor: TAnchor | undefined, extra: number) =>
  anchor === "left" || anchor === "stretch" ? x - extra : anchor === "right" ? x + extra : x;

// The point in the design area for a point designed with an anchor.
const useAnchoredPoint = (point: TPoint, anchor: TAnchor): TPoint => {
  const { extra } = useStageFrame();
  return { x: anchorX(point.x, anchor, extra), y: point.y };
};

// The stage and its design area. The design area does not clip: anchored parts stand outside of it.
const StageBody = ({ frame, children, style }: { frame: TStageFrame; children: ReactNode; style?: CSSProperties }) => (
  <StageContext.Provider value={frame}>
    <div
      className="stage"
      data-stage
      style={{ width: frame.width, height: STAGE.height, ["--stage-extra" as string]: `${frame.extra}px`, ...style }}
    >
      <div className="stage-design" style={{ left: frame.extra, width: STAGE.width, height: STAGE.height }}>
        {children}
      </div>
    </div>
  </StageContext.Provider>
);

// The stage scaled to fit its parent and centered. The height always fits; the width follows the window.
const Stage = ({ children }: { children: ReactNode }) => {
  const outer = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ scale: 1, width: STAGE.width });

  useLayoutEffect(() => {
    const element = outer.current;
    if (!element) {
      return undefined;
    }
    const update = () => {
      const { clientWidth, clientHeight } = element;
      if (clientWidth === 0 || clientHeight === 0) {
        return;
      }
      const wanted = (STAGE.height * clientWidth) / clientHeight;
      const width = Math.round(Math.min(STAGE.maxWidth, Math.max(STAGE.width, wanted)));
      setView({ width, scale: Math.min(clientWidth / width, clientHeight / STAGE.height) });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const frame = { width: view.width, extra: (view.width - STAGE.width) / 2 };
  return (
    <div ref={outer} className="stage-outer">
      <StageBody frame={frame} style={{ transform: `translate(-50%, -50%) scale(${view.scale})` }}>
        {children}
      </StageBody>
    </div>
  );
};

// A fixed size miniature of a stage: the page drawn at `scale` on the design area only, without interaction.
const MiniStage = ({ children, scale }: { children: ReactNode; scale: number }) => (
  <div
    inert
    data-preview
    style={{ width: STAGE.width * scale, height: STAGE.height * scale, overflow: "hidden", position: "relative", pointerEvents: "none" }}
  >
    <StageBody
      frame={{ width: STAGE.width, extra: 0 }}
      style={{ left: 0, top: 0, transformOrigin: "0 0", transform: `scale(${scale})` }}
    >
      {children}
    </StageBody>
  </div>
);

// An absolutely placed block in stage units. `rect.anchor` sticks it to an edge of the stage.
const Box = ({ rect, children, className, style, guide, ...rest }: {
  rect: TRect;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  guide?: string;
  onClick?: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}) => {
  const { extra } = useStageFrame();
  const width = rect.anchor === "stretch" ? rect.w + extra * 2 : rect.w;
  return (
    <div
      className={className ? `box ${className}` : "box"}
      data-guide={guide}
      style={{ left: anchorX(rect.x, rect.anchor, extra), top: rect.y, width, height: rect.h, ...style }}
      {...rest}
    >
      {children}
    </div>
  );
};

export { Box, MiniStage, Stage, anchorX, useAnchoredPoint, useStageFrame };
