/**
 * The glass sung at, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/shattering_glass.py` (the
 * glass's own note, how its rim's swing builds up under a steady tone, the stress in the bent rim, what its deepest scratch lets
 * it bear, when it breaks and how loud it would take), held to it by `simulate.test.ts`.
 *
 * Why here: the drawing follows the sliders and the clock at once. Closed forms and halvings, no time loop. A change to the
 * model is made in Python first.
 */

const YOUNG_PA = 60e9;
const DENSITY_KG_M3 = 2700;
const RADIUS_M = 0.03;
const HEIGHT_M = 0.067;
const REF_DB = 125;
const REF_SWING_MM = 2;
const REF_QUALITY = 3000;
const TOUGHNESS = 0.75e6;
const EDGE = 1.122;
const HALVINGS = 60;
export const HOLD_S = 10;
export const LEVEL_DB = [80, 140] as const;
export const OFF_HZ = [-10, 10] as const;
export const QUALITY = [500, 5000] as const;
export const WALL_MM = [0.5, 2] as const;
export const SCRATCH_UM = [3, 100] as const;

/** The engine's `Song`: the sound at the glass, dB, how far beside its note, Hz, the quality, the wall, mm, the scratch, µm. */
export interface Song {
  level_db: number;
  off_hz: number;
  quality: number;
  wall_mm: number;
  scratch_um: number;
}

/** The engine's `Moment`: the rim's swing, peak to peak, and the stress at its surface. */
export interface Moment {
  swing_mm: number;
  stress_mpa: number;
}

/** The engine's `GlassbreakFigures`. */
export interface GlassbreakFigures {
  own_hz: number;
  width_hz: number;
  ring_s: number;
  bears_mpa: number;
  break_s: number | null;
  end_s: number;
  swing_mm: number;
  stress_mpa: number;
  needed_db: number;
}

const within = (x: number, [lo, hi]: readonly [number, number]) => x >= lo && x <= hi;

/** The engine's `Song.__post_init__`: the same bounds, the same refusals. */
function checkSong(song: Song): void {
  if (!within(song.level_db, LEVEL_DB)) throw new Error("the sound at the glass has 80 to 140 dB");
  if (!within(song.off_hz, OFF_HZ)) throw new Error("the tone lies at most 10 Hz beside the glass's own");
  if (!within(song.quality, QUALITY)) throw new Error("a glass's quality is 500 to 5000");
  if (!within(song.wall_mm, WALL_MM)) throw new Error("the wall is 0.5 to 2 mm thick");
  if (!within(song.scratch_um, SCRATCH_UM)) throw new Error("the scratch is 3 to 100 micrometres deep");
}

function ownHz(wallMm: number): number {
  const shape = (9 + (RADIUS_M / HEIGHT_M) ** 4) / 1.25;
  return (
    (((Math.sqrt((3 * YOUNG_PA) / DENSITY_KG_M3) * wallMm) / 1000 / RADIUS_M ** 2) * Math.sqrt(shape)) / (12 * Math.PI)
  );
}

function ringS(song: Song): number {
  return song.quality / (Math.PI * ownHz(song.wall_mm));
}

function settledMm(song: Song): number {
  const loud = 10 ** ((song.level_db - REF_DB) / 20);
  const glass = (song.quality / REF_QUALITY) * (1 / song.wall_mm) ** 3;
  const beside = (2 * song.quality * song.off_hz) / ownHz(song.wall_mm);
  return (REF_SWING_MM * loud * glass) / Math.sqrt(1 + beside ** 2);
}

function stressMpa(swingMm: number, wallMm: number): number {
  const bent = (3 * (swingMm / 2000)) / RADIUS_M ** 2;
  return (YOUNG_PA * (wallMm / 2000) * bent) / 1e6;
}

function bearsMpa(scratchUm: number): number {
  return TOUGHNESS / (EDGE * Math.sqrt(Math.PI * scratchUm * 1e-6)) / 1e6;
}

/** The rim `tS` after the tone began, as if it could not break; naught before. */
export function moment(song: Song, tS: number): Moment {
  checkSong(song);
  if (!Number.isFinite(tS)) throw new Error("the time is a number");
  const t = Math.max(0, tS);
  const faded = Math.exp(-t / ringS(song));
  const beat = Math.cos(2 * Math.PI * song.off_hz * t);
  const swing = settledMm(song) * Math.sqrt(Math.max(0, 1 - 2 * faded * beat + faded ** 2));
  return { swing_mm: swing, stress_mpa: stressMpa(swing, song.wall_mm) };
}

function peakS(song: Song): number {
  const turn = 2 * Math.PI * Math.abs(song.off_hz);
  if (turn * HOLD_S < 1e-9) return HOLD_S;
  const tau = ringS(song);
  let [low, high] = [0, Math.PI / turn];
  for (let i = 0; i < HALVINGS; i++) {
    const t = (low + high) / 2;
    const rising = Math.cos(turn * t) + turn * tau * Math.sin(turn * t) > Math.exp(-t / tau);
    [low, high] = rising ? [t, high] : [low, t];
  }
  return Math.min(HOLD_S, high);
}

export function figures(song: Song): GlassbreakFigures {
  checkSong(song);
  const bears = bearsMpa(song.scratch_um);
  const peak = peakS(song);
  const most = moment(song, peak).stress_mpa;
  let broken: number | null = null;
  if (most >= bears) {
    let [low, high] = [0, peak];
    for (let i = 0; i < HALVINGS; i++) {
      const t = (low + high) / 2;
      [low, high] = moment(song, t).stress_mpa >= bears ? [low, t] : [t, high];
    }
    broken = high;
  }
  const end = moment(song, broken ?? peak);
  const note = ownHz(song.wall_mm);
  return {
    own_hz: note,
    width_hz: note / song.quality,
    ring_s: ringS(song),
    bears_mpa: bears,
    break_s: broken,
    end_s: broken ?? HOLD_S,
    swing_mm: end.swing_mm,
    stress_mpa: end.stress_mpa,
    needed_db: song.level_db + 20 * Math.log10(bears / most),
  };
}
