import { setBound, setStats } from "../core/combat";
import { saveConfigSoon } from "./config-actions";
import type { TCombatData, TRosterId, TStatBound } from "../core/combat";
import type { TCombatStat, TCombatStats } from "../core/types";
import type { TStore } from "../store/store";

/** Every write of the combat numbers goes through here, so the selected config version stays in sync. */
const commitCombat = (store: TStore, combat: TCombatData) => {
  store.combat.combat.value = combat;
  saveConfigSoon(store);
};

const setCombatStatsAction = (store: TStore, roster: TRosterId, id: string, patch: Partial<TCombatStats>) => {
  commitCombat(store, setStats(store.combat.combat.value, roster, id, patch));
};

const setStatBoundAction = (store: TStore, roster: TRosterId, stat: TCombatStat, patch: Partial<TStatBound>) => {
  commitCombat(store, setBound(store.combat.combat.value, roster, stat, patch));
};

/** Null closes the modal. */
const openBoundsModalAction = (store: TStore, roster: TRosterId | null) => {
  store.ui.boundsModal.value = roster;
};

export { commitCombat, openBoundsModalAction, setCombatStatsAction, setStatBoundAction };
