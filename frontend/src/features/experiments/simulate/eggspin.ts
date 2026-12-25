/**
 * The egg that will not stay stopped, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/egg_spin.py`: what the liquid takes on while the egg is turned and
 * keeps while it is held, the speed it gives back to the shell, and the whole run stepped layer by
 * layer, held to it by `simulate.test.ts`.
 *
 * Why here: the charts follow the sliders, and the drawing asks for a moment sixty times a second
 * (`momentAt`, which only the drawing needs and the engine does not have). Not ported: the shell's share and
 * the paper's viscosity, which the page takes from the ratio below and from the defaults. A change to the
 * model is made in Python first.
 */

export const SPEED_RAD_S = 8.0;
const DENSITY_KG_M3 = 1037.0;
const SHELL_PART = 0.105;
export const MEASURED: readonly (readonly [number, number])[] = [
  [0.1, 0.611],
  [0.1, 0.592],
  [0.133, 0.545],
  [0.133, 0.555],
  [0.15, 0.556],
  [0.2, 0.473],
  [0.217, 0.442],
  [0.233, 0.419],
  [0.267, 0.398],
  [0.317, 0.349],
  [0.367, 0.346],
  [0.417, 0.264],
  [0.433, 0.254],
  [0.517, 0.229],
];

export const BEFORE_S = [0.1, 30.0] as const;
export const HOLD_S = [0.02, 2.0] as const;
export const VISCOSITIES_PA_S = [0.01, 10.0] as const;
export const RADIUS_M = [0.01, 0.08] as const;

export const FREE_S = 3.0;
const LAYERS = 60;
const STEPS = 120;
export const RINGS: readonly number[] = [0.15, 0.35, 0.55, 0.75, 0.92];

const TERMS = 40;
const SHORT = 0.005;

/** The engine's `Egg`: turned for so long, held for so long, the liquid's viscosity, the ball's radius. */
export interface Egg {
  before_s: number;
  hold_s: number;
  viscosity_pa_s: number;
  radius_m: number;
}

/** The engine's `Egg.__post_init__`: the same bounds, the same refusals. */
function checkEgg(egg: Egg): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the turning before", egg.before_s, BEFORE_S],
    ["the hold", egg.hold_s, HOLD_S],
    ["the viscosity", egg.viscosity_pa_s, VISCOSITIES_PA_S],
    ["the radius", egg.radius_m, RADIUS_M],
  ];
  for (const [name, value, [low, high]] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
}

const ROOTS: readonly number[] = Array.from({ length: TERMS }, (_, k) => {
  const near = (k + 1.5) * Math.PI;
  let x = near - 1 / near;
  for (let i = 0; i < 6; i += 1) x -= (Math.sin(x) - x * Math.cos(x)) / (x * Math.sin(x));
  return x;
});

function left(tau: number): number {
  if (tau < SHORT) {
    const root = Math.sqrt(tau / Math.PI);
    return 1 - 5 * (2 * root - 2 * tau + (4 * tau * root) / 3 + (tau * tau) / 2 + (8 * tau * tau * root) / 15);
  }
  return ROOTS.reduce((sum, x) => sum + (10 / (x * x)) * Math.exp(-x * x * tau), 0);
}

const paceOf = (egg: Egg) => egg.viscosity_pa_s / DENSITY_KG_M3 / egg.radius_m ** 2;

const SHELL_RATIO = ((2 / 3 / (2 / 5)) * SHELL_PART) / (1 - SHELL_PART);

/** The engine's `EggspinFigures`. */
export interface EggspinFigures {
  spun: number;
  kept: number;
  back: number;
  end_rad_s: number;
  layer: number;
  fade_s: number;
  full_j: number;
  end_j: number;
}

export function figures(egg: Egg): EggspinFigures {
  checkEgg(egg);
  const pace = paceOf(egg);
  const held = pace * egg.hold_s;
  const kept = left(held) - left(held + pace * egg.before_s);
  const back = kept / (1 + SHELL_RATIO);
  const inertia = ((8 * Math.PI) / 15) * DENSITY_KG_M3 * egg.radius_m ** 5;
  return {
    spun: 1 - left(pace * egg.before_s),
    kept,
    back,
    end_rad_s: back * SPEED_RAD_S,
    layer: Math.min(1, Math.sqrt(held)),
    fade_s: 1 / (ROOTS[0] ** 2 * pace),
    full_j: (inertia * SPEED_RAD_S ** 2) / 2,
    end_j: (inertia * (1 + SHELL_RATIO) * (back * SPEED_RAD_S) ** 2) / 2,
  };
}

/** The engine's `Moment`: seconds since the stop, the speeds over the speed before it, the angles turned. */
export interface Moment {
  t_s: number;
  shell: number;
  liquid: number;
  shell_rad: number;
  rings_rad: readonly number[];
}

/** The engine's `_Liquid`: the layers and the shell, stepped in time over R²/ν. */
class Liquid {
  private readonly middles: number[];
  private readonly inertia: number[];
  private readonly drag: number[];
  private speeds: number[] = new Array<number>(LAYERS).fill(0);
  shell = 0;

  constructor() {
    const faces = Array.from({ length: LAYERS + 1 }, (_, i) => 1 - (1 - i / LAYERS) ** 2);
    this.middles = Array.from({ length: LAYERS }, (_, i) => (faces[i] + faces[i + 1]) / 2);
    this.inertia = Array.from({ length: LAYERS }, (_, i) => faces[i + 1] ** 5 - faces[i] ** 5);
    this.drag = [0];
    for (let i = 1; i < LAYERS; i += 1) {
      this.drag.push((5 * faces[i] ** 4) / (this.middles[i] - this.middles[i - 1]));
    }
    this.drag.push(5 / (1 - this.middles[LAYERS - 1]));
  }

  step(dt: number, held: boolean, share: number): void {
    const { drag, inertia } = this;
    const w = [...this.speeds, this.shell];
    const torque = new Array<number>(LAYERS + 2).fill(0);
    for (let i = 1; i <= LAYERS; i += 1) torque[i] = drag[i] * (w[i] - w[i - 1]);
    const middle: number[] = [];
    const above: number[] = [];
    const right: number[] = [];
    for (let i = 0; i <= LAYERS; i += 1) {
      const fixed = i === LAYERS && held;
      const mass = i < LAYERS ? inertia[i] : SHELL_RATIO;
      const inner = fixed ? 0 : share * dt * drag[i];
      const outer = i < LAYERS ? share * dt * drag[i + 1] : 0;
      middle.push(fixed ? 1 : mass + inner + outer);
      above.push(-outer);
      right.push(fixed ? this.shell : mass * w[i] + (1 - share) * dt * (torque[i + 1] - torque[i]));
      if (i > 0) {
        const factor = -inner / middle[i - 1];
        middle[i] -= factor * above[i - 1];
        right[i] -= factor * right[i - 1];
      }
    }
    w[LAYERS] = right[LAYERS] / middle[LAYERS];
    for (let i = LAYERS - 1; i >= 0; i -= 1) w[i] = (right[i] - above[i] * w[i + 1]) / middle[i];
    this.speeds = w.slice(0, LAYERS);
    this.shell = w[LAYERS];
  }

  mean(): number {
    return this.speeds.reduce((sum, w, i) => sum + w * this.inertia[i], 0);
  }

  at(place: number): number {
    const { middles, speeds } = this;
    if (place <= middles[0]) return speeds[0];
    const found = middles.findIndex((m) => m >= place);
    const i = found === -1 ? LAYERS : found;
    const outer = i < LAYERS ? middles[i] : 1;
    const speed = i < LAYERS ? speeds[i] : this.shell;
    const part = (place - middles[i - 1]) / (outer - middles[i - 1]);
    return speeds[i - 1] + part * (speed - speeds[i - 1]);
  }
}

export function spin(egg: Egg): Moment[] {
  checkEgg(egg);
  const pace = paceOf(egg);
  const liquid = new Liquid();
  const out: Moment[] = [];
  let shellRad = 0;
  let rings = RINGS.map(() => 0);
  const parts: [number, number, number | null][] = [
    [-egg.before_s, egg.before_s, 1],
    [0, egg.hold_s, 0],
    [egg.hold_s, FREE_S, null],
  ];
  const note = (t: number) =>
    out.push({ t_s: t, shell: liquid.shell, liquid: liquid.mean(), shell_rad: shellRad, rings_rad: rings });
  for (const [start, length, shell] of parts) {
    if (shell !== null) liquid.shell = shell;
    let speeds = RINGS.map((r) => liquid.at(r));
    note(start);
    for (let j = 1; j <= STEPS; j += 1) {
      const dt = (length * (j * j - (j - 1) ** 2)) / STEPS ** 2;
      const was = liquid.shell;
      liquid.step(pace * dt, shell !== null, j <= 4 ? 1 : 0.5);
      const now = RINGS.map((r) => liquid.at(r));
      const turn = (SPEED_RAD_S * dt) / 2;
      shellRad += turn * (was + liquid.shell);
      const before = speeds;
      rings = rings.map((a, k) => a + turn * (before[k] + now[k]));
      speeds = now;
      note(start + (length * j * j) / STEPS ** 2);
    }
  }
  return out;
}

/** The run at `t` seconds since the stop, straight between its steps; its ends beyond them. */
export function momentAt(run: readonly Moment[], t: number): Moment {
  let low = 0;
  let high = run.length - 1;
  if (t <= run[low].t_s) return run[low];
  if (t >= run[high].t_s) return run[high];
  while (high - low > 1) {
    const mid = (low + high) >> 1;
    if (run[mid].t_s <= t) low = mid;
    else high = mid;
  }
  const [a, b] = [run[low], run[high]];
  const part = (t - a.t_s) / (b.t_s - a.t_s);
  const mix = (x: number, y: number) => x + part * (y - x);
  return {
    t_s: t,
    shell: mix(a.shell, b.shell),
    liquid: mix(a.liquid, b.liquid),
    shell_rad: mix(a.shell_rad, b.shell_rad),
    rings_rad: a.rings_rad.map((x, k) => mix(x, b.rings_rad[k])),
  };
}
