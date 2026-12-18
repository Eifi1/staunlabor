/**
 * Floating on air, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/air_cushion.py` — the pressure a disc
 * needs, the air the table's holes let in under it, how high it floats (the
 * film's plane Poiseuille flow and the rim's speed, solved by halving), the
 * pressure under it, the glide braked by the film and the air in front in
 * closed form, the slide on the bare table, the drags and the page's figures —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader pushes the disc and moves the sliders, and the drawings
 * follow at once, the disc gliding frame by frame. Closed forms, no time loop.
 * Not ported: the page's start as a request, which the page takes from the
 * defaults; its table's pressure and its push are here for the trick's chart,
 * drawn at them. A change to the model is made in Python first.
 */

export const G = 9.80665;
export const ROOM_K = 293.15;
export const AIR_KG_M3 = 1.2041;
export const AIR_PA_S = 2.791e-7 * ROOM_K ** 0.7355;
export const HOLE_M = 0.0015;
export const PITCH_M = 0.025;
export const HOLE_CD = 0.61;
export const FRICTION = 0.3;
export const FRONT_CD = 1.0;
export const PAPER_KG_M2 = 0.08;
export const LEAST_DIAMETER_M = 0.01;
export const MOST_DIAMETER_M = 0.5;
export const LEAST_MASS_KG = 1e-4;
export const MOST_MASS_KG = 2.0;
export const LEAST_THICKNESS_M = 5e-5;
export const MOST_THICKNESS_M = 0.05;
export const LEAST_SUPPLY_PA = 1.0;
export const MOST_SUPPLY_PA = 2000.0;
export const MOST_PUSH_M_S = 5.0;
export const START_SUPPLY_PA = 150.0;
export const START_PUSH_M_S = 1.0;

/** The engine's `Disc`: across, its mass, how thick its rim is. */
export interface Disc {
  diameter_m: number;
  mass_kg: number;
  thickness_m: number;
}

export type Preset = "paper" | "puck" | "coin";

/** The page's three, as the engine's `PAPER`, `PUCK` and `COIN`. */
export const PRESETS: Readonly<Record<Preset, Readonly<Disc>>> = {
  paper: { diameter_m: 0.28, mass_kg: PAPER_KG_M2 * Math.PI * 0.14 ** 2, thickness_m: 1e-4 },
  puck: { diameter_m: 0.06, mass_kg: 0.015, thickness_m: 0.005 },
  coin: { diameter_m: 0.031, mass_kg: 0.013, thickness_m: 0.0023 },
};

/** The engine's `Motion`. */
export interface Motion {
  x_m: number;
  v_m_s: number;
}

/** The engine's `Drags`. */
export interface Drags {
  film_n: number;
  front_n: number;
  cushion_n: number;
  friction_n: number;
}

/** The engine's `HoverFigures`. */
export interface HoverFigures {
  cushion_pa: number;
  lifts: boolean;
  feed_m_s: number;
  flow_l_min: number;
  rim_speed_m_s: number;
  gap_m: number;
  exit_pa: number;
  film_pa: number;
  tau_s: number | null;
  glide_m: number | null;
  tenth_s: number | null;
  slide_m: number;
  slide_s: number;
  cushion_n: number;
  friction_n: number;
  weaker: number | null;
  momentum_n: number;
  shorter: number | null;
}

const finite = (x: number) => Number.isFinite(x);

/** The engine's `Disc.__post_init__`: the same bounds, the same refusals. */
export function checkDisc(d: Disc): Disc {
  if (!(finite(d.diameter_m) && d.diameter_m >= LEAST_DIAMETER_M && d.diameter_m <= MOST_DIAMETER_M)) {
    throw new Error("a disc is 1 cm to 50 cm across");
  }
  if (!(finite(d.mass_kg) && d.mass_kg >= LEAST_MASS_KG && d.mass_kg <= MOST_MASS_KG)) {
    throw new Error("a disc weighs 0.1 g to 2 kg");
  }
  if (!(finite(d.thickness_m) && d.thickness_m >= LEAST_THICKNESS_M && d.thickness_m <= MOST_THICKNESS_M)) {
    throw new Error("a disc is 0.05 mm to 5 cm thick");
  }
  return d;
}

function supplyOk(supplyPa: number): void {
  if (!(finite(supplyPa) && supplyPa >= LEAST_SUPPLY_PA && supplyPa <= MOST_SUPPLY_PA)) {
    throw new Error("the table blows with 1 to 2000 Pa");
  }
}

function pushOk(pushMS: number): void {
  if (!(finite(pushMS) && pushMS >= 0 && pushMS <= MOST_PUSH_M_S)) throw new Error("a push is naught to 5 m/s");
}

function timeOk(tS: number): void {
  if (!(finite(tS) && tS >= 0)) throw new Error("the time runs from naught on");
}

/** `A = π·D²/4`. */
export const areaM2 = (d: Disc) => (Math.PI * d.diameter_m ** 2) / 4;
/** `P = π·D`. */
export const rimM = (d: Disc) => Math.PI * d.diameter_m;
/** `A_f = D·t`. */
export const frontM2 = (d: Disc) => d.diameter_m * d.thickness_m;
/** `p = m·g/A`. */
export const cushionPa = (d: Disc) => (d.mass_kg * G) / areaM2(d);

/** Whether the table's pressure is more than the disc needs. */
export function lifts(d: Disc, supplyPa: number): boolean {
  supplyOk(supplyPa);
  return cushionPa(d) < supplyPa;
}

/** `φ = π·d²/(4·s²)`. */
export const openShare = () => (Math.PI * HOLE_M ** 2) / (4 * PITCH_M ** 2);

/** `q = φ·C_d·√(2(p_s − p)/ρ)`; naught where the cushion is as high as the table's pressure. */
export function feedMS(supplyPa: number, cushion: number): number {
  supplyOk(supplyPa);
  if (!(finite(cushion) && cushion >= 0)) throw new Error("a cushion's pressure is naught or more");
  if (cushion >= supplyPa) return 0;
  return openShare() * HOLE_CD * Math.sqrt((2 * (supplyPa - cushion)) / AIR_KG_M3);
}

/** `Q = q·A`. */
export const flowM3S = (d: Disc, supplyPa: number) => feedMS(supplyPa, cushionPa(d)) * areaM2(d);

function losses(d: Disc, supplyPa: number): [number, number] {
  const q = feedMS(supplyPa, cushionPa(d));
  const radius = d.diameter_m / 2;
  const a = (AIR_KG_M3 / 2) * ((q * areaM2(d)) / rimM(d)) ** 2;
  const b = 1.5 * AIR_PA_S * q * radius ** 2;
  return [a, b];
}

/** `h` with `m·g/A = ρV²/2 + 3μqR²/(2h³)`, found by halving; naught where it does not lift. */
export function gapM(d: Disc, supplyPa: number): number {
  if (!lifts(d, supplyPa)) return 0;
  const p = cushionPa(d);
  const [a, b] = losses(d, supplyPa);
  const inertial = Math.sqrt(a / p);
  const viscous = (b / p) ** (1 / 3);
  let lo = Math.max(inertial, viscous);
  let hi = Math.max(Math.sqrt(2) * inertial, 2 ** (1 / 3) * viscous);
  for (;;) {
    const mid = (lo + hi) / 2;
    if (mid <= lo || mid >= hi) return hi;
    if (a / mid ** 2 + b / mid ** 3 > p) lo = mid;
    else hi = mid;
  }
}

/** `V = Q/(π·D·h)`; naught where it lies. */
export function rimSpeedMS(d: Disc, supplyPa: number): number {
  const h = gapM(d, supplyPa);
  return h === 0 ? 0 : flowM3S(d, supplyPa) / (rimM(d) * h);
}

/** `ρV²/2`. */
export const exitPa = (d: Disc, supplyPa: number) => (AIR_KG_M3 / 2) * rimSpeedMS(d, supplyPa) ** 2;

/** `3μqR²/(2h³)`. */
export function filmPa(d: Disc, supplyPa: number): number {
  const h = gapM(d, supplyPa);
  if (h === 0) return 0;
  return losses(d, supplyPa)[1] / h ** 3;
}

/** `ρV²/2 + 3μq(R² − r²)/h³`, `share` of the radius from the middle; naught where it lies. */
export function pressurePa(d: Disc, supplyPa: number, share: number): number {
  if (!(finite(share) && share >= 0 && share <= 1)) throw new Error("a place under the disc is naught to its rim");
  const h = gapM(d, supplyPa);
  if (h === 0) return 0;
  const q = feedMS(supplyPa, cushionPa(d));
  const radius = d.diameter_m / 2;
  return exitPa(d, supplyPa) + (3 * AIR_PA_S * q * radius ** 2 * (1 - share ** 2)) / h ** 3;
}

/** `k = μ·A/h`; naught where it lies. */
export function filmNSM(d: Disc, supplyPa: number): number {
  const h = gapM(d, supplyPa);
  return h === 0 ? 0 : (AIR_PA_S * areaM2(d)) / h;
}

/** `c = ρ·c_d·A_f/2`. */
export const frontKgM = (d: Disc) => (AIR_KG_M3 * FRONT_CD * frontM2(d)) / 2;

/** `ṁ = ρ·Q`: the momentum drag left out, over the speed. */
export const momentumKgS = (d: Disc, supplyPa: number) => AIR_KG_M3 * flowM3S(d, supplyPa);

function floating(d: Disc, supplyPa: number): void {
  if (!lifts(d, supplyPa)) throw new Error("only a floating disc glides");
}

function glideParts(d: Disc, supplyPa: number, pushMS: number, tS: number): [number, number, number, number] {
  pushOk(pushMS);
  timeOk(tS);
  const k = filmNSM(d, supplyPa);
  const c = frontKgM(d);
  const gone = -Math.expm1((-k * tS) / d.mass_kg);
  return [k, c, gone, 1 - gone];
}

/** `v = k·v₀·E/(k + c·v₀·(1 − E))`. */
export function glideSpeedMS(d: Disc, supplyPa: number, pushMS: number, tS: number): number {
  floating(d, supplyPa);
  const [k, c, gone, left] = glideParts(d, supplyPa, pushMS, tS);
  return (k * pushMS * left) / (k + c * pushMS * gone);
}

/** `x = (m/c)·ln(1 + (c·v₀/k)·(1 − E))`. */
export function glideM(d: Disc, supplyPa: number, pushMS: number, tS: number): number {
  floating(d, supplyPa);
  const [k, c, gone] = glideParts(d, supplyPa, pushMS, tS);
  return (d.mass_kg / c) * Math.log1p(((c * pushMS) / k) * gone);
}

/** `x∞ = (m/c)·ln(1 + c·v₀/k)`. */
export function glideTotalM(d: Disc, supplyPa: number, pushMS: number): number {
  floating(d, supplyPa);
  pushOk(pushMS);
  const k = filmNSM(d, supplyPa);
  const c = frontKgM(d);
  return (d.mass_kg / c) * Math.log1p((c * pushMS) / k);
}

/** `τ = m/k`. */
export function tauS(d: Disc, supplyPa: number): number {
  floating(d, supplyPa);
  return d.mass_kg / filmNSM(d, supplyPa);
}

/** When the floating disc is down to a tenth of its push; naught without a push. */
export function tenthS(d: Disc, supplyPa: number, pushMS: number): number {
  floating(d, supplyPa);
  pushOk(pushMS);
  const k = filmNSM(d, supplyPa);
  const c = frontKgM(d);
  return pushMS > 0 ? (-d.mass_kg / k) * Math.log((k + c * pushMS) / (10 * k + c * pushMS)) : 0;
}

/** `v₀²/(2μ_k·g)`. */
export function slideM(pushMS: number): number {
  pushOk(pushMS);
  return pushMS ** 2 / (2 * FRICTION * G);
}

/** `v₀/(μ_k·g)`. */
export function slideS(pushMS: number): number {
  pushOk(pushMS);
  return pushMS / (FRICTION * G);
}

/** On the bare table, until it stops. */
export function slideAt(pushMS: number, tS: number): Motion {
  timeOk(tS);
  const stop = slideS(pushMS);
  if (tS >= stop) return { x_m: slideM(pushMS), v_m_s: 0 };
  return { x_m: pushMS * tS - (FRICTION * G * tS ** 2) / 2, v_m_s: pushMS - FRICTION * G * tS };
}

/** The disc `tS` after the push: gliding where it floats, sliding where it lies. */
export function motion(d: Disc, supplyPa: number, pushMS: number, tS: number): Motion {
  if (!lifts(d, supplyPa)) return slideAt(pushMS, tS);
  return { x_m: glideM(d, supplyPa, pushMS, tS), v_m_s: glideSpeedMS(d, supplyPa, pushMS, tS) };
}

/** The forces that brake the disc at `speedMS`: floating, and on the bare table. */
export function drags(d: Disc, supplyPa: number, speedMS: number): Drags {
  if (!(finite(speedMS) && speedMS >= 0)) throw new Error("a speed is naught or more");
  const film = filmNSM(d, supplyPa) * speedMS;
  const front = frontKgM(d) * speedMS ** 2;
  return { film_n: film, front_n: front, cushion_n: film + front, friction_n: FRICTION * d.mass_kg * G };
}

function shorter(d: Disc, supplyPa: number, pushMS: number): number | null {
  if (pushMS === 0) return null;
  const k = filmNSM(d, supplyPa);
  const c = frontKgM(d);
  const withIt = (d.mass_kg / c) * Math.log1p((c * pushMS) / (k + momentumKgS(d, supplyPa)));
  return 1 - withIt / glideTotalM(d, supplyPa, pushMS);
}

/** The page's numbers for `d` on the table at `supplyPa`, pushed at `pushMS`;
 *  the disc checked first, as the engine checks it when it is made. */
export function figures(d: Disc, supplyPa: number, pushMS: number): HoverFigures {
  checkDisc(d);
  pushOk(pushMS);
  const floats = lifts(d, supplyPa);
  const atPush = drags(d, supplyPa, pushMS);
  return {
    cushion_pa: cushionPa(d),
    lifts: floats,
    feed_m_s: feedMS(supplyPa, cushionPa(d)),
    flow_l_min: flowM3S(d, supplyPa) * 60_000,
    rim_speed_m_s: rimSpeedMS(d, supplyPa),
    gap_m: gapM(d, supplyPa),
    exit_pa: exitPa(d, supplyPa),
    film_pa: filmPa(d, supplyPa),
    tau_s: floats ? tauS(d, supplyPa) : null,
    glide_m: floats ? glideTotalM(d, supplyPa, pushMS) : null,
    tenth_s: floats ? tenthS(d, supplyPa, pushMS) : null,
    slide_m: slideM(pushMS),
    slide_s: slideS(pushMS),
    cushion_n: atPush.cushion_n,
    friction_n: atPush.friction_n,
    weaker: floats && pushMS > 0 ? atPush.friction_n / atPush.cushion_n : null,
    momentum_n: momentumKgS(d, supplyPa) * pushMS,
    shorter: floats ? shorter(d, supplyPa, pushMS) : null,
  };
}
