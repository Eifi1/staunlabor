/**
 * The electrostatic dance, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/electrostatic_dance.py` — the beads'
 * exact flights between touches, the charge each touch gives, the plate's
 * charge running down, one bead's steady round trip, the field below which
 * it stops, and the figures — held to it by `simulate.test.ts`.
 *
 * Why here: the page steps the dance every frame, touch by touch, and a
 * rubbing, a held plate or another size must answer at once. There is no
 * route; a change to the physics is made in Python first. Not ported: the
 * engine's `run` (the page steps by its own frames with `advance`, which
 * `simulate.test.ts` replays the engine's runs through) and the bounds the
 * server takes, which `start` and `figures` check as the engine's `Box` does.
 */

import { G } from "./constants";
import { copysign } from "./python";

/** The vacuum's permittivity, F/m (CODATA 2022). */
export const EPSILON_0 = 8.8541878188e-12;
/** Apéry's constant, `ζ(3)`. */
const APERY = 1.2020569031595942;
/** `q/(ε₀·E·r²)`: `(2/3)·π³`, Maxwell's solution. */
const CHARGE_FACTOR = (2 / 3) * Math.PI ** 3;
/** `F₀/(4π·ε₀·r²·E²)`: `ζ(3) + 1/6`. */
const CONTACT_FACTOR = APERY + 1 / 6;
const AIR_DENSITY = 1.204;
const DRAG_COEFFICIENT = 0.47;
/** The beads run from `1 − SPREAD` to `1 + SPREAD` of the box's radius. */
export const SPREAD = 0.2;
/** A rebound on the copper shorter than this, without the air, ends a bead's dance, s. */
const SHORTEST_HOP_S = 1e-4;
/** Air's breakdown field, V/m. */
const BREAKDOWN_V_M = 3.0e6;
/** Touches one step may hold at most. */
const MAX_TOUCHES = 2_000_000;
const STEADY_TOLERANCE = 1e-14;
const STEADY_ROUNDS = 400;
const STOP_HALVINGS = 64;

/** The engine's `Box`. */
export interface Box {
  plate_charge_c: number;
  radius_m: number;
  gap_m: number;
  held: boolean;
  air: boolean;
  beads: number;
  plate_area_m2: number;
  foam_kg_m3: number;
  restitution: number;
}

/** The bounds the engine's `Box` keeps, its words. */
function checkBox(box: Box): void {
  if (!(box.radius_m >= 2e-4 && box.radius_m <= 5e-3))
    throw new Error("the beads' middle radius is between 0.2 mm and 5 mm");
  if (!(2 * (1 + SPREAD) * box.radius_m + 1e-3 <= box.gap_m && box.gap_m <= 0.1))
    throw new Error("the gap leaves the largest bead a millimetre to hop and is at most 10 cm");
  if (!(Number.isInteger(box.beads) && box.beads >= 1 && box.beads <= 60)) throw new Error("between 1 and 60 beads");
  if (!(box.plate_area_m2 >= 1e-3 && box.plate_area_m2 <= 1.0)) throw new Error("the plate is between 10 cm² and 1 m²");
  if (!(box.foam_kg_m3 >= 5.0 && box.foam_kg_m3 <= 8000.0))
    throw new Error("a bead's density is between 5 and 8000 kg/m³, foam to steel");
  if (!(box.restitution >= 0.0 && box.restitution <= 0.95))
    throw new Error("a touch keeps between nothing and 95 % of the speed");
  if (!(box.plate_charge_c > 0 && box.plate_charge_c <= BREAKDOWN_V_M * EPSILON_0 * box.plate_area_m2))
    throw new Error("the plate holds more than nothing and less than sparks across the gap");
}

/** The beads' radii, smallest first, evenly from 0.8 to 1.2 of the box's. */
export function radiiM(box: Box): number[] {
  const n = box.beads;
  if (n === 1) return [box.radius_m];
  return Array.from({ length: n }, (_, k) => box.radius_m * (1 - SPREAD + (2 * SPREAD * k) / (n - 1)));
}

/** `m = (4/3)·π·r³·ρ`. */
const massKg = (box: Box, radiusM: number) => (4 / 3) * Math.PI * radiusM ** 3 * box.foam_kg_m3;

/** `k = ρ_air·c_d·π·r²/(2m)`; nought without air. */
function dragPerM(box: Box, radiusM: number): number {
  if (!box.air) return 0.0;
  return (AIR_DENSITY * DRAG_COEFFICIENT * Math.PI * radiusM ** 2) / (2 * massKg(box, radiusM));
}

/** How far a bead's lowest point rises from the copper to the plate. */
export const travelM = (box: Box, radiusM: number) => box.gap_m - 2 * radiusM;

/** `E = Q/(ε₀·A)`. */
export const fieldVM = (box: Box, plateC: number) => plateC / (EPSILON_0 * box.plate_area_m2);

/** `q = (2/3)·π³·ε₀·E·r²`. */
export const beadChargeC = (radiusM: number, field: number) => CHARGE_FACTOR * EPSILON_0 * field * radiusM ** 2;

/** `F₀ = (ζ(3) + 1/6)·4π·ε₀·r²·E²`. */
const contactForceN = (radiusM: number, field: number) =>
  CONTACT_FACTOR * 4 * Math.PI * EPSILON_0 * radiusM ** 2 * field ** 2;

/** `E` at which `F₀` is the weight. */
export function liftFieldVM(box: Box, radiusM: number): number {
  return Math.sqrt((massKg(box, radiusM) * G) / (CONTACT_FACTOR * 4 * Math.PI * EPSILON_0 * radiusM ** 2));
}

/** `E` at which `q·E` is the weight. */
function balanceFieldVM(box: Box, radiusM: number): number {
  return Math.sqrt((massKg(box, radiusM) * G) / (CHARGE_FACTOR * EPSILON_0 * radiusM ** 2));
}

// ── one flight: a constant push and the air's quadratic drag ────────────────

function along(w0: number, a: number, k: number, t: number): [number, number] {
  if (k === 0.0) return [w0 * t + (a * t * t) / 2, w0 + a * t];
  const terminal = Math.sqrt(a / k);
  const u0 = w0 / terminal;
  const s = (a * t) / terminal;
  const th = Math.tanh(s);
  const distance = Math.log1p(2 * Math.sinh(s / 2) ** 2 + u0 * Math.sinh(s)) / k;
  return [distance, (terminal * (u0 + th)) / (1 + u0 * th)];
}

function alongTime(w0: number, a: number, k: number, distance: number): number {
  if (k === 0.0) return (2 * distance) / (w0 + Math.sqrt(w0 * w0 + 2 * a * distance));
  const terminal = Math.sqrt(a / k);
  const u0 = w0 / terminal;
  const m = Math.expm1(k * distance);
  const grown = m * (m + 2);
  return (terminal / a) * Math.log1p((m + grown / (Math.sqrt(grown + u0 * u0) + u0)) / (1 + u0));
}

function turn(w0: number, a: number, k: number): [number, number] {
  if (k === 0.0) return [w0 / a, (w0 * w0) / (2 * a)];
  const terminal = Math.sqrt(a / k);
  const u0 = w0 / terminal;
  return [(terminal / a) * Math.atan(u0), Math.log1p(u0 * u0) / (2 * k)];
}

function against(w0: number, a: number, k: number, t: number): [number, number] {
  if (k === 0.0) return [w0 * t - (a * t * t) / 2, w0 - a * t];
  const terminal = Math.sqrt(a / k);
  const u0 = w0 / terminal;
  const s = (a * t) / terminal;
  const tn = Math.tan(s);
  const distance = Math.log1p(u0 * Math.sin(s) - 2 * Math.sin(s / 2) ** 2) / k;
  return [distance, (terminal * (u0 - tn)) / (1 + u0 * tn)];
}

function againstTime(w0: number, a: number, k: number, distance: number): number {
  if (k === 0.0) return (2 * distance) / (w0 + Math.sqrt(Math.max(0.0, w0 * w0 - 2 * a * distance)));
  const terminal = Math.sqrt(a / k);
  const u0 = w0 / terminal;
  const m = Math.expm1(k * distance);
  return ((2 * terminal) / a) * Math.atan(m / (u0 + Math.sqrt(Math.max(0.0, u0 * u0 - m * (m + 2)))));
}

function coast(v: number, k: number, t: number): [number, number] {
  if (k === 0.0) return [v * t, v];
  const w = Math.abs(v);
  return [copysign(Math.log1p(k * w * t) / k, v), v / (1 + k * w * t)];
}

/** `[y, v]` after `t` at the upward push `a` and the drag `k`, no plate in the way. */
function move(y: number, v: number, a: number, k: number, t: number): [number, number] {
  if (t === 0.0) return [y, v];
  if (a === 0.0) {
    const [dy, v1] = coast(v, k, t);
    return [y + dy, v1];
  }
  const sign = a > 0 ? 1.0 : -1.0;
  const strength = Math.abs(a);
  if (v * sign >= 0) {
    const [distance, w] = along(Math.abs(v), strength, k, t);
    return [y + sign * distance, sign * w];
  }
  const [turnS, turnM] = turn(Math.abs(v), strength, k);
  if (t <= turnS) {
    const [distance, w] = against(Math.abs(v), strength, k, t);
    return [y - sign * distance, -sign * w];
  }
  const [distance, w] = along(0.0, strength, k, t - turnS);
  return [y - sign * turnM + sign * distance, sign * w];
}

/** `[time, top]`: how long until the bead touches a plate, and whether the plastic one above. */
function toPlate(y: number, v: number, a: number, k: number, travel: number): [number, boolean] {
  if (a === 0.0) {
    if (v === 0.0) return [Infinity, false];
    const ahead = v > 0 ? travel - y : y;
    const w = Math.abs(v);
    return [k === 0.0 ? ahead / w : Math.expm1(k * ahead) / (k * w), v > 0];
  }
  const up = a > 0;
  const strength = Math.abs(a);
  const ahead = up ? travel - y : y;
  const behind = up ? y : travel - y;
  if (v === 0.0 || v > 0 === up) return [alongTime(Math.abs(v), strength, k, ahead), up];
  const w0 = Math.abs(v);
  const [turnS, turnM] = turn(w0, strength, k);
  if (turnM >= behind) return [againstTime(w0, strength, k, behind), !up];
  return [turnS + alongTime(0.0, strength, k, ahead + turnM), up];
}

// ── the dance ───────────────────────────────────────────────────────────────

/** The engine's `Dance`. */
export interface Dance {
  plate_c: number;
  heights_m: number[];
  speeds_m_s: number[];
  charges_c: number[];
  resting: boolean[];
  hops: number;
  carried_c: number;
}

/** The rubbed plate laid on: every bead on the copper, holding its charge. */
export function start(box: Box): Dance {
  checkBox(box);
  const field = fieldVM(box, box.plate_charge_c);
  const radii = radiiM(box);
  return {
    plate_c: box.plate_charge_c,
    heights_m: radii.map(() => 0.0),
    speeds_m_s: radii.map(() => 0.0),
    charges_c: radii.map((r) => -beadChargeC(r, field)),
    resting: radii.map(() => true),
    hops: 0,
    carried_c: 0.0,
  };
}

/** One step's bookkeeping, the engine's `_Step`. */
class Step {
  readonly radii: number[];
  readonly masses: number[];
  readonly drags: number[];
  readonly travels: number[];
  plate: number;
  field: number;
  hops: number;
  carried: number;
  readonly charges: number[];
  readonly resting: boolean[];
  readonly since: number[];
  readonly ys: number[];
  readonly vs: number[];
  readonly accs: number[];
  readonly hits: number[];
  readonly tops: boolean[];

  constructor(
    readonly box: Box,
    dance: Dance,
  ) {
    this.radii = radiiM(box);
    const n = this.radii.length;
    if (dance.heights_m.length !== n) throw new Error("the dance has another number of beads than the box");
    this.masses = this.radii.map((r) => massKg(box, r));
    this.drags = this.radii.map((r) => dragPerM(box, r));
    this.travels = this.radii.map((r) => travelM(box, r));
    this.plate = dance.plate_c;
    this.field = fieldVM(box, this.plate);
    this.hops = dance.hops;
    this.carried = dance.carried_c;
    this.charges = [...dance.charges_c];
    this.resting = [...dance.resting];
    this.since = new Array<number>(n).fill(0.0);
    this.ys = [...dance.heights_m];
    this.vs = [...dance.speeds_m_s];
    this.accs = new Array<number>(n).fill(0.0);
    this.hits = new Array<number>(n).fill(Infinity);
    this.tops = new Array<boolean>(n).fill(false);
    for (let i = 0; i < n; i++) {
      if (this.resting[i]) {
        this.ys[i] = 0.0;
        this.vs[i] = 0.0;
        this.lieOrLift(i, 0.0);
      } else {
        this.aim(i, 0.0);
      }
    }
  }

  aim(i: number, now: number): void {
    this.accs[i] = (-this.charges[i] * this.field) / this.masses[i] - G;
    const [wait, top] = toPlate(this.ys[i], this.vs[i], this.accs[i], this.drags[i], this.travels[i]);
    this.hits[i] = now + wait;
    this.tops[i] = top;
  }

  lieOrLift(i: number, now: number): void {
    this.charges[i] = -beadChargeC(this.radii[i], this.field);
    if (contactForceN(this.radii[i], this.field) > this.masses[i] * G) {
      this.resting[i] = false;
      this.since[i] = now;
      this.ys[i] = 0.0;
      this.vs[i] = 0.0;
      this.aim(i, now);
    }
  }

  rebase(i: number, now: number): void {
    const [y, v] = move(this.ys[i], this.vs[i], this.accs[i], this.drags[i], now - this.since[i]);
    this.since[i] = now;
    this.ys[i] = Math.min(Math.max(y, 0.0), this.travels[i]);
    this.vs[i] = v;
    this.aim(i, now);
  }

  nextTouch(): [number, number] {
    let who = -1;
    let first = Infinity;
    this.hits.forEach((hit, i) => {
      if (!this.resting[i] && hit < first) {
        who = i;
        first = hit;
      }
    });
    return [who, first];
  }

  touch(who: number, now: number): void {
    const [, arriving] = move(this.ys[who], this.vs[who], this.accs[who], this.drags[who], now - this.since[who]);
    this.since[who] = now;
    if (this.tops[who]) this.touchPlate(who, now, Math.abs(arriving));
    else this.touchCopper(who, now, Math.abs(arriving));
  }

  touchPlate(who: number, now: number, arriving: number): void {
    const taken = beadChargeC(this.radii[who], this.field) - this.charges[who];
    this.charges[who] += taken;
    this.hops += 1;
    this.carried += taken;
    this.ys[who] = this.travels[who];
    this.vs[who] = -this.box.restitution * arriving;
    if (this.box.held) {
      this.aim(who, now);
      return;
    }
    this.plate -= taken;
    this.field = fieldVM(this.box, this.plate);
    for (let i = 0; i < this.radii.length; i++) {
      if (this.resting[i]) this.lieOrLift(i, now);
      else if (i === who) this.aim(i, now);
      else this.rebase(i, now);
    }
  }

  touchCopper(who: number, now: number, arriving: number): void {
    this.charges[who] = -beadChargeC(this.radii[who], this.field);
    this.ys[who] = 0.0;
    this.vs[who] = this.box.restitution * arriving;
    const push = (-this.charges[who] * this.field) / this.masses[who] - G;
    if (push <= 0 && 2 * this.vs[who] <= SHORTEST_HOP_S * -push) {
      this.resting[who] = true;
      this.vs[who] = 0.0;
      this.hits[who] = Infinity;
      this.lieOrLift(who, now);
      return;
    }
    this.aim(who, now);
  }

  end(dtS: number): Dance {
    const heights: number[] = [];
    const speeds: number[] = [];
    for (let i = 0; i < this.radii.length; i++) {
      if (this.resting[i]) {
        heights.push(0.0);
        speeds.push(0.0);
        continue;
      }
      const [y, v] = move(this.ys[i], this.vs[i], this.accs[i], this.drags[i], dtS - this.since[i]);
      heights.push(Math.min(Math.max(y, 0.0), this.travels[i]));
      speeds.push(v);
    }
    return {
      plate_c: this.plate,
      heights_m: heights,
      speeds_m_s: speeds,
      charges_c: [...this.charges],
      resting: [...this.resting],
      hops: this.hops,
      carried_c: this.carried,
    };
  }
}

/** The dance `dtS` later, exactly, touch by touch. */
export function advance(box: Box, dance: Dance, dtS: number): Dance {
  if (!(dtS >= 0)) throw new Error("a step goes forwards in time");
  const step = new Step(box, dance);
  for (let n = 0; n < MAX_TOUCHES; n++) {
    const [who, when] = step.nextTouch();
    if (who < 0 || when > dtS) return step.end(dtS);
    step.touch(who, when);
  }
  throw new Error("too many touches in one step; take shorter steps");
}

// ── one bead at a held field ────────────────────────────────────────────────

/** The engine's `Steady`. */
export interface Steady {
  up_s: number;
  down_s: number;
  rate_per_s: number;
  current_a: number;
  leaves_m_s: number;
  arrives_m_s: number;
}

function noAirLeaving(box: Box, radiusM: number, field: number): number | null {
  const m = massKg(box, radiusM);
  const s = travelM(box, radiusM);
  const work = beadChargeC(radiusM, field) * field * s;
  const e2 = box.restitution ** 2;
  const kinetic = (e2 / (1 - e2)) * work + (e2 / (1 + e2)) * m * G * s;
  if (kinetic + work - m * G * s < 0) return null;
  return Math.sqrt((2 * kinetic) / m);
}

/** A bead of `radiusM` hopping at the held `field` once its round trips repeat, or `null`. */
export function steady(box: Box, radiusM: number, field: number): Steady | null {
  let leaving = noAirLeaving(box, radiusM, field);
  if (leaving === null) return null;
  const m = massKg(box, radiusM);
  const k = dragPerM(box, radiusM);
  const s = travelM(box, radiusM);
  const q = beadChargeC(radiusM, field);
  const upA = (q * field) / m - G;
  const downA = (-q * field) / m - G;
  const e = box.restitution;
  for (let round = 0; round < STEADY_ROUNDS; round++) {
    const [upS, top] = toPlate(0.0, leaving, upA, k, s);
    if (!top) return null;
    const [, arrives] = move(0.0, leaving, upA, k, upS);
    const [downS] = toPlate(s, -e * Math.abs(arrives), downA, k, s);
    const [, lands] = move(s, -e * Math.abs(arrives), downA, k, downS);
    const next = e * Math.abs(lands);
    const settled = Math.abs(next - leaving) <= STEADY_TOLERANCE * leaving;
    leaving = next;
    if (settled) break;
  }
  const [upS, top] = toPlate(0.0, leaving, upA, k, s);
  if (!top) return null;
  const [, arrives] = move(0.0, leaving, upA, k, upS);
  const [downS] = toPlate(s, -e * Math.abs(arrives), downA, k, s);
  const period = upS + downS;
  return {
    up_s: upS,
    down_s: downS,
    rate_per_s: 1 / period,
    current_a: (2 * q) / period,
    leaves_m_s: leaving,
    arrives_m_s: Math.abs(arrives),
  };
}

/** The weakest held field at which a hopping bead of `radiusM` keeps reaching the plate. */
function stopFieldVM(box: Box, radiusM: number): number {
  let low = 0.0;
  let high = liftFieldVM(box, radiusM);
  for (let n = 0; n < STOP_HALVINGS; n++) {
    const middle = (low + high) / 2;
    if (steady(box, radiusM, middle) === null) low = middle;
    else high = middle;
  }
  return high;
}

/** The engine's `DanceFigures`. */
export interface DanceFigures {
  field_v_m: number;
  bead_kg: number;
  bead_c: number;
  lift_field_v_m: number;
  lift_c: number;
  balance_field_v_m: number;
  stop_field_v_m: number;
  stop_c: number;
  first_lift_c: number;
  last_lift_c: number;
  across_s: number | null;
  rate_per_s: number | null;
  current_a: number | null;
}

export function figures(box: Box): DanceFigures {
  checkBox(box);
  const field = fieldVM(box, box.plate_charge_c);
  const r = box.radius_m;
  const m = massKg(box, r);
  const lift = liftFieldVM(box, r);
  const stop = stopFieldVM(box, r);
  const perField = EPSILON_0 * box.plate_area_m2;
  const radii = radiiM(box);
  let across: number | null = null;
  if (field > lift) {
    const accel = (beadChargeC(r, field) * field) / m - G;
    [across] = toPlate(0.0, 0.0, accel, dragPerM(box, r), travelM(box, r));
  }
  const hopping = steady(box, r, field);
  return {
    field_v_m: field,
    bead_kg: m,
    bead_c: beadChargeC(r, field),
    lift_field_v_m: lift,
    lift_c: lift * perField,
    balance_field_v_m: balanceFieldVM(box, r),
    stop_field_v_m: stop,
    stop_c: stop * perField,
    first_lift_c: liftFieldVM(box, radii[0]) * perField,
    last_lift_c: liftFieldVM(box, radii[radii.length - 1]) * perField,
    across_s: across,
    rate_per_s: hopping === null ? null : hopping.rate_per_s,
    current_a: hopping === null ? null : hopping.current_a,
  };
}
