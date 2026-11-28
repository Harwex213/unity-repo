import { axialToPoint } from "./hex";
import type { TPoint } from "../common/geometry";
import type { TAxial } from "./hex";

// The world map wrapped on a sphere and drawn with an orthographic projection.
// - The flat hex map (hex size 1) is laid on the sphere as a cap: a point at distance d from
//   the center of the map gets the arc d × ARC_PER_UNIT from the center of the cap
//   (an inverse azimuthal equidistant projection).
// - The cap center lies at the latitude CAP_LATITUDE, so the north pole is visible at the start.
// - World frame: x to the east, y to the south (screen down), z to the viewer at yaw 0.
// - The view turns the world around its polar axis (yaw), then tilts it (pitch).

type TVector = { x: number; y: number; z: number };
type TOrientation = { yaw: number; pitch: number };
// A point on the screen and its depth: z > 0 faces the viewer.
type TProjected = TPoint & { z: number };

const ARC_PER_UNIT = 0.2;
const CAP_LATITUDE = 0.35;
const PITCH_LIMIT = 1.25;
const START_ORIENTATION: TOrientation = { yaw: 0, pitch: -CAP_LATITUDE };
// The light comes from the upper left, in view space.
const LIGHT: TVector = (() => {
  const raw = { x: -0.45, y: -0.55, z: 0.7 };
  const length = Math.hypot(raw.x, raw.y, raw.z);
  return { x: raw.x / length, y: raw.y / length, z: raw.z / length };
})();

const flatToWorld = (flat: TPoint): TVector => {
  const distance = Math.hypot(flat.x, flat.y);
  const arc = distance * ARC_PER_UNIT;
  const along = distance > 1e-9 ? Math.sin(arc) / distance : ARC_PER_UNIT;
  const local = { x: flat.x * along, y: flat.y * along, z: Math.cos(arc) };
  const cos = Math.cos(CAP_LATITUDE);
  const sin = Math.sin(CAP_LATITUDE);
  return { x: local.x, y: local.y * cos - local.z * sin, z: local.y * sin + local.z * cos };
};

const latLonToWorld = (lat: number, lon: number): TVector => ({
  x: Math.cos(lat) * Math.sin(lon),
  y: -Math.sin(lat),
  z: Math.cos(lat) * Math.cos(lon),
});

const toView = (vector: TVector, { yaw, pitch }: TOrientation): TVector => {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const x = vector.x * cy + vector.z * sy;
  const z = -vector.x * sy + vector.z * cy;
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  return { x, y: vector.y * cp - z * sp, z: vector.y * sp + z * cp };
};

const clampPitch = (pitch: number) => Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, pitch));

// A projector for one frame: the globe center, its radius and the orientation.
const createProjector = (center: TPoint, radius: number, orientation: TOrientation) => {
  const project = (world: TVector): TProjected => {
    const view = toView(world, orientation);
    return { x: center.x + view.x * radius, y: center.y + view.y * radius, z: view.z };
  };
  const projectFlat = (flat: TPoint) => project(flatToWorld(flat));

  // The outline of a hex: 6 corners and 6 edge midpoints, so the edges bend with the sphere.
  // `scale` shrinks the hex around its center (1 is the full cell).
  const cellOutline = (cell: TAxial, scale = 1) => {
    const middle = axialToPoint(cell, 1);
    const points: TProjected[] = [];
    for (let index = 0; index < 12; index++) {
      const angle = (Math.PI / 180) * (30 * index - 90);
      // An edge midpoint lies at the inner radius √3/2 of the hex.
      const reach = index % 2 === 0 ? scale : (scale * Math.sqrt(3)) / 2;
      points.push(projectFlat({ x: middle.x + reach * Math.cos(angle), y: middle.y + reach * Math.sin(angle) }));
    }
    return {
      points: points.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" "),
      minZ: Math.min(...points.map((point) => point.z)),
    };
  };

  // The affine map of the tangent plane at the cell center: content drawn for a flat hex of
  // corner radius `contentSize` lies on the sphere and shrinks toward the rim.
  const cellFrame = (cell: TAxial, contentSize: number) => {
    const middle = axialToPoint(cell, 1);
    const step = 0.01;
    const origin = projectFlat(middle);
    const east = projectFlat({ x: middle.x + step, y: middle.y });
    const south = projectFlat({ x: middle.x, y: middle.y + step });
    const unit = step * contentSize;
    const matrix = [
      (east.x - origin.x) / unit,
      (east.y - origin.y) / unit,
      (south.x - origin.x) / unit,
      (south.y - origin.y) / unit,
      origin.x,
      origin.y,
    ];
    const view = toView(flatToWorld(middle), orientation);
    const light = Math.max(0, view.x * LIGHT.x + view.y * LIGHT.y + view.z * LIGHT.z);
    return {
      at: origin,
      z: origin.z,
      transform: `matrix(${matrix.map((value) => value.toFixed(4)).join(" ")})`,
      light,
    };
  };

  // Meridians every 30° and parallels every 30°, front side only.
  const graticule = () => {
    const lines: TVector[][] = [];
    for (let lon = 0; lon < 360; lon += 30) {
      const line: TVector[] = [];
      for (let lat = -90; lat <= 90; lat += 5) line.push(latLonToWorld((lat * Math.PI) / 180, (lon * Math.PI) / 180));
      lines.push(line);
    }
    for (let lat = -60; lat <= 60; lat += 30) {
      const line: TVector[] = [];
      for (let lon = 0; lon <= 360; lon += 5) line.push(latLonToWorld((lat * Math.PI) / 180, (lon * Math.PI) / 180));
      lines.push(line);
    }
    let path = "";
    for (const line of lines) {
      let pen = false;
      for (const world of line) {
        const point = project(world);
        if (point.z > 0) {
          path += `${pen ? "L" : "M"}${point.x.toFixed(1)} ${point.y.toFixed(1)} `;
          pen = true;
        } else {
          pen = false;
        }
      }
    }
    return path;
  };

  const northPole = () => project(latLonToWorld(Math.PI / 2, 0));

  return { cellFrame, cellOutline, graticule, northPole, projectFlat };
};

export { LIGHT, START_ORIENTATION, clampPitch, createProjector };
export type { TOrientation, TProjected };
