/**
 * The radio's knob, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/tuned_circuit.py` — the capacitor for a
 * place of the dial, the circuit's swing under a wave, what it leaves of a tone,
 * its half-power edges, a station's envelope as sent and in the circuit, and the
 * page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the drawings and the sound follow the knob at once. Closed forms, no
 * time loop. Complex numbers are pairs. Not ported: the page's start, which the
 * page takes from the defaults. A change to the model is made in Python first.
 */

export const COIL_UH = 200.0;
export const STATIONS_KHZ = [549.0, 765.0, 972.0, 981.0, 1413.0] as const;
export const NOTES_HZ = [262.0, 294.0, 330.0, 440.0, 392.0] as const;
export const OVERTONE = 8;
export const DEPTH = 0.3;
export const TREBLE_HZ = 4500.0;
export const DIAL_KHZ = [520.0, 1620.0] as const;
export const QUALITY = [20.0, 500.0] as const;
export const FAINT = 0.2;
export const DISTURBS = 0.25;

/** The engine's `Setup`: the circuit's own frequency, kHz, and its quality. */
export interface Setup {
  dial_khz: number;
  quality: number;
}

type Complex = readonly [re: number, im: number];

/** The engine's `RadioFigures`. */
export interface RadioFigures {
  capacitor_pf: number;
  resistance_kohm: number;
  low_khz: number;
  high_khz: number;
  bandwidth_khz: number;
  ring_us: number;
  ring_swings: number;
  shares: number[];
  tones: [number, number][];
  first: number;
  second: number;
  first_share: number;
  second_share: number;
  beside: number;
  treble_share: number;
  heard: "none" | "one" | "two";
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!(s.dial_khz >= DIAL_KHZ[0] && s.dial_khz <= DIAL_KHZ[1])) {
    throw new Error("the dial goes from 520 to 1620 kHz");
  }
  if (!(s.quality >= QUALITY[0] && s.quality <= QUALITY[1])) {
    throw new Error("the circuit's quality is 20 to 500");
  }
}

function capacitorPf(dialKhz: number): number {
  return 1e12 / ((2 * Math.PI * dialKhz * 1e3) ** 2 * COIL_UH * 1e-6);
}

function response(s: Setup, khz: number): Complex {
  const x = s.quality * (khz / s.dial_khz - s.dial_khz / khz);
  const size = 1 + x * x;
  return [1 / size, -x / size];
}

/** The size of the engine's `response`: the circuit's swing under a wave of `khz`, against its most. */
export function share(s: Setup, khz: number): number {
  return Math.hypot(...response(s, khz));
}

/** `|Hc|·|H₊/Hc + (H₋/Hc)*|/2`, both quotients brought over `|Hc|²`. */
function toneShare(s: Setup, carrierKhz: number, hz: number): number {
  const [cr, ci] = response(s, carrierKhz);
  const over = ([re, im]: Complex): Complex => {
    const size = cr * cr + ci * ci;
    return [(re * cr + im * ci) / size, (im * cr - re * ci) / size];
  };
  const above = over(response(s, carrierKhz + hz / 1000));
  const below = over(response(s, carrierKhz - hz / 1000));
  return (Math.hypot(cr, ci) * Math.hypot(above[0] + below[0], above[1] - below[1])) / 2;
}

function edgesKhz(s: Setup): readonly [number, number] {
  const half = 1 / (2 * s.quality);
  const root = Math.sqrt(1 + half * half);
  return [s.dial_khz * (root - half), s.dial_khz * (root + half)];
}

/** One station's envelope `ms` into its notes: as it is sent, and in the circuit. */
export function envelope(s: Setup, station: number, ms: number): [sent: number, swing: number] {
  const carrier = STATIONS_KHZ[station];
  const note = NOTES_HZ[station];
  let sent = 1;
  let [re, im] = response(s, carrier);
  for (const hz of [note, OVERTONE * note]) {
    const angle = (2 * Math.PI * hz * ms) / 1000;
    const [c, n] = [Math.cos(angle), Math.sin(angle)];
    sent += DEPTH * c;
    const above = response(s, carrier + hz / 1000);
    const below = response(s, carrier - hz / 1000);
    re += (DEPTH / 2) * (above[0] * c - above[1] * n + below[0] * c + below[1] * n);
    im += (DEPTH / 2) * (above[1] * c + above[0] * n + below[1] * c - below[0] * n);
  }
  return [sent, Math.hypot(re, im)];
}

export function figures(s: Setup): RadioFigures {
  checkSetup(s);
  const [low, high] = edgesKhz(s);
  const farads = capacitorPf(s.dial_khz) * 1e-12;
  const shares = STATIONS_KHZ.map((khz) => share(s, khz));
  const [first, second] = shares.map((_, i) => i).sort((a, b) => shares[b] - shares[a]);
  const beside = shares[second] / shares[first];
  return {
    capacitor_pf: farads * 1e12,
    resistance_kohm: (s.quality * Math.sqrt((COIL_UH * 1e-6) / farads)) / 1e3,
    low_khz: low,
    high_khz: high,
    bandwidth_khz: high - low,
    ring_us: (1e3 * s.quality) / (Math.PI * s.dial_khz),
    ring_swings: s.quality / Math.PI,
    shares,
    tones: STATIONS_KHZ.map((khz, i) => [toneShare(s, khz, NOTES_HZ[i]), toneShare(s, khz, OVERTONE * NOTES_HZ[i])]),
    first,
    second,
    first_share: shares[first],
    second_share: shares[second],
    beside,
    treble_share: toneShare(s, STATIONS_KHZ[first], TREBLE_HZ),
    heard: shares[first] < FAINT ? "none" : beside >= DISTURBS ? "two" : "one",
  };
}
