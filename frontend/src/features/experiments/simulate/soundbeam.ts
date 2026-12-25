/**
 * Sound that takes aim, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/speaker_array.py` — where a row of
 * loudspeakers sends its tone, each a little later than its neighbour, how much
 * arrives in any direction, which directions are silent and how strong the side
 * beams are — held to it by `simulate.test.ts`.
 *
 * Why here: the picture and the curve follow the reader's slider. A change to the
 * model is made in Python first.
 */

export const SOUND_M_S = 343;
export const SPEAKERS = [2, 12] as const;
export const SPACING_CM = [5, 30] as const;
export const TONE_HZ = [100, 3500] as const;
export const DELAY_US = [-900, 900] as const;
export const SEAT_DEG = [-80, 80] as const;
const SILENT = 1e-6;
const EDGE = 1e-9;
const CUTS = 80;
const RAD = Math.PI / 180;

/** The engine's `Setup`: how many loudspeakers, how far apart, cm, the tone, Hz, how much later each starts than its
 *  neighbour on the left, µs, and the seat, degrees to the right of straight ahead. */
export interface Setup {
  speakers: number;
  spacing_cm: number;
  tone_hz: number;
  delay_us: number;
  seat_deg: number;
}

/** The engine's `BeamFigures`. */
export interface BeamFigures {
  wave_cm: number;
  phase_deg: number;
  last_ms: number;
  aim_deg: number | null;
  beams_deg: number[];
  silences: number;
  left_deg: number | null;
  right_deg: number | null;
  side_db: number | null;
  seat_share: number;
  seat_db: number | null;
  gain_db: number | null;
}

const within = (v: number, [least, most]: readonly [number, number]) => v >= least && v <= most;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!Number.isInteger(setup.speakers) || !within(setup.speakers, SPEAKERS)) {
    throw new Error("the row has 2 to 12 loudspeakers");
  }
  if (!within(setup.spacing_cm, SPACING_CM)) throw new Error("the loudspeakers stand 5 to 30 cm apart");
  if (!within(setup.tone_hz, TONE_HZ)) throw new Error("the tone is 100 to 3500 Hz");
  if (!within(setup.delay_us, DELAY_US)) throw new Error("the delay is at most 900 microseconds either way");
  if (!within(setup.seat_deg, SEAT_DEG)) throw new Error("the seat is at most 80 degrees to either side");
}

const waveM = (setup: Setup) => SOUND_M_S / setup.tone_hz;
const aimSine = (setup: Setup) => (SOUND_M_S * setup.delay_us * 1e-6) / (setup.spacing_cm / 100);

/** The direction of a sine, degrees; null where there is none. */
function direction(sine: number): number | null {
  if (Math.abs(sine) > 1 + EDGE) return null;
  return Math.asin(Math.max(-1, Math.min(1, sine))) / RAD;
}

/** The share left of `speakers` equal waves, each `swings` ahead of the last. */
function inStep(speakers: number, swings: number): number {
  const q = swings - Math.floor(swings + 0.5);
  if (Math.abs(q) < EDGE) return 1;
  return Math.abs(Math.sin(speakers * Math.PI * q) / (speakers * Math.sin(Math.PI * q)));
}

export function share(setup: Setup, deg: number): number {
  if (!(deg >= -90 && deg <= 90)) throw new Error("a direction is at most 90 degrees to either side");
  const ahead = ((setup.spacing_cm / 100) * Math.sin(deg * RAD)) / waveM(setup);
  return inStep(setup.speakers, ahead - setup.tone_hz * setup.delay_us * 1e-6);
}

export function aimed(setup: Setup): Setup {
  const wayM = (setup.spacing_cm / 100) * Math.sin(setup.seat_deg * RAD);
  return { ...setup, delay_us: (1e6 * wayM) / SOUND_M_S };
}

/** Every direction of a beam, from left to right, and how many are silent. */
function directions(setup: Setup): { beams: number[]; silences: number } {
  const n = setup.speakers;
  const first = aimSine(setup);
  const step = waveM(setup) / ((n * setup.spacing_cm) / 100);
  const beams: number[] = [];
  let silences = 0;
  const last = Math.floor((1 + EDGE - first) / step);
  for (let k = Math.ceil((-1 - EDGE - first) / step); k <= last; k++) {
    const deg = direction(first + k * step);
    if (k % n !== 0) silences += 1;
    else if (deg !== null) beams.push(deg);
  }
  return { beams, silences };
}

/** The strongest side beam against a beam, dB; null where there is none. */
function sideBeam(setup: Setup): number | null {
  const n = setup.speakers;
  if (n === 2) return null;
  let [low, high] = [1 / n, 2 / n];
  for (let i = 0; i < CUTS; i++) {
    const third = (high - low) / 3;
    if (inStep(n, low + third) < inStep(n, high - third)) low += third;
    else high -= third;
  }
  const peak = (low + high) / 2;
  const first = aimSine(setup);
  const turn = waveM(setup) / (setup.spacing_cm / 100);
  const reach = Math.ceil((1 + Math.abs(first)) / turn) + 1;
  for (let m = -reach; m <= reach; m++) {
    const lies = [-1, 1].some((side) => Math.abs(first + (m + side * peak) * turn) <= 1);
    if (lies) return 20 * Math.log10(inStep(n, peak));
  }
  return null;
}

export function figures(setup: Setup): BeamFigures {
  checkSetup(setup);
  const first = aimSine(setup);
  const aim = direction(first);
  const step = waveM(setup) / ((setup.speakers * setup.spacing_cm) / 100);
  const { beams, silences } = directions(setup);
  const atSeat = share(setup, setup.seat_deg);
  const seatDb = atSeat > SILENT ? 20 * Math.log10(atSeat) : null;
  return {
    wave_cm: 100 * waveM(setup),
    phase_deg: 360 * setup.tone_hz * setup.delay_us * 1e-6,
    last_ms: ((setup.speakers - 1) * Math.abs(setup.delay_us)) / 1000,
    aim_deg: aim,
    beams_deg: beams,
    silences,
    left_deg: aim === null ? null : direction(first - step),
    right_deg: aim === null ? null : direction(first + step),
    side_db: sideBeam(setup),
    seat_share: atSeat,
    seat_db: seatDb,
    gain_db: seatDb === null ? null : seatDb + 20 * Math.log10(setup.speakers),
  };
}
