/**
 * The waves that overtake their group, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/group_velocity.py` (the group's waves, the water and the marked crest at any moment,
 * and the page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the group runs while the reader watches one crest in it, and the drawing follows every frame. Sums of cosines, no
 * time loop. A change to the model is made in Python first.
 */

const G = 9.81;
const TENSION_N_M = 0.0728;
const DENSITY_KG_M3 = 998.0;
export const PATH = 3.0;
const EDGE = 0.1;
const SIDE_WAVES = 24;
const REACH = 4.0;
const STEPS = 30;
const ALIKE = 0.02;

export const WAVE_CM: [number, number] = [0.2, 1000];
export const WAVES: [number, number] = [4, 8];

/** The engine's `Setup`: from crest to crest, cm, and how many waves stand in the group. */
export interface Setup {
  wave_cm: number;
  waves: number;
}

/** The engine's `GroupFigures`. */
export interface GroupFigures {
  crest_cm_s: number;
  group_cm_s: number;
  ratio: number;
  group_m: number;
  run_s: number;
  passing: number;
  life_s: number | null;
  alike_cm: number;
  alike_cm_s: number;
}

/** One wave of the sum: its weight, and its wavenumber and frequency less the middle one's, 1/m and 1/s. */
export type Part = [number, number, number];

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  const { wave_cm: wave, waves } = setup;
  if (!(Number.isFinite(wave) && wave >= WAVE_CM[0] && wave <= WAVE_CM[1])) {
    throw new Error(`a wave is ${WAVE_CM[0]} to ${WAVE_CM[1]} cm long`);
  }
  if (!(Number.isInteger(waves) && waves >= WAVES[0] && waves <= WAVES[1])) {
    throw new Error(`the group has ${WAVES[0]} to ${WAVES[1]} waves, a whole number`);
  }
}

const omegaOf = (k: number) => Math.sqrt(G * k + (TENSION_N_M / DENSITY_KG_M3) * k ** 3);

function speeds(k: number): [number, number] {
  const omega = omegaOf(k);
  return [omega / k, (G + ((3 * TENSION_N_M) / DENSITY_KG_M3) * k * k) / (2 * omega)];
}

const wavenumber = (setup: Setup) => (200 * Math.PI) / setup.wave_cm;
const lengthM = (setup: Setup) => (setup.waves * setup.wave_cm) / 100;
const runS = (setup: Setup) => (PATH * lengthM(setup)) / speeds(wavenumber(setup))[1];

/** The page's numbers for `setup`. */
export function figures(setup: Setup): GroupFigures {
  checkSetup(setup);
  const [crest, group] = speeds(wavenumber(setup));
  const ratio = crest / group;
  const slowest = Math.sqrt((G * DENSITY_KG_M3) / TENSION_N_M);
  return {
    crest_cm_s: 100 * crest,
    group_cm_s: 100 * group,
    ratio,
    group_m: lengthM(setup),
    run_s: runS(setup),
    passing: setup.waves * ratio,
    life_s: Math.abs(ratio - 1) < ALIKE ? null : lengthM(setup) / Math.abs(crest - group),
    alike_cm: (200 * Math.PI) / slowest,
    alike_cm_s: 100 * speeds(slowest)[0],
  };
}

/** The waves the group is the sum of; their weights add up to one. */
export function parts(setup: Setup): Part[] {
  checkSetup(setup);
  const k = wavenumber(setup);
  const width = lengthM(setup) / (2 * Math.sqrt(-2 * Math.log(EDGE)));
  const rows = Array.from({ length: 2 * SIDE_WAVES + 1 }, (_, i): Part => {
    const away = (REACH * (i - SIDE_WAVES)) / SIDE_WAVES;
    return [Math.exp((-away * away) / 2), away / width, omegaOf(k + away / width) - omegaOf(k)];
  });
  const total = rows.reduce((sum, [weight]) => sum + weight, 0);
  return rows.map(([weight, dK, dOmega]) => [weight / total, dK, dOmega]);
}

function outline(rows: Part[], xM: number, tS: number): [number, number] {
  let along = 0;
  let across = 0;
  for (const [weight, dK, dOmega] of rows) {
    const turn = dK * xM - dOmega * tS;
    along += weight * Math.cos(turn);
    across += weight * Math.sin(turn);
  }
  return [Math.hypot(along, across), Math.atan2(across, along)];
}

/** The water at `xM` and the group's outline there, `nowS` after the start, both as shares of the greatest height. */
export function water(setup: Setup, rows: Part[], xM: number, nowS: number): [number, number] {
  const t = nowS - runS(setup) / 2;
  const k = wavenumber(setup);
  const [height, ahead] = outline(rows, xM, t);
  return [height * Math.cos(k * xM - omegaOf(k) * t + ahead), height];
}

/** Where the group's middle is, m; naught in the middle of the run. */
export function groupM(setup: Setup, nowS: number): number {
  return speeds(wavenumber(setup))[1] * (nowS - runS(setup) / 2);
}

/** Where the marked crest is, m. */
export function crestM(setup: Setup, rows: Part[], nowS: number): number {
  if (!Number.isFinite(nowS)) throw new Error("the moment is a number");
  const t = nowS - runS(setup) / 2;
  const k = wavenumber(setup);
  const crest = speeds(k)[0];
  const lengths = (crest * t - groupM(setup, nowS)) / lengthM(setup);
  const number = -setup.waves * Math.floor(lengths + 0.5);
  const plain = crest * t + (number * setup.wave_cm) / 100;
  let x = plain;
  for (let step = 0; step < STEPS; step += 1) x = plain - outline(rows, x, t)[1] / k;
  return x;
}
