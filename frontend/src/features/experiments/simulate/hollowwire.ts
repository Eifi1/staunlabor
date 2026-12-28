/**
 * Current runs on the outside, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/skin_effect.py`: how an alternating
 * current spreads over a thick bar, solid or drilled out, and what the hole does to its resistance; held to it by `simulate.test.ts`.
 *
 * Why here: the bars and the chart follow the sliders at once. A change to the model is made in Python first. The engine's complex numbers are two
 * reals each here.
 */

const MU_0 = 4e-7 * Math.PI;
export const METAL_NAMES = ["copper", "aluminium"] as const;
const RESISTIVITY: Record<string, number> = { copper: 1.68e-8, aluminium: 2.82e-8 };

const STEP = 0.025;
const LEAST_STEPS = 200;
const DEEPEST = 30;
const SHOWN = 8;
const LAYERS = 40;

type Ends = readonly [number, number];
export const DIAMETER_MM: Ends = [1, 60];
export const FREQUENCY_HZ: Ends = [1, 1e6];
export const HOLE_PCT: Ends = [0, 95];

/** The engine's `Setup`. */
export interface Setup {
  diameter_mm: number;
  frequency_hz: number;
  hole_pct: number;
  metal: string;
}

/** The engine's `HollowwireFigures`. */
export interface HollowwireFigures {
  skin_mm: number;
  wall_mm: number;
  saved: number;
  middle: number;
  solid_times: number;
  hollow_share: number;
}

/** A layer of the drawing: its radius as a share of the bar's; the density in step with the current and a quarter of a cycle off it. */
export type Layer = readonly [number, number, number];

/** A place on the way out: the radius in skin depths, `J` and `Q`, real and imaginary parts. */
type Place = readonly [x: number, jr: number, ji: number, qr: number, qi: number];

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!(s.diameter_mm >= DIAMETER_MM[0] && s.diameter_mm <= DIAMETER_MM[1])) {
    throw new Error(`the diameter, mm, must be ${DIAMETER_MM[0]} to ${DIAMETER_MM[1]}`);
  }
  if (!(s.frequency_hz >= FREQUENCY_HZ[0] && s.frequency_hz <= FREQUENCY_HZ[1])) {
    throw new Error("the frequency, Hz, must be 1 to a million");
  }
  if (!Number.isInteger(s.hole_pct) || s.hole_pct < HOLE_PCT[0] || s.hole_pct > HOLE_PCT[1]) {
    throw new Error(`the hole, %, must be a whole number from ${HOLE_PCT[0]} to ${HOLE_PCT[1]}`);
  }
  if (!METAL_NAMES.some((metal) => metal === s.metal)) throw new Error("the metal is copper or aluminium");
}

const skinM = (s: Setup) => Math.sqrt(RESISTIVITY[s.metal] / (Math.PI * s.frequency_hz * MU_0));

/** The four slopes at `x`: `J′ = Q/x`, `Q′ = 2i·x·J`. */
function slopes(x: number, jr: number, ji: number, qr: number, qi: number): [number, number, number, number] {
  return [x > 0 ? qr / x : 0, x > 0 ? qi / x : 0, -2 * x * ji, 2 * x * jr];
}

/** Every step from the hole's edge (or the axis, or 30 skin depths down) to the surface, by Runge and Kutta's method. */
function march(radius: number, hole: number): Place[] {
  const start = Math.max(hole, radius - DEEPEST);
  const steps = Math.max(LEAST_STEPS, Math.ceil((radius - start) / STEP));
  const h = (radius - start) / steps;
  let [jr, ji, qr, qi] = [1, 0, 0, 0];
  const path: Place[] = [[start, jr, ji, qr, qi]];
  for (let k = 0; k < steps; k++) {
    const x = start + k * h;
    const half = h / 2;
    const a = slopes(x, jr, ji, qr, qi);
    const b = slopes(x + half, jr + half * a[0], ji + half * a[1], qr + half * a[2], qi + half * a[3]);
    const c = slopes(x + half, jr + half * b[0], ji + half * b[1], qr + half * b[2], qi + half * b[3]);
    const d = slopes(x + h, jr + h * c[0], ji + h * c[1], qr + h * c[2], qi + h * c[3]);
    jr += (h / 6) * (a[0] + 2 * b[0] + 2 * c[0] + d[0]);
    ji += (h / 6) * (a[1] + 2 * b[1] + 2 * c[1] + d[1]);
    qr += (h / 6) * (a[2] + 2 * b[2] + 2 * c[2] + d[2]);
    qi += (h / 6) * (a[3] + 2 * b[3] + 2 * c[3] + d[3]);
    path.push([x + h, jr, ji, qr, qi]);
  }
  return path;
}

/** `Re(i·X²·J/Q)` at the surface: the resistance over that of the solid bar with direct current. */
function timesDirect(radius: number, [, jr, ji, qr, qi]: Place): number {
  return (radius * radius * (jr * qi - ji * qr)) / (qr * qr + qi * qi);
}

const surfaceOf = (path: readonly Place[]) => path[path.length - 1];

/** With direct current: the drilled bar's resistance over the solid one's. */
export function steadyShare(holePct: number): number {
  return 1 / (1 - (holePct / 100) ** 2);
}

/** The drilled bar's resistance over the solid one's, for a hole of 0, 1, 2 … 95 % of the bar. */
export function curve(s: Setup): number[] {
  checkSetup(s);
  const radius = s.diameter_mm / 2000 / skinM(s);
  const solid = timesDirect(radius, surfaceOf(march(radius, 0)));
  return Array.from(
    { length: HOLE_PCT[1] - HOLE_PCT[0] + 1 },
    (_, pct) => timesDirect(radius, surfaceOf(march(radius, (pct / 100) * radius))) / solid,
  );
}

/** The current density from inside to the surface, as shares of the surface's amplitude, the whole current's phase being naught. */
export function layers(s: Setup, holePct: number): Layer[] {
  checkSetup(s);
  const radius = s.diameter_mm / 2000 / skinM(s);
  const path = march(radius, (holePct / 100) * radius);
  const last = path.length - 1;
  const deep = Math.min(last, Math.ceil((SHOWN * last) / (radius - path[0][0])));
  const [, sr, si, qr, qi] = path[last];
  // The current is Q/2i = (qi − i·qr)/2; the turn is its conjugate over both sizes.
  const size = Math.hypot(qr, qi) * Math.hypot(sr, si);
  const [tr, ti] = [qi / size, qr / size];
  return Array.from({ length: LAYERS + 1 }, (_, k) => {
    const [x, jr, ji] = path[last - deep + Math.floor((k * deep) / LAYERS)];
    return [x / radius, jr * tr - ji * ti, jr * ti + ji * tr] as const;
  });
}

export function figures(s: Setup): HollowwireFigures {
  checkSetup(s);
  const skin = skinM(s);
  const radius = s.diameter_mm / 2000 / skin;
  const share = s.hole_pct / 100;
  const surface = surfaceOf(march(radius, 0));
  const solid = timesDirect(radius, surface);
  return {
    skin_mm: 1000 * skin,
    wall_mm: (s.diameter_mm / 2) * (1 - share),
    saved: share * share,
    // Beyond 30 skin depths the model leaves the middle empty.
    middle: radius <= DEEPEST ? 1 / Math.hypot(surface[1], surface[2]) : 0,
    solid_times: solid,
    hollow_share: timesDirect(radius, surfaceOf(march(radius, share * radius))) / solid,
  };
}
