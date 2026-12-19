/**
 * The jump in the sink, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/hydraulic_jump.py` — the jet thinned
 * by its fall (Bush and Aristoff's eq. 3.1), Watson's film (the boundary layer
 * under the jet's speed out to `r₀`, the similarity profile beyond), the deep
 * water's push, the ring where the two meet (with the step's curvature force
 * and without), the ring without friction, where the film would reach `Fr = 1`,
 * Bhagat et al.'s formula, the time the water takes, and the page's figures —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader turns the tap and raises the wall, and the ring and the
 * film follow at once. Closed forms and one search for the ring, no time loop:
 * the dots drawn on the water move by the travel time. A change to the model
 * is made in Python first.
 */

export const G = 9.80665;
export const C = 1.402;
export const FLUX_SHARE = (2 * Math.PI) / (3 * Math.sqrt(3) * C * C);
export const MOMENTUM_SHARE = 2 / (3 * C);
export const BOUNDARY_K = ((27 * C * (Math.PI - C * Math.sqrt(3))) / (16 * Math.sqrt(3) * Math.PI ** 3)) ** (1 / 3);
export const LENGTH_K = ((27 * C * C) / (8 * Math.PI ** 3) - BOUNDARY_K ** 3) ** (1 / 3);
export const BHAGAT_K = 0.2705;
export const BHAGAT_FLOW_K = 5.78;
export const LIQUIDS: Readonly<Record<Liquid, readonly [number, number, number]>> = {
  water: [1000.0, 1.002e-6, 0.072],
  soapy: [1000.0, 1.002e-6, 0.037],
  glycol: [1100.0, 7.6e-6, 0.045],
  glycerine: [1190.0, 18e-6, 0.065],
};
export const EDGES = ["open", "wall"] as const;
export const OUTCOMES = ["jump", "drowned", "shallow", "beyond"] as const;
export const SINK_M = 0.15;
export const FLOW_L_MIN = [0.5, 10.0] as const;
export const NOZZLE_M = [0.001, 0.008] as const;
export const FALL_M = [0.0, 0.5] as const;
export const DEPTH_M = [0.0005, 0.05] as const;
export const SEARCH_M = 2.0;
export const SEARCH_STEPS = 600;
export const HALVINGS = 100;

export type Liquid = "water" | "soapy" | "glycol" | "glycerine";
export type Edge = (typeof EDGES)[number];
export type Outcome = (typeof OUTCOMES)[number];

/** The engine's `Sink`: the flow in L/min, the bore's radius, the fall, the liquid, the edge, the wall's depth. */
export interface Sink {
  flow_l_min: number;
  nozzle_m: number;
  fall_m: number;
  liquid: Liquid;
  edge: Edge;
  depth_m: number;
}

/** The engine's `Jet`. */
interface Jet {
  nozzle_m_s: number;
  speed_m_s: number;
  radius_m: number;
}

/** The engine's `FilmPoint`. */
export interface FilmPoint {
  depth_m: number;
  surface_m_s: number;
  mean_m_s: number;
  momentum_m3_s2: number;
  layer_m: number | null;
  froude: number;
}

/** The engine's `JumpFigures`. */
export interface JumpFigures {
  density_kg_m3: number;
  viscosity_m2_s: number;
  tension_n_m: number;
  nozzle_m_s: number;
  jet_m_s: number;
  jet_m: number;
  reynolds: number;
  boundary_m: number;
  depth_m: number;
  puddle_m: number;
  outcome: Outcome;
  radius_m: number | null;
  watson_m: number | null;
  inviscid_m: number | null;
  critical_m: number | null;
  bhagat_m: number;
  before_m: number | null;
  before_m_s: number | null;
  surface_m_s: number | null;
  after_m_s: number | null;
  froude_before: number | null;
  froude_after: number | null;
  ratio: number | null;
  belanger: number | null;
  bond: number | null;
  transit_s: number | null;
}

const within = (x: number, [lo, hi]: readonly [number, number]) => Number.isFinite(x) && lo <= x && x <= hi;

/** The engine's `Sink.__post_init__`: its bounds, refused as it refuses them. */
function checkSink(s: Sink): void {
  if (!within(s.flow_l_min, FLOW_L_MIN)) throw new Error("the flow is 0.5 to 10 L/min");
  if (!within(s.nozzle_m, NOZZLE_M)) throw new Error("the tap's bore is 1 to 8 mm in radius");
  if (!within(s.fall_m, FALL_M)) throw new Error("the tap is naught to 50 cm above the bottom");
  if (!(s.liquid in LIQUIDS)) throw new Error("the liquid is water, soapy, glycol or glycerine");
  if (!(EDGES as readonly string[]).includes(s.edge)) throw new Error("the edge is open or a wall");
  if (!within(s.depth_m, DEPTH_M)) throw new Error("the wall holds 0.5 to 50 mm of water");
}

const flowM3S = (s: Sink) => s.flow_l_min / 60_000;

function puddleM(s: Sink): number {
  const [rho, , sigma] = LIQUIDS[s.liquid];
  return Math.sqrt((2 * sigma) / (rho * G));
}

const depthM = (s: Sink) => (s.edge === "open" ? puddleM(s) : s.depth_m);

/** The jet at the bottom, Bush and Aristoff's eq. (3.1), `a` iterated until it no longer changes. */
function jet(s: Sink): Jet {
  checkSink(s);
  const [rho, , sigma] = LIQUIDS[s.liquid];
  const q = flowM3S(s);
  const u0 = q / (Math.PI * s.nozzle_m ** 2);
  const capillary = (2 * sigma) / (rho * u0 * u0);
  let a = s.nozzle_m;
  for (let i = 0; i < 200; i++) {
    const bracket = 1 + (2 * G * s.fall_m) / (u0 * u0) + capillary * (1 / s.nozzle_m - 1 / a);
    const next = s.nozzle_m * bracket ** -0.25;
    const done = Math.abs(next - a) <= 1e-15 * a;
    a = next;
    if (done) break;
  }
  return { nozzle_m_s: u0, speed_m_s: q / (Math.PI * a * a), radius_m: a };
}

/** The engine's `_Bed`: what every point of the film needs, once per sink. */
interface Bed {
  q: number;
  nu: number;
  rho: number;
  sigma: number;
  a: number;
  u: number;
  r0: number;
  l3: number;
  depth: number;
}

function bed(s: Sink): Bed {
  const j = jet(s);
  const [rho, nu, sigma] = LIQUIDS[s.liquid];
  const q = flowM3S(s);
  const scale = ((q * j.radius_m ** 2) / nu) ** (1 / 3);
  return {
    q,
    nu,
    rho,
    sigma,
    a: j.radius_m,
    u: j.speed_m_s,
    r0: BOUNDARY_K * scale,
    l3: (LENGTH_K * scale) ** 3,
    depth: depthM(s),
  };
}

const layerK = (b: Bed) => Math.sqrt((Math.sqrt(3) * C ** 3 * b.nu) / ((Math.PI - C * Math.sqrt(3)) * b.u));

function filmAt(b: Bed, r: number): FilmPoint {
  let h: number;
  let momentum: number;
  let surface: number;
  let shown: number | null;
  if (r <= b.r0) {
    const layer = layerK(b) * Math.sqrt(r);
    h = (b.a * b.a) / (2 * r) + (1 - FLUX_SHARE) * layer;
    momentum = b.u * b.u * ((b.a * b.a) / (2 * r) + (MOMENTUM_SHARE - FLUX_SHARE) * layer);
    surface = b.u;
    shown = layer;
  } else {
    const cube = r ** 3 + b.l3;
    surface = (27 * C * C * b.q * b.q) / (8 * Math.PI ** 4 * b.nu * cube);
    h = (2 * Math.PI ** 2 * b.nu * cube) / (3 * Math.sqrt(3) * b.q * r);
    momentum = surface * surface * h * MOMENTUM_SHARE;
    shown = null;
  }
  const mean = b.q / (2 * Math.PI * r * h);
  return {
    depth_m: h,
    surface_m_s: surface,
    mean_m_s: mean,
    momentum_m3_s2: momentum,
    layer_m: shown,
    froude: mean / Math.sqrt(G * h),
  };
}

/** Watson's film at `rM` from the jet's axis. */
export function film(s: Sink, rM: number): FilmPoint {
  const b = bed(s);
  if (!(Number.isFinite(rM) && rM >= b.a)) throw new Error("the film begins at the jet's radius");
  return filmAt(b, rM);
}

function pushAt(b: Bed, r: number, curvature: boolean): number {
  const out = (G * b.depth * b.depth) / 2 + (b.q * b.q) / (4 * Math.PI ** 2 * r * r * b.depth);
  return out + (curvature ? (b.sigma * b.depth) / (b.rho * r) : 0.0);
}

/** What the deep water outside a ring at `rM` holds against, per unit length and density. */
export function pushM3S2(s: Sink, rM: number, curvature = true): number {
  if (!(Number.isFinite(rM) && rM > 0)) throw new Error("a ring has a positive radius");
  return pushAt(bed(s), rM, curvature);
}

/** The outermost radius where `excess` turns from below naught to above it, outward; null where it never does. */
function outermostRoot(excess: (r: number) => number, loM: number): number | null {
  const ratio = (SEARCH_M / loM) ** (1 / SEARCH_STEPS);
  let above = excess(SEARCH_M) >= 0;
  for (let i = SEARCH_STEPS - 1; i >= 0; i--) {
    const inner = loM * ratio ** i;
    const below = excess(inner) < 0;
    if (below && above) {
      let lo = inner;
      let hi = loM * ratio ** (i + 1);
      for (let k = 0; k < HALVINGS; k++) {
        const mid = (lo + hi) / 2;
        if (excess(mid) < 0) lo = mid;
        else hi = mid;
      }
      return (lo + hi) / 2;
    }
    above = !below;
  }
  return null;
}

const jumpAt = (b: Bed, curvature: boolean) =>
  outermostRoot((r) => pushAt(b, r, curvature) - filmAt(b, r).momentum_m3_s2, b.a);

function inviscidM(b: Bed): number | null {
  const k2 = (G * b.depth ** 2 * b.a ** 2) / b.q ** 2;
  const k0 = b.a ** 2 / (2 * Math.PI ** 2 * b.depth);
  const disc = 1 / Math.PI ** 4 - 4 * k2 * k0;
  return disc < 0 ? null : (1 / Math.PI ** 2 + Math.sqrt(disc)) / (2 * k2);
}

function bhagatM(b: Bed): number {
  const scale = (b.q ** 0.75 * b.rho ** 0.25) / (b.nu ** 0.25 * b.sigma ** 0.25);
  const inverse = (BHAGAT_FLOW_K * b.sigma ** 2) / (b.nu * b.rho ** 2 * G) / b.q;
  return BHAGAT_K * scale * (Math.sqrt(inverse * inverse + 2 * inverse) - inverse) ** 0.25;
}

function outcomeOf(b: Bed, ring: number | null): Outcome {
  if (ring === null) {
    const atJet = b.q / (2 * Math.PI * b.a * b.depth);
    return atJet / Math.sqrt(G * b.depth) >= 1 ? "shallow" : "drowned";
  }
  const after = b.q / (2 * Math.PI * ring * b.depth);
  if (filmAt(b, ring).depth_m >= b.depth || after / Math.sqrt(G * b.depth) >= 1) return "shallow";
  return ring > SINK_M ? "beyond" : "jump";
}

function insideS(b: Bed, r: number): number {
  const upto = Math.max(b.a, Math.min(r, b.r0));
  let volume = Math.PI * b.a * b.a * (upto - b.a);
  volume += 2 * Math.PI * (1 - FLUX_SHARE) * layerK(b) * 0.4 * (upto ** 2.5 - b.a ** 2.5);
  const start = Math.max(b.a, b.r0);
  if (r > start) {
    const k = (4 * Math.PI ** 3 * b.nu) / (3 * Math.sqrt(3) * b.q);
    volume += k * ((r ** 4 - start ** 4) / 4 + b.l3 * (r - start));
  }
  return volume / b.q;
}

function travelAt(b: Bed, ring: number | null, kind: Outcome, r: number): number {
  if (kind === "drowned") return (Math.PI * b.depth * (r * r - b.a * b.a)) / b.q;
  if (kind !== "jump" || ring === null || r <= ring) return insideS(b, r);
  return insideS(b, ring) + (Math.PI * b.depth * (r * r - ring * ring)) / b.q;
}

/** A sink worked out once: its bed, its ring and what stands in it, for many travel times. */
export interface Worked {
  bed: Bed;
  ring: number | null;
  outcome: Outcome;
}

export function worked(s: Sink): Worked {
  const b = bed(s);
  const ring = jumpAt(b, true);
  return { bed: b, ring, outcome: outcomeOf(b, ring) };
}

/** The engine's `travel_s`: how long the water takes from the jet's edge out
 *  to `rM`, for a sink {@link worked} out once (the drawing asks for many radii). */
export function travelWorkedS(w: Worked, rM: number): number {
  if (!(Number.isFinite(rM) && rM >= w.bed.a)) throw new Error("the film begins at the jet's radius");
  return travelAt(w.bed, w.ring, w.outcome, rM);
}

/** Bélanger's `h₂/h₁ = (√(1 + 8Fr²) − 1)/2`. */
const belanger = (froude: number) => (Math.sqrt(1 + 8 * froude * froude) - 1) / 2;

/** The page's numbers for the sink `s`. */
export function figures(s: Sink): JumpFigures {
  const b = bed(s);
  const ring = jumpAt(b, true);
  const watson = jumpAt(b, false);
  const kind = outcomeOf(b, ring);
  const at = kind === "jump" && ring !== null ? filmAt(b, ring) : null;
  const after = at === null || ring === null ? null : b.q / (2 * Math.PI * ring * b.depth);
  return {
    density_kg_m3: b.rho,
    viscosity_m2_s: b.nu,
    tension_n_m: b.sigma,
    nozzle_m_s: b.q / (Math.PI * s.nozzle_m ** 2),
    jet_m_s: b.u,
    jet_m: b.a,
    reynolds: b.q / (b.a * b.nu),
    boundary_m: b.r0,
    depth_m: b.depth,
    puddle_m: puddleM(s),
    outcome: kind,
    radius_m: ring,
    watson_m: watson,
    inviscid_m: inviscidM(b),
    critical_m: outermostRoot((r) => 1 - filmAt(b, r).froude, b.a),
    bhagat_m: bhagatM(b),
    before_m: at === null ? null : at.depth_m,
    before_m_s: at === null ? null : at.mean_m_s,
    surface_m_s: at === null ? null : at.surface_m_s,
    after_m_s: after,
    froude_before: at === null ? null : at.froude,
    froude_after: after === null ? null : after / Math.sqrt(G * b.depth),
    ratio: at === null ? null : b.depth / at.depth_m,
    belanger: at === null ? null : belanger(at.froude),
    bond: ring === null || at === null ? null : (b.rho * G * ring * b.depth) / b.sigma,
    transit_s: ring === null || at === null ? null : insideS(b, ring),
  };
}
