/**
 * Music as a groove, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/record_groove.py` — one tone as the
 * wave in a record's two walls, the recording curve, the needle's ball that
 * rounds what is too tight, the minutes and metres of a side — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the groove slides under the needle at every frame and the figures
 * follow the sliders at once. Closed forms and two searches by halves, no time
 * loop. A change to the model is made in Python first.
 */

const TURNS_S = 100 / 3 / 60;
export const RADII_MM: readonly [number, number] = [60.325, 146.05];
const REFERENCE_M_S = 0.05;
const SHELF_S = 3180e-6;
const BASS_S = 318e-6;
const TREBLE_S = 75e-6;
export const TIP_UM = 18;
const CLEAN = 5;
export const WIDTH_UM = 56;
export const NARROWEST_UM = 25.4;
const SILENT_UM = 70;
export const FREQS_HZ: readonly [number, number] = [20, 20000];
export const LEVELS_DB: readonly [number, number] = [-30, 10];
const HALVINGS = 60;

/** Which walls carry the tone: both alike, the right channel's alone, the two opposed. */
export type Sides = "same" | "right" | "opposed";
export const SIDES: readonly Sides[] = ["same", "right", "opposed"];

/** The engine's `Tone`. */
export interface Tone {
  freq_hz: number;
  level_db: number;
  radius_mm: number;
  curve: boolean;
  sides: Sides;
}

/** The engine's `GrooveFigures`. */
export interface GrooveFigures {
  speed_m_s: number;
  wave_um: number;
  swing_um: number;
  sideways_um: number;
  upright_um: number;
  gain_db: number;
  tightest_um: number;
  kept: number;
  follows: boolean;
  clean: boolean;
  highest_hz: number | null;
  narrowest_um: number;
  spacing_um: number;
  minutes: number;
  length_m: number;
}

/** The engine's `Tone.__post_init__`: the same bounds, the same refusals. */
function checkTone(tone: Tone): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["frequency, Hz,", tone.freq_hz, FREQS_HZ],
    ["level, dB,", tone.level_db, LEVELS_DB],
    ["radius, mm,", tone.radius_mm, RADII_MM],
  ];
  for (const [name, value, [low, high]] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) {
      throw new Error(`the ${name} is ${low} to ${high}`);
    }
  }
}

const speedOf = (radiusMm: number): number => 2 * Math.PI * radiusMm * 1e-3 * TURNS_S;

function raw(freqHz: number): number {
  const w = 2 * Math.PI * freqHz;
  return (Math.hypot(1, w * SHELF_S) * Math.hypot(1, w * TREBLE_S)) / Math.hypot(1, w * BASS_S);
}

const gain = (freqHz: number): number => raw(freqHz) / raw(1000);

export function swingUm(tone: Tone): number {
  const speed = REFERENCE_M_S * 10 ** (tone.level_db / 20) * (tone.curve ? gain(tone.freq_hz) : 1);
  return (speed / (2 * Math.PI * tone.freq_hz)) * 1e6;
}

/** The wave's tightest curve; with the two swapped, the swing at which the curve is as tight as `swing`. */
export function tightestUm(waveUm: number, swing: number): number {
  return (waveUm / (2 * Math.PI)) ** 2 / swing;
}

function traced(waveUm: number, swing: number, at: number): number {
  const k = (2 * Math.PI) / waveUm;
  const past = Math.abs(at - Math.round(at)) * waveUm;
  let low = 0;
  let high = past;
  for (let i = 0; i < HALVINGS; i += 1) {
    const c = (low + high) / 2;
    const slope = swing * k * Math.sin(k * c);
    if (c + (TIP_UM * slope) / Math.hypot(1, slope) < past) low = c;
    else high = c;
  }
  const slope = swing * k * Math.sin(k * high);
  return swing * Math.cos(k * high) + TIP_UM / Math.hypot(1, slope) - TIP_UM;
}

/** What the needle makes of the left and of the right wall, µm outwards from their rest, `at` waves on. */
export function readUm(waveUm: number, swing: number, sides: Sides, at: number): [number, number] {
  const right = -traced(waveUm, swing, at + 0.5);
  if (sides === "same") return [traced(waveUm, swing, at), right];
  return [sides === "opposed" ? traced(waveUm, swing, at + 0.5) : 0, right];
}

function tightestOf(tone: Tone, freqHz: number): number {
  return tightestUm((speedOf(tone.radius_mm) / freqHz) * 1e6, swingUm({ ...tone, freq_hz: freqHz }));
}

function highestHz(tone: Tone): number | null {
  let [low, high] = FREQS_HZ;
  if (tightestOf(tone, high) >= TIP_UM) return null;
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = Math.sqrt(low * high);
    if (tightestOf(tone, middle) >= TIP_UM) low = middle;
    else high = middle;
  }
  return low;
}

export function figures(tone: Tone): GrooveFigures {
  checkTone(tone);
  const speed = speedOf(tone.radius_mm);
  const wave = (speed / tone.freq_hz) * 1e6;
  const swing = swingUm(tone);
  const left = { same: swing, right: 0, opposed: -swing }[tone.sides];
  const upright = Math.abs(swing - left) / Math.SQRT2;
  const tightest = tightestUm(wave, swing);
  const spacing = SILENT_UM + Math.SQRT2 * (Math.abs(left) + swing);
  const [inner, outer] = RADII_MM;
  return {
    speed_m_s: speed,
    wave_um: wave,
    swing_um: swing,
    sideways_um: Math.abs(swing + left) / Math.SQRT2,
    upright_um: upright,
    gain_db: tone.curve ? 20 * Math.log10(gain(tone.freq_hz)) : 0,
    tightest_um: tightest,
    kept: (readUm(wave, swing, tone.sides, 0)[1] - readUm(wave, swing, tone.sides, 0.5)[1]) / (2 * swing),
    follows: tightest >= TIP_UM,
    clean: tightest >= CLEAN * TIP_UM,
    highest_hz: highestHz(tone),
    narrowest_um: Math.max(0, WIDTH_UM - 2 * upright),
    spacing_um: spacing,
    minutes: ((outer - inner) * 1e3) / spacing / TURNS_S / 60,
    length_m: (Math.PI * (outer ** 2 - inner ** 2)) / spacing,
  };
}
