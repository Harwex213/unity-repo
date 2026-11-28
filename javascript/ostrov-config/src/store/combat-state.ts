import { signal } from "@preact/signals-react";
import { DEFAULT_COMBAT } from "../core/combat";
import type { TCombatData } from "../core/combat";

/** The combat numbers of the selected config version, like the links. */
const createCombatState = () => {
  return {
    combat: signal<TCombatData>(DEFAULT_COMBAT),
  };
};

type TCombatState = ReturnType<typeof createCombatState>;

export type { TCombatState };
export { createCombatState };
