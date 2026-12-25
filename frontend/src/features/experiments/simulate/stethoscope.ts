/**
 * The browser's port of the engine's stethoscope (`backend/staunlabor/domain/experiments/stethoscope.py`): what reaches an ear
 * from a patch of skin moved by body sound, through a tube the ear closes and through open air. Held to the engine by
 * `simulate/cases/stethoscope.json` (`simulate.test.ts`). The model, its sources and what it leaves out stand in the engine.
 */

export const AIR_KG_M3 = 1.2;
export const SOUND_M_S = 343.2;
export const VISCOSITY_M2_S = 1.5e-5;
export const GAMMA = 1.4;
export const PRANDTL = 0.72;
export const BORE_M = 0.005;
export const CUP_M = 0.006;
export const SKIN_KG_M2 = 2;
export const DAMPING = 0.5;
export const ROOT = 2.404826;
export const LOOSE_N_M = 10;
export const PRESSED_N_M = 200;
export const HZ: [number, number] = [20, 1000];
export const TENSION_N_M: [number, number] = [5, 500];
export const LENGTH_CM: [number, number] = [10, 120];
export const BELL_MM: [number, number] = [20, 50];
export const LOWS_HZ: [number, number] = [20, 100];
export const HIGHS_HZ: [number, number] = [500, 1000];
export const SAMPLES = 41;

/** A pitch, how tightly the skin is pulled, how far the ear is (the tube's length) and how wide the bell. */
export interface Listening {
  hz: number;
  tension_n_m: number;
  length_cm: number;
  bell_mm: number;
}

/** Levels in dB against the pressure under the skin; what each means stands at the engine's `StethoscopeFigures`. */
export interface StethoscopeFigures {
  ear_db: number;
  open_db: number;
  lead_db: number;
  along_db: number;
  wave_m: number;
  skin_hz: number;
  air_ml: number;
  wall_db: number;
  lows_db: number;
  highs_db: number;
}

/** A complex number, real and imaginary part. */
type Complex = readonly [number, number];

const times = ([a, b]: Complex, [c, d]: Complex): Complex => [a * c - b * d, a * d + b * c];
const plus = ([a, b]: Complex, [c, d]: Complex): Complex => [a + c, b + d];
const size = ([a, b]: Complex) => Math.hypot(a, b);
const dB = (ratio: number) => 20 * Math.log10(ratio);

function checked(s: Listening): void {
  const within = (value: number, [low, high]: [number, number]) => value >= low && value <= high;
  if (!within(s.hz, HZ)) throw new Error("the pitch is 20 to 1000 Hz");
  if (!within(s.tension_n_m, TENSION_N_M)) throw new Error("the skin is pulled with 5 to 500 N/m");
  if (!within(s.length_cm, LENGTH_CM)) throw new Error("the ear is 10 to 120 cm away");
  if (!within(s.bell_mm, BELL_MM)) throw new Error("the bell is 20 to 50 mm wide");
}

const skinHz = (s: Listening) => (ROOT / ((Math.PI * s.bell_mm) / 1000)) * Math.sqrt(s.tension_n_m / SKIN_KG_M2);

/** The skin's pressure over its flow, Pa·s/m³. */
function skin(s: Listening): Complex {
  const gives = (Math.PI * (s.bell_mm / 2000) ** 4) / (8 * s.tension_n_m);
  const x = s.hz / skinHz(s);
  const sway = 2 * Math.PI * s.hz * gives;
  // (1 − x² + 2iζx)/(iωC): divided by i, the parts change places.
  return [(2 * DAMPING * x) / sway, -(1 - x * x) / sway];
}

/** Kirchhoff's damping by the tube's wall, nepers a metre. */
function wallNpM(hz: number): number {
  const heat = 1 + (GAMMA - 1) / Math.sqrt(PRANDTL);
  return (2 / (BORE_M * SOUND_M_S)) * Math.sqrt(Math.PI * hz * VISCOSITY_M2_S) * heat;
}

const cupM3 = (s: Listening) => Math.PI * (s.bell_mm / 2000) ** 2 * CUP_M;
const BORE_M2 = (Math.PI * BORE_M ** 2) / 4;

/** The bell's pressure over the ear's, and the flow the skin has to give for one pascal at the ear. */
function tube(s: Listening): { bell: Complex; flow: Complex } {
  const metres = s.length_cm / 100;
  const omega = 2 * Math.PI * s.hz;
  const loss = wallNpM(s.hz) * metres;
  const turn = (omega / SOUND_M_S) * metres + loss;
  const bell: Complex = [Math.cosh(loss) * Math.cos(turn), Math.sinh(loss) * Math.sin(turn)];
  const rise: Complex = [Math.sinh(loss) * Math.cos(turn), Math.cosh(loss) * Math.sin(turn)];
  const cup: Complex = [0, (omega * cupM3(s)) / (AIR_KG_M3 * SOUND_M_S ** 2)];
  return { bell, flow: plus(times([BORE_M2 / (AIR_KG_M3 * SOUND_M_S), 0], rise), times(cup, bell)) };
}

/** What reaches the ear at the tube's end, dB. */
export function earDb(s: Listening): number {
  checked(s);
  const { bell, flow } = tube(s);
  return -dB(size(plus(bell, times(skin(s), flow))));
}

/** What the bare patch of skin sends through open air to the same distance, dB. */
export function openDb(s: Listening): number {
  checked(s);
  return dB((AIR_KG_M3 * s.hz) / ((size(skin(s)) * s.length_cm) / 100));
}

/** What this tension changes at the ear against a bell laid on loosely, the mean over the pitches between the ends. */
function pressedDb(s: Listening, [low, high]: [number, number]): number {
  let total = 0;
  for (let k = 0; k < SAMPLES; k += 1) {
    // The last one is the end itself, not a rounding beyond it.
    const at = { ...s, hz: k === SAMPLES - 1 ? high : low * (high / low) ** (k / (SAMPLES - 1)) };
    total += earDb(at) - earDb({ ...at, tension_n_m: LOOSE_N_M });
  }
  return total / SAMPLES;
}

/** The page's figures for one setting. */
export function figures(s: Listening): StethoscopeFigures {
  const ear = earDb(s);
  const open = openDb(s);
  const metres = s.length_cm / 100;
  return {
    ear_db: ear,
    open_db: open,
    lead_db: ear - open,
    along_db: -dB(size(tube(s).bell)),
    wave_m: SOUND_M_S / s.hz,
    skin_hz: skinHz(s),
    air_ml: (cupM3(s) + BORE_M2 * metres) * 1e6,
    wall_db: dB(Math.E) * wallNpM(s.hz) * metres,
    lows_db: pressedDb(s, LOWS_HZ),
    highs_db: pressedDb(s, HIGHS_HZ),
  };
}
