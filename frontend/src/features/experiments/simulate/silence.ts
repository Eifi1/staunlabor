/**
 * Silence from two sounds, in the browser: a port of
 * `backend/staunlabor/domain/experiments/noise_cancelling.py` — the noise's pressure, what
 * is left when it is played once more upside down, a little late or weak, up to which pitch
 * that helps, how wide the quiet patch in a room is, and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the waves run and the sliders answer at once. Closed forms, no time loop. The
 * page's start comes with the defaults. A change to the model is made in Python first.
 */

export const SOUND_M_S = 343.0;
export const HEAD_M = 0.215;
export const QUIET_DB = -10.0;
export const QUIET = 10 ** (QUIET_DB / 20);
export const HUSHED = 1e-6;
export const SPAN = 0.5;
export const KINDS = ["tone", "knock"] as const;
export const COUNTERS = { off: 0, same: 1, inverted: -1 } as const;
export const PITCH_HZ = [20.0, 20_000.0] as const;
export const MOST_DELAY_US = 10_000.0;
export const MOST_STRENGTH = 2.0;

export type Kind = (typeof KINDS)[number];
export type Counter = keyof typeof COUNTERS;

/** The engine's `Phones`: the noise, its pitch, what the loudspeaker plays, how late and how strong. */
export interface Phones {
  kind: Kind;
  pitch_hz: number;
  counter: Counter;
  delay_us: number;
  strength: number;
}

/** The engine's `SilenceFigures`. */
export interface SilenceFigures {
  residue: number;
  level_db: number | null;
  swing_ms: number;
  late_swings: number;
  way_m: number;
  quiet_hz: number | null;
  gain_hz: number | null;
  wavelength_m: number;
  patch_m: number;
}

const between = (x: number, low: number, high: number) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Phones.__post_init__`: the same bounds, the same refusals. */
function checkPhones(p: Phones): void {
  if (!KINDS.includes(p.kind)) throw new Error(`the noise is one of ${KINDS.join(", ")}`);
  if (!Object.hasOwn(COUNTERS, p.counter)) {
    throw new Error(`the counter sound is one of ${Object.keys(COUNTERS).join(", ")}`);
  }
  if (!between(p.pitch_hz, PITCH_HZ[0], PITCH_HZ[1])) throw new Error("the pitch is 20 to 20000 Hz");
  if (!between(p.delay_us, 0, MOST_DELAY_US)) throw new Error("the delay is naught to 10000 µs");
  if (!between(p.strength, 0, MOST_STRENGTH)) throw new Error("the strength is naught to 2");
}

export function pressure(kind: Kind, swings: number): number {
  const tone = Math.cos(2 * Math.PI * swings);
  return kind === "tone" ? tone : tone * Math.exp(-(swings ** 2) / (2 * SPAN ** 2));
}

function unlike(kind: Kind, swings: number): number {
  const turned = 2 * Math.sin(Math.PI * (swings - Math.floor(swings + 0.5))) ** 2;
  if (kind === "tone") return turned;
  const apart = -(swings ** 2) / (4 * SPAN ** 2);
  const ripple = Math.exp(-((2 * Math.PI * SPAN) ** 2));
  return -Math.expm1(apart) + (Math.exp(apart) * turned) / (1 + ripple);
}

export function residue(p: Phones): number {
  checkPhones(p);
  const sign = COUNTERS[p.counter];
  const g = p.strength;
  if (sign === 0) return 1;
  const off = unlike(p.kind, (p.pitch_hz * p.delay_us) / 1e6);
  return Math.sqrt(sign < 0 ? (1 - g) ** 2 + 2 * g * off : Math.max(0, (1 + g) ** 2 - 2 * g * off));
}

export function levelDb(share: number): number | null {
  return share > HUSHED ? 20 * Math.log10(share) : null;
}

function quietToHz(delayUs: number, strength: number, share: number): number | null {
  const room = share ** 2 - (1 - strength) ** 2;
  if (room < 0 || (strength === 0 && share < 1)) return 0;
  if (delayUs === 0 || room >= 4 * strength) return null;
  return Math.acos(1 - room / (2 * strength)) / ((2 * Math.PI * delayUs) / 1e6);
}

function left(x: number, cosPhi: number): number {
  return Math.max(0, 2 * (1 - (x > 0 ? Math.sin(x) / x : 1) * Math.cos(x * cosPhi)));
}

export function patchHalfM(pitchHz: number, cosPhi: number): number {
  let low = 0;
  let high = 1;
  for (let i = 0; i < 52; i++) {
    const middle = (low + high) / 2;
    if (left(middle, cosPhi) <= QUIET ** 2) low = middle;
    else high = middle;
  }
  return (low * SOUND_M_S) / (2 * Math.PI * pitchHz);
}

export function figures(p: Phones): SilenceFigures {
  const share = residue(p);
  return {
    residue: share,
    level_db: levelDb(share),
    swing_ms: 1000 / p.pitch_hz,
    late_swings: (p.pitch_hz * p.delay_us) / 1e6,
    way_m: (SOUND_M_S * p.delay_us) / 1e6,
    quiet_hz: quietToHz(p.delay_us, p.strength, QUIET),
    gain_hz: quietToHz(p.delay_us, p.strength, 1),
    wavelength_m: SOUND_M_S / p.pitch_hz,
    patch_m: 2 * patchHalfM(p.pitch_hz, 1),
  };
}
