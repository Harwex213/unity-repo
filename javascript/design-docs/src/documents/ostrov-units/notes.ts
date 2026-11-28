import { drawText } from "../../kit/shapes";
import { STYLE, rect } from "./wire";
import type { TRect } from "../../core/types";

// A note: a box with lines of text. The lines are drawn top to bottom, so they form one text block.

const NOTE_TEXT = { size: 18, lineHeight: 26 };
const NOTE_PADDING = 20;

const noteHeight = (lines: string[]) => 2 * NOTE_PADDING + lines.length * NOTE_TEXT.lineHeight;

const drawNote = (ctx: CanvasRenderingContext2D, box: TRect, lines: string[]) => {
  rect(ctx, box, 8, STYLE.block);
  drawText(ctx, lines.join("\n"), box.x + NOTE_PADDING, box.y + NOTE_PADDING, NOTE_TEXT);
};

export { NOTE_PADDING, NOTE_TEXT, drawNote, noteHeight };
