/**
 * The spy hole in the door, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/door_viewer.py` — the patent's two viewers and the bare hole, a line
 * of sight followed through every surface, the picture's edge, the patch seen from the outside and the page's
 * figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the eye and the visitor, and both views follow at once. No time loop. Not ported:
 * the page's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

const GLASS = 1.51633;
const AIR = 1.0;
const BUILDS = ["wide", "slim", "hole"] as const;
const SIDES = ["inside", "outside"] as const;
export const EYE_MM = [10.0, 100.0] as const;
export const ASIDE_M = [0.0, 3.0] as const;
export const AWAY_M = [0.3, 2.0] as const;
const VISITOR_M = 1.0;
const ROOM_M = 3.0;
const STEEPEST_DEG = 60.0;
const HALVINGS = 50;
export const PUPIL_MM = 4.0;
const PUPIL_STEPS = 5;
const AIM_STEPS = 200;

export type BuildKind = (typeof BUILDS)[number];
export type Side = (typeof SIDES)[number];

/** The engine's `Look`: which viewer, the eye's side and distance, the visitor beside and before the door. */
export interface Look {
  build: BuildKind;
  side: Side;
  eye_mm: number;
  aside_m: number;
  away_m: number;
}

/** The engine's `Shape`: a viewer's lenses as the patent prints them, mm. */
interface Shape {
  front_r: number;
  front_thick: number;
  front_half: number;
  hollow_r: number;
  hollow_deep: number;
  second_r: number;
  second_deep: number;
  second_thick: number;
  second_half: number;
  eyepiece_r: number;
  eyepiece_thick: number;
  eyepiece_half: number;
}

const WIDE: Shape = {
  front_r: 25.0,
  front_thick: 4.3,
  front_half: 10.0,
  hollow_r: 4.5,
  hollow_deep: 3.0,
  second_r: 6.0,
  second_deep: 1.5,
  second_thick: 2.5,
  second_half: 5.5,
  eyepiece_r: 24.8,
  eyepiece_thick: 1.8,
  eyepiece_half: 4.8,
};
const SLIM: Shape = {
  front_r: 25.0,
  front_thick: 3.6,
  front_half: 7.5,
  hollow_r: 4.5,
  hollow_deep: 3.0,
  second_r: 4.5,
  second_deep: 1.5,
  second_thick: 2.0,
  second_half: 4.8,
  eyepiece_r: 25.0,
  eyepiece_thick: 1.8,
  eyepiece_half: 3.35,
};

/** The engine's `Surface`: where on the axis, its radius (null is flat), the glass before and behind, its half opening. */
export interface Surface {
  at: number;
  r: number | null;
  before: number;
  behind: number;
  half: number;
}

/** The engine's `Build`. */
interface Build {
  surfaces: Surface[];
  front_f: number | null;
  back_f: number | null;
  apart_mm: number | null;
  length_mm: number;
}

/** The engine's `Sight`. */
interface Sight {
  points: [number, number][];
  leaving_deg: number;
  through: boolean;
}

/** The engine's `DoorviewerFigures`. */
export interface DoorviewerFigures {
  front_f_mm: number | null;
  back_f_mm: number | null;
  apart_mm: number | null;
  length_mm: number;
  shrink: number;
  picture_deg: number;
  field_deg: number | null;
  patch_m: number | null;
  focus_m: number;
  visitor_deg: number;
  visitor_at_deg: number | null;
}

const degrees = (rad: number) => (rad * 180) / Math.PI;
const radians = (deg: number) => (deg * Math.PI) / 180;
const within = (v: number, [lo, hi]: readonly [number, number]) => Number.isFinite(v) && v >= lo && v <= hi;

/** The engine's `Look.__post_init__`: the same bounds, the same refusals. */
function checkLook(look: Look): void {
  if (!BUILDS.includes(look.build)) throw new Error("the door has a wide viewer, a slim one or a hole");
  if (!SIDES.includes(look.side)) throw new Error("the eye is inside or outside");
  if (!within(look.eye_mm, EYE_MM)) throw new Error("the eye is 10 to 100 mm from the glass");
  if (!within(look.aside_m, ASIDE_M)) throw new Error("the visitor stands 0 to 3 m beside the door");
  if (!within(look.away_m, AWAY_M)) throw new Error("the visitor stands 0.3 to 2 m before the door");
}

const opening = (r: number, deep: number) => Math.sqrt(r * r - (r - deep) ** 2);

function paraxial(surfaces: Surface[], height: number, slope: number): [number, number] {
  let [y, u, at] = [height, slope, surfaces[0].at];
  for (const s of surfaces) {
    y += u * (s.at - at);
    at = s.at;
    const bend = s.r === null ? 0 : ((s.behind - s.before) / s.r) * y;
    u = (s.before * u - bend) / s.behind;
  }
  return [y, u];
}

function eyepiece(p: Shape, first: number): Surface[] {
  return [
    { at: first, r: p.eyepiece_r, before: AIR, behind: GLASS, half: p.eyepiece_half },
    { at: first + p.eyepiece_thick, r: -p.eyepiece_r, before: GLASS, behind: AIR, half: p.eyepiece_half },
  ];
}

/** The engine's `_build`: the viewer put together, the eyepiece where its focus and the front group's coincide. */
export function buildOf(kind: BuildKind): Build {
  if (kind === "hole") {
    const whole = buildOf("wide").length_mm;
    const end = (at: number): Surface => ({ at, r: null, before: AIR, behind: AIR, half: WIDE.eyepiece_half });
    return { surfaces: [end(0), end(whole)], front_f: null, back_f: null, apart_mm: null, length_mm: whole };
  }
  const p = kind === "wide" ? WIDE : SLIM;
  const flat = p.front_thick + p.second_thick;
  const front: Surface[] = [
    { at: 0, r: p.front_r, before: AIR, behind: GLASS, half: p.front_half },
    {
      at: p.front_thick - p.hollow_deep,
      r: p.hollow_r,
      before: GLASS,
      behind: AIR,
      half: opening(p.hollow_r, p.hollow_deep),
    },
    {
      at: p.front_thick + p.second_deep,
      r: -p.second_r,
      before: AIR,
      behind: GLASS,
      half: opening(p.second_r, p.second_deep),
    },
    { at: flat, r: null, before: GLASS, behind: AIR, half: p.second_half },
  ];
  const [y, u] = paraxial(front, 1, 0);
  const focus = flat - y / u;
  const [backY, backU] = paraxial(eyepiece(p, 0), 1, 0);
  const first = focus - backY / backU;
  return {
    surfaces: [...front, ...eyepiece(p, first)],
    front_f: -1 / u,
    back_f: -1 / backU,
    apart_mm: first + p.eyepiece_thick / 2 - p.front_thick,
    length_mm: first + p.eyepiece_thick,
  };
}

function seenFrom(build: Build, side: Side): Surface[] {
  if (side === "outside") return build.surfaces;
  return [...build.surfaces].reverse().map((s) => ({
    at: build.length_mm - s.at,
    r: s.r === null ? null : -s.r,
    before: s.behind,
    behind: s.before,
    half: s.half,
  }));
}

/** Where a line meets a surface, and the surface's normal there; null past the sphere. */
function meet(s: Surface, x: number, y: number, dx: number, dy: number): [number, number, number, number] | null {
  if (s.r === null) {
    const way = (s.at - x) / dx;
    return [x + way * dx, y + way * dy, -1, 0];
  }
  const middle = s.at + s.r;
  const along = (x - middle) * dx + y * dy;
  const rest = along * along - ((x - middle) ** 2 + y * y - s.r * s.r);
  if (rest < 0) return null;
  const way = -along - Math.sign(s.r) * Math.sqrt(rest);
  const [atX, atY] = [x + way * dx, y + way * dy];
  // `s.r` carries the sign the engine takes with `copysign`.
  return [atX, atY, (atX - middle) / s.r, atY / s.r];
}

function follow(surfaces: Surface[], eyeMm: number, angleDeg: number, heightMm = 0): Sight {
  let [x, y] = [-eyeMm, heightMm];
  let [dx, dy] = [Math.cos(radians(angleDeg)), Math.sin(radians(angleDeg))];
  const points: [number, number][] = [[x, y]];
  const blocked = (): Sight => ({ points, leaving_deg: 0, through: false });
  for (const s of surfaces) {
    const met = meet(s, x, y, dx, dy);
    if (met === null) return blocked();
    const [atX, atY, nx, ny] = met;
    [x, y] = [atX, atY];
    points.push([x, y]);
    const share = s.before / s.behind;
    const facing = -(dx * nx + dy * ny);
    const left = 1 - share * share * (1 - facing * facing);
    if (Math.abs(y) > s.half || left < 0) return blocked();
    const turn = share * facing - Math.sqrt(left);
    [dx, dy] = [share * dx + turn * nx, share * dy + turn * ny];
  }
  return { points, leaving_deg: degrees(Math.atan2(dy, dx)), through: true };
}

export function sight(look: Look, angleDeg: number): Sight {
  checkLook(look);
  if (!(Math.abs(angleDeg) <= STEEPEST_DEG)) throw new Error("a line of sight leaves the eye at 60 degrees at most");
  return follow(seenFrom(buildOf(look.build), look.side), look.eye_mm, angleDeg);
}

function edgeOf(surfaces: Surface[], eyeMm: number): number {
  let [low, high] = [0, STEEPEST_DEG];
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (follow(surfaces, eyeMm, middle).through) low = middle;
    else high = middle;
  }
  return low;
}

function placeOf(surfaces: Surface[], eyeMm: number, edge: number, angleDeg: number): number | null {
  if (follow(surfaces, eyeMm, edge).leaving_deg < angleDeg) return null;
  let [low, high] = [0, edge];
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (follow(surfaces, eyeMm, middle).leaving_deg < angleDeg) low = middle;
    else high = middle;
  }
  return high;
}

function patchOf(surfaces: Surface[], eyeMm: number): number {
  let widest = 0;
  for (let step = 0; step <= PUPIL_STEPS; step++) {
    const height = ((-PUPIL_MM / 2) * step) / PUPIL_STEPS;
    for (let aim = -AIM_STEPS; aim <= AIM_STEPS; aim++) {
      const at = (surfaces[0].half * aim) / AIM_STEPS;
      const line = follow(surfaces, eyeMm, degrees(Math.atan2(at - height, eyeMm)), height);
      if (!line.through) continue;
      const far = line.points[line.points.length - 1][1] + 1000 * ROOM_M * Math.tan(radians(line.leaving_deg));
      widest = Math.max(widest, Math.abs(far));
    }
  }
  return (2 * widest) / 1000;
}

export function figures(look: Look): DoorviewerFigures {
  checkLook(look);
  const build = buildOf(look.build);
  const surfaces = seenFrom(build, look.side);
  const edge = edgeOf(surfaces, look.eye_mm);
  const inside = look.side === "inside";
  const away = 1000 * (inside ? VISITOR_M : ROOM_M);
  const [y, u] = paraxial(seenFrom(build, inside ? "outside" : "inside"), away, 1);
  const visitor = degrees(Math.atan2(look.aside_m, look.away_m));
  return {
    front_f_mm: build.front_f,
    back_f_mm: build.back_f,
    apart_mm: build.apart_mm,
    length_mm: build.length_mm,
    shrink: build.front_f === null || build.back_f === null ? 1 : -build.back_f / build.front_f,
    picture_deg: 2 * edge,
    field_deg: inside ? 2 * sight(look, edge).leaving_deg : null,
    patch_m: inside ? null : patchOf(surfaces, look.eye_mm),
    focus_m: (look.eye_mm + y / u) / 1000,
    visitor_deg: visitor,
    visitor_at_deg: inside ? placeOf(surfaces, look.eye_mm, edge, visitor) : null,
  };
}
