/**
 * How long a hall rings on, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/room_reverberation.py` — the room's
 * volume, surface and mean free path, the open window its materials and people
 * are worth, Sabine's and Eyring's times, Sabine's lecture-room, and the dots
 * of sound that fly from face to face with their energy — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader changes the room by sliders and the dots fly at 60
 * frames a second. Besides the port, `placeAt` and `decay` read the flights for
 * the drawing and the chart. A change to the model is made in Python first.
 */

export const C_MS = 343.0;
export const FALL_DB = 60.0;
export const SABINE = (24 * Math.log(10)) / C_MS;
export const MATERIALS = { brick: 0.025, plaster: 0.034, wood: 0.061, carpet: 0.2, curtain: 0.23, felt: 0.78 } as const;
export const PERSON_M2 = 0.44;
export const SEAT_M2 = 0.46;
export const CUSHION = 0.8;
export const STOREYS = 2;
export const FACE_MOST = 0.999;
export const DOTS = 240;
export const CROWD = 10;
export const HITS = 400;
export const SEED = 1895;
export const FOLLOWED = 1.25;
export const GRID = 1024;
export const FOGG_M3 = 2740.0;
export const FOGG_OPEN_M2 = 75.5;
export const FOGG_BARE_M = 146.0;
export const FOGG: readonly (readonly [number, number])[] = [
  [0, 5.61],
  [8, 5.33],
  [17, 4.94],
  [28, 4.56],
  [44, 4.21],
  [63, 3.94],
  [83, 3.49],
  [104, 3.33],
  [128, 3.0],
  [145, 2.85],
  [162, 2.64],
  [189, 2.36],
  [213, 2.33],
  [242, 2.22],
];

export type Material = keyof typeof MATERIALS;

/** The engine's `Room`. */
export interface Room {
  length_m: number;
  width_m: number;
  height_m: number;
  walls: Material;
  ceiling: Material;
  floor: Material;
  people: number;
  cushions_m2: number;
}

/** The engine's `ReverbFigures`. */
export interface ReverbFigures {
  volume_m3: number;
  surface_m2: number;
  seats: number;
  open_m2: number;
  share: number;
  sabine_s: number;
  eyring_s: number | null;
  empty_s: number;
  path_m: number;
  hits_s: number;
  hits: number;
}

/** A dot's hits: the times, s, the places, m, and the energy left as a natural logarithm, the clap first.
 *  Arrays beside each other, not the engine's `Hit`s: a hard room has 160,000 of them. */
export interface Way {
  t: number[];
  x: number[];
  y: number[];
  z: number[];
  ln: number[];
}

/** The engine's `Room.__post_init__`: the same bounds, the same refusals. */
function checkRoom(r: Room): void {
  const sizes = [
    ["length", r.length_m, 60],
    ["width", r.width_m, 40],
    ["height", r.height_m, 30],
  ] as const;
  for (const [name, value, most] of sizes) {
    if (!(value >= 2 && value <= most)) throw new Error(`the ${name} is 2 to ${most} m`);
  }
  if (![r.walls, r.ceiling, r.floor].every((m) => Object.hasOwn(MATERIALS, m))) {
    throw new Error(`the materials are ${Object.keys(MATERIALS).join(", ")}`);
  }
  if (!(Number.isInteger(r.people) && r.people >= 0 && r.people <= seats(r))) {
    throw new Error("the people are a whole number, as many as floor and galleries hold");
  }
  if (!(r.cushions_m2 >= 0 && r.cushions_m2 <= 500)) throw new Error("the cushions are naught to 500 m²");
}

export function seats(r: Pick<Room, "length_m" | "width_m">): number {
  return Math.floor((STOREYS * r.length_m * r.width_m) / SEAT_M2);
}

const volume = (r: Room) => r.length_m * r.width_m * r.height_m;

const surface = (r: Room) => 2 * (r.length_m * r.width_m + r.length_m * r.height_m + r.width_m * r.height_m);

/** How many of the people sit on the floor; the others sit on galleries along the walls. */
export function onFloor(r: Room): number {
  return Math.min(r.people, (r.length_m * r.width_m) / SEAT_M2);
}

function absorption(r: Room): number {
  const floor = r.length_m * r.width_m;
  const walls = 2 * (r.length_m + r.width_m) * r.height_m;
  const bare = floor - onFloor(r) * SEAT_M2;
  return (
    MATERIALS[r.walls] * walls +
    MATERIALS[r.ceiling] * floor +
    MATERIALS[r.floor] * bare +
    PERSON_M2 * r.people +
    CUSHION * r.cushions_m2
  );
}

export function faces(r: Room): [number, number, number] {
  const floor = r.length_m * r.width_m;
  const walls = 2 * (r.length_m + r.width_m) * r.height_m;
  const on = onFloor(r);
  const ofFloor = MATERIALS[r.floor] * (floor - on * SEAT_M2) + PERSON_M2 * on + CUSHION * r.cushions_m2;
  return [
    Math.min(FACE_MOST, MATERIALS[r.walls] + (PERSON_M2 * (r.people - on)) / walls),
    MATERIALS[r.ceiling],
    Math.min(FACE_MOST, ofFloor / floor),
  ];
}

export function foggS(cushionsM: number): number {
  if (!(Number.isFinite(cushionsM) && cushionsM >= 0)) throw new Error("the cushions are naught or more");
  return (SABINE * FOGG_M3) / (FOGG_OPEN_M2 * (1 + cushionsM / FOGG_BARE_M));
}

export function figures(r: Room): ReverbFigures {
  checkRoom(r);
  const v = volume(r);
  const s = surface(r);
  const a = absorption(r);
  const share = a / s;
  const time = (SABINE * v) / a;
  const path = (4 * v) / s;
  const rate = C_MS / path;
  return {
    volume_m3: v,
    surface_m2: s,
    seats: seats(r),
    open_m2: a,
    share,
    sabine_s: time,
    eyring_s: share < 1 ? (SABINE * v) / (-s * Math.log(1 - share)) : null,
    empty_s: (SABINE * v) / absorption({ ...r, people: 0 }),
    path_m: path,
    hits_s: rate,
    hits: time * rate,
  };
}

/** Mulberry32 from `seed`: a function that gives the next draw in [0, 1). */
function draws(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clapAt(r: Room): [number, number, number] {
  return [0.25 * r.length_m, 0.4 * r.width_m, Math.min(1.5, r.height_m / 2)];
}

export function crowd(r: Room): number {
  return DOTS * Math.max(1, Math.min(CROWD, Math.floor(HITS / figures(r).hits)));
}

/** The nearest face a dot at `p` flying along `u` meets: how far, m, and which. */
function next(p: number[], u: number[], size: number[]): [number, number] {
  let far = Infinity;
  let face = 0;
  for (let i = 0; i < 3; i += 1) {
    if (u[i] === 0) continue;
    const d = ((u[i] > 0 ? size[i] : 0) - p[i]) / u[i];
    if (d < far) {
      far = d;
      face = 2 * i + (u[i] > 0 ? 1 : 0);
    }
  }
  return [far, face];
}

export function flights(r: Room): Way[] {
  const dots = crowd(r);
  const end = FOLLOWED * figures(r).sabine_s;
  const size = [r.length_m, r.width_m, r.height_m];
  const [ofWalls, ofCeiling, ofFloor] = faces(r).map((a) => Math.log(1 - a));
  // By face: the walls at 0 and L, at 0 and W, then the floor and the ceiling.
  const keeps = [ofWalls, ofWalls, ofWalls, ofWalls, ofFloor, ofCeiling];
  const out: Way[] = [];
  for (let k = 0; k < dots; k += 1) {
    const draw = draws(SEED + k);
    const up = 1 - (2 * k + 1) / dots;
    const level = Math.sqrt(1 - up * up);
    const turn = k * Math.PI * (3 - Math.sqrt(5));
    const u = [level * Math.cos(turn), level * Math.sin(turn), up];
    const p: number[] = clapAt(r);
    let t = 0;
    let ln = 0;
    const way: Way = { t: [0], x: [p[0]], y: [p[1]], z: [p[2]], ln: [0] };
    while (t <= end) {
      const [far, face] = next(p, u, size);
      const axis = face >> 1;
      for (let i = 0; i < 3; i += 1) p[i] = Math.max(0, Math.floor((p[i] + far * u[i]) * GRID) / GRID);
      p[axis] = face % 2 ? size[axis] : 0;
      t += far / C_MS;
      ln += keeps[face];
      way.t.push(t);
      way.x.push(p[0]);
      way.y.push(p[1]);
      way.z.push(p[2]);
      way.ln.push(ln);
      // Lambert's law: the cosine off the wall is the root of an even draw.
      const square = draw();
      const angle = 2 * Math.PI * draw();
      const off = Math.sqrt(square);
      const along = Math.sqrt(1 - square);
      u[axis] = face % 2 ? -off : off;
      u[(axis + 1) % 3] = along * Math.cos(angle);
      u[(axis + 2) % 3] = along * Math.sin(angle);
    }
    out.push(way);
  }
  return out;
}

/** The last hit at or before `t`. */
function lastHit(times: readonly number[], t: number): number {
  let low = 0;
  let high = times.length;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (times[middle] <= t) low = middle;
    else high = middle;
  }
  return low;
}

export function levelDb(ways: readonly Way[], t: number): number {
  if (!(Number.isFinite(t) && t >= 0)) throw new Error("the time is naught or more");
  let left = 0;
  for (const way of ways) left += Math.exp(way.ln[lastHit(way.t, t)]);
  return 10 * Math.log10(left / ways.length);
}

export function dotsS(ways: readonly Way[]): number | null {
  const end = Math.min(...ways.map((way) => way.t[way.t.length - 1]));
  if (levelDb(ways, end) > -FALL_DB) return null;
  let low = 0;
  let high = end;
  for (let i = 0; i < 40; i += 1) {
    const middle = (low + high) / 2;
    if (levelDb(ways, middle) <= -FALL_DB) high = middle;
    else low = middle;
  }
  return high;
}

/** The dots' level at `steps + 1` even times from the clap to `end`, for the chart. */
export function decay(ways: readonly Way[], end: number, steps: number): number[] {
  return Array.from({ length: steps + 1 }, (_, i) => levelDb(ways, (end * i) / steps));
}

/** Where a dot is seen from the side `t` seconds after the clap, along and up, m, and its level, dB. */
export function placeAt(way: Way, t: number): { x: number; z: number; db: number } {
  const i = Math.min(lastHit(way.t, t), way.t.length - 2);
  const part = Math.min(1, (t - way.t[i]) / (way.t[i + 1] - way.t[i]));
  return {
    x: way.x[i] + part * (way.x[i + 1] - way.x[i]),
    z: way.z[i] + part * (way.z[i + 1] - way.z[i]),
    db: (10 * way.ln[i]) / Math.LN10,
  };
}
