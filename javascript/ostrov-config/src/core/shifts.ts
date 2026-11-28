import type { TShiftId, TShiftValues } from "./types";

/**
 * A work shift: in the resource phase the workers of every building work one shift.
 * The shift ends with one of five outcomes. The outcome sets how much the building
 * produces and how much contamination it leaves. Power can raise the worst outcome.
 */

type TShift = {
  readonly id: TShiftId;
  readonly label: string;
  /** The color of the outcome in the design map: green is good, red is bad. */
  readonly tone: "best" | "good" | "normal" | "bad" | "worst";
};

/** From the worst to the best, like the design map lists them. */
const SHIFTS: readonly TShift[] = [
  { id: "terrible", label: "крайне плохая", tone: "worst" },
  { id: "bad", label: "плохая", tone: "bad" },
  { id: "normal", label: "обычная", tone: "normal" },
  { id: "good", label: "хорошая", tone: "good" },
  { id: "excellent", label: "отличная", tone: "best" },
];

const SHIFT_IDS = SHIFTS.map((shift) => shift.id);

/** Numbers in the order of `SHIFTS`: from the worst outcome to the best. */
const shiftValues = (terrible: number, bad: number, normal: number, good: number, excellent: number): TShiftValues => ({
  terrible,
  bad,
  normal,
  good,
  excellent,
});

const ZERO_SHIFT_VALUES = shiftValues(0, 0, 0, 0, 0);

/** Every outcome falls with the same chance, so the average is the plain mean. */
const shiftAverage = (values: TShiftValues) => {
  return SHIFT_IDS.reduce((sum, id) => sum + values[id], 0) / SHIFT_IDS.length;
};

export type { TShift };
export { SHIFT_IDS, shiftAverage, SHIFTS, shiftValues, ZERO_SHIFT_VALUES };
