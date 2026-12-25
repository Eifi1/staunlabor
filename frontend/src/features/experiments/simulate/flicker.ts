/**
 * When a light holds still, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/flicker_fusion.py` — the light on the retina, the eye as a chain of slow
 * stages, the rate from which a lamp holds still, and the images a jumping gaze lays side by side — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders, and the drawings and the chart follow at once.
 * A change to the model is made in Python first.
 */

const PUPIL_MM = 3.0;
const CORNER_HZ = 4.48;
const CORNER_POWER = 0.181;
const CORNER_ROOF_HZ = 18.49;
const FIXED_HZ = 30.9;
const BRAKE = 0.8;
const GAIN_TD_LOG = 3.13;
const GAIN_LOG = 11.03;
const PEAK_HZ: [number, number] = [0.5, 40.0];
const BEYOND_HZ = 200.0;
export const RATE_HZ: [number, number] = [10.0, 2000.0];
export const LUMINANCE: [number, number] = [0.5, 50000.0];
export const SWING: [number, number] = [0.02, 1.0];
export const GAZE_DEG_S: [number, number] = [50.0, 700.0];

/** The engine's `Lamp`: its rate, its mean luminance, its swing as a share of the mean, on and off or softly. */
export interface Lamp {
  rate_hz: number;
  luminance: number;
  swing: number;
  hard: boolean;
}

/** The engine's `Figures`: the light on the retina, the swing just seen, the ripple over it, the limit. */
export interface FlickerFigures {
  retina_td: number;
  needed: number;
  ripple: number;
  limit_hz: number | null;
}

/** The engine's `Lamp.__post_init__`: the same bounds, the same refusals. */
function checkLamp(lamp: Lamp): void {
  const bounds: [number, [number, number], string][] = [
    [lamp.rate_hz, RATE_HZ, "the rate is 10 to 2000 Hz"],
    [lamp.luminance, LUMINANCE, "the luminance is 0.5 to 50000 cd/m²"],
    [lamp.swing, SWING, "the swing is 0.02 to 1 of the mean"],
  ];
  for (const [value, [low, high], what] of bounds)
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(what);
}

export function trolands(luminance: number): number {
  const d = PUPIL_MM;
  return ((Math.PI * d ** 2) / 4) * luminance * (1 - (d / 9.7) ** 2 + (d / 12.4) ** 4);
}

function cornerHz(retina: number): number {
  return Math.min(CORNER_HZ * retina ** CORNER_POWER, CORNER_ROOF_HZ);
}

/** One over the smallest swing of a sine just seen, as a share of the mean. */
export function contrastSensitivity(retina: number, rate: number): number {
  const corner = cornerHz(retina);
  const moving = rate ** 2 + corner ** 2;
  const heldBack = (rate ** 2 + ((1 - BRAKE) * corner) ** 2) / moving;
  const fixed = rate ** 2 + FIXED_HZ ** 2;
  const gain = 10 ** GAIN_LOG / (retina + 10 ** GAIN_TD_LOG);
  return (((retina * gain) / moving ** 2) * heldBack) / fixed;
}

/** The lamp's swing at its own rate. */
export function fundamental(lamp: Pick<Lamp, "swing" | "hard">): number {
  return lamp.swing * (lamp.hard ? 4 / Math.PI : 1);
}

function peakHz(retina: number): number {
  let [low, high] = PEAK_HZ;
  for (let k = 0; k < 80; k++) {
    const third = (high - low) / 3;
    if (contrastSensitivity(retina, low + third) < contrastSensitivity(retina, high - third)) low += third;
    else high -= third;
  }
  return (low + high) / 2;
}

/** The rate beyond which the ripple is seen no more; null where it is seen at no rate. */
export function limitHz(luminance: number, fundamentalSwing: number): number | null {
  const retina = trolands(luminance);
  let low = peakHz(retina);
  let high = BEYOND_HZ;
  if (fundamentalSwing * contrastSensitivity(retina, low) < 1) return null;
  for (let k = 0; k < 60; k++) {
    const middle = (low + high) / 2;
    if (fundamentalSwing * contrastSensitivity(retina, middle) >= 1) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

export function figures(lamp: Lamp): FlickerFigures {
  checkLamp(lamp);
  const retina = trolands(lamp.luminance);
  const sensitivity = contrastSensitivity(retina, lamp.rate_hz);
  return {
    retina_td: retina,
    needed: 1 / sensitivity,
    ripple: fundamental(lamp) * sensitivity,
    limit_hz: limitHz(lamp.luminance, fundamental(lamp)),
  };
}

/** How far apart two flashes land while the gaze turns, in degrees. */
export function spacingDeg(gaze: number, rate: number): number {
  if (!(Number.isFinite(gaze) && GAZE_DEG_S[0] <= gaze && gaze <= GAZE_DEG_S[1]))
    throw new Error("the gaze turns at 50 to 700 degrees a second");
  return gaze / rate;
}
