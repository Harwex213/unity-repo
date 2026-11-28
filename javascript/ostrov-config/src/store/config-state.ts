import { signal } from "@preact/signals-react";

/**
 * `loading` until the selected version arrives. `saving` while a POST is in flight.
 * `readonly` when the page runs without the dev server, for example from `dist/`.
 */
type TConfigStatus = "loading" | "saved" | "saving" | "readonly" | "error";

const createConfigState = () => {
  return {
    /** The versions in `data/configs/`, from the oldest to the newest. */
    versions: signal<readonly number[]>([]),
    /** Null until a version is loaded. Every edit is written to this version. */
    current: signal<number | null>(null),
    status: signal<TConfigStatus>("loading"),
  };
};

type TConfigState = ReturnType<typeof createConfigState>;

export type { TConfigState, TConfigStatus };
export { createConfigState };
