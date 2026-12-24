/**
 * The echo out of the water, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/magnetic_resonance.py` — the arrows as they fan out and
 * gather, the signal they make together, the echo's height, the tissues' brightness and the row
 * the echo gives back — held to it by `simulate.test.ts`.
 *
 * Why here: the reader calls the echo while the arrows run. The page's start comes with the
 * defaults. A change to the model is made in Python first. The magnet's pitch as a number, the
 * few protons more along the field and the pulse's strength are the engine's alone.
 */

const GAMMA_MHZ_T = 42.577478461;
const FIELD_T = 1.5;
const GRADIENT_MT_M = 10.0;

export type Tissue = "white" | "grey" | "fluid";
export const TISSUES: readonly Tissue[] = ["white", "grey", "fluid"];
const T1_MS: Record<Tissue, number> = { white: 780, grey: 920, fluid: 4350 };
export const T2_MS: Record<Tissue, number> = { white: 90, grey: 100, fluid: 2200 };

const ROW: readonly (readonly [number, number, Tissue])[] = [
  [-80, -74, "fluid"],
  [-74, -64, "grey"],
  [-64, -12, "white"],
  [-12, 12, "fluid"],
  [12, 64, "white"],
  [64, 74, "grey"],
  [74, 80, "fluid"],
];
export const SPAN_MM = 200.0;
const SAMPLES = 101;
const PLACES = 201;

export const LEAST_TAU_MS = 5.0;
export const MOST_TAU_MS = 90.0;
export const LEAST_TR_MS = 200.0;
export const MOST_TR_MS = 6000.0;
export const MOST_UNEVEN_PPM = 3.0;
export const WINDOW_MS = 200.0;

/** The engine's `Scan`. */
export interface Scan {
  tissue: Tissue;
  uneven_ppm: number;
  tau_ms: number;
  flip_deg: number;
  tr_ms: number;
}

/** The engine's `MriFigures`. */
export interface MriFigures {
  echo_ms: number;
  echo: number;
  alone: number;
  fanned_ms: number | null;
  white: number;
  grey: number;
  fluid: number;
}

/** The engine's `Scan.__post_init__`: the same bounds, the same refusals. */
function checkScan(s: Scan): void {
  if (!TISSUES.includes(s.tissue)) throw new Error("the tissue is white matter, grey matter or the fluid");
  if (!(s.uneven_ppm >= 0 && s.uneven_ppm <= MOST_UNEVEN_PPM)) {
    throw new Error(`the field is uneven by 0 to ${MOST_UNEVEN_PPM} millionths`);
  }
  if (!(s.tau_ms >= LEAST_TAU_MS && s.tau_ms <= MOST_TAU_MS)) {
    throw new Error(`the second pulse comes after ${LEAST_TAU_MS} to ${MOST_TAU_MS} ms`);
  }
  if (!(s.flip_deg >= 0 && s.flip_deg <= 180)) throw new Error("the second pulse turns by 0 to 180 degrees");
  if (!(s.tr_ms >= LEAST_TR_MS && s.tr_ms <= MOST_TR_MS)) {
    throw new Error(`the scan repeats after ${LEAST_TR_MS} to ${MOST_TR_MS} ms`);
  }
}

function checkTime(tMs: number): void {
  if (!(tMs >= 0 && tMs <= WINDOW_MS)) throw new Error(`the scan is watched for 0 to ${WINDOW_MS} ms`);
}

/** How much higher the pitch is one mm further along the gradient, Hz. */
export const pitchHzMm = () => GAMMA_MHZ_T * GRADIENT_MT_M;

/** `W`: the pitches' spread from the slowest arrow to the fastest, Hz. */
const widthHz = (s: Scan) => s.uneven_ppm * GAMMA_MHZ_T * FIELD_T;

const sinc = (x: number) => (x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x));

const turnedBack = (s: Scan) => Math.sin((s.flip_deg * Math.PI) / 360) ** 2;

/** What the second pulse makes of the arrows: the share that runs on, the share turned over, and
 *  what it tips over of the part that had grown back along the field. */
function after(s: Scan, tMs: number): readonly [number, number, number] {
  const half = (s.flip_deg * Math.PI) / 360;
  const faded = Math.exp(-tMs / T2_MS[s.tissue]);
  const back = 1 - Math.exp(-s.tau_ms / T1_MS[s.tissue]);
  const tipped = back * Math.sin(2 * half) * Math.exp(-(tMs - s.tau_ms) / T2_MS[s.tissue]);
  return [faded * Math.cos(half) ** 2, faded * turnedBack(s), tipped];
}

/** An arrow's `[x, y]` seen along the field, `tMs` after the first pulse: `place` from −1, the
 *  slowest, to 1, the fastest. */
export function arrow(s: Scan, place: number, tMs: number): readonly [number, number] {
  checkTime(tMs);
  if (!(place >= -1 && place <= 1)) {
    throw new Error("an arrow's place is between -1, the slowest, and 1, the fastest");
  }
  const turn = (Math.PI * place * widthHz(s)) / 1000;
  if (tMs < s.tau_ms) {
    const r = Math.exp(-tMs / T2_MS[s.tissue]);
    return [r * Math.cos(turn * tMs), r * Math.sin(turn * tMs)];
  }
  const [on, over, tipped] = after(s, tMs);
  const [a, b, c] = [turn * tMs, turn * (tMs - 2 * s.tau_ms), turn * (tMs - s.tau_ms)];
  return [
    on * Math.cos(a) + over * Math.cos(b) + tipped * Math.sin(c),
    on * Math.sin(a) + over * Math.sin(b) - tipped * Math.cos(c),
  ];
}

/** How many turns an arrow is ahead of the mean one, a second pulse of 180° at `τ`. */
export function aheadTurns(s: Scan, place: number, tMs: number): number {
  checkTime(tMs);
  const gained = (place * widthHz(s)) / 2000;
  return gained * (tMs < s.tau_ms ? tMs : tMs - 2 * s.tau_ms);
}

/** The mean arrow's length `tMs` after the first pulse, as a share of the full signal. */
export function signal(s: Scan, tMs: number): number {
  checkTime(tMs);
  const w = widthHz(s) / 1000;
  if (tMs < s.tau_ms) return Math.abs(Math.exp(-tMs / T2_MS[s.tissue]) * sinc(w * tMs));
  const [on, over, tipped] = after(s, tMs);
  const x = on * sinc(w * tMs) + over * sinc(w * (tMs - 2 * s.tau_ms));
  return Math.hypot(x, tipped * sinc(w * (tMs - s.tau_ms)));
}

/** How strongly a tissue answers in the picture. */
const brightness = (s: Scan, tissue: Tissue) =>
  turnedBack(s) * (1 - Math.exp(-s.tr_ms / T1_MS[tissue])) * Math.exp((-2 * s.tau_ms) / T2_MS[tissue]);

/** The row as the echo's readings give it back, from one end to the other. */
export function picture(s: Scan): number[] {
  checkScan(s);
  const row = ROW.map(([a, b, tissue]) => [a, b, brightness(s, tissue)] as const);
  const sum = (part: (a: number, b: number) => number) => row.reduce((all, [a, b, v]) => all + v * part(a, b), 0);
  const readings = [sum((a, b) => b - a) / SPAN_MM];
  for (let n = 1; n <= (SAMPLES - 1) / 2; n += 1) {
    const k = (2 * Math.PI * n) / SPAN_MM;
    readings.push((2 * sum((a, b) => Math.sin(k * b) - Math.sin(k * a))) / (k * SPAN_MM));
  }
  return Array.from({ length: PLACES }, (_, i) => {
    const x = 2 * Math.PI * (i / (PLACES - 1) - 0.5);
    return readings.reduce((all, c, n) => all + c * Math.cos(n * x), 0);
  });
}

/** The page's numbers for one scan. */
export function figures(s: Scan): MriFigures {
  checkScan(s);
  const width = widthHz(s);
  const faded = Math.exp((-2 * s.tau_ms) / T2_MS[s.tissue]);
  return {
    echo_ms: 2 * s.tau_ms,
    echo: turnedBack(s) * faded,
    alone: Math.abs(sinc((width * 2 * s.tau_ms) / 1000)) * faded,
    fanned_ms: width > 0 ? 1000 / width : null,
    white: brightness(s, "white"),
    grey: brightness(s, "grey"),
    fluid: brightness(s, "fluid"),
  };
}
