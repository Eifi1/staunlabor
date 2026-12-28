/**
 * The boat that is fastest while nobody pulls, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/rowing_surge.py` — the steady stroke of a sculler on a sliding seat, any moment of it, and its
 * figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders while the boat runs, and the drawing and the charts follow at once; a stroke is computed as a
 * whole, in 500 steps, and then played. A change to the model is made in Python first.
 */

const DRAG = 3.19;
const DRIVE_SHARE = 0.4;
const DRIVE_STEPS = 200;
const GLIDE_STEPS = 300;
const CLOSE_M_S = 1e-12;
const TURNS = 100;
const RACE_M = 2000;

/** The engine's `Setup`: crew and boat, kg; the crew's way in the boat, m; strokes a minute; the boat's mean speed, m/s. */
export interface Setup {
  crew_kg: number;
  hull_kg: number;
  travel_m: number;
  rate: number;
  speed_m_s: number;
}

/** The engine's `Moment`. */
export interface Moment {
  t_s: number;
  hull_m_s: number;
  crew_m_s: number;
  both_m_s: number;
  reach: number;
  way_m: number;
  pull_n: number;
}

/** The engine's `Run`: one stroke, and when the blades come out. */
export interface Run {
  moments: readonly Moment[];
  drive_s: number;
}

/** The engine's `Figures`. */
interface Figures {
  fastest_m_s: number;
  fastest_s: number;
  slowest_m_s: number;
  slowest_s: number;
  crew_fastest_m_s: number;
  crew_slowest_m_s: number;
  scatter_pct: number;
  surge_m_s: number;
  drag_w: number;
  steady_w: number;
  waste_pct: number;
  loss_pct: number;
  race_s: number;
}

function within(name: string, v: number, lowest: number, highest: number): void {
  if (!(Number.isFinite(v) && v >= lowest && v <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  within("crew_kg", s.crew_kg, 40, 120);
  within("hull_kg", s.hull_kg, 10, 100);
  within("travel_m", s.travel_m, 0, 0.7);
  within("rate", s.rate, 16, 44);
  within("speed_m_s", s.speed_m_s, 2.5, 6);
}

/** The crew's smooth way from 0 to 1 while `phase` goes from 0 to 1, and its slope. */
function slide(phase: number): [number, number] {
  const turn = 2 * Math.PI * phase;
  return [phase - Math.sin(turn) / (2 * Math.PI), 1 - Math.cos(turn)];
}

/** The running integral of `values` over `times`, by trapezes. */
function sums(times: readonly number[], values: readonly number[]): number[] {
  const out = [0];
  for (let i = 1; i < times.length; i++) {
    out.push(out[i - 1] + ((times[i] - times[i - 1]) * (values[i - 1] + values[i])) / 2);
  }
  return out;
}

const last = (values: readonly number[]) => values[values.length - 1];

/** The steady stroke of `s`. */
export function run(s: Setup): Run {
  checkSetup(s);
  const stroke = 60 / s.rate;
  const drive = DRIVE_SHARE * stroke;
  const glide = stroke - drive;
  const phases = Array.from({ length: DRIVE_STEPS }, (_, i) => i / DRIVE_STEPS);
  const back = Array.from({ length: GLIDE_STEPS + 1 }, (_, i) => i / GLIDE_STEPS);
  const times = [...phases.map((p) => drive * p), ...back.map((p) => drive + glide * p)];
  const reach = [...phases.map((p) => slide(p)[0]), ...back.map((p) => 1 - slide(p)[0])];
  const inside = [
    ...phases.map((p) => (s.travel_m / drive) * slide(p)[1]),
    ...back.map((p) => (-s.travel_m / glide) * slide(p)[1]),
  ];
  const pull = [...phases.map((p) => (Math.PI / (2 * drive)) * Math.sin(Math.PI * p)), ...back.map(() => 0)];
  const pushed = sums(times, pull);
  const mass = s.crew_kg + s.hull_kg;
  const share = s.crew_kg / mass;
  let hull = times.map(() => s.speed_m_s);
  let impulse = 0;
  for (let turn = 0; turn < TURNS; turn++) {
    const braked = sums(
      times,
      hull.map((v) => DRAG * v * v),
    );
    impulse = last(braked) / last(pushed);
    const rough = pushed.map((f, i) => (impulse * f - braked[i]) / mass - share * inside[i]);
    const lift = s.speed_m_s - last(sums(times, rough)) / stroke;
    const after = rough.map((v) => v + lift);
    const change = after.reduce((most, v, i) => Math.max(most, Math.abs(v - hull[i])), 0);
    hull = after;
    if (change < CLOSE_M_S) break;
  }
  const ways = sums(times, hull);
  const moments = times.map((t, i) => ({
    t_s: t,
    hull_m_s: hull[i],
    crew_m_s: hull[i] + inside[i],
    both_m_s: hull[i] + share * inside[i],
    reach: reach[i],
    way_m: ways[i],
    pull_n: impulse * pull[i],
  }));
  return { moments, drive_s: drive };
}

/** The moment `tS` into the stroke, between two steps in proportion; before the start and after the end the nearest. */
export function at(r: Run, tS: number): Moment {
  if (!Number.isFinite(tS)) throw new Error("t_s must be a number");
  const { moments } = r;
  // The first moment after `tS`.
  let low = 0;
  let high = moments.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (moments[middle].t_s <= tS) low = middle + 1;
    else high = middle;
  }
  if (low === 0) return moments[0];
  if (low === moments.length) return moments[moments.length - 1];
  const [a, b] = [moments[low - 1], moments[low]];
  const part = (tS - a.t_s) / (b.t_s - a.t_s);
  const between = (key: keyof Moment) => a[key] + (b[key] - a[key]) * part;
  return {
    t_s: between("t_s"),
    hull_m_s: between("hull_m_s"),
    crew_m_s: between("crew_m_s"),
    both_m_s: between("both_m_s"),
    reach: between("reach"),
    way_m: between("way_m"),
    pull_n: between("pull_n"),
  };
}

/** The page's numbers of the run `r` of `s`. */
export function figures(s: Setup, r: Run): Figures {
  const times = r.moments.map((m) => m.t_s);
  const whole = last(times);
  const fastest = r.moments.reduce((a, b) => (b.hull_m_s > a.hull_m_s ? b : a));
  const slowest = r.moments.reduce((a, b) => (b.hull_m_s < a.hull_m_s ? b : a));
  const crew = r.moments.map((m) => m.crew_m_s);
  const mean = s.speed_m_s;
  const squares = r.moments.map((m) => (m.hull_m_s - mean) ** 2);
  const cubes = r.moments.map((m) => m.hull_m_s ** 3);
  const drag = (DRAG * last(sums(times, cubes))) / whole;
  const steady = DRAG * mean ** 3;
  const even = Math.cbrt(drag / DRAG);
  return {
    fastest_m_s: fastest.hull_m_s,
    fastest_s: fastest.t_s,
    slowest_m_s: slowest.hull_m_s,
    slowest_s: slowest.t_s,
    crew_fastest_m_s: Math.max(...crew),
    crew_slowest_m_s: Math.min(...crew),
    scatter_pct: (100 * Math.sqrt(last(sums(times, squares)) / whole)) / mean,
    surge_m_s: Math.max(...r.moments.map((m) => m.hull_m_s - m.both_m_s)),
    drag_w: drag,
    steady_w: steady,
    waste_pct: 100 * (1 - steady / drag),
    loss_pct: 100 * (1 - mean / even),
    race_s: RACE_M / mean - RACE_M / even,
  };
}
