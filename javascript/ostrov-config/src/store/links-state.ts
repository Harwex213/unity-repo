import { signal } from "@preact/signals-react";
import { DEFAULT_LINKS } from "../core/buildings";
import type { TLinks } from "../core/types";

/** The links of the selected config version. They hold the prototype values until the version is loaded. */
const createLinksState = () => {
  return {
    links: signal<TLinks>(DEFAULT_LINKS),
  };
};

type TLinksState = ReturnType<typeof createLinksState>;

export type { TLinksState };
export { createLinksState };
