/**
 * The door that shuts gently, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/critical_damping.py`:
 * the door's angle after it was let go, how it meets the frame, and how long it takes with this oil and with the fitting one, held
 * to it by `simulate.test.ts`.
 *
 * Why here: the door moves at the reader's pace and the sliders answer at once. A change to the model is made in Python first.
 */

export type Kind = "frame" | "swing";

export const KINDS: readonly Kind[] = ["frame", "swing"];
const WIDTH_M = 0.9;
export const OPEN_DEG = 90;
const NEAR_DEG = 1;
const RULE_DEG = 12;
export const MASS_KG: readonly [number, number] = [20, 120];
export const SPRING_NM: readonly [number, number] = [5, 40];
export const OIL_NMS: readonly [number, number] = [0, 100];
const HALVINGS = 80;

/** The engine's `Door`: its kind, its mass, kg, the spring, N·m a radian, and the oil, N·m·s a radian. */
export interface Door {
  kind: Kind;
  mass_kg: number;
  spring_nm: number;
  oil_nms: number;
}

/** The engine's `Figures`. */
export interface DoorFigures {
  inertia_kgm2: number;
  critical_nms: number;
  zeta: number;
  slam_s: number | null;
  slam_m_s: number;
  over_deg: number;
  shut_s: number | null;
  critical_s: number;
  rule_s: number;
  quickest_nms: number;
}

function checkDoor(door: Door): void {
  if (!KINDS.includes(door.kind)) throw new Error("the door is one of frame, swing");
  const bounds: ["mass_kg" | "spring_nm" | "oil_nms", readonly [number, number]][] = [
    ["mass_kg", MASS_KG],
    ["spring_nm", SPRING_NM],
    ["oil_nms", OIL_NMS],
  ];
  for (const [name, [low, high]] of bounds) {
    // Written so that not-a-number is refused too.
    if (!(door[name] >= low && door[name] <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

const inertiaOf = (door: Door) => (door.mass_kg * WIDTH_M ** 2) / 3;

/** How fast the door would swing without oil, radians a second. */
const omegaOf = (door: Door) => Math.sqrt(door.spring_nm / inertiaOf(door));

/** The oil that is `zeta` times the critical amount for this door and spring, N·m·s a radian. */
export function oilFor(door: Door, zeta: number): number {
  return 2 * zeta * Math.sqrt(door.spring_nm * inertiaOf(door));
}

/** The angle as a share of the first one, `tau` = ω₀t after letting go, as if there were no frame. */
function shareAt(zeta: number, tau: number): number {
  const x = (zeta * zeta - 1) * tau * tau;
  // At the critical amount the two solutions fall together: the series holds on both sides of it.
  if (Math.abs(x) < 1e-6) return Math.exp(-zeta * tau) * (1 + x / 2 + zeta * tau * (1 + x / 6));
  const root = Math.sqrt(Math.abs(zeta * zeta - 1));
  if (x < 0) return Math.exp(-zeta * tau) * (Math.cos(root * tau) + (zeta / root) * Math.sin(root * tau));
  const slow = 1 / (zeta + root);
  const fast = zeta + root;
  return (fast * Math.exp(-slow * tau) - slow * Math.exp(-fast * tau)) / (fast - slow);
}

/** ω₀t when the door first reaches the middle, below the critical amount. */
const touchOf = (zeta: number) => (Math.PI - Math.acos(zeta)) / Math.sqrt(1 - zeta * zeta);

/** How far the door stands open `t_s` after it was let go, degrees; negative past the middle. In a frame it stays there. */
export function angle(door: Door, t_s: number): number {
  if (!(t_s >= 0)) throw new Error("the time must not be negative");
  const zeta = door.oil_nms / oilFor(door, 1);
  const tau = omegaOf(door) * t_s;
  if (door.kind === "frame" && zeta < 1 && tau >= touchOf(zeta)) return 0;
  return OPEN_DEG * shareAt(zeta, tau);
}

/** Where `inside` turns true between two times. */
function crossing(inside: (tau: number) => boolean, from: number, to: number): number {
  let [low, high] = [from, to];
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    if (inside(middle)) high = middle;
    else low = middle;
  }
  return high;
}

/** ω₀t when the door first comes within `deg` of the middle. */
function firstWithin(zeta: number, deg: number): number {
  const inside = (tau: number) => OPEN_DEG * shareAt(zeta, tau) <= deg;
  if (zeta < 1) return crossing(inside, 0, touchOf(zeta));
  let high = 1;
  while (!inside(high)) high *= 2;
  return crossing(inside, 0, high);
}

/** ω₀t from when on a swing door stays within `NEAR_DEG`, below the critical amount and with some oil. */
function rests(zeta: number): number {
  const half = Math.PI / Math.sqrt(1 - zeta * zeta);
  // The furthest points come every half swing, each a fixed share of the one before: the last one outside.
  const last = Math.ceil(Math.log(OPEN_DEG / NEAR_DEG) / (zeta * half)) - 1;
  const start = last * half;
  return crossing((tau) => OPEN_DEG * Math.abs(shareAt(zeta, tau)) <= NEAR_DEG, start, start + touchOf(zeta));
}

function shutOf(kind: Kind, zeta: number): number | null {
  if (kind === "frame" || zeta >= 1) return firstWithin(zeta, NEAR_DEG);
  return zeta > 0 ? rests(zeta) : null;
}

/** The page's numbers. */
export function figures(door: Door): DoorFigures {
  checkDoor(door);
  const omega = omegaOf(door);
  const critical = oilFor(door, 1);
  const zeta = door.oil_nms / critical;
  const free = zeta < 1;
  const slams = free && door.kind === "frame";
  const touch = slams ? touchOf(zeta) : null;
  const shut = shutOf(door.kind, zeta);
  const near = Math.log(OPEN_DEG / NEAR_DEG);
  return {
    inertia_kgm2: inertiaOf(door),
    critical_nms: critical,
    zeta,
    slam_s: touch === null ? null : touch / omega,
    slam_m_s: touch === null ? 0 : WIDTH_M * omega * ((OPEN_DEG * Math.PI) / 180) * Math.exp(-zeta * touch),
    over_deg: free && !slams ? OPEN_DEG * Math.exp((-Math.PI * zeta) / Math.sqrt(1 - zeta * zeta)) : 0,
    shut_s: shut === null ? null : shut / omega,
    critical_s: firstWithin(1, NEAR_DEG) / omega,
    rule_s: firstWithin(zeta, RULE_DEG) / omega,
    quickest_nms: oilFor(door, near / Math.hypot(Math.PI, near)),
  };
}
