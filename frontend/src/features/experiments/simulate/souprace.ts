/**
 * The race of the rolling bodies, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/rolling_race.py` — the shares of the ball, the
 * cylinder, the ring and the can, the liquid's drag as the sum over its poles, way, speed and
 * arrival, how far the soup turns along, the grip the ramp needs and the viscosity that ties
 * the can with another — held to it by `simulate.test.ts`.
 *
 * Why here: the reader starts the race again and again with other soups, and the drawing asks
 * for every body's place at every frame. Closed forms, no time loop. The engine keeps its sums
 * by their arguments; here the drag is kept with its setup, which the page never changes in place.
 */

const G0 = 9.80665;
const BETAS = { ball: 2 / 5, cylinder: 1 / 2, ring: 1.0 } as const;
export const RACERS = ["ball", "cylinder", "ring", "can"] as const;
export const CONTENTS = ["free", "liquid", "solid"] as const;
const POLES = 100;
export const ANGLE_DEG = [1.0, 30.0] as const;
export const LENGTH_M = [0.5, 5.0] as const;
export const VISCOSITY_MM2_S = [1.0, 100_000.0] as const;

export type Racer = (typeof RACERS)[number];
export type Contents = (typeof CONTENTS)[number];

/** The engine's `Setup`: the ramp, the size of the three solid bodies, the can and what is in it. */
export interface Setup {
  angle_deg: number;
  length_m: number;
  size_m: number;
  can_radius_m: number;
  side_kg: number;
  lids_kg: number;
  soup_kg: number;
  contents: Contents;
  viscosity_mm2_s: number;
}

/** The engine's `Finish`: one racer at the foot. */
interface Finish {
  who: Racer;
  time_s: number;
  speed_m_s: number;
  forward: number;
}

/** The engine's `Figures`, the quickest first. */
export interface SoupraceFigures {
  finishes: Finish[];
  drop_m: number;
  can_start: number;
  can_foot: number;
  can_end: number;
  grip: number;
}

const within = (v: number, low: number, high: number) => Number.isFinite(v) && v >= low && v <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!within(s.angle_deg, ...ANGLE_DEG)) throw new Error("the ramp is 1 to 30 degrees steep");
  if (!within(s.length_m, ...LENGTH_M)) throw new Error("the ramp is 0.5 to 5 m long");
  if (!(within(s.size_m, 0.005, 0.2) && within(s.can_radius_m, 0.005, 0.2))) {
    throw new Error("the bodies have a radius of 5 mm to 20 cm");
  }
  if (!(within(s.side_kg, 0, 5) && within(s.lids_kg, 0, 5))) {
    throw new Error("the can's side and its lids weigh naught to 5 kg");
  }
  if (!within(s.soup_kg, 0.01, 5)) throw new Error("the can holds 10 g to 5 kg");
  if (!CONTENTS.includes(s.contents)) throw new Error(`the contents are one of ${CONTENTS.join(", ")}`);
  if (!within(s.viscosity_mm2_s, ...VISCOSITY_MM2_S)) throw new Error("the viscosity is 1 to 100000 mm²/s");
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const solidShare = (beta: number) => 1 / (1 + beta);
const pull = (s: Setup) => G0 * Math.sin(radians(s.angle_deg));
const canKg = (s: Setup) => s.side_kg + s.lids_kg + s.soup_kg;
const steelInertiaKg = (s: Setup) => s.side_kg + s.lids_kg / 2;
const startShare = (s: Setup) => canKg(s) / (canKg(s) + steelInertiaKg(s));
const endShare = (s: Setup) => canKg(s) / (canKg(s) + steelInertiaKg(s) + s.soup_kg / 2);

/** `J₂(k)/J₁(k)` by the recurrence from far up. */
function besselRatio(k: number): number {
  let ratio = 0;
  for (let n = Math.floor(k) + 40; n > 0; n--) ratio = 1 / ((2 * (n + 1)) / k - ratio);
  return ratio;
}

/** What is kept by its number, cleared when a dragged slider has filled it. */
function kept<T>(make: (key: number) => T): (key: number) => T {
  const known = new Map<number, T>();
  return (key) => {
    let value = known.get(key);
    if (value === undefined) {
      value = make(key);
      if (known.size > 200) known.clear();
      known.set(key, value);
    }
    return value;
  };
}

/** The roots of `κ·k + J₂(k)/J₁(k) = 0`, each halved out of `(nπ, nπ + π/2)`. */
const roots = kept((kappa: number): number[] => {
  if (!(Number.isFinite(kappa) && kappa >= 0.5)) throw new Error("κ is a half or more");
  return Array.from({ length: POLES }, (_, i) => {
    let low = (i + 1) * Math.PI;
    let high = (i + 1.5) * Math.PI;
    for (;;) {
      const mid = 0.5 * (low + high);
      if (mid <= low || mid >= high) return low;
      if (1 / besselRatio(mid) + 1 / (kappa * mid) > 0) low = mid;
      else high = mid;
    }
  });
});

interface Drag {
  kappa: number;
  aEnd: number;
  lead: number;
  spreadS: number;
  poles: { a: number; rate: number }[];
}

const drags = new WeakMap<Setup, Drag>();

function dragOf(s: Setup): Drag {
  const known = drags.get(s);
  if (known) return known;
  const soup = s.soup_kg;
  const heavy = canKg(s) + steelInertiaKg(s);
  const force = canKg(s) * pull(s);
  const kappa = heavy / (2 * soup);
  const spreadS = s.can_radius_m ** 2 / (s.viscosity_mm2_s * 1e-6);
  const poles = roots(kappa).map((k) => ({
    a: (force * spreadS) / (soup * k * k * (1 + 4 * kappa + (kappa * k) ** 2)),
    rate: (k * k) / spreadS,
  }));
  const lead = (force * soup * spreadS) / (48 * (heavy + soup / 2) ** 2);
  const drag = { kappa, aEnd: force / (heavy + soup / 2), lead, spreadS, poles };
  drags.set(s, drag);
  return drag;
}

function timeOk(t: number): void {
  if (!(Number.isFinite(t) && t >= 0)) throw new Error("the time is naught or more");
}

/** The share where it stays the same all the way; `null` for a can of liquid. */
function steadyShare(s: Setup, who: Racer): number | null {
  if (who !== "can") return solidShare(BETAS[who]);
  if (s.contents === "liquid") return null;
  return s.contents === "free" ? startShare(s) : endShare(s);
}

export function wayM(s: Setup, who: Racer, t: number): number {
  timeOk(t);
  const share = steadyShare(s, who);
  if (share !== null) return (share * pull(s) * t * t) / 2;
  const d = dragOf(s);
  let late = 0;
  for (const { a, rate } of d.poles) late += (a * -Math.expm1(-rate * t)) / rate;
  return Math.max(0, (d.aEnd * t * t) / 2 + d.lead * t - late);
}

function speedMS(s: Setup, who: Racer, t: number): number {
  timeOk(t);
  const share = steadyShare(s, who);
  if (share !== null) return share * pull(s) * t;
  const d = dragOf(s);
  let late = 0;
  for (const { a, rate } of d.poles) late += a * Math.exp(-rate * t);
  return Math.max(0, d.aEnd * t + d.lead - late);
}

function shareNow(s: Setup, who: Racer, t: number): number {
  timeOk(t);
  const share = steadyShare(s, who);
  if (share !== null) return share;
  const d = dragOf(s);
  let more = 0;
  for (const { a, rate } of d.poles) more += a * rate * Math.exp(-rate * t);
  return (d.aEnd + more) / pull(s);
}

export function finishS(s: Setup, who: Racer): number {
  const share = steadyShare(s, who);
  if (share !== null) return Math.sqrt((2 * s.length_m) / (share * pull(s)));
  let low = Math.sqrt((2 * s.length_m) / (startShare(s) * pull(s)));
  let high = Math.sqrt((2 * s.length_m) / (endShare(s) * pull(s)));
  while (high - low > 1e-13 * high) {
    const mid = 0.5 * (low + high);
    if (wayM(s, who, mid) < s.length_m) low = mid;
    else high = mid;
  }
  return 0.5 * (low + high);
}

/** `J₁(x) = (1/π)·∫₀^π cos(τ − x·sin τ) dτ`, the midpoint rule in `⌊x⌋ + 40` points. */
function besselJ1(x: number): number {
  const points = Math.floor(x) + 40;
  let total = 0;
  for (let j = 0; j < points; j++) {
    const tau = (Math.PI * (j + 0.5)) / points;
    total += Math.cos(tau - x * Math.sin(tau));
  }
  return total / points;
}

const shapesAt = kept((at: number) =>
  kept((kappa: number) => roots(kappa).map((k) => besselJ1(k * at) / (at * besselJ1(k)))),
);

/** How far the contents at `at` of the radius have turned in `t`, as a part of the can's own turning. */
export function turnedPart(s: Setup, at: number, t: number): number {
  timeOk(t);
  if (!within(at, 0.05, 1)) throw new Error("a place in the soup is 0.05 to 1 of the radius");
  if (s.contents === "solid") return 1;
  const way = wayM(s, "can", t);
  if (s.contents === "free" || way <= 0) return 0;
  const d = dragOf(s);
  const shapes = shapesAt(at)(d.kappa);
  let late = 0;
  d.poles.forEach(({ a, rate }, i) => {
    late += (a * shapes[i] * -Math.expm1(-rate * t)) / rate;
  });
  const turned = (d.aEnd * t * t) / 2 + (d.lead - (d.aEnd * d.spreadS * (1 - at * at)) / 8) * t - late;
  return Math.min(1, Math.max(0, turned / way));
}

function grip(s: Setup, who: Racer): number {
  return (1 - (steadyShare(s, who) ?? endShare(s))) * Math.tan(radians(s.angle_deg));
}

/** The viscosity with which a can of liquid is down together with `who`; `null` where there is none. */
export function tieMm2S(s: Setup, who: Racer): number | null {
  const goal = finishS(s, who);
  const later = (viscosity: number) => finishS({ ...s, contents: "liquid", viscosity_mm2_s: viscosity }, "can") > goal;
  let [low, high]: readonly [number, number] = VISCOSITY_MM2_S;
  if (later(low) || !later(high)) return null;
  for (let i = 0; i < 50; i++) {
    const mid = Math.sqrt(low * high);
    if (later(mid)) high = mid;
    else low = mid;
  }
  return Math.sqrt(low * high);
}

/** The page's numbers for one race. */
export function figures(s: Setup): SoupraceFigures {
  checkSetup(s);
  const drop = s.length_m * Math.sin(radians(s.angle_deg));
  const finishes = RACERS.map((who): Finish => {
    const time = finishS(s, who);
    const speed = speedMS(s, who, time);
    return { who, time_s: time, speed_m_s: speed, forward: (speed * speed) / (2 * G0 * drop) };
  });
  return {
    finishes: finishes.sort((a, b) => a.time_s - b.time_s),
    drop_m: drop,
    can_start: startShare(s),
    can_foot: shareNow(s, "can", finishS(s, "can")),
    can_end: endShare(s),
    grip: Math.max(...RACERS.map((who) => grip(s, who))),
  };
}
