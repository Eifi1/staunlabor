/**
 * The milk drives on, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/tank_sloshing.py` — the milk in the
 * braking lorry picture by picture, where it comes to rest, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the drawing and the charts follow every slider. A change to the model is made in Python first.
 */

export const G = 9.81;
export const LENGTH_M = 7.55;
export const RADIUS_M = 1.015;
const SECTION_M2 = Math.PI * RADIUS_M ** 2;
const DENSITY_T_M3 = 1;
const SLOT_M_S = 30;
export const CELLS = 96;
const TABLE = 512;
const SLICES = 200;
const DRY_M2 = 1e-6;
export const FRAME_S = 0.1;
const AFTER_S = 10;

/** The engine's `Setup`: the share of the tank that is filled, the braking, m/s², the speed, km/h, and the chambers. */
export interface Setup {
  fill: number;
  brake_m_s2: number;
  speed_km_h: number;
  chambers: number;
}

/** The engine's `Rest`. */
interface Rest {
  middle_m: number;
  shift_m: number;
  moved_tm: number;
}

/** The engine's `Figures`. */
interface Figures {
  mass_t: number;
  period_s: number | null;
  solid_kn: number;
  stop_s: number;
  end_s: number;
}

/** The engine's `Frame`. */
interface Frame {
  push_kn: number;
  shift_m: number;
  levels_m: number[];
}

/** The engine's `Run`. */
export interface Run {
  frames: Frame[];
  peak_kn: number;
}

interface Table {
  slot: number;
  top: number;
  section: number;
  levels: number[];
  pressures: number[];
}

function within(name: string, v: number, lowest: number, highest: number): void {
  if (!(Number.isFinite(v) && v >= lowest && v <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!(s.fill === 1 || (s.fill >= 0.1 && s.fill <= 0.95))) throw new Error("fill must be 0.1 to 0.95, or 1");
  within("brake_m_s2", s.brake_m_s2, 1, 6);
  within("speed_km_h", s.speed_km_h, 20, 80);
  if (![1, 2, 3, 4].includes(s.chambers)) throw new Error("chambers must be 1, 2, 3 or 4");
}

function sectionOf(level: number): number {
  const y = Math.min(Math.max(level, 0), 2 * RADIUS_M);
  const below = RADIUS_M - y;
  const angle = Math.acos(Math.min(Math.max(below / RADIUS_M, -1), 1));
  return RADIUS_M ** 2 * angle - below * Math.sqrt(y * (2 * RADIUS_M - y));
}

function levelOf(section: number, top: number): number {
  let [low, high] = [0, top];
  for (let k = 0; k < 60; k += 1) {
    const middle = (low + high) / 2;
    if (sectionOf(middle) < section) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

let kept: Table | null = null;

/** The engine's `_table`: reckoned once, looked up a million times. */
function table(): Table {
  if (kept) return kept;
  const slot = (G * SECTION_M2) / SLOT_M_S ** 2;
  const top = RADIUS_M + Math.sqrt(RADIUS_M ** 2 - slot ** 2 / 4);
  const section = sectionOf(top);
  const levels = Array.from({ length: TABLE + 1 }, (_, k) => levelOf((section * k) / TABLE, top));
  const pressures = levels.map(
    (y, k) => G * (((section * k) / TABLE) * (y - RADIUS_M) + (2 / 3) * (y * (2 * RADIUS_M - y)) ** 1.5),
  );
  kept = { slot, top, section, levels, pressures };
  return kept;
}

/** To a filled section: the level, the pressure on a wall there and how fast a wave runs, into `out` from `at` on. */
function stateInto(out: Float64Array, at: number, filled: number, tab: Table): void {
  if (filled >= tab.section) {
    const over = (filled - tab.section) / tab.slot;
    out[at] = tab.top;
    out[at + 1] = tab.pressures[TABLE] + G * (tab.section * over + (tab.slot * over * over) / 2);
    out[at + 2] = SLOT_M_S;
    return;
  }
  const place = (filled / tab.section) * TABLE;
  const k = Math.trunc(place);
  const part = place - k;
  const y = tab.levels[k] + part * (tab.levels[k + 1] - tab.levels[k]);
  const width = Math.max(2 * Math.sqrt(y * (2 * RADIUS_M - y)), tab.slot);
  out[at] = y;
  out[at + 1] = tab.pressures[k] + part * (tab.pressures[k + 1] - tab.pressures[k]);
  out[at + 2] = Math.min(SLOT_M_S, Math.sqrt((G * filled) / width));
}

/** The milk at rest in the evenly braking lorry. */
export function rest(s: Setup): Rest {
  checkSetup(s);
  const length = LENGTH_M / s.chambers;
  const slope = s.brake_m_s2 / G;
  if (s.fill === 1) return { middle_m: 2 * RADIUS_M + (slope * length) / 2, shift_m: 0, moved_tm: 0 };
  const places = Array.from({ length: SLICES }, (_, i) => ((i + 0.5) / SLICES - 0.5) * length);
  let [low, high] = [-slope * length, 2 * RADIUS_M + slope * length];
  for (let k = 0; k < 50; k += 1) {
    const middle = (low + high) / 2;
    const held = places.reduce((sum, x) => sum + sectionOf(middle + slope * x), 0);
    if (held < s.fill * SECTION_M2 * SLICES) low = middle;
    else high = middle;
  }
  const level = (low + high) / 2;
  const shift = places.reduce((sum, x) => sum + x * sectionOf(level + slope * x), 0) / (SLICES * s.fill * SECTION_M2);
  return { middle_m: level, shift_m: shift, moved_tm: figures(s).mass_t * shift };
}

/** The milk's mass and beat, and when the lorry stands. */
export function figures(s: Setup): Figures {
  checkSetup(s);
  const mass = DENSITY_T_M3 * s.fill * SECTION_M2 * LENGTH_M;
  const stop = s.speed_km_h / 3.6 / s.brake_m_s2;
  const state = new Float64Array(3);
  stateInto(state, 0, s.fill * SECTION_M2, table());
  return {
    mass_t: mass,
    period_s: s.fill === 1 ? null : (2 * LENGTH_M) / s.chambers / state[2],
    solid_kn: mass * s.brake_m_s2,
    stop_s: stop,
    end_s: stop + AFTER_S,
  };
}

/** One chamber's milk, the engine's `_Chamber`: the filled section and the flow in each piece, and room for one step's reckoning. */
class Chamber {
  readonly count: number;
  readonly dx = LENGTH_M / CELLS;
  readonly sections: Float64Array;
  private readonly flows: Float64Array;
  private readonly speeds: Float64Array;
  private readonly states: Float64Array;
  private readonly filled: Float64Array;
  private readonly pushed: Float64Array;
  /** What the last step pushed the walls with, times its time. */
  impulse = 0;

  constructor(s: Setup) {
    this.count = CELLS / s.chambers;
    this.sections = new Float64Array(this.count).fill(s.fill * SECTION_M2);
    this.flows = new Float64Array(this.count);
    this.speeds = new Float64Array(this.count);
    this.states = new Float64Array(3 * this.count);
    this.filled = new Float64Array(this.count + 1);
    this.pushed = new Float64Array(this.count + 1);
  }

  /** The longest step the fastest wave allows, once every piece's state is known. */
  private longest(): number {
    const tab = table();
    let fastest = 0;
    for (let i = 0; i < this.count; i += 1) {
      stateInto(this.states, 3 * i, this.sections[i], tab);
      this.speeds[i] = this.flows[i] / this.sections[i];
      fastest = Math.max(fastest, Math.abs(this.speeds[i]) + this.states[3 * i + 2]);
    }
    return (0.8 * this.dx) / fastest;
  }

  /** What passes from piece to piece: the milk, and its push. */
  private pass(): void {
    const { count, sections, flows, speeds, states } = this;
    for (let i = 0; i <= count; i += 1) {
      const left = Math.max(i - 1, 0);
      const right = Math.min(i, count - 1);
      const back = i === 0 ? -1 : 1;
      const on = i === count ? -1 : 1;
      const [ql, qr] = [back * flows[left], on * flows[right]];
      const [ul, ur] = [back * speeds[left], on * speeds[right]];
      const [cl, cr] = [states[3 * left + 2], states[3 * right + 2]];
      const s0 = Math.min(ul - cl, ur - cr, 0);
      const s1 = Math.max(ul + cl, ur + cr, 0);
      const fl = ql * ul + states[3 * left + 1];
      const fr = qr * ur + states[3 * right + 1];
      this.filled[i] = (s1 * ql - s0 * qr + s0 * s1 * (sections[right] - sections[left])) / (s1 - s0);
      this.pushed[i] = (s1 * fl - s0 * fr + s0 * s1 * (qr - ql)) / (s1 - s0);
    }
  }

  /** One step no longer than `longest`, the lorry braking for `braking` more; how long it was. */
  step(longest: number, braking: number, brake: number): number {
    const dt = Math.min(this.longest(), longest);
    this.pass();
    const { count, dx, sections, flows, filled, pushed } = this;
    const gained = Math.max(0, Math.min(braking, dt)) * brake;
    for (let i = 0; i < count; i += 1) {
      flows[i] += (dt / dx) * (pushed[i] - pushed[i + 1]) + gained * sections[i];
      sections[i] += (dt / dx) * (filled[i] - filled[i + 1]);
      if (sections[i] < DRY_M2) {
        sections[i] = DRY_M2;
        flows[i] = 0;
      }
    }
    this.impulse = dt * (pushed[count] - pushed[0]);
    return dt;
  }

  /** The moment as a picture, with the push of the time since the last one. */
  picture(impulse: number, chambers: number): Frame {
    const middle = (this.count - 1) / 2;
    const tab = table();
    const state = new Float64Array(3);
    let [ahead, all] = [0, 0];
    const levels: number[] = [];
    this.sections.forEach((a, i) => {
      ahead += (i - middle) * a;
      all += a;
      stateInto(state, 0, a, tab);
      levels.push(state[0]);
    });
    return {
      push_kn: (DENSITY_T_M3 * chambers * impulse) / FRAME_S,
      shift_m: (ahead * this.dx) / all,
      levels_m: Array.from({ length: chambers }, () => levels).flat(),
    };
  }
}

/** A full tank: nothing moves, and the milk pushes as a solid load does. */
function full(solid: number, stop: number, count: number): Frame[] {
  const levels = new Array<number>(CELLS).fill(2 * RADIUS_M);
  return Array.from({ length: count + 1 }, (_, k) => {
    const braked = k === 0 ? 0 : Math.max(0, Math.min(stop - (k - 1) * FRAME_S, FRAME_S));
    return { push_kn: (solid * braked) / FRAME_S, shift_m: 0, levels_m: levels };
  });
}

/** The milk from the first touch of the brake to ten seconds after the stop, a picture every `FRAME_S`. */
export function run(s: Setup): Run {
  const f = figures(s);
  const count = Math.ceil(f.end_s / FRAME_S);
  const done = (frames: Frame[]): Run => ({ frames, peak_kn: Math.max(...frames.map((frame) => frame.push_kn)) });
  if (s.fill === 1) return done(full(f.solid_kn, f.stop_s, count));
  const chamber = new Chamber(s);
  const frames = [chamber.picture(0, s.chambers)];
  for (let k = 0; k < count; k += 1) {
    let left = FRAME_S;
    let impulse = 0;
    while (left > 0) {
      left -= chamber.step(left, f.stop_s - (k * FRAME_S + FRAME_S - left), s.brake_m_s2);
      impulse += chamber.impulse;
    }
    frames.push(chamber.picture(impulse, s.chambers));
  }
  return done(frames);
}

/** The picture `t` seconds after the brake was touched, between the two of the run it lies between. */
export function at(done: Run, t: number): Frame {
  const last = done.frames.length - 1;
  const place = Math.min(Math.max(t / FRAME_S, 0), last);
  const k = Math.min(Math.floor(place), last - 1);
  const [before, after] = [done.frames[k], done.frames[k + 1]];
  const between = (a: number, b: number) => a + (place - k) * (b - a);
  return {
    push_kn: between(before.push_kn, after.push_kn),
    shift_m: between(before.shift_m, after.shift_m),
    levels_m: before.levels_m.map((level, i) => between(level, after.levels_m[i])),
  };
}
