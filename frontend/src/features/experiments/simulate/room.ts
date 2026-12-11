/**
 * The distorted room, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/ames_room.py` — the rectangular room
 * the eye sees, each of its points slid along its line of sight into the real
 * room, the picture on a pane before the eye, a person's picture and the
 * height the rectangular room makes of it, the room's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader drags the adult and the child along the back wall and
 * changes the slant with a finger, and both views follow at once, each frame
 * a new picture and new heights. Closed forms, no time loop. There is no
 * route; a change to the model is made in Python first.
 */

import { degrees } from "./python";

export const PANE_M = 1.0;
export const TILE_M = 0.5;
export const WINDOW_SHARE = 0.225;
export const WINDOW_AT = 0.25;

export type Vec = [number, number, number];

/** The engine's `AmesRoom`: the rectangular room the eye sees and the far
 *  corner's distance over the near one's. */
export interface AmesRoom {
  width_m: number;
  depth_m: number;
  height_m: number;
  eye_m: number;
  ratio: number;
}

/** The engine's `AmesRoom(...)`: the same room, or the engine's refusal. */
export function makeRoom(room: AmesRoom): AmesRoom {
  if (!(room.width_m >= 2 && room.width_m <= 8)) throw new RangeError("the room is 2 to 8 m wide");
  if (!(room.depth_m >= 1.5 && room.depth_m <= 8))
    throw new RangeError("the back wall is 1.5 to 8 m from the peephole");
  if (!(room.height_m >= 2 && room.height_m <= 5)) throw new RangeError("the room is 2 to 5 m high");
  if (!(room.eye_m > 0 && room.eye_m < room.height_m))
    throw new RangeError("the peephole is above the floor and below the ceiling");
  if (!(room.ratio >= 1 && room.ratio <= 4))
    throw new RangeError("the far corner is once to four times as far from the peephole as the near one");
  return {
    width_m: room.width_m,
    depth_m: room.depth_m,
    height_m: room.height_m,
    eye_m: room.eye_m,
    ratio: room.ratio,
  };
}

/** The engine's `Person`: where along the back wall the eye sees them, and how tall. */
export interface Person {
  along_m: number;
  height_m: number;
}

/** `a = (2/W)·(ρ − 1)/(ρ + 1)`. */
export function slantPerM(room: AmesRoom): number {
  return ((2 / room.width_m) * (room.ratio - 1)) / (room.ratio + 1);
}

/** `λ = 1/(1 + a·x)`. */
export function scale(room: AmesRoom, xM: number): number {
  if (Math.abs(xM) > room.width_m / 2 + 1e-9) throw new RangeError("the point is outside the room");
  return 1 / (1 + slantPerM(room) * xM);
}

/** The real room's point on the line of sight through `point`: `P' = λ·P`. */
export function realPoint(room: AmesRoom, point: Vec): Vec {
  const k = scale(room, point[0]);
  return [k * point[0], k * point[1], k * point[2]];
}

/** Where `point` lands on the pane before the eye: `(f·x/z, f·y/z)`. */
export function picture(point: Vec): [number, number] {
  if (point[2] <= 0) throw new RangeError("the point is not in front of the eye");
  return [(PANE_M * point[0]) / point[2], (PANE_M * point[1]) / point[2]];
}

/** The back wall's square windows in the rectangular room: left, right, sill, top. */
export function windows(room: AmesRoom): [number, number, number, number][] {
  const side = WINDOW_SHARE * room.width_m;
  const sill = (room.height_m - side) / 2;
  return [-WINDOW_AT * room.width_m, WINDOW_AT * room.width_m].map((middle) => [
    middle - side / 2,
    middle + side / 2,
    sill,
    sill + side,
  ]);
}

/** The engine's `Corner`. */
export interface Corner {
  x_m: number;
  z_m: number;
  real_x_m: number;
  real_z_m: number;
  floor_m: number;
  ceiling_m: number;
  distance_m: number;
}

/** Front left, back left (far), back right (near), front right. */
export function corners(room: AmesRoom): [Corner, Corner, Corner, Corner] {
  const half = room.width_m / 2;
  const at: [number, number][] = [
    [-half, 0.0],
    [-half, room.depth_m],
    [half, room.depth_m],
    [half, 0.0],
  ];
  const out = at.map(([x, z]) => {
    const k = scale(room, x);
    return {
      x_m: x,
      z_m: z,
      real_x_m: k * x,
      real_z_m: k * z,
      floor_m: -k * room.eye_m,
      ceiling_m: k * (room.height_m - room.eye_m),
      distance_m: k * Math.hypot(x, z),
    };
  });
  return [out[0], out[1], out[2], out[3]];
}

/** The engine's `Seen`. */
export interface Seen {
  x_m: number;
  z_m: number;
  floor_m: number;
  distance_m: number;
  scale: number;
  u_m: number;
  feet_m: number;
  head_m: number;
  picture_m: number;
  apparent_m: number;
  headroom_m: number;
}

/** A person at the back wall: where they stand, their picture, how tall they seem. */
export function seen(room: AmesRoom, person: Person): Seen {
  if (!(person.height_m > 0)) throw new RangeError("a person has a height");
  const k = scale(room, person.along_m);
  const x = k * person.along_m;
  const z = k * room.depth_m;
  const floor = -k * room.eye_m;
  const headroom = k * (room.height_m - room.eye_m) - (floor + person.height_m);
  if (headroom < 0) throw new RangeError("the person does not fit under the ceiling there");
  const [u, feet] = picture([x, floor, z]);
  const [, head] = picture([x, floor + person.height_m, z]);
  return {
    x_m: x,
    z_m: z,
    floor_m: floor,
    distance_m: Math.hypot(x, z),
    scale: k,
    u_m: u,
    feet_m: feet,
    head_m: head,
    picture_m: head - feet,
    apparent_m: ((head - feet) * room.depth_m) / PANE_M,
    headroom_m: headroom,
  };
}

/** The engine's `RoomFigures`. */
export interface RoomFigures {
  slant_per_m: number;
  far_scale: number;
  near_scale: number;
  far_distance_m: number;
  near_distance_m: number;
  wall_deg: number;
  floor_deg: number;
  ceiling_deg: number;
  far_height_m: number;
  near_height_m: number;
}

export function figures(room: AmesRoom): RoomFigures {
  const [, far, near] = corners(room);
  const a = slantPerM(room);
  return {
    slant_per_m: a,
    far_scale: scale(room, far.x_m),
    near_scale: scale(room, near.x_m),
    far_distance_m: far.distance_m,
    near_distance_m: near.distance_m,
    wall_deg: degrees(Math.atan2(far.real_z_m - near.real_z_m, near.real_x_m - far.real_x_m)),
    floor_deg: degrees(Math.atan(a * room.eye_m)),
    ceiling_deg: degrees(Math.atan(a * (room.height_m - room.eye_m))),
    far_height_m: far.ceiling_m - far.floor_m,
    near_height_m: near.ceiling_m - near.floor_m,
  };
}
