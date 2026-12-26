/**
 * The stripe across a filmed screen, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/rolling_shutter.py`: the light since the start of a period, a picture's lines and the page's
 * figures, held to it by `simulate.test.ts`.
 *
 * Why here: the film runs picture by picture and the sliders move under the hand. Closed forms, no time loop. Not ported: the names
 * of the lights, which are the type here, and the rate of flashes, which only the film's slowing needs. A change to the model is made
 * in Python first.
 */

export type Light = "screen" | "lamp";

export const LIGHT_HZ = [90, 400] as const;
export const READOUT_MS = [2, 40] as const;
export const EXPOSURE_MS = [0.1, 40] as const;
export const DUTY = [0.05, 0.95] as const;
export const FPS = [24, 25, 30, 50, 60] as const;
const FLASHES_HZ = 2.5;
const ROUNDING = 1e-9;

/** The engine's `Setup`: the light, how often it comes in a second, the share of the time a screen is on; the camera's pictures a
 *  second, its read-out from the first line to the last and its exposure, ms. */
export interface Setup {
  light: Light;
  light_hz: number;
  duty: number;
  fps: number;
  readout_ms: number;
  exposure_ms: number;
}

/** The engine's `Figures`. */
export interface ShutterFigures {
  stripes: number;
  periods: number;
  brightest: number;
  darkest: number;
  lacking: number;
  passes_hz: number;
  speed: number;
  clean_ms: number;
  slower: number;
}

const within = (x: number, [low, high]: readonly [number, number]) => x >= low && x <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (s.light !== "screen" && s.light !== "lamp") throw new Error("the light is a screen or a lamp");
  if (!within(s.light_hz, LIGHT_HZ)) throw new Error("the light comes 90 to 400 times a second");
  if (!within(s.duty, DUTY)) throw new Error("the screen is lit 5 to 95 % of the time");
  if (!FPS.some((fps) => fps === s.fps)) throw new Error("the camera takes 24, 25, 30, 50 or 60 pictures a second");
  const turn = 1000 / s.fps + ROUNDING;
  if (!(within(s.readout_ms, READOUT_MS) && s.readout_ms <= turn)) {
    throw new Error("the read-out takes 2 to 40 ms and no longer than a picture's turn");
  }
  if (!(within(s.exposure_ms, EXPOSURE_MS) && s.exposure_ms <= turn)) {
    throw new Error("the exposure takes 0.1 to 40 ms and no longer than a picture's turn");
  }
}

function gathered(s: Setup, periods: number): number {
  if (s.light === "lamp") return periods / 2 - Math.sin(2 * Math.PI * periods) / (4 * Math.PI);
  const whole = Math.floor(periods);
  return whole * s.duty + Math.min(periods - whole, s.duty);
}

function extremes(s: Setup, periods: number): readonly [number, number] {
  if (s.light === "lamp") {
    const swing = Math.abs(Math.sin(Math.PI * periods)) / (2 * Math.PI * periods);
    return [0.5 + swing, 0.5 - swing];
  }
  const whole = Math.floor(periods);
  const rest = periods - whole;
  const most = whole * s.duty + Math.min(rest, s.duty);
  const least = whole * s.duty + Math.max(0, rest + s.duty - 1);
  return [most / periods, least / periods];
}

export function phase(s: Setup, frame: number): number {
  if (!(frame >= 0)) throw new Error("the pictures are counted from 0");
  const turns = (s.light_hz * frame) / s.fps;
  return turns - Math.floor(turns);
}

export function picture(s: Setup, frame: number, lines: number): number[] {
  checkSetup(s);
  if (!(lines >= 1 && lines <= 2000)) throw new Error("a picture has 1 to 2000 lines");
  const first = phase(s, frame);
  const periods = (s.light_hz * s.exposure_ms) / 1000;
  const down = (s.light_hz * s.readout_ms) / 1000;
  return Array.from({ length: lines }, (_, line) => {
    const at = first + (down * (line + 0.5)) / lines;
    return (gathered(s, at + periods) - gathered(s, at)) / periods;
  });
}

export function figures(s: Setup): ShutterFigures {
  checkSetup(s);
  const stripes = (s.light_hz * s.readout_ms) / 1000;
  const periods = (s.light_hz * s.exposure_ms) / 1000;
  const [brightest, darkest] = extremes(s, periods);
  const passes = s.light_hz - Math.floor(s.light_hz / s.fps + 0.5) * s.fps;
  return {
    stripes,
    periods,
    brightest,
    darkest,
    lacking: 1 - darkest / brightest,
    passes_hz: passes,
    speed: -passes / stripes,
    clean_ms: 1000 / s.light_hz,
    slower: Math.max(1, Math.ceil(Math.abs(passes) / FLASHES_HZ - ROUNDING)),
  };
}
