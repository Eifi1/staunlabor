/**
 * The echo from moving blood, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/doppler_ultrasound.py` (the blood's speed over a heartbeat, the echo's shift, what
 * is read of it once a pulse, and the page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the blood pulses sixty times a minute on the page and the tone follows it at every frame. Closed forms, no time
 * loop. A change to the model is made in Python first.
 */

const SOUND_M_S = 1540.0;
const SLOWEST_CM_S = 21.0;
const FASTEST_CM_S = 72.0;
export const BEAT_S = 1.0;
export const RISE_S = 0.12;
const OFF_DEG = 5.0;
export const AUDIBLE_HZ = 20.0;
const ACROSS = 1e-9;
const HAIR = 1e-9;

/** The settings' ends, as the engine's `BOUNDS`. */
export const BOUNDS: Record<keyof Setup, [number, number]> = {
  peak_cm_s: [10, 200],
  angle_deg: [0, 180],
  mhz: [2, 10],
  pulses_khz: [2, 8],
};

/** The engine's `Setup`: the blood's peak speed, its angle to the probe, the probe's pitch and its pulses a second. */
export interface Setup {
  peak_cm_s: number;
  angle_deg: number;
  mhz: number;
  pulses_khz: number;
}

/** The engine's `BloodflowFigures`. */
export interface BloodflowFigures {
  shift_hz: number;
  read_hz: number;
  read_cm_s: number | null;
  limit_hz: number;
  limit_cm_s: number | null;
  depth_cm: number;
  off_percent: number | null;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  for (const name of Object.keys(BOUNDS) as (keyof Setup)[]) {
    const [low, high] = BOUNDS[name];
    const value = setup[name];
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
}

const cosDeg = (deg: number) => Math.cos((deg * Math.PI) / 180);

/** The blood's speed `t` seconds into the beat, cm/s. */
export function speedCmS(setup: Setup, t: number): number {
  const rise = (t % BEAT_S) / RISE_S;
  const low = SLOWEST_CM_S / FASTEST_CM_S;
  return setup.peak_cm_s * (low + (1 - low) * rise * Math.exp(1 - rise));
}

const hzPerCmS = (setup: Setup) => (2 * setup.mhz * 1e6 * cosDeg(setup.angle_deg)) / (100 * SOUND_M_S);

/** How much higher the echo is than the probe's own sound for blood at `speed` cm/s, Hz. */
export const shiftHz = (setup: Setup, speed: number) => speed * hzPerCmS(setup);

/** What is read of a shift once a pulse, Hz. */
export function readHz(setup: Setup, shift: number): number {
  const rate = 1000 * setup.pulses_khz;
  const turns = Math.max(0, Math.ceil(Math.abs(shift) / rate - 0.5 - HAIR));
  return shift - Math.sign(shift) * rate * turns;
}

/** By how many per cent the speed comes out too high if the angle is taken five degrees too large. */
export function offPercent(angleDeg: number): number | null {
  const sharp = Math.min(angleDeg, 180 - angleDeg);
  if (sharp + OFF_DEG >= 90) return null;
  return 100 * (cosDeg(sharp) / cosDeg(sharp + OFF_DEG) - 1);
}

/** The page's numbers for `setup`. */
export function figures(setup: Setup): BloodflowFigures {
  checkSetup(setup);
  const per = hzPerCmS(setup);
  const across = Math.abs(cosDeg(setup.angle_deg)) < ACROSS;
  const shift = shiftHz(setup, setup.peak_cm_s);
  const read = readHz(setup, shift);
  const limit = 500 * setup.pulses_khz;
  return {
    shift_hz: shift,
    read_hz: read,
    read_cm_s: across ? null : read / per,
    limit_hz: limit,
    limit_cm_s: across ? null : limit / Math.abs(per),
    depth_cm: (100 * SOUND_M_S) / (2 * 1000 * setup.pulses_khz),
    off_percent: offPercent(setup.angle_deg),
  };
}
