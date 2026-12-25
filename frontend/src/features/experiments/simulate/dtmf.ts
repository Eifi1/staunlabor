/**
 * Every key two tones, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/touch_tones.py` (the
 * line with its two tones and its noise, Goertzel's seven filters, the exchange's decision, a hundred presses and the page's
 * figures), held to it by `simulate.test.ts`.
 *
 * Why here: the filters fill as the samples come in, drawn frame by frame, and every slider changes the line at once.
 * Integers draw the noise, so the port has the engine's very samples. A change to the model is made in Python first.
 */

export const LOW_HZ = [697, 770, 852, 941] as const;
export const HIGH_HZ = [1209, 1336, 1477] as const;
export const KEYS = "123456789*0#";
export const RATE_HZ = 8000;
export const HALF = 0.5;
const FAINT = 0.25;
export const TRIES = 100;
export const BOUNDS = {
  noise_db: [-30, 15],
  listen_ms: [4, 100],
  off_percent: [-3, 3],
  twist_db: [-10, 10],
} as const;
export const LAST_SEED = 1_000_000;

/** The engine's `Press`: the key, the noise against the tones, how long the exchange listens, how far off pitch and how much
 *  stronger the high tone is, and which noise. */
export interface Press {
  key: string;
  noise_db: number;
  listen_ms: number;
  off_percent: number;
  twist_db: number;
  seed: number;
}

/** The engine's `Tries`. */
export interface Tries {
  right: number;
  unsure: number;
  wrong: number;
}

/** The engine's `Figures`. */
export interface DtmfFigures {
  low_hz: number;
  high_hz: number;
  low_height: number;
  high_height: number;
  samples: number;
  strengths: number[];
  low_rival: number;
  high_rival: number;
  named: string;
  faint: boolean;
  decided: boolean;
  neighbour: number;
  kept: number;
  noise_strength: number;
  apart_ms: number;
}

function checkPress(p: Press): void {
  if (p.key.length !== 1 || !KEYS.includes(p.key)) throw new Error(`a key is one of ${KEYS}`);
  for (const name of Object.keys(BOUNDS) as (keyof typeof BOUNDS)[]) {
    const [low, high] = BOUNDS[name];
    const value = p[name];
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
  if (!Number.isInteger(p.seed) || p.seed < 1 || p.seed > LAST_SEED) {
    throw new Error(`a seed is a whole number from 1 to ${LAST_SEED}`);
  }
}

export function pitches(key: string): [number, number] {
  const at = KEYS.indexOf(key);
  return [LOW_HZ[Math.floor(at / HIGH_HZ.length)], HIGH_HZ[at % HIGH_HZ.length]];
}

const sampleCount = (p: Press) => Math.floor((p.listen_ms * RATE_HZ) / 1000 + 0.5);

function heights(p: Press): [number, number] {
  const ratio = 10 ** (p.twist_db / 20);
  const low = Math.sqrt(2 / (1 + ratio * ratio));
  return [low, ratio * low];
}

/** The site's generator, mulberry32: numbers from 0 to 1. */
function mulberry(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function line(p: Press, count: number): number[] {
  const draw = mulberry(p.seed);
  const [low, high] = heights(p);
  const turns = pitches(p.key).map((f) => (2 * Math.PI * f * (1 + p.off_percent / 100)) / RATE_HZ);
  const first = 2 * Math.PI * draw();
  const second = 2 * Math.PI * draw();
  const sigma = 10 ** (p.noise_db / 20);
  const out: number[] = [];
  let radius = 0;
  let angle = 0;
  for (let n = 0; n < count; n += 1) {
    if (n % 2 === 0) {
      radius = Math.sqrt(-2 * Math.log(1 - draw()));
      angle = 2 * Math.PI * draw();
    }
    const noise = radius * (n % 2 === 0 ? Math.cos(angle) : Math.sin(angle));
    const tones = low * Math.sin(turns[0] * n + first) + high * Math.sin(turns[1] * n + second);
    out.push(tones + sigma * noise);
  }
  return out;
}

export function strengths(samples: readonly number[]): number[] {
  return [...LOW_HZ, ...HIGH_HZ].map((hz) => {
    const twice = 2 * Math.cos((2 * Math.PI * hz) / RATE_HZ);
    let now = 0;
    let before = 0;
    for (const x of samples) {
      const next = x + twice * now - before;
      before = now;
      now = next;
    }
    const power = now * now + before * before - twice * now * before;
    return (2 * Math.sqrt(Math.max(0, power))) / samples.length;
  });
}

export function leak(offHz: number, count: number): number {
  const step = (Math.PI * offHz) / RATE_HZ;
  return step === 0 ? 1 : Math.abs(Math.sin(count * step) / (count * Math.sin(step)));
}

function strongest(group: number[]): [best: number, rival: number, faint: boolean] {
  const best = group.indexOf(Math.max(...group));
  const rival = Math.max(...group.filter((_, i) => i !== best));
  return [best, rival / group[best], group[best] < FAINT];
}

function namedBy(heard: number[]): { key: string; low: number; high: number; faint: boolean } {
  const [row, low, faintLow] = strongest(heard.slice(0, LOW_HZ.length));
  const [column, high, faintHigh] = strongest(heard.slice(LOW_HZ.length));
  return { key: KEYS[row * HIGH_HZ.length + column], low, high, faint: faintLow || faintHigh };
}

export function tries(p: Press): Tries {
  checkPress(p);
  let right = 0;
  let unsure = 0;
  const count = sampleCount(p);
  for (let i = 0; i < TRIES; i += 1) {
    const { key, low, high, faint } = namedBy(
      strengths(line({ ...p, seed: ((p.seed + i - 1) % LAST_SEED) + 1 }, count)),
    );
    if (faint || Math.max(low, high) > HALF) unsure += 1;
    else if (key === p.key) right += 1;
  }
  return { right, unsure, wrong: TRIES - right - unsure };
}

export function figures(p: Press): DtmfFigures {
  checkPress(p);
  const count = sampleCount(p);
  const [lowHz, highHz] = pitches(p.key);
  const [low, high] = heights(p);
  const heard = strengths(line(p, count));
  const named = namedBy(heard);
  const nearest = LOW_HZ[1] - LOW_HZ[0];
  return {
    low_hz: lowHz,
    high_hz: highHz,
    low_height: low,
    high_height: high,
    samples: count,
    strengths: heard,
    low_rival: named.low,
    high_rival: named.high,
    named: named.key,
    faint: named.faint,
    decided: !named.faint && Math.max(named.low, named.high) <= HALF,
    neighbour: leak(nearest, count),
    kept: leak((highHz * p.off_percent) / 100, count),
    noise_strength: (2 * 10 ** (p.noise_db / 20)) / Math.sqrt(count),
    apart_ms: 1000 / nearest,
  };
}
