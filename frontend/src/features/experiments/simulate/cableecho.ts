/**
 * The echo in a buried cable, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/cable_echo.py` (the share a fault sends back, the voltage anywhere on the cable
 * and the page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the fault and the pulse runs along the cable, and both drawings follow at once. Closed forms,
 * no time loop. A change to the model is made in Python first.
 */

const C_M_S = 299_792_458.0;
const Z0_OHM = 33.0;
export const FROM_END_M = 10.0;
const FAINT = 1e-5;
export const KINDS = ["open", "short", "joint", "leak", "sound"] as const;
export type FaultKind = (typeof KINDS)[number];

type Ends = [number, number];
/** The settings' ends, as the engine's `BOUNDS`. */
export const BOUNDS: Record<Exclude<keyof Line, "kind">, Ends> = {
  length_m: [200, 5000],
  place_m: [10, 4990],
  ohm: [1, 1000],
  factor: [0.4, 0.9],
  set_factor: [0.4, 0.9],
  width_us: [0.1, 2],
  loss_db_km: [0, 5],
};

/** The engine's `Line`: the fault, its place and resistance, the cable, its speed and the instrument's, pulse and loss. */
export interface Line {
  kind: FaultKind;
  place_m: number;
  length_m: number;
  ohm: number;
  factor: number;
  set_factor: number;
  width_us: number;
  loss_db_km: number;
}

/** The engine's `CableFigures`. */
export interface CableFigures {
  speed_m_us: number;
  reflected: number;
  echo: number;
  echo_us: number;
  end_us: number;
  end_echo: number;
  near_m: number;
  far_m: number;
  far_echo: number;
  both_m: number | null;
  blind_m: number;
}

/** The engine's `Line.__post_init__`: the same bounds, the same refusals. */
function checkLine(line: Line): void {
  if (!KINDS.includes(line.kind)) throw new Error("a cable is broken, shorted, badly joined, leaking or sound");
  for (const name of Object.keys(BOUNDS) as (keyof typeof BOUNDS)[]) {
    const [low, high] = BOUNDS[name];
    const value = line[name];
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
  if (line.place_m > line.length_m - FROM_END_M) {
    throw new Error(`the fault lies at least ${FROM_END_M} m before the far end`);
  }
}

function reflected(line: Line): number {
  if (line.kind === "open") return 1;
  if (line.kind === "short") return -1;
  if (line.kind === "sound") return 0;
  const after = line.kind === "joint" ? line.ohm + Z0_OHM : (line.ohm * Z0_OHM) / (line.ohm + Z0_OHM);
  return (after - Z0_OHM) / (after + Z0_OHM);
}

const speedMUs = (factor: number) => (factor * C_M_S) / 1e6;

const left = (line: Line, pathM: number) => 10 ** ((-line.loss_db_km * pathM) / 1000 / 20);

function wave(line: Line, pathM: number, tUs: number): number {
  const since = tUs - pathM / speedMUs(line.factor);
  if (!(since > 0 && since < line.width_us)) return 0;
  return left(line, pathM) * Math.sin((Math.PI * since) / line.width_us);
}

/** The voltage `xM` from the device `tUs` after the pulse set out, as a share of the pulse's. */
export function voltage(line: Line, xM: number, tUs: number): number {
  const back = reflected(line);
  const on = 1 - Math.abs(back);
  const { place_m: d, length_m: end } = line;
  const before = xM <= d;
  let total = before ? wave(line, xM, tUs) + back * wave(line, 2 * d - xM, tUs) : 0;
  let share = before ? on * on : on;
  let roundM = 0;
  while (Math.abs(share) > FAINT && xM + roundM <= speedMUs(line.factor) * tUs) {
    if (!before) total += share * wave(line, xM + roundM, tUs);
    total += share * wave(line, 2 * end - xM + roundM, tUs);
    share *= back;
    roundM += 2 * (end - d);
  }
  return total;
}

/** The page's numbers for `line`. */
export function figures(line: Line): CableFigures {
  checkLine(line);
  const v = speedMUs(line.factor);
  const back = reflected(line);
  const sound = line.kind === "sound";
  const where = sound ? line.length_m : line.place_m;
  const other = sound ? line.length_m : line.length_m - line.place_m;
  const endEcho = (1 - Math.abs(back)) ** 2 * left(line, 2 * line.length_m);
  const echoUs = (2 * where) / v;
  const otherUs = (2 * other) / v;
  const shown = speedMUs(line.set_factor);
  const near = (shown * echoUs) / 2;
  const far = (shown * otherUs) / 2;
  return {
    speed_m_us: v,
    reflected: back,
    echo: sound ? endEcho : back * left(line, 2 * line.place_m),
    echo_us: echoUs,
    end_us: (2 * line.length_m) / v,
    end_echo: endEcho,
    near_m: near,
    far_m: far,
    far_echo: sound ? endEcho : back * left(line, 2 * other),
    both_m: sound ? null : (line.length_m * near) / (near + far),
    blind_m: (v * line.width_us) / 2,
  };
}
