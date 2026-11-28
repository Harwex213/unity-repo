// Stage geometry. Every page is designed on a stage of STAGE.width × STAGE.height stage units.
// The stage keeps its height and grows in width with a wide window (up to STAGE.maxWidth).
// The design area of STAGE.width stays in the middle; a rect with an anchor follows an edge:
// "left" and "right" stick to that edge of the window, "stretch" grows with the width.

type TAnchor = "left" | "center" | "right" | "stretch";
type TRect = { x: number; y: number; w: number; h: number; anchor?: TAnchor };
type TPoint = { x: number; y: number };

const STAGE = { width: 1600, height: 900, maxWidth: 2400 };

const rightOf = (rect: TRect) => rect.x + rect.w;
const bottomOf = (rect: TRect) => rect.y + rect.h;
const centerOf = (rect: TRect): TPoint => ({ x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 });

export { STAGE, bottomOf, centerOf, rightOf };
export type { TAnchor, TPoint, TRect };
