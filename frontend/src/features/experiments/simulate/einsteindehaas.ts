/**
 * The magnet that turns, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/einstein_de_haas.py` — the kick one reversal of the magnetism gives a hanging
 * iron rod, its damped swing in closed form, the reversals in time, where the swing settles, and the page's figures —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader reverses the magnet by hand and moves the sliders while the rod swings. A change to the model is
 * made in Python first.
 */

export const CHARGE_C = 1.602176634e-19;
export const ELECTRON_KG = 9.1093837139e-31;
export const SPIN_G = 2.00231930436092;
export type Bearer = "orbit" | "iron" | "spin";
export const G_OF: Record<Bearer, number> = { orbit: 1, iron: 1.919, spin: SPIN_G };
export const DENSITY_KG_M3 = 7874;

export const DIAMETERS_MM: readonly [number, number] = [1, 10];
export const MAGNETS_KA_M: readonly [number, number] = [100, 1717];
export const EXTRAS_PCT: readonly [number, number] = [0, 60];
export const SWINGS_S: readonly [number, number] = [0.02, 8];
export const FADES_S: readonly [number, number] = [0.5, 40];
export const SCALES_M: readonly [number, number] = [0.3, 20];
export const BEATS: readonly [number, number] = [0.5, 1.5];
export const MOST_S = 120;

/** The engine's `Rod`. */
export interface Rod {
  diameter_mm: number;
  magnet_ka_m: number;
  bearer: Bearer;
  extra_pct: number;
  swing_s: number;
  fade_s: number;
  scale_m: number;
  beat: number;
}

/** The second apparatus of 1915. */
export const BERLIN: Rod = {
  diameter_mm: 1.7,
  magnet_ka_m: 1300,
  bearer: "iron",
  extra_pct: 23.5,
  swing_s: 1 / 49.6,
  fade_s: 1.2835,
  scale_m: 1.45,
  beat: 1,
};

/** The engine's `Swing`: the rod now, seen from above against the clock. */
export interface Swing {
  angle: number;
  rate: number;
  up: boolean;
  count: number;
  t: number;
  wait_s: number;
}

/** The engine's `RodFigures`. */
export interface RodFigures {
  kick_rad_s: number;
  turn_s: number;
  once_m: number;
  settled_m: number;
  orbit_m: number;
  spin_share: number;
}

/** The engine's `Swing()`: at rest, the north pole up, never reversed. */
export const REST: Swing = { angle: 0, rate: 0, up: true, count: 0, t: 0, wait_s: 0 };

function within(value: number, [low, high]: readonly [number, number], words: string): void {
  if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(words);
}

/** The engine's `Rod.__post_init__`: throws where Python raises. */
function checkRod(rod: Rod): void {
  if (!(rod.bearer in G_OF)) throw new Error("the magnetism is carried by orbits, by spin, or as in iron");
  within(rod.diameter_mm, DIAMETERS_MM, "the rod is 1 to 10 mm thick");
  within(rod.magnet_ka_m, MAGNETS_KA_M, "the rod is magnetised to 100 to 1717 kA/m");
  within(rod.extra_pct, EXTRAS_PCT, "mirror and holder add 0 to 60 % of the rod's inertia");
  within(rod.swing_s, SWINGS_S, "a swing takes 0.02 to 8 s");
  within(rod.fade_s, FADES_S, "a swing fades in 0.5 to 40 s");
  within(rod.scale_m, SCALES_M, "the scale stands 0.3 to 20 m away");
  within(rod.beat, BEATS, "the reversals come at 0.5 to 1.5 times the swing's beat");
}

const omega = (rod: Rod) => (2 * Math.PI) / rod.swing_s;

const ratioKgC = (rod: Rod) => (2 * ELECTRON_KG) / (CHARGE_C * G_OF[rod.bearer]);

/** `ω = 4·λ·M/(ρ·R²·(1 + x))`: the speed one reversal gives the rod. */
function kickRadS(rod: Rod): number {
  const radius = rod.diameter_mm / 2000;
  const inertia = DENSITY_KG_M3 * radius ** 2 * (1 + rod.extra_pct / 100);
  return (4 * ratioKgC(rod) * rod.magnet_ka_m * 1000) / inertia;
}

function spinShare(rod: Rod): number {
  const g = G_OF[rod.bearer];
  return ((g - 1) * SPIN_G) / ((SPIN_G - 1) * g);
}

/** The free damped swing `seconds` later: its angle and its speed. */
function after(rod: Rod, angle: number, rate: number, seconds: number): [number, number] {
  const [fade, w] = [1 / rod.fade_s, omega(rod)];
  const [c, s] = [Math.cos(w * seconds), Math.sin(w * seconds) / w];
  const left = Math.exp(-fade * seconds);
  const own = w * w + fade * fade;
  return [left * (angle * (c + fade * s) + rate * s), left * (rate * (c - fade * s) - own * angle * s)];
}

/** The magnetism turned round at once: from up to down the rod is kicked clockwise, seen from above. */
export function reverse(rod: Rod, now: Swing): Swing {
  const kick = kickRadS(rod);
  return { ...now, rate: now.rate + (now.up ? -kick : kick), up: !now.up, count: now.count + 1 };
}

/** The rod `seconds` later; `inTime`: its magnetism reversed whenever `wait_s` has run out. */
export function advance(rod: Rod, start: Swing, seconds: number, inTime: boolean): Swing {
  if (!(Number.isFinite(seconds) && 0 <= seconds && seconds <= MOST_S)) {
    throw new Error(`the rod is followed for naught to ${MOST_S} s at once`);
  }
  let now = start;
  let left = seconds;
  while (inTime && now.wait_s <= left) {
    const [angle, rate] = after(rod, now.angle, now.rate, now.wait_s);
    left -= now.wait_s;
    now = reverse(rod, { ...now, angle, rate, t: now.t + now.wait_s });
    now = { ...now, wait_s: rod.swing_s / (2 * rod.beat) };
  }
  const [angle, rate] = after(rod, now.angle, now.rate, left);
  return { ...now, angle, rate, t: now.t + left, wait_s: inTime ? now.wait_s - left : 0 };
}

/** The largest angle, whichever side, from a state over the next `seconds`: at an end or at the first turn. */
function furthest(rod: Rod, angle: number, rate: number, seconds: number): number {
  const [fade, w] = [1 / rod.fade_s, omega(rod)];
  const at = Math.atan2(rate * w, (w * w + fade * fade) * angle + fade * rate);
  // Python's `%`: never below naught.
  const turn = (((at % Math.PI) + Math.PI) % Math.PI) / w;
  const end = Math.abs(after(rod, angle, rate, seconds)[0]);
  return Math.max(Math.abs(angle), end, Math.abs(after(rod, angle, rate, Math.min(turn, seconds))[0]));
}

/** How far to either side the rod swings from here if its magnetism is left alone. */
export const reachRad = (rod: Rod, now: Swing): number => furthest(rod, now.angle, now.rate, rod.swing_s / 2);

const onceRad = (rod: Rod) => furthest(rod, 0, kickRadS(rod), rod.swing_s);

/** How far the rod swings once reversing in the page's beat has gone on for long. */
export function settledRad(rod: Rod): number {
  const h = rod.swing_s / (2 * rod.beat);
  const [aa, ra] = after(rod, 1, 0, h);
  const [ar, rr] = after(rod, 0, 1, h);
  const share = kickRadS(rod) / ((1 + aa) * (1 + rr) - ar * ra);
  return furthest(rod, -ar * share, (1 + aa) * share, h);
}

/** The page's numbers for `rod`. */
export function figures(rod: Rod): RodFigures {
  checkRod(rod);
  const kick = kickRadS(rod);
  return {
    kick_rad_s: kick,
    turn_s: (2 * Math.PI) / kick,
    once_m: 2 * onceRad(rod) * rod.scale_m,
    settled_m: 4 * settledRad(rod) * rod.scale_m,
    orbit_m: 4 * settledRad({ ...rod, bearer: "orbit" }) * rod.scale_m,
    spin_share: spinShare(rod),
  };
}
