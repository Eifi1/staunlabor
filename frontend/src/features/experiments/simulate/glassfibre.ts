/**
 * Light under the ocean, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/fibre_loss.py`: the loss of a glass
 * fibre at each wavelength, how far a pulse gets before its last photon, what amplifiers along the way do for it and add to it, and how long
 * it takes; held to it by `simulate.test.ts`.
 *
 * Why here: the page follows the pulse frame by frame. Closed forms, no time loop. A change to the model is made in Python first.
 */

const SCATTER = 0.97;
const FLAWS = 0.02;
const INFRARED = 6.65e12;
const INFRARED_UM = 52.67;
const LIGHT_KM_S = 299_792.458;
const GROUP_INDEX = 1.4679;
const PLANCK = 6.62607015e-34;
const PULSE_W = 1e-3;
const PULSE_S = 1e-10;

export const WAVE_NM: readonly [number, number] = [600, 1700];
export const LENGTH_KM: readonly [number, number] = [100, 16_000];
export const AMPLIFIERS: readonly [number, number] = [0, 200];

/** The engine's `Setup`. */
export interface Setup {
  wave_nm: number;
  length_km: number;
  amplifiers: number;
}

/** The engine's `FibreFigures`. */
export interface FibreFigures {
  loss_db_km: number;
  after_km_pct: number;
  hundredth_km: number;
  sent_log10: number;
  last_photon_km: number;
  span_km: number;
  arriving_log10: number;
  noise_log10: number | null;
  clear_log10: number | null;
  end: string;
  reach_km: number;
  delay_ms: number;
}

/** The engine's `Moment`. */
export interface Moment {
  photons_log10: number;
  passed: number;
  noise_log10: number | null;
  ms: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the wavelength, nm,", s.wave_nm, WAVE_NM],
    ["the length, km,", s.length_km, LENGTH_KM],
    ["the amplifiers", s.amplifiers, AMPLIFIERS],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
  if (!Number.isInteger(s.amplifiers)) throw new Error("the amplifiers must be a whole number");
}

export function lossDbKm(waveNm: number): number {
  const um = waveNm / 1000;
  return SCATTER / um ** 4 + FLAWS + INFRARED * Math.exp(-INFRARED_UM / um);
}

export function clearestNm(): number {
  let best = WAVE_NM[0];
  for (let nm = WAVE_NM[0]; nm <= WAVE_NM[1]; nm += 1) if (lossDbKm(nm) < lossDbKm(best)) best = nm;
  return best;
}

function addedLog10(spanDb: number): number {
  return spanDb > 150 ? spanDb / 10 : Math.log10(10 ** (spanDb / 10) - 1);
}

export function figures(setup: Setup): FibreFigures {
  checkSetup(setup);
  const loss = lossDbKm(setup.wave_nm);
  const sent = Math.log10((PULSE_W * PULSE_S * setup.wave_nm * 1e-9) / (PLANCK * LIGHT_KM_S * 1000));
  const last = (10 * sent) / loss;
  const count = setup.amplifiers;
  const span = setup.length_km / (count + 1);
  const added = addedLog10(loss * span);
  const noise = count ? added + Math.log10(count) : null;
  let end = "arrives";
  let reach = setup.length_km;
  if (span > last) {
    end = "dark";
    reach = last;
  } else if (noise !== null && noise >= sent) {
    end = "drowned";
    reach = span * Math.min(count, Math.ceil(10 ** (sent - added)));
  }
  return {
    loss_db_km: loss,
    after_km_pct: 100 * 10 ** (-loss / 10),
    hundredth_km: 20 / loss,
    sent_log10: sent,
    last_photon_km: last,
    span_km: span,
    arriving_log10: sent - (loss * span) / 10,
    noise_log10: noise,
    clear_log10: noise === null ? null : sent - noise,
    end,
    reach_km: reach,
    delay_ms: (1000 * setup.length_km * GROUP_INDEX) / LIGHT_KM_S,
  };
}

export function moment(setup: Setup, km: number): Moment {
  const whole = figures(setup);
  if (!(km >= 0 && km <= setup.length_km)) throw new Error("the way must be naught to the cable's length");
  const here = Math.min(km, whole.reach_km);
  const passed = Math.min(setup.amplifiers, Math.floor(here / whole.span_km + 1e-9));
  const sinceDb = whole.loss_db_km * Math.max(0, here - passed * whole.span_km);
  return {
    photons_log10: Math.max(0, Number((whole.sent_log10 - sinceDb / 10).toFixed(12))),
    passed,
    noise_log10: passed ? addedLog10(whole.loss_db_km * whole.span_km) + Math.log10(passed) - sinceDb / 10 : null,
    ms: (1000 * here * GROUP_INDEX) / LIGHT_KM_S,
  };
}
