/**
 * The gears, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/gear_teeth.py` — the circles, the
 * drawn tooth, the contacts of curved teeth along their line, the pegs' angle
 * and push, the handover from one pair of pegs to the next and the page's
 * figures — held to it by `simulate.test.ts`.
 *
 * Why here: the wheels turn in every frame and the sliders change them. Closed
 * forms, no time loop. A change to the model is made in Python first.
 */

export const MODULE_MM = 4.0;
export const PRESSURE_DEG = 20.0;
export const PRESSURE = (PRESSURE_DEG * Math.PI) / 180;
export const ADDENDUM = 1.0;
export const DEDENDUM = 1.25;
export const PEG = 1.4;
export const FILL = 0.96;
export const RPM = 4.0;
export const FEWEST = 17;
export const MOST = 60;
export const MOST_PASSED = 1e6;
export const FLANK_POINTS = 8;

export type Flank = "involute" | "pegs";

/** The engine's `Pair`. */
export interface Pair {
  teeth_1: number;
  teeth_2: number;
  flank: Flank;
  passed: number;
}

/** The engine's `Contact`. */
export interface Contact {
  x_mm: number;
  y_mm: number;
}

/** The engine's `GearFigures`. */
export interface GearFigures {
  speed_ratio: number;
  torque_ratio: number;
  pace: number;
  crossing_mm: number;
  slowest: number;
  fastest: number;
  driven: number;
  contacts: Contact[];
  contact_ratio: number;
  slide_mm_s: number;
  most_slide_mm_s: number;
  partners: number;
}

function checkPair(pair: Pair): void {
  for (const teeth of [pair.teeth_1, pair.teeth_2]) {
    if (!(Number.isInteger(teeth) && teeth >= FEWEST && teeth <= MOST)) {
      throw new Error(`a wheel has ${FEWEST} to ${MOST} whole teeth`);
    }
  }
  if (pair.flank !== "involute" && pair.flank !== "pegs") throw new Error("the teeth are involute or pegs");
  if (!(Number.isFinite(pair.passed) && pair.passed >= 0 && pair.passed <= MOST_PASSED)) {
    throw new Error("the first wheel has turned by naught to a million teeth");
  }
}

export const pitchMm = (teeth: number) => (MODULE_MM * teeth) / 2;
export const baseMm = (teeth: number) => pitchMm(teeth) * Math.cos(PRESSURE);
const tipMm = (teeth: number) => pitchMm(teeth) + ADDENDUM * MODULE_MM;
const basePitchMm = () => Math.PI * MODULE_MM * Math.cos(PRESSURE);

export function reachMm(teeth: number): number {
  return Math.sqrt(tipMm(teeth) ** 2 - baseMm(teeth) ** 2) - pitchMm(teeth) * Math.sin(PRESSURE);
}

export function tooth(teeth: number): [number, number][] {
  const r = pitchMm(teeth);
  const base = baseMm(teeth);
  const tip = tipMm(teeth);
  const root = r - DEDENDUM * MODULE_MM;
  const low = Math.max(base, root);
  const front = Array.from({ length: FLANK_POINTS }, (_, i): [number, number] => {
    const radius = low + ((tip - low) * i) / (FLANK_POINTS - 1);
    const a = Math.acos(Math.min(1, base / radius));
    return [radius, Math.tan(PRESSURE) - PRESSURE - (Math.tan(a) - a)];
  });
  front.unshift([root, front[0][1]]);
  const width = (FILL * Math.PI) / teeth;
  const back = front.map(([radius, angle]): [number, number] => [radius, -width - angle]).reverse();
  return [...front, ...back];
}

interface Pegs {
  r1: number;
  r2: number;
  thick: number;
  lean: number;
}

export function pegLean(pair: Pair): number {
  return 2 * Math.asin((PEG * MODULE_MM) / (2 * (pitchMm(pair.teeth_1) + pitchMm(pair.teeth_2))));
}

function pushed(p: Pegs, turned: number): number {
  const x = p.r1 + p.r2 - p.r1 * Math.cos(turned - p.lean);
  const y = p.r1 * Math.sin(turned - p.lean);
  const d = Math.hypot(x, y);
  const c = (d * d + p.r2 * p.r2 - p.thick * p.thick) / (2 * d * p.r2);
  return c > 1 ? -Infinity : Math.atan2(y, x) + Math.acos(c) - p.lean;
}

function pegContact(p: Pegs, turned: number): { contact: Contact; crossing: number } {
  const u = turned - p.lean;
  const w = pushed(p, turned) + p.lean;
  const [x1, y1] = [p.r1 * Math.cos(u), p.r1 * Math.sin(u)];
  const [x2, y2] = [p.r1 + p.r2 - p.r2 * Math.cos(w), p.r2 * Math.sin(w)];
  return { contact: { x_mm: (x1 + x2) / 2, y_mm: (y1 + y2) / 2 }, crossing: x1 - (y1 * (x2 - x1)) / (y2 - y1) };
}

function handover(p: Pegs, step1: number, step2: number): number {
  let low = 0;
  let high = step1;
  for (let i = 0; i < 60; i++) {
    const middle = (low + high) / 2;
    if (pushed(p, middle) > pushed(p, middle - step1) + step2) low = middle;
    else high = middle;
  }
  return low;
}

function paceOf(pair: Pair, crossing: number): number {
  const a = pitchMm(pair.teeth_1) + pitchMm(pair.teeth_2);
  return ((crossing / (a - crossing)) * pair.teeth_2) / pair.teeth_1;
}

function slideOf(pair: Pair, contact: Contact, crossing: number): number {
  const omega = (2 * Math.PI * RPM) / 60;
  const both = omega * (1 + (paceOf(pair, crossing) * pair.teeth_1) / pair.teeth_2);
  return both * Math.hypot(contact.x_mm - crossing, contact.y_mm);
}

type Mesh = Pick<
  GearFigures,
  "driven" | "crossing_mm" | "contacts" | "slowest" | "fastest" | "contact_ratio" | "most_slide_mm_s"
>;

function meshInvolute(pair: Pair): Mesh {
  const r1 = pitchMm(pair.teeth_1);
  const before = reachMm(pair.teeth_2);
  const after = reachMm(pair.teeth_1);
  const pitch = basePitchMm();
  const at = (s: number): Contact => ({ x_mm: r1 + s * Math.sin(PRESSURE), y_mm: s * Math.cos(PRESSURE) });
  const first = (pair.passed - Math.floor(pair.passed)) * pitch;
  const places = [-3, -2, -1, 0, 1, 2]
    .map((k) => first + k * pitch)
    .filter((s) => s >= -before && s <= after)
    .sort((a, b) => Math.abs(a) - Math.abs(b));
  return {
    driven: pair.passed,
    crossing_mm: r1,
    contacts: places.map(at),
    slowest: 1,
    fastest: 1,
    contact_ratio: (before + after) / pitch,
    most_slide_mm_s: Math.max(slideOf(pair, at(-before), r1), slideOf(pair, at(after), r1)),
  };
}

function meshPegs(pair: Pair): Mesh {
  const p: Pegs = {
    r1: pitchMm(pair.teeth_1),
    r2: pitchMm(pair.teeth_2),
    thick: PEG * MODULE_MM,
    lean: pegLean(pair),
  };
  const step1 = (2 * Math.PI) / pair.teeth_1;
  const step2 = (2 * Math.PI) / pair.teeth_2;
  const last = handover(p, step1, step2);
  let whole = Math.floor(pair.passed);
  let turned = (pair.passed - whole) * step1;
  if (turned > last) {
    whole += 1;
    turned -= step1;
  }
  const { contact, crossing } = pegContact(p, turned);
  const ends = [last - step1, last].map((angle) => pegContact(p, angle));
  const paces = ends.map((end) => paceOf(pair, end.crossing));
  return {
    driven: whole + pushed(p, turned) / step2,
    crossing_mm: crossing,
    contacts: [contact],
    slowest: Math.min(...paces),
    fastest: Math.max(...paces),
    contact_ratio: 1,
    most_slide_mm_s: Math.max(...ends.map((end) => slideOf(pair, end.contact, end.crossing))),
  };
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

export function figures(pair: Pair): GearFigures {
  checkPair(pair);
  const mesh = pair.flank === "involute" ? meshInvolute(pair) : meshPegs(pair);
  return {
    ...mesh,
    speed_ratio: pair.teeth_1 / pair.teeth_2,
    torque_ratio: pair.teeth_2 / pair.teeth_1,
    pace: pair.flank === "involute" ? 1 : paceOf(pair, mesh.crossing_mm),
    slide_mm_s: slideOf(pair, mesh.contacts[0], mesh.crossing_mm),
    partners: pair.teeth_2 / gcd(pair.teeth_1, pair.teeth_2),
  };
}
