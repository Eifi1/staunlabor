/**
 * The spark in the nerve, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/nerve_impulse.py` — Hodgkin and
 * Huxley's membrane of 1952 at 18.5 °C in a chain of a hundred compartments
 * (a cable without myelin, nodes of Ranvier with it), stepped every 5 µs, the
 * gates exactly and the voltage by backward Euler; the run's trace and
 * profiles, the threshold by halving, the fibre's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader changes the stimulus and the second one's delay while
 * the pulse runs, and every setting is a run of some thousand steps; the
 * threshold is a dozen trials, once per kind of fibre. Not ported: the page's
 * start, which comes with the defaults, and Hodgkin and Huxley's own numbers,
 * which only the checks use. A change to the model is made in Python first.
 */

export const CAPACITY_UF = 1.0;
export const G_NA = 120.0;
export const G_K = 36.0;
export const G_LEAK = 0.3;
export const E_NA = 115.0;
export const E_K = -12.0;
export const E_LEAK = 10.613;
export const RATES_C = 6.3;
export const Q10 = 3.0;
export const TEMPERATURE_C = 18.5;
export const PHI = Q10 ** ((TEMPERATURE_C - RATES_C) / 10);
export const SQUID_UM = 476.0;
export const AXOPLASM_OHM_CM = 35.4;
export const SQUID_MEASURED_M_S = 21.2;
export const INTERNODE_PER_D = 100.0;
export const AXON_PER_D = 0.6;
export const NODE_UM = 1.0;
export const BOYD_KALU_M_S_PER_UM = 5.6;
export const TOUCH_UM = 10.0;
export const PAIN_UM = 1.0;
export const PATH_M = 1.0;
export const STEP_MS = 0.005;
export const GRID = 0.1;
export const COMPARTMENTS = 100;
export const STIMULATED = 5;
export const STIMULATED_NODES = 10;
export const NEAR = 30;
export const FAR = 70;
export const ELECTRODE = 60;
export const LEVEL_MV = 50.0;
export const PROFILE_EVERY = 5;
export const AFTER_MS = 6.0;
export const TRIAL_MS = 5.0;
export const DIED_MV = 1.0;
export const REFERENCE_MV = 40.0;
export const HALVINGS = 11;
export const MOST_MV = 100.0;
export const LEAST_UM = 0.1;
export const MOST_UM = 1000.0;
export const MOST_MYELIN_UM = 30.0;
export const LEAST_SECOND_MS = 0.2;
export const MOST_SECOND_MS = 20.0;

/** The engine's `Fibre`: the whole fibre's diameter, µm, and whether it has myelin. */
export interface Fibre {
  diameter_um: number;
  myelin: boolean;
}

/** The engine's `Stimulus`: the lift, mV, and a second as strong this many ms later, or none. */
export interface Stimulus {
  strength_mv: number;
  second_ms: number | null;
}

/** The engine's `NerveRun`. */
export interface NerveRun {
  myelin: boolean;
  stimulus: Stimulus;
  steps: number;
  end_ms: number;
  trace: number[];
  profiles: number[][];
  near_ms: number[];
  far_ms: number[];
  electrode_ms: number[];
  peak_mv: number;
  rise_v_s: number;
}

/** The engine's `NerveFigures`. */
export interface NerveFigures {
  spacing_mm: number;
  length_mm: number;
  speed_m_s: number;
  path_ms: number;
  node_us: number | null;
  space_mm: number | null;
  k_per_ms: number | null;
  threshold_mv: number;
  peak_mv: number;
  rise_v_s: number;
}

/** The engine's `Fibre.__post_init__`. */
function checkFibre(f: Fibre): void {
  const most = f.myelin ? MOST_MYELIN_UM : MOST_UM;
  if (!(Number.isFinite(f.diameter_um) && LEAST_UM <= f.diameter_um && f.diameter_um <= most))
    throw new Error(`a fibre is ${LEAST_UM} to ${most} µm across`);
}

/** The engine's `Stimulus.__post_init__`. */
function checkStimulus(s: Stimulus): void {
  if (!(Number.isFinite(s.strength_mv) && 0 <= s.strength_mv && s.strength_mv <= MOST_MV))
    throw new Error("a stimulus is 0 to 100 mV");
  const t = s.second_ms;
  if (t !== null && !(Number.isFinite(t) && LEAST_SECOND_MS <= t && t <= MOST_SECOND_MS))
    throw new Error("a second stimulus follows 0.2 to 20 ms later");
}

/** `x/(eˣ − 1)`, its limit 1 at naught. */
function xOverExpm1(x: number): number {
  return Math.abs(x) < 1e-6 ? 1 - x / 2 : x / Math.expm1(x);
}

/** `α_n, β_n, α_m, β_m, α_h, β_h` a millisecond at 6.3 °C for a depolarization `u`. */
export function rates(u: number): [number, number, number, number, number, number] {
  return [
    0.1 * xOverExpm1((10 - u) / 10),
    0.125 * Math.exp(-u / 80),
    xOverExpm1((25 - u) / 10),
    4 * Math.exp(-u / 18),
    0.07 * Math.exp(-u / 20),
    1 / (Math.exp((30 - u) / 10) + 1),
  ];
}

/** `m, h, n` at rest. */
export function resting(): [number, number, number] {
  const [an, bn, am, bm, ah, bh] = rates(0.0);
  return [am / (am + bm), ah / (ah + bh), an / (an + bn)];
}

/** `κ`: `1/Δx²` without myelin; `d/(4R₂·L·w·C_M)` between two nodes with it. */
export function couplingPerMs(myelin: boolean): number {
  if (!myelin) return 1 / (GRID * GRID);
  const perD = AXON_PER_D / (4 * AXOPLASM_OHM_CM * NODE_UM * 1e-4 * INTERNODE_PER_D * CAPACITY_UF * 1e-6);
  return perD / 1000;
}

/** `ℓ = √(a/(2R₂C_M)·1 ms)` of a fibre without myelin, mm. */
export function spaceUnitMm(diameterUm: number): number {
  const radiusCm = (diameterUm * 1e-4) / 2;
  return 10 * Math.sqrt((radiusCm * 1e3) / (2 * AXOPLASM_OHM_CM * CAPACITY_UF));
}

/** From one compartment to the next: a tenth of `ℓ`, or an internode. */
export function spacingMm(f: Fibre): number {
  if (f.myelin) return (INTERNODE_PER_D * f.diameter_um) / 1000;
  return GRID * spaceUnitMm(f.diameter_um);
}

type Chain = [number[], number[], number[], number[]];

/** One step of `STEP_MS` over the chain: the gates as with `u` held, then `u` by backward Euler. */
export function advance(u: number[], m: number[], h: number[], n: number[], kappa: number): Chain {
  const size = u.length;
  const dt = STEP_MS;
  const nm = new Array<number>(size).fill(0);
  const nh = new Array<number>(size).fill(0);
  const nn = new Array<number>(size).fill(0);
  const diag = new Array<number>(size).fill(0);
  const rhs = new Array<number>(size).fill(0);
  for (let k = 0; k < size; k++) {
    const [an, bn, am, bm, ah, bh] = rates(u[k]);
    const sm = am + bm;
    const sh = ah + bh;
    const sn = an + bn;
    nm[k] = am / sm + (m[k] - am / sm) * Math.exp(-dt * PHI * sm);
    nh[k] = ah / sh + (h[k] - ah / sh) * Math.exp(-dt * PHI * sh);
    nn[k] = an / sn + (n[k] - an / sn) * Math.exp(-dt * PHI * sn);
    const gNa = G_NA * nm[k] * nm[k] * nm[k] * nh[k];
    const n2 = nn[k] * nn[k];
    const gK = G_K * n2 * n2;
    const sides = (k > 0 ? 1 : 0) + (k < size - 1 ? 1 : 0);
    diag[k] = 1 + dt * kappa * sides + (dt * (gNa + gK + G_LEAK)) / CAPACITY_UF;
    rhs[k] = u[k] + (dt * (gNa * E_NA + gK * E_K + G_LEAK * E_LEAK)) / CAPACITY_UF;
  }
  const off = -dt * kappa;
  // Thomas's sweep: the chain's tridiagonal system, every off-diagonal `off`.
  for (let k = 1; k < size; k++) {
    const w = off / diag[k - 1];
    diag[k] -= w * off;
    rhs[k] -= w * rhs[k - 1];
  }
  const nu = new Array<number>(size).fill(0);
  nu[size - 1] = rhs[size - 1] / diag[size - 1];
  for (let k = size - 2; k >= 0; k--) nu[k] = (rhs[k] - off * nu[k + 1]) / diag[k];
  return [nu, nm, nh, nn];
}

/** The chain at rest. */
function start(): Chain {
  const [m0, h0, n0] = resting();
  const filled = (v: number) => new Array<number>(COMPARTMENTS).fill(v);
  return [filled(0.0), filled(m0), filled(h0), filled(n0)];
}

function lift(u: number[], myelin: boolean, strengthMv: number): void {
  for (let k = 0; k < (myelin ? STIMULATED_NODES : STIMULATED); k++) u[k] += strengthMv;
}

/** When `u` rose through `LEVEL_MV` in the `step`-th step; null if it did not. */
function passed(before: number, after: number, step: number): number | null {
  if (before < LEVEL_MV && LEVEL_MV <= after) return (step + (LEVEL_MV - before) / (after - before)) * STEP_MS;
  return null;
}

/** The chain from rest, lifted at its start (and again after `second_ms`), until `AFTER_MS` after the last. */
export function run(myelin: boolean, stimulus: Stimulus): NerveRun {
  checkStimulus(stimulus);
  let [u, m, h, n] = start();
  const kappa = couplingPerMs(myelin);
  const second = stimulus.second_ms === null ? null : Math.round(stimulus.second_ms / STEP_MS);
  const steps = Math.round(((stimulus.second_ms ?? 0.0) + AFTER_MS) / STEP_MS);
  lift(u, myelin, stimulus.strength_mv);
  const trace = [u[ELECTRODE]];
  const profiles = [u.slice()];
  const marks: [number, number[]][] = [
    [NEAR, []],
    [FAR, []],
    [ELECTRODE, []],
  ];
  let rise = 0.0;
  for (let step = 0; step < steps; step++) {
    if (step === second) lift(u, myelin, stimulus.strength_mv);
    const [nu, nm, nh, nn] = advance(u, m, h, n, kappa);
    for (const [k, times] of marks) {
      const at = passed(u[k], nu[k], step);
      if (at !== null) times.push(at);
    }
    rise = Math.max(rise, (nu[ELECTRODE] - u[ELECTRODE]) / STEP_MS);
    [u, m, h, n] = [nu, nm, nh, nn];
    trace.push(u[ELECTRODE]);
    if ((step + 1) % PROFILE_EVERY === 0) profiles.push(u.slice());
  }
  return {
    myelin,
    stimulus,
    steps,
    end_ms: steps * STEP_MS,
    trace,
    profiles,
    near_ms: marks[0][1],
    far_ms: marks[1][1],
    electrode_ms: marks[2][1],
    peak_mv: Math.max(...trace),
    rise_v_s: rise,
  };
}

/** The fibre `tMs` into the run, straight between the two profiles around it. */
export function profileAt(r: NerveRun, tMs: number): number[] {
  if (!Number.isFinite(tMs)) throw new Error("a moment is a finite time");
  const every = PROFILE_EVERY * STEP_MS;
  const last = r.profiles.length - 1;
  if (tMs <= 0) return r.profiles[0];
  if (tMs >= last * every) return r.profiles[last];
  const k = Math.floor(tMs / every);
  const w = (tMs - k * every) / every;
  const a = r.profiles[k];
  const b = r.profiles[k + 1];
  return a.map((v, i) => v + w * (b[i] - v));
}

/** Whether a stimulus of `strengthMv` sends a pulse past the far mark within `TRIAL_MS`. */
export function fires(myelin: boolean, strengthMv: number): boolean {
  let [u, m, h, n] = start();
  const kappa = couplingPerMs(myelin);
  lift(u, myelin, strengthMv);
  const steps = Math.round(TRIAL_MS / STEP_MS);
  for (let step = 0; step < steps; step++) {
    [u, m, h, n] = advance(u, m, h, n, kappa);
    if (u[FAR] >= LEVEL_MV) return true;
    if (Math.max(...u) < DIED_MV) return false;
  }
  return false;
}

const thresholds = new Map<boolean, number>();
const references = new Map<boolean, NerveRun>();

/** The weakest stimulus that fires, its bracket up to `REFERENCE_MV` halved `HALVINGS` times; once a kind. */
export function thresholdMv(myelin: boolean): number {
  const known = thresholds.get(myelin);
  if (known !== undefined) return known;
  let lo = 0.0;
  let hi = REFERENCE_MV;
  for (let k = 0; k < HALVINGS; k++) {
    const mid = (lo + hi) / 2;
    if (fires(myelin, mid)) hi = mid;
    else lo = mid;
  }
  thresholds.set(myelin, (lo + hi) / 2);
  return (lo + hi) / 2;
}

/** The run the fibre's figures are taken from, once a kind. */
export function reference(myelin: boolean): NerveRun {
  const known = references.get(myelin);
  if (known !== undefined) return known;
  const r = run(myelin, { strength_mv: REFERENCE_MV, second_ms: null });
  references.set(myelin, r);
  return r;
}

/** Compartments a millisecond between the near and the far mark. */
export function pacePerMs(myelin: boolean): number {
  const r = reference(myelin);
  return (FAR - NEAR) / (r.far_ms[0] - r.near_ms[0]);
}

/** The page's numbers for the fibre `f`: its speed scales the one chain run. */
export function figures(f: Fibre): NerveFigures {
  checkFibre(f);
  const pace = pacePerMs(f.myelin);
  const spacing = spacingMm(f);
  const speed = pace * spacing;
  const r = reference(f.myelin);
  return {
    spacing_mm: spacing,
    length_mm: (COMPARTMENTS - 1) * spacing,
    speed_m_s: speed,
    path_ms: (PATH_M * 1000) / speed,
    node_us: f.myelin ? 1000 / pace : null,
    space_mm: f.myelin ? null : spaceUnitMm(f.diameter_um),
    k_per_ms: f.myelin ? null : (pace * GRID) ** 2,
    threshold_mv: thresholdMv(f.myelin),
    peak_mv: r.peak_mv,
    rise_v_s: r.rise_v_s,
  };
}
