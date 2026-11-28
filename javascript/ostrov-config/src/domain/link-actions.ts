import {
  addProductionRow,
  removeProductionRow,
  setBiomeAllowed,
  setContamination,
  setRowResource,
  setRowValue,
  toggleRowBiome,
} from "../core/links";
import { saveConfigSoon } from "./config-actions";
import type { TBiomeId, TBuildingId, TLinks, TShiftId, TYieldResourceId } from "../core/types";
import type { TStore } from "../store/store";

/** Every write of the links goes through here, so the selected config version stays in sync. */
const commitLinks = (store: TStore, links: TLinks) => {
  store.links.links.value = links;
  saveConfigSoon(store);
};

const setBiomeAllowedAction = (store: TStore, buildingId: TBuildingId, biomeId: TBiomeId, allowed: boolean) => {
  commitLinks(store, setBiomeAllowed(store.links.links.value, buildingId, biomeId, allowed));
};

const addProductionRowAction = (store: TStore, buildingId: TBuildingId) => {
  commitLinks(store, addProductionRow(store.links.links.value, buildingId));
};

const removeProductionRowAction = (store: TStore, buildingId: TBuildingId, index: number) => {
  commitLinks(store, removeProductionRow(store.links.links.value, buildingId, index));
};

const setRowResourceAction = (store: TStore, buildingId: TBuildingId, index: number, resource: TYieldResourceId) => {
  commitLinks(store, setRowResource(store.links.links.value, buildingId, index, resource));
};

const setRowValueAction = (store: TStore, buildingId: TBuildingId, index: number, shift: TShiftId, value: number) => {
  commitLinks(store, setRowValue(store.links.links.value, buildingId, index, shift, value));
};

const toggleRowBiomeAction = (store: TStore, buildingId: TBuildingId, index: number, biomeId: TBiomeId | null) => {
  commitLinks(store, toggleRowBiome(store.links.links.value, buildingId, index, biomeId));
};

const setContaminationAction = (store: TStore, buildingId: TBuildingId, shift: TShiftId, value: number) => {
  commitLinks(store, setContamination(store.links.links.value, buildingId, shift, value));
};

export {
  addProductionRowAction,
  commitLinks,
  removeProductionRowAction,
  setBiomeAllowedAction,
  setContaminationAction,
  setRowResourceAction,
  setRowValueAction,
  toggleRowBiomeAction,
};
