/**
 * Why ice is slippery, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/ice_friction.py` — the friction of
 * the loose top layer and of the groove, what ice holds and what melts it, a ball's best temperature, and how far a push carries — held to
 * it by `simulate.test.ts`.
 *
 * Why here: the drawing and the charts follow the sliders at once, and the push runs frame by frame. Closed forms but for the best
 * temperature, which is searched by halving. Not ported: the page's start, which comes with the defaults. A change to the model is made in
 * Python first.
 */

const FACTOR = 1.5e-4;
const ACTIVATION_J_MOL = 11_500;
const GAS_J_MOL_K = 8.314462618;
const KELVIN = 273.15;
const HARDNESS_MPA = 19.2;
const HARDNESS_PER_C = 1.01;
const MELTING_PER_C = 13.5;
export const GLASS_FRICTION = 0.5;
const PUSH_M_S = 0.1;
const G_M_S2 = 9.80665;
export const TEMPERATURE_C: readonly [number, number] = [-100, -0.3];
export const RADIUS_MM: readonly [number, number] = [0.75, 6];
export const LOAD_N: readonly [number, number] = [1, 2.5];
const HALVINGS = 60;

/** The engine's `Setup`: the ice, °C; the ball's radius, mm; the load on it, N. */
export interface Setup {
  temperature_c: number;
  radius_mm: number;
  load_n: number;
}

/** The engine's `IceFigures`. */
export interface IceFigures {
  surface: number;
  groove: number;
  friction: number;
  ice_mm: number;
  ice_s: number;
  glass_mm: number;
  glass_s: number;
  hardness_mpa: number;
  melting_mpa: number;
  width_mm: number;
  depth_mm: number;
  best_c: number;
  best_friction: number;
  mobility: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the ice, °C,", s.temperature_c, TEMPERATURE_C],
    ["the radius, mm,", s.radius_mm, RADIUS_MM],
    ["the load, N,", s.load_n, LOAD_N],
  ];
  for (const [name, value, [lowest, highest]] of bounds) {
    if (!(Number.isFinite(value) && lowest <= value && value <= highest)) {
      throw new Error(`${name} must be ${lowest} to ${highest}`);
    }
  }
}

/** `μ_s = c·e^(ΔE/RT)`: the friction of the loose top layer. */
export function surfaceFriction(temperatureC: number): number {
  return FACTOR * Math.exp(ACTIVATION_J_MOL / (GAS_J_MOL_K * (temperatureC + KELVIN)));
}

/** The pressure under which ice of this temperature melts, MPa. */
export function meltingMpa(temperatureC: number): number {
  return -MELTING_PER_C * temperatureC;
}

/** `P_h`: the pressure under which the ice gives way, MPa. */
export function hardnessMpa(temperatureC: number): number {
  return Math.min(HARDNESS_MPA - HARDNESS_PER_C * temperatureC, meltingMpa(temperatureC));
}

/** `r = √(2N/(π·P_h))`: half the groove's width, mm. */
function grooveRadiusMm(s: Setup): number {
  return Math.sqrt((2 * s.load_n) / (Math.PI * hardnessMpa(s.temperature_c)));
}

/** `μ_g = (4√2/(3π^(3/2)))·√(N/P_h)/R`: the friction of ploughing a groove. */
export function grooveFriction(s: Setup): number {
  const shape = (4 * Math.sqrt(2)) / (3 * Math.PI ** 1.5);
  return (shape * Math.sqrt(s.load_n / hardnessMpa(s.temperature_c))) / s.radius_mm;
}

/** The temperature at which this ball slides best, °C. */
function bestC(s: Setup): number {
  let [cold, warm] = TEMPERATURE_C;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (cold + warm) / 2;
    if (surfaceFriction(middle) > grooveFriction({ ...s, temperature_c: middle })) cold = middle;
    else warm = middle;
  }
  return (cold + warm) / 2;
}

/** `v/(μ·g)`: how long the push lasts, s. */
function stopS(friction: number): number {
  return PUSH_M_S / (friction * G_M_S2);
}

/** `v·t − μ·g·t²/2` until it stands: how far the ball has slid, mm. */
export function wayMm(friction: number, seconds: number): number {
  const t = Math.min(seconds, stopS(friction));
  return 1000 * (PUSH_M_S * t - (friction * G_M_S2 * t * t) / 2);
}

/** The page's numbers for `s`. */
export function figures(s: Setup): IceFigures {
  checkSetup(s);
  const surface = surfaceFriction(s.temperature_c);
  const groove = grooveFriction(s);
  const friction = Math.max(surface, groove);
  const radius = grooveRadiusMm(s);
  const best = bestC(s);
  const iceS = stopS(friction);
  const glassS = stopS(GLASS_FRICTION);
  return {
    surface,
    groove,
    friction,
    ice_mm: wayMm(friction, iceS),
    ice_s: iceS,
    glass_mm: wayMm(GLASS_FRICTION, glassS),
    glass_s: glassS,
    hardness_mpa: hardnessMpa(s.temperature_c),
    melting_mpa: meltingMpa(s.temperature_c),
    width_mm: 2 * radius,
    depth_mm: (radius * radius) / (2 * s.radius_mm),
    best_c: best,
    best_friction: surfaceFriction(best),
    mobility: surfaceFriction(TEMPERATURE_C[1]) / surface,
  };
}
