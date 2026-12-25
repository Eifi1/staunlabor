/**
 * How a smoke alarm notices smoke, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/smoke_detector.py` — what smoke of one size leaves of an ion chamber's current,
 * what it scatters into an eye beside a beam, and how much of it sounds which alarm — held to it by `simulate.test.ts`.
 *
 * Why here: the smoke thickens as one watches. No time loop: how fast it does is the page's. A change to the model is
 * made in Python first.
 */

export const DENSITY = 990.0;
export const INDEX = 1.487;
export const BEAM_UM = 0.94;
export const EYE_DEG = 21.0;
export const SIGHT_UM = 0.55;
export const CHAMBER_CM2 = 50.0;
export const ALARM_UM = 0.3;
export const ALARM_OD_M = 0.029;
export const SIZE_UM = [0.05, 1.3] as const;
export const MASS_MG_M3 = [0.1, 1000.0] as const;
export const DROP_PCT = [5.0, 50.0] as const;
export const HALVINGS = 50;

/** The engine's `Smoke`: the droplets' size, µm, their mass in the air, mg/m³, and the drop of the current that sounds. */
export interface Smoke {
  size_um: number;
  mass_mg_m3: number;
  drop_pct: number;
}

/** The engine's `SmokeFigures`. */
export interface SmokeFigures {
  per_cm3: number;
  current_left: number;
  light_share: number;
  ion_sounds: boolean;
  light_sounds: boolean;
  ion_alarm_mg: number;
  light_alarm_mg: number;
  even_um: number;
  lost_1m: number;
}

const within = (v: number, [low, high]: readonly [number, number]) => v >= low && v <= high;

/** The engine's `Smoke.__post_init__`: the same bounds, the same refusals. */
function checkSmoke(smoke: Smoke): void {
  if (!within(smoke.size_um, SIZE_UM)) throw new Error("the droplets are 0.05 to 1.3 µm across");
  if (!within(smoke.mass_mg_m3, MASS_MG_M3)) throw new Error("the smoke is 0.1 to 1000 mg/m³");
  if (!within(smoke.drop_pct, DROP_PCT)) throw new Error("the current falls by 5 to 50 %");
}

/** A ball of `x = πD/λ`: `(|S₁|² + |S₂|²)/2` at the angle whose cosine is `mu`, and `Q_ext`. */
function mie(x: number, index: number, mu: number): [number, number] {
  const terms = Math.trunc(x + 4 * x ** (1 / 3) + 2) + 1;
  const inside = index * x;
  const slopes = new Array<number>(terms + 17).fill(0);
  for (let n = terms + 16; n > 0; n--) slopes[n - 1] = n / inside - 1 / (slopes[n] + n / inside);
  let [psiWas, psi] = [Math.cos(x), Math.sin(x)];
  let [chiWas, chi] = [-Math.sin(x), Math.cos(x)];
  let [piWas, piN] = [0, 1];
  const s1 = [0, 0];
  const s2 = [0, 0];
  let taken = 0;
  for (let n = 1; n <= terms; n++) {
    [psiWas, psi] = [psi, ((2 * n - 1) / x) * psi - psiWas];
    [chiWas, chi] = [chi, ((2 * n - 1) / x) * chi - chiWas];
    const tau = n * mu * piN - (n + 1) * piWas;
    const weight = (2 * n + 1) / (n * (n + 1));
    const waves = [
      [slopes[n] / index, piN, tau],
      [slopes[n] * index, tau, piN],
    ];
    for (const [slope, for1, for2] of waves) {
      const near = (slope + n / x) * psi - psiWas;
      const far = (slope + n / x) * chi - chiWas;
      const size = near * near + far * far;
      const [real, imaginary] = [(near * near) / size, (near * far) / size];
      s1[0] += weight * real * for1;
      s1[1] += weight * imaginary * for1;
      s2[0] += weight * real * for2;
      s2[1] += weight * imaginary * for2;
      taken += (2 * n + 1) * real;
    }
    [piWas, piN] = [piN, ((2 * n + 1) * mu * piN - (n + 1) * piWas) / n];
  }
  return [(s1[0] ** 2 + s1[1] ** 2 + s2[0] ** 2 + s2[1] ** 2) / 2, (2 / x ** 2) * taken];
}

const scattered = (sizeUm: number) => mie((Math.PI * sizeUm) / BEAM_UM, INDEX, Math.cos((EYE_DEG * Math.PI) / 180))[0];

const shadowCm2 = (sizeUm: number) =>
  (mie((Math.PI * sizeUm) / SIGHT_UM, INDEX, 1)[1] * Math.PI * (sizeUm * 1e-4) ** 2) / 4;

const dropletMg = (sizeUm: number) => ((DENSITY * 1e6 * Math.PI) / 6) * (sizeUm * 1e-6) ** 3;

function currentLeft(perCm3: number, sizeUm: number): number {
  const half = (perCm3 * sizeUm * 1e-4) / CHAMBER_CM2 / 2;
  return 1 / (Math.sqrt(half * half + 1) + half);
}

/** The mass of smoke, mg/m³, at which the current has fallen by `dropPct`. */
export function ionAlarmMg(sizeUm: number, dropPct: number): number {
  const left = 1 - dropPct / 100;
  const perCm3 = (CHAMBER_CM2 * (1 / left - left)) / (sizeUm * 1e-4);
  return perCm3 * 1e6 * dropletMg(sizeUm);
}

/** The mass of smoke, mg/m³, that sends the eye as much light as the reference smoke does. */
export function lightAlarmMg(sizeUm: number): number {
  const referenceCm3 = (ALARM_OD_M * Math.log(10)) / 100 / shadowCm2(ALARM_UM);
  return ((referenceCm3 * scattered(ALARM_UM)) / scattered(sizeUm)) * 1e6 * dropletMg(sizeUm);
}

function evenUm(dropPct: number): number {
  let [low, high]: [number, number] = [SIZE_UM[0], SIZE_UM[1]];
  for (let i = 0; i < HALVINGS; i++) {
    const middle = Math.sqrt(low * high);
    if (ionAlarmMg(middle, dropPct) < lightAlarmMg(middle)) low = middle;
    else high = middle;
  }
  return low;
}

export function figures(smoke: Smoke): SmokeFigures {
  checkSmoke(smoke);
  const { size_um: size, mass_mg_m3: mass } = smoke;
  const perCm3 = mass / dropletMg(size) / 1e6;
  const [ion, light] = [ionAlarmMg(size, smoke.drop_pct), lightAlarmMg(size)];
  return {
    per_cm3: perCm3,
    current_left: currentLeft(perCm3, size),
    light_share: mass / light,
    ion_sounds: mass >= ion,
    light_sounds: mass >= light,
    ion_alarm_mg: ion,
    light_alarm_mg: light,
    even_um: evenUm(smoke.drop_pct),
    lost_1m: 1 - Math.exp(-perCm3 * shadowCm2(size) * 100),
  };
}
