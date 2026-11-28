import { hexCorners } from "../../kit/hex";
import { PALETTE } from "./palette";
import type { TPoint, TRect } from "../../core/types";

// Drawing primitives of the wireframe.

type TStyle = {
  fill?: string;
  stroke?: string;
  width?: number;
  dash?: number[];
};

const STYLE = {
  // The edge of the game screen.
  screen: { fill: PALETTE.paper, stroke: PALETTE.ink, width: 2 },
  // A block of the sheet around the screen.
  block: { fill: PALETTE.paper, stroke: PALETTE.ink, width: 2 },
  hex: { stroke: PALETTE.ink, width: 1.5 },
  ink: { stroke: PALETTE.ink, width: 2 },
  star: { stroke: PALETTE.ink, width: 3 },
  selected: { stroke: PALETTE.selected, width: 3, dash: [7, 5] },
  // The HUD of the battle phase.
  dimPanel: { fill: PALETTE.paper, stroke: PALETTE.dim, width: 2 },
  dimLine: { stroke: PALETTE.dim, width: 2 },
  dimFill: { fill: PALETTE.dim },
} as const satisfies Record<string, TStyle>;

const rightOf = (rect: TRect) => rect.x + rect.width;
const bottomOf = (rect: TRect) => rect.y + rect.height;
const centerXOf = (rect: TRect) => rect.x + rect.width / 2;
const middleYOf = (rect: TRect) => rect.y + rect.height / 2;

// Fills and strokes the path that `trace` adds to the context.
const paint = (ctx: CanvasRenderingContext2D, style: TStyle, trace: () => void) => {
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  trace();
  if (style.fill) {
    ctx.fillStyle = style.fill;
    ctx.fill();
  }
  if (style.stroke) {
    ctx.strokeStyle = style.stroke;
    ctx.lineWidth = style.width ?? 1;
    ctx.setLineDash(style.dash ?? []);
    ctx.stroke();
  }
  ctx.restore();
};

const rect = (ctx: CanvasRenderingContext2D, area: TRect, radius: number, style: TStyle) => {
  paint(ctx, style, () => ctx.roundRect(area.x, area.y, area.width, area.height, radius));
};

const circle = (ctx: CanvasRenderingContext2D, center: TPoint, radius: number, style: TStyle) => {
  paint(ctx, style, () => ctx.arc(center.x, center.y, radius, 0, Math.PI * 2));
};

const ellipse = (ctx: CanvasRenderingContext2D, center: TPoint, radiusX: number, radiusY: number, style: TStyle) => {
  paint(ctx, style, () => ctx.ellipse(center.x, center.y, radiusX, radiusY, 0, 0, Math.PI * 2));
};

const line = (ctx: CanvasRenderingContext2D, from: TPoint, to: TPoint, style: TStyle) => {
  paint(ctx, style, () => {
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
  });
};

const polygon = (ctx: CanvasRenderingContext2D, points: TPoint[], style: TStyle) => {
  paint(ctx, style, () => {
    points.forEach((point, index) => (index === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y)));
    ctx.closePath();
  });
};

// A pointy-top hex. `size` is the distance from the center to a corner.
const hex = (ctx: CanvasRenderingContext2D, center: TPoint, size: number, style: TStyle) => {
  polygon(ctx, hexCorners(center, size), style);
};

// A square of side `side` around `center`.
const squareAround = (center: TPoint, side: number): TRect => ({
  x: center.x - side / 2,
  y: center.y - side / 2,
  width: side,
  height: side,
});

// A dashed line without a head.
const dashedLine = (ctx: CanvasRenderingContext2D, from: TPoint, to: TPoint, style: { color: string; width: number }) => {
  line(ctx, from, to, { stroke: style.color, width: style.width, dash: [7, 6] });
};

// A dashed line with a solid open head at `to`.
const dashedArrow = (ctx: CanvasRenderingContext2D, from: TPoint, to: TPoint, style: { color: string; width: number }) => {
  const head = 12;
  const spread = Math.PI / 7;
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  dashedLine(ctx, from, to, style);
  paint(ctx, { stroke: style.color, width: style.width }, () => {
    ctx.moveTo(to.x - head * Math.cos(angle - spread), to.y - head * Math.sin(angle - spread));
    ctx.lineTo(to.x, to.y);
    ctx.lineTo(to.x - head * Math.cos(angle + spread), to.y - head * Math.sin(angle + spread));
  });
};

export {
  STYLE,
  bottomOf,
  centerXOf,
  circle,
  dashedArrow,
  dashedLine,
  ellipse,
  hex,
  line,
  middleYOf,
  paint,
  polygon,
  rect,
  rightOf,
  squareAround,
};
export type { TStyle };
