/**
 * The blow in the water pipe, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/water_hammer.py` (the surge, the run by the method of characteristics with its gaps,
 * and the page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the reader sets the tap's time and the pipe, and the whole run follows at once. A change to the model is made in
 * Python first.
 */

const RHO = 998.0;
const K_PA = 2.2e9;
export const VAPOUR_BAR = -0.99;
export const MATERIALS = ["copper", "steel", "pvc", "pe"] as const;
export type PipeMaterial = (typeof MATERIALS)[number];
const MODULUS_PA: Record<PipeMaterial, number> = { copper: 120e9, steel: 200e9, pvc: 3e9, pe: 0.75e9 };
export const REACHES = 32;
const ROUNDS = 12;

type Ends = [number, number];
/** The settings' ends, as the engine's `BOUNDS`. */
export const BOUNDS: Record<Exclude<keyof Pipe, "material">, Ends> = {
  length_m: [3, 50],
  bore_mm: [8, 100],
  wall_mm: [0.5, 10],
  speed_m_s: [0.1, 3],
  close_ms: [1, 500],
  main_bar: [1, 10],
};

/** The engine's `Pipe`: its wall's material, length, bore and wall, the water's speed, the tap's time and the main. */
export interface Pipe {
  material: PipeMaterial;
  length_m: number;
  bore_mm: number;
  wall_mm: number;
  speed_m_s: number;
  close_ms: number;
  main_bar: number;
}

/** The engine's `Run`: pressure and flow at the nodes from the main to the tap, step by step, and the gap at the tap. */
export interface Run {
  step_ms: number;
  bar: number[][];
  flow: number[][];
  gap_mm: number[];
}

/** The engine's `HammerFigures`. */
export interface HammerFigures {
  wave_m_s: number;
  round_ms: number;
  surge_bar: number;
  force_n: number;
  highest_bar: number;
  gap_mm: number;
}

/** The engine's `Pipe.__post_init__`: the same bounds, the same refusals. */
function checkPipe(pipe: Pipe): void {
  if (!MATERIALS.includes(pipe.material)) throw new Error("a pipe is of copper, steel, pvc or pe");
  for (const name of Object.keys(BOUNDS) as (keyof typeof BOUNDS)[]) {
    const [low, high] = BOUNDS[name];
    const value = pipe[name];
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
}

function waveMS(pipe: Pipe): number {
  const give = (K_PA * pipe.bore_mm) / (MODULUS_PA[pipe.material] * pipe.wall_mm);
  return Math.sqrt(K_PA / RHO / (1 + give));
}

/** How far the pressure at the tap rises while it shuts, bar. */
export function surgeBar(pipe: Pipe): number {
  const c = waveMS(pipe);
  const late = (2 * pipe.length_m) / c / (pipe.close_ms / 1000);
  return (RHO * c * pipe.speed_m_s * Math.min(1, late)) / 1e5;
}

/** The method of characteristics from the running water on. */
export function simulate(pipe: Pipe): Run {
  checkPipe(pipe);
  const c = waveMS(pipe);
  const n = REACHES;
  const { main_bar: main } = pipe;
  const worth = (RHO * c) / 1e5;
  const dt = pipe.length_m / c / n;
  const steps = Math.ceil((pipe.close_ms / 1000 + (ROUNDS * 2 * pipe.length_m) / c) / dt);
  let bar = new Array<number>(n + 1).fill(main);
  let left = new Array<number>(n + 1).fill(pipe.speed_m_s);
  let right = left;
  let gap = new Array<number>(n + 1).fill(0);
  const run: Run = { step_ms: dt * 1000, bar: [bar], flow: [left], gap_mm: [0] };
  for (let k = 1; k <= steps; k++) {
    const out = pipe.speed_m_s * Math.max(0, 1 - (k * dt * 1000) / pipe.close_ms);
    const back = (main - bar[1]) / worth + left[1];
    const newBar = [main];
    const newLeft = [back];
    const newRight = [back];
    const newGap = [0];
    for (let i = 1; i <= n; i++) {
      const plus = bar[i - 1] + worth * right[i - 1];
      const minus = i === n ? plus - 2 * worth * out : bar[i + 1] - worth * left[i + 1];
      let p = (plus + minus) / 2;
      let before = (plus - minus) / 2 / worth;
      let behind = before;
      let wide = 0;
      if (gap[i] > 0 || p < VAPOUR_BAR) {
        const tornBefore = (plus - VAPOUR_BAR) / worth;
        const tornBehind = i === n ? out : (VAPOUR_BAR - minus) / worth;
        wide = Math.max(0, gap[i] + (tornBehind - tornBefore) * dt * 1000);
        if (wide > 0) [p, before, behind] = [VAPOUR_BAR, tornBefore, tornBehind];
      }
      newBar.push(p);
      newLeft.push(before);
      newRight.push(behind);
      newGap.push(wide);
    }
    [bar, left, right, gap] = [newBar, newLeft, newRight, newGap];
    run.bar.push(bar);
    run.flow.push(left);
    run.gap_mm.push(gap[n]);
  }
  return run;
}

/** The page's numbers for `pipe` and its run. */
export function figures(pipe: Pipe, run: Run): HammerFigures {
  const c = waveMS(pipe);
  const surge = surgeBar(pipe);
  return {
    wave_m_s: c,
    round_ms: (2000 * pipe.length_m) / c,
    surge_bar: surge,
    force_n: surge * 1e5 * Math.PI * (pipe.bore_mm / 2000) ** 2,
    highest_bar: run.bar.reduce((most, bar) => Math.max(most, bar[REACHES]), -Infinity),
    gap_mm: run.gap_mm.reduce((most, gap) => Math.max(most, gap), 0),
  };
}
