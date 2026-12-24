/**
 * Cooling with light, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/laser_cooling.py`: one beam's photons, the push of a pair of beams, where the
 * cloud settles, how fast the light brakes, the photons to a standstill, and the cloud of sixty atoms stepped by a
 * microsecond with its random kicks (Mulberry32 from a seed). Held to it by `simulate.test.ts`.
 *
 * Why here: the reader tunes the laser and the atoms answer at once, 60 pictures a second. A change to the model is
 * made in Python first.
 */

export const HBAR = 6.62607015e-34 / (2 * Math.PI);
export const BOLTZMANN = 1.380649e-23;

export type AtomName = "rubidium" | "sodium";

/** The mass, kg, the line's wavelength, m, and its natural width, 1/s. */
export const ATOMS: Record<AtomName, [number, number, number]> = {
  rubidium: [1.443160895e-25, 780.241209686e-9, 38.117e6],
  sodium: [0.38175410023e-25, 589.1583264e-9, 61.542e6],
};

export const DETUNING: [number, number] = [-2, 2];
export const POWER: [number, number] = [0.02, 1];
export const COUNT = 60;
export const START_K = 0.01;
export const BOX_M = 0.01;
export const STEP_S = 1e-6;
export const MOST_STEPS = 1_000_000;
export const FAST_M_S = 250;

/** The engine's `Setup`: the atom, the tuning in line widths beside the line, one beam's strength. */
export interface Setup {
  atom: AtomName;
  detuning: number;
  power: number;
}

type Three = [number, number, number];

/** The engine's `Cloud`: places, m, and velocities, m/s, the steps gone and the generator's state. */
export interface Cloud {
  places: Three[];
  speeds: Three[];
  steps: number;
  state: number;
}

/** The engine's `CoolingFigures`. */
interface CoolingFigures {
  width_mhz: number;
  detuning_mhz: number;
  recoil_m_s: number;
  photons_ms: number;
  limit_k: number;
  settled_k: number | null;
  settled_m_s: number | null;
  brake_ms: number | null;
  best_detuning: number;
  best_k: number;
  stop_photons: number;
  stop_ms: number;
  stop_m: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!Object.hasOwn(ATOMS, s.atom)) throw new Error("the atom is rubidium or sodium");
  if (!(s.detuning >= DETUNING[0] && s.detuning <= DETUNING[1])) {
    throw new Error("the laser is tuned at most two line widths beside the line");
  }
  if (!(s.power >= POWER[0] && s.power <= POWER[1])) {
    throw new Error("a beam has 0.02 to 1 times the saturation intensity");
  }
}

const wave = (s: Setup) => (2 * Math.PI) / ATOMS[s.atom][1];

function recoilMS(s: Setup): number {
  return (HBAR * wave(s)) / ATOMS[s.atom][0];
}

/** The photons a second from one beam the atom runs against at `againstMS`. */
export function rateS(s: Setup, againstMS: number): number {
  const gamma = ATOMS[s.atom][2];
  const x = 2 * (s.detuning + (wave(s) * againstMS) / gamma);
  return ((gamma / 2) * s.power) / (1 + 6 * s.power + x * x);
}

/** What a pair of beams does to an atom of `speedMS` along them, m/s². */
export function pushMS2(s: Setup, speedMS: number): number {
  return recoilMS(s) * (rateS(s, -speedMS) - rateS(s, speedMS));
}

/** Where the cloud settles, K; null where the light does not brake or the formula does not hold. */
export function settledK(s: Setup): number | null {
  if (s.detuning >= 0) return null;
  const [mass, , gamma] = ATOMS[s.atom];
  const x = -2 * s.detuning;
  const kelvin = (((HBAR * gamma) / (2 * BOLTZMANN)) * (1 + 6 * s.power + x * x)) / (2 * x);
  const shift = (wave(s) * Math.sqrt((BOLTZMANN * kelvin) / mass)) / gamma;
  return shift <= -s.detuning / 2 ? kelvin : null;
}

function brakeMs(s: Setup): number | null {
  if (s.detuning >= 0) return null;
  const x = -2 * s.detuning;
  const perS = (4 * recoilMS(s) * wave(s) * s.power * x) / (1 + 6 * s.power + x * x) ** 2;
  return 1000 / perS;
}

/** The page's numbers for one tuning. */
export function figures(s: Setup): CoolingFigures {
  checkSetup(s);
  const [mass, , gamma] = ATOMS[s.atom];
  const limit = (HBAR * gamma) / (2 * BOLTZMANN);
  const settled = settledK(s);
  const root = Math.sqrt(1 + 6 * s.power);
  const photons = FAST_M_S / recoilMS(s);
  const seconds = photons / (gamma / 2);
  return {
    width_mhz: gamma / (2 * Math.PI) / 1e6,
    detuning_mhz: (s.detuning * gamma) / (2 * Math.PI) / 1e6,
    recoil_m_s: recoilMS(s),
    photons_ms: (6 * rateS(s, 0)) / 1000,
    limit_k: limit,
    settled_k: settled,
    settled_m_s: settled === null ? null : Math.sqrt((3 * BOLTZMANN * settled) / mass),
    brake_ms: brakeMs(s),
    best_detuning: -root / 2,
    best_k: limit * root,
    stop_photons: photons,
    stop_ms: seconds * 1000,
    stop_m: (FAST_M_S * seconds) / 2,
  };
}

/** Mulberry32 from `state`: the next draw in [0, 1), and the state it has come to. */
function draws(state: number): { draw: () => number; state: () => number } {
  let now = state >>> 0;
  const draw = () => {
    now = (now + 0x6d2b79f5) >>> 0;
    let t = Math.imul(now ^ (now >>> 15), now | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { draw, state: () => now };
}

/** The cloud's temperature, K: the mean of `m·v²` over `3k_B`. */
export function kelvinOf(s: Setup, cloud: Cloud): number {
  let total = 0;
  for (const [x, y, z] of cloud.speeds) total += x * x + y * y + z * z;
  return (ATOMS[s.atom][0] * total) / (3 * BOLTZMANN * cloud.speeds.length);
}

/** The engine's `cloud`: the warm cloud, places anywhere in the box, brought to exactly `START_K`. */
export function warmCloud(s: Setup, seed: number): Cloud {
  checkSetup(s);
  const { draw, state } = draws(seed);
  const places: Three[] = [];
  const speeds: Three[] = [];
  const at = () => (draw() - 0.5) * BOX_M;
  const bell = () => Math.sqrt(-2 * Math.log(1 - draw())) * Math.cos(2 * Math.PI * draw());
  for (let k = 0; k < COUNT; k++) {
    places.push([at(), at(), at()]);
    speeds.push([bell(), bell(), bell()]);
  }
  const raw = { places, speeds, steps: 0, state: state() };
  const scale = Math.sqrt(START_K / kelvinOf(s, raw));
  return { ...raw, speeds: speeds.map(([x, y, z]): Three => [x * scale, y * scale, z * scale]) };
}

/** The cloud `steps` steps on: each atom's push at its speed, and a kick of either sign along each axis. */
export function later(s: Setup, before: Cloud, steps: number): Cloud {
  checkSetup(s);
  if (!Number.isInteger(steps) || steps < 0 || steps > MOST_STEPS) {
    throw new Error(`the cloud goes on by naught to ${MOST_STEPS} steps`);
  }
  const { draw, state } = draws(before.state);
  const recoil = recoilMS(s);
  const places = before.places.map((p): Three => [...p]);
  const speeds = before.speeds.map((v): Three => [...v]);
  for (let n = 0; n < steps; n++) {
    for (let k = 0; k < places.length; k++) {
      const place = places[k];
      const speed = speeds[k];
      const met = speed.map((v) => rateS(s, v));
      const followed = speed.map((v) => rateS(s, -v));
      const sent = (met[0] + met[1] + met[2] + (followed[0] + followed[1] + followed[2])) / 3;
      for (let i = 0; i < 3; i++) {
        const kick = recoil * Math.sqrt((met[i] + followed[i] + sent) * STEP_S);
        const sign = draw() < 0.5 ? 1 : -1;
        speed[i] += recoil * (followed[i] - met[i]) * STEP_S + sign * kick;
        place[i] += speed[i] * STEP_S;
      }
    }
  }
  return { places, speeds, steps: before.steps + steps, state: state() };
}
