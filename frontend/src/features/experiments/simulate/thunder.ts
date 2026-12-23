/**
 * Why thunder rolls, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/thunder_roll.py` — the flash's jagged
 * channel from its seed, how far each of its sources is from the listener and
 * whether it is heard at all, the thunder tenth by tenth of a second, and the
 * page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the sound's edge sweeps the drawing at sixty frames a second, and
 * the sliders move the flash under it. A flash is struck once per setting and
 * read off as the clock runs. A change to the model is made in Python first.
 */

export const SOUND_0 = 331.3;
export const ZERO_K = 273.15;
export const AIR_C = 20;
export const LAPSE_K_M = 0.0098;
export const TOP_M = 5000;
export const STROKE_M_S = 9.4e7;
export const CLAP_DEG = 30;
export const PIECE_M = 250;
export const SWAY_M = 200;
export const PEARL_M = 10;
export const ROUGH_M = 5;
export const BIN_S = 0.1;
export const LEAST_M = 200;
export const MOST_M = 30_000;
export const CLOUD_M = 12_000;

const STEP = 0x6d2b79f5;

/** The engine's `Flash`: how far away it strikes, how far it runs on through
 *  the cloud (towards the listener if negative), and its jags' seed. */
export interface Flash {
  distance_m: number;
  cloud_m: number;
  seed: number;
}

/** The engine's `Piece`: a straight piece of the channel, and whether the
 *  listener is within 30° of the plane across it. */
export interface Piece {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  across: boolean;
}

/** The engine's `Pearl`: one source, how far away, whether heard, on which piece. */
export interface Pearl {
  r_m: number;
  heard: boolean;
  piece: number;
}

export interface Channel {
  pieces: readonly Piece[];
  pearls: readonly Pearl[];
}

/** The engine's `Roll`: the pressure of each tenth of a second from the tenth
 *  `first` on, against the loudest, and whether most of it comes from pieces across. */
export interface Roll {
  first: number;
  loud: readonly number[];
  clap: readonly boolean[];
}

/** The engine's `ThunderFigures`. */
export interface ThunderFigures {
  first_s: number;
  last_s: number;
  lasts_s: number;
  nearest_m: number;
  farthest_m: number;
  length_m: number;
  stroke_s: number;
  heard: number;
  across: number;
}

function checkFlash(flash: Flash): void {
  const { distance_m: distance, cloud_m: cloud, seed } = flash;
  if (!(Number.isFinite(distance) && distance >= LEAST_M && distance <= MOST_M)) {
    throw new Error("a flash strikes 200 to 30000 m away");
  }
  if (!(Number.isFinite(cloud) && Math.abs(cloud) <= CLOUD_M)) {
    throw new Error("a flash runs at most 12000 m through the cloud");
  }
  if (!(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff)) {
    throw new Error("a seed is a whole number of 32 bits");
  }
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const soundMs = (): number => SOUND_0 * Math.sqrt(1 + AIR_C / ZERO_K);

/** Few's (4.8) for `h`: the lowest source still heard `distance` metres away. */
export const lowestM = (distance: number): number => (distance * distance * LAPSE_K_M) / (4 * (ZERO_K + AIR_C));

/** Few's (4.8) for `l`: how far off a source at `height` can be heard. */
export const reachM = (height: number): number => Math.sqrt((4 * (ZERO_K + AIR_C) * height) / LAPSE_K_M);

/** The channel's corners from the ground up, and on through the cloud. */
function nodesOf(flash: Flash): [number, number][] {
  let x = flash.distance_m;
  const nodes: [number, number][] = [[x, 0]];
  const climbs = Math.round(TOP_M / PIECE_M);
  for (let k = 0; k < climbs; k += 1) {
    x += SWAY_M * (2 * draw(flash.seed, k) - 1);
    nodes.push([x, (k + 1) * PIECE_M]);
  }
  const runs = Math.ceil(Math.abs(flash.cloud_m) / PIECE_M);
  for (let k = 0; k < runs; k += 1) {
    x += flash.cloud_m / runs;
    nodes.push([x, TOP_M + SWAY_M * (2 * draw(flash.seed, climbs + k) - 1)]);
  }
  return nodes;
}

/** Whether the listener is within 30° of the plane across the piece at its middle. */
function isAcross(x0: number, z0: number, x1: number, z1: number): boolean {
  const [dx, dz, mx, mz] = [x1 - x0, z1 - z0, (x0 + x1) / 2, (z0 + z1) / 2];
  const along = Math.abs(dx * mx + dz * mz) / (Math.hypot(dx, dz) * Math.hypot(mx, mz));
  return along <= Math.sin((CLAP_DEG * Math.PI) / 180);
}

/** The flash: its channel's pieces and the pearls on them. */
export function strike(flash: Flash): Channel {
  checkFlash(flash);
  const nodes = nodesOf(flash);
  const pieces: Piece[] = [];
  const pearls: Pearl[] = [];
  let next = nodes.length;
  for (let i = 0; i + 1 < nodes.length; i += 1) {
    const [x0, z0] = nodes[i];
    const [x1, z1] = nodes[i + 1];
    pieces.push({ x0, z0, x1, z1, across: isAcross(x0, z0, x1, z1) });
    const count = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / PEARL_M);
    for (let k = 0; k < count; k += 1) {
      const share = (k + 0.5) / count;
      const x = x0 + share * (x1 - x0) + ROUGH_M * (2 * draw(flash.seed, next) - 1);
      const z = Math.max(0, z0 + share * (z1 - z0) + ROUGH_M * (2 * draw(flash.seed, next + 1) - 1));
      next += 2;
      pearls.push({ r_m: Math.hypot(x, z), heard: z >= lowestM(x), piece: i });
    }
  }
  return { pieces, pearls };
}

/** The thunder as the listener hears it, tenth of a second by tenth of a second. */
export function roll(channel: Channel): Roll {
  const c = soundMs();
  const heard = channel.pearls.filter((p) => p.heard);
  if (heard.length === 0) return { first: 0, loud: [], clap: [] };
  const tenths = heard.map((p) => Math.floor(p.r_m / c / BIN_S));
  const first = Math.min(...tenths);
  const whole = new Array<number>(Math.max(...tenths) - first + 1).fill(0);
  const across = [...whole];
  heard.forEach((p, i) => {
    const energy = (1000 / p.r_m) ** 2;
    whole[tenths[i] - first] += energy;
    if (channel.pieces[p.piece].across) across[tenths[i] - first] += energy;
  });
  const most = Math.max(...whole);
  return { first, loud: whole.map((e) => Math.sqrt(e / most)), clap: whole.map((e, i) => 2 * across[i] > e) };
}

/** How long the thunder of a smooth channel lasts: straight up to the top and
 *  level through the cloud, as far as it is heard at all. */
export function straightS(distance: number, cloud: number): number {
  const ends: number[] = [];
  const low = lowestM(distance);
  if (low <= TOP_M) ends.push(Math.hypot(distance, low), Math.hypot(distance, TOP_M));
  const reach = reachM(TOP_M);
  const near = Math.max(Math.min(distance, distance + cloud), -reach);
  const far = Math.min(Math.max(distance, distance + cloud), reach);
  if (near <= far) {
    ends.push(Math.hypot(near, TOP_M), Math.hypot(far, TOP_M));
    if (near < 0 && far > 0) ends.push(TOP_M);
  }
  return ends.length > 0 ? (Math.max(...ends) - Math.min(...ends)) / soundMs() : 0;
}

/** The page's figures; `channel` is the flash's own, where the page has it already. */
export function figures(flash: Flash, channel: Channel = strike(flash)): ThunderFigures {
  const heard = channel.pearls.filter((p) => p.heard);
  const any = heard.length > 0;
  const near = any ? Math.min(...heard.map((p) => p.r_m)) : 0;
  const far = any ? Math.max(...heard.map((p) => p.r_m)) : 0;
  const length = channel.pieces.reduce((sum, p) => sum + Math.hypot(p.x1 - p.x0, p.z1 - p.z0), 0);
  const c = soundMs();
  return {
    first_s: near / c,
    last_s: far / c,
    lasts_s: (far - near) / c,
    nearest_m: near,
    farthest_m: far,
    length_m: length,
    stroke_s: length / STROKE_M_S,
    heard: heard.length / channel.pearls.length,
    across: any ? heard.filter((p) => channel.pieces[p.piece].across).length / heard.length : 0,
  };
}
