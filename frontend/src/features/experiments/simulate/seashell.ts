/**
 * The engine's vessel at the ear (`shell_resonance.py`), line for line: a cone or a cylinder shut at one end, an opening to the
 * room, and what they make of the room's noise; held to the engine by `simulate.test.ts`.
 *
 * Why here: the drawing, the figures and the sound follow the sliders at once, and the opening rocks at sixty frames a second.
 * A change to the model is made in Python first.
 */

import { quietDb } from "./masking";

export type Vessel = "shell" | "cup";

/** The engine's `Held`. */
export interface Held {
  vessel: Vessel;
  length_cm: number;
  mouth_cm: number;
  opening_cm2: number;
  skin_percent: number;
  room_db: number;
}

/** The engine's `Tone`. */
export interface Tone {
  hz: number;
  db: number;
}

/** The engine's `Band`. */
interface Band {
  hz: number;
  room_db: number;
  ear_db: number;
  quiet_db: number;
}

/** The engine's `Figures`. */
export interface HeldFigures {
  volume_cm3: number;
  raised: number;
  strongest_hz: number;
  strongest_db: number;
  lowest_hz: number;
  strongest_heard: boolean;
  heard: number;
}

/** The sliders' ends, the engine's bounds. */
export const RANGES: Record<Exclude<keyof Held, "vessel">, [number, number]> = {
  length_cm: [5, 60],
  mouth_cm: [3, 8],
  opening_cm2: [0.5, 6],
  skin_percent: [2, 50],
  room_db: [-20, 70],
};

const AIR_KG_M3 = 1.2;
const SOUND_M_S = 343;
const WALL_LOSS: Record<Vessel, number> = { shell: 12, cup: 2.4 };
const END_INERTANCE = 0.5;
const END_RESISTANCE = 500;
const RIM_M = 0.003;
const LOW_HZ = 60;
/** Nothing is reckoned above, Hz: there the air in a wide vessel would also swing across. */
export const TOP_HZ = 2500;
const STEPS = 200;
const SLOPE = 1e-4;
/** A tone counts as lifted out from here on, dB. */
export const RAISED_DB = 3;
const LOWEST_BAND = -10;
/** How many thirds of an octave the page counts. */
export const BAND_COUNT = 14;
const PLACES = 40;
const THIRDS = 30;

/** A complex number: its real and its imaginary part. */
type Complex = readonly [number, number];
const mul = (a: Complex, b: Complex): Complex => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const over = (a: Complex, b: Complex): Complex => {
  const size = b[0] * b[0] + b[1] * b[1];
  return [(a[0] * b[0] + a[1] * b[1]) / size, (a[1] * b[0] - a[0] * b[1]) / size];
};
/** `tan(a + jb)` by the double angle. */
const tan = ([a, b]: Complex): Complex => {
  const below = Math.cos(2 * a) + Math.cosh(2 * b);
  return [Math.sin(2 * a) / below, Math.sinh(2 * b) / below];
};

function checkHeld(held: Held): void {
  if (!(held.vessel in WALL_LOSS)) throw new Error("vessel must be shell or cup");
  for (const [name, [low, high]] of Object.entries(RANGES) as [keyof typeof RANGES, [number, number]][]) {
    if (!(held[name] >= low && held[name] <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

/** How strongly the room's sound arrives at the ear: `|1/(1 + Y·Z)|`. */
function passes(held: Held, hz: number): number {
  const omega = 2 * Math.PI * hz;
  const length = held.length_cm / 100;
  const mouth = held.mouth_cm / 100;
  const area = (Math.PI * mouth ** 2) / 4;
  const wave = area / (AIR_KG_M3 * SOUND_M_S);
  const shell = held.vessel === "shell";
  const width = shell ? mouth / 2 : mouth;
  const turned: Complex = [
    (omega / SOUND_M_S) * length,
    ((-1e-5 * WALL_LOSS[held.vessel] * Math.sqrt(omega)) / width) * length,
  ];
  let vessel: Complex;
  if (shell) {
    const [re, im] = over(turned, tan(turned));
    vessel = over([area * (re - 1), area * im], [0, AIR_KG_M3 * omega * length]);
  } else {
    vessel = mul([0, wave], tan(turned));
  }
  const skin = (wave * held.skin_percent) / 100 / 4;
  const gap = held.opening_cm2 / 1e4;
  const across = 2 * Math.sqrt(gap / Math.PI);
  const mass = (omega * END_INERTANCE) / across;
  const resistance = END_RESISTANCE / across ** 2;
  const [re, im] = over([0, mass * resistance], [resistance, mass]);
  const product = mul([vessel[0] + skin, vessel[1]], [re, (omega * AIR_KG_M3 * RIM_M) / gap + mass + im]);
  return 1 / Math.hypot(1 + product[0], product[1]);
}

/** How much louder (below naught: softer) `hz` is at the ear than in the room, dB. */
export function boostDb(held: Held, hz: number): number {
  if (!(hz > 0 && Number.isFinite(hz))) throw new Error("hz must be more than naught");
  return 20 * Math.log10(passes(held, hz));
}

/** The tops of `boostDb`, from the lowest up. */
export function tones(held: Held): Tone[] {
  checkHeld(held);
  const count = Math.floor(STEPS * Math.log2(TOP_HZ / LOW_HZ));
  const grid = Array.from({ length: count + 1 }, (_, i) => LOW_HZ * 2 ** (i / STEPS));
  const levels = grid.map((hz) => boostDb(held, hz));
  const found: Tone[] = [];
  for (let i = 1; i < count; i += 1) {
    if (!(levels[i - 1] < levels[i] && levels[i] >= levels[i + 1])) continue;
    let [low, high] = [grid[i - 1], grid[i + 1]];
    for (let step = 0; step < 40; step += 1) {
      const middle = (low + high) / 2;
      if (boostDb(held, middle * (1 - SLOPE)) < boostDb(held, middle * (1 + SLOPE))) low = middle;
      else high = middle;
    }
    const top = (low + high) / 2;
    found.push({ hz: top, db: boostDb(held, top) });
  }
  return found;
}

const roomThirdDb = (held: Held) => held.room_db - 10 * Math.log10(THIRDS);

/** The level at the ear of the third of an octave round `hz`. */
function thirdDb(held: Held, hz: number): number {
  let sum = 0;
  for (let i = 0; i < PLACES; i += 1) sum += passes(held, hz * 2 ** (((i + 0.5) / PLACES - 0.5) / 3)) ** 2;
  return roomThirdDb(held) + 10 * Math.log10(sum / PLACES);
}

/** The thirds from 100 Hz to 2 kHz: in the room, at the ear, and what it takes to be heard. */
export function bands(held: Held): Band[] {
  checkHeld(held);
  return Array.from({ length: BAND_COUNT }, (_, i) => {
    const hz = 1000 * 2 ** ((LOWEST_BAND + i) / 3);
    return { hz, room_db: roomThirdDb(held), ear_db: thirdDb(held, hz), quiet_db: quietDb(hz) };
  });
}

/** How strongly the air's pressure swings `share` of the way from the closed end to the mouth, against the closed end. */
export function pressureShare(held: Held, hz: number, share: number): number {
  if (!(share >= 0 && share <= 1)) throw new Error("share must be 0 to 1");
  const turned = (((2 * Math.PI * hz) / SOUND_M_S) * share * held.length_cm) / 100;
  if (held.vessel === "cup") return Math.abs(Math.cos(turned));
  return turned > 0 ? Math.abs(Math.sin(turned) / turned) : 1;
}

/** What the page shows of `held`. */
export function figures(held: Held): HeldFigures {
  const found = tones(held);
  const strongest = found.reduce((best, tone) => (tone.db > best.db ? tone : best));
  const nearest = 1000 * 2 ** (Math.round(3 * Math.log2(strongest.hz / 1000)) / 3);
  const filled = ((Math.PI * held.mouth_cm ** 2) / 4) * held.length_cm;
  return {
    volume_cm3: held.vessel === "shell" ? filled / 3 : filled,
    raised: found.filter(({ db }) => db >= RAISED_DB).length,
    strongest_hz: strongest.hz,
    strongest_db: strongest.db,
    lowest_hz: found[0].hz,
    strongest_heard: thirdDb(held, nearest) >= quietDb(nearest),
    heard: bands(held).filter(({ ear_db, quiet_db }) => ear_db >= quiet_db).length,
  };
}
