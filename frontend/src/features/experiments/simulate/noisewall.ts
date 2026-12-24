/**
 * Where noise comes round the corner, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/sound_barrier_wall.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the reader raises the wall and the drawing, the chart, the sound and the figures follow at once.
 * Closed forms and one mean over the angle, no time loop. Not ported: the page's start, which the page takes
 * from the defaults. A change to the model is made in Python first.
 */

export type Vehicle = "lorry" | "car";

export const BANDS_HZ: readonly number[] = [63, 125, 250, 500, 1000, 2000, 4000, 8000];
export const A_WEIGHT_DB: readonly number[] = [-26.2, -16.1, -8.6, -3.2, 0, 1.2, 1.0, -1.1];
export const SOUND_M_S = 343.0;
export const LIGHT_M = 550e-9;
export const SOURCE_M = 0.05;
export const TABLE_KMH = 70.0;
export const MOST_DB = 20.0;

/** The tyres' `A` and `B`, the engine's `A` and `B`, an octave each. */
type Rows = readonly [readonly number[], readonly number[], readonly number[], readonly number[]];
export const TABLE: Readonly<Record<Vehicle, Rows>> = {
  lorry: [
    [90.4, 93.2, 94.4, 104.6, 105.3, 98.4, 89.3, 83.8],
    [30.3, 26.9, 22.1, 26.1, 33.7, 35.2, 35.6, 34.0],
    [107.8, 102.2, 102.2, 104.9, 104.6, 100.1, 93.5, 86.7],
    [0.8, 0.3, 0.3, 5.6, 6.2, 4.4, 3.9, 2.3],
  ],
  car: [
    [83.4, 86.8, 86.1, 92.5, 99.8, 96.6, 85.8, 76.2],
    [39.2, 37.5, 32.2, 18.4, 24.9, 25.8, 32.1, 35.1],
    [98.0, 90.3, 89.7, 88.3, 86.8, 89.7, 85.1, 78.0],
    [2.8, 6.1, 5.6, 5.4, 5.1, 3.5, 5.3, 6.3],
  ],
};

type Range = readonly [number, number];
export const SPEED_KMH: Range = [30, 80];
export const WALL_M: Range = [1, 8];
export const ROAD_M: Range = [3, 14];
export const BEHIND_M: Range = [3, 24];
export const EAR_M: Range = [1, 12];
export const ANGLES = 90;

/** The engine's `Setup`. */
export interface Setup {
  vehicle: Vehicle;
  speed_kmh: number;
  wall_m: number;
  road_m: number;
  behind_m: number;
  ear_m: number;
}

/** The engine's `NoisewallFigures`. */
export interface NoisewallFigures {
  detour_m: number;
  sight_m: number;
  source_db: number[];
  losses_db: number[];
  taken_db: number;
  engine_taken_db: number;
  tyres_taken_db: number;
  road_taken_db: number;
  light_mm: number;
}

function check(s: Setup): void {
  if (!(s.vehicle in TABLE)) throw new Error("a lorry or a car drives past");
  const bounds: [number, Range, string][] = [
    [s.speed_kmh, SPEED_KMH, "it drives at 30 to 80 km/h"],
    [s.wall_m, WALL_M, "the wall is 1 to 8 m high"],
    [s.road_m, ROAD_M, "the vehicle is 3 to 14 m before the wall"],
    [s.behind_m, BEHIND_M, "the ear is 3 to 24 m behind the wall"],
    [s.ear_m, EAR_M, "the ear is 1 to 12 m up"],
  ];
  for (const [value, [low, high], what] of bounds) if (!(value >= low && value <= high)) throw new Error(what);
}

function totalDb(levels: readonly number[]): number {
  return 10 * Math.log10(levels.reduce((sum, level) => sum + 10 ** (level / 10), 0));
}

/** The way from the road over the wall's edge to a point behind it, and the straight one. */
export function waysM(s: Setup): [number, number] {
  const over = Math.hypot(s.road_m, s.wall_m - SOURCE_M) + Math.hypot(s.behind_m, s.wall_m - s.ear_m);
  return [over, Math.hypot(s.road_m + s.behind_m, s.ear_m - SOURCE_M)];
}

function sightM(s: Setup): number {
  return SOURCE_M + ((s.ear_m - SOURCE_M) * s.road_m) / (s.road_m + s.behind_m);
}

/** `10·lg(3 + 40δ/λ)`, from nothing to 20 dB: what the edge takes from a wave. */
export function lossDb(detourM: number, waveM: number): number {
  return Math.min(MOST_DB, 10 * Math.log10(Math.max(1, 3 + (40 * detourM) / waveM)));
}

function tyresDb(s: Setup): number[] {
  const [a, b] = TABLE[s.vehicle];
  return a.map((x, i) => x + b[i] * Math.log10(s.speed_kmh / TABLE_KMH));
}

function engineDb(s: Setup): number[] {
  const [, , a, b] = TABLE[s.vehicle];
  return a.map((x, i) => x + (b[i] * (s.speed_kmh - TABLE_KMH)) / TABLE_KMH);
}

function roadLossesDb(overM: number, straightM: number, sign: number): number[] {
  const left = BANDS_HZ.map(() => 0);
  for (let k = 0; k < ANGLES; k += 1) {
    const along = straightM * Math.tan((((k + 0.5) / ANGLES) * Math.PI) / 2);
    const detour = sign * Math.abs(Math.hypot(overM, along) - Math.hypot(straightM, along));
    BANDS_HZ.forEach((hz, i) => {
      left[i] += 10 ** (-lossDb(detour, SOUND_M_S / hz) / 10) / ANGLES;
    });
  }
  return left.map((share) => -10 * Math.log10(share));
}

function takenDb(levels: readonly number[], losses: readonly number[]): number {
  const before = levels.map((x, i) => x + A_WEIGHT_DB[i]);
  return totalDb(before) - totalDb(before.map((x, i) => x - losses[i]));
}

export function figures(s: Setup): NoisewallFigures {
  check(s);
  const [over, straight] = waysM(s);
  const sight = sightM(s);
  const sign = s.wall_m >= sight ? 1 : -1;
  const detour = sign * Math.abs(over - straight);
  const losses = BANDS_HZ.map((hz) => lossDb(detour, SOUND_M_S / hz));
  const tyres = tyresDb(s);
  const engine = engineDb(s);
  const source = tyres.map((t, i) => totalDb([t, engine[i]]));
  const detourLight = ((10 ** (MOST_DB / 10) - 3) * LIGHT_M) / 40;
  const depth = Math.sqrt((2 * detourLight * s.behind_m * (s.road_m + s.behind_m)) / s.road_m);
  return {
    detour_m: detour,
    sight_m: sight,
    source_db: source,
    losses_db: losses,
    taken_db: takenDb(source, losses),
    engine_taken_db: takenDb(engine, losses),
    tyres_taken_db: takenDb(tyres, losses),
    road_taken_db: takenDb(source, roadLossesDb(over, straight, sign)),
    light_mm: 1000 * depth,
  };
}
