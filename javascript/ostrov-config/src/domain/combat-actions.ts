import { setBoss, setBound, setFaction, setOverride, setStats, setStatus } from "../core/combat";
import { matchStarStats } from "../core/unit-star";
import { saveConfigSoon } from "./config-actions";
import type { TCombatData, TStarStat, TStatBound, TUnitStatus } from "../core/combat";
import type { TCombatStat, TCombatStats, TFactionId, TUnitId } from "../core/types";
import type { TStore } from "../store/store";

/** Every write of the combat numbers goes through here, so the selected config version stays in sync. */
const commitCombat = (store: TStore, combat: TCombatData) => {
  store.combat.combat.value = combat;
  saveConfigSoon(store);
};

/**
 * Sets the star stats without an override from the places on the star, then commits.
 * Nothing is committed when the result equals the current numbers.
 */
const commitWithStarStats = (store: TStore, combat: TCombatData) => {
  const layout = store.boards.units.layout.value;
  const next = layout ? matchStarStats(combat, layout.positions) : combat;
  if (next !== store.combat.combat.value) {
    commitCombat(store, next);
  }
};

const syncStarStatsAction = (store: TStore) => {
  commitWithStarStats(store, store.combat.combat.value);
};

const setCombatStatsAction = (store: TStore, id: TUnitId, patch: Partial<TCombatStats>) => {
  commitCombat(store, setStats(store.combat.combat.value, id, patch));
};

/** New bounds move the stats without an override. */
const setStatBoundAction = (store: TStore, stat: TCombatStat, patch: Partial<TStatBound>) => {
  commitWithStarStats(store, setBound(store.combat.combat.value, stat, patch));
};

/** An override keeps the current number. Without the override the number follows the star again. */
const setStarOverrideAction = (store: TStore, id: TUnitId, stat: TStarStat, isOn: boolean) => {
  commitWithStarStats(store, setOverride(store.combat.combat.value, id, stat, isOn));
};

/** The unit card and the faction card both call this, so both show the same faction. */
const setUnitFactionAction = (store: TStore, id: TUnitId, faction: TFactionId) => {
  const next = setFaction(store.combat.combat.value, id, faction);
  if (next !== store.combat.combat.value) {
    commitCombat(store, next);
  }
};

const setUnitStatusAction = (store: TStore, id: TUnitId, status: TUnitStatus) => {
  const next = setStatus(store.combat.combat.value, id, status);
  if (next !== store.combat.combat.value) {
    commitCombat(store, next);
  }
};

const setUnitBossAction = (store: TStore, id: TUnitId, isBoss: boolean) => {
  const next = setBoss(store.combat.combat.value, id, isBoss);
  if (next !== store.combat.combat.value) {
    commitCombat(store, next);
  }
};

const openBoundsModalAction = (store: TStore, isOpen: boolean) => {
  store.ui.isBoundsModalOpen.value = isOpen;
};

export {
  commitCombat,
  openBoundsModalAction,
  setCombatStatsAction,
  setStarOverrideAction,
  setStatBoundAction,
  setUnitBossAction,
  setUnitFactionAction,
  setUnitStatusAction,
  syncStarStatsAction,
};
