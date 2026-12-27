/**
 * The arm that reckons backwards, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/robot_kinematics.py`:
 * where the hand of an arm of two links is for its two angles, and which angles take it to a cup, held to it by `simulate.test.ts`.
 *
 * Why here: the arm follows the cup under the reader's finger. A change to the model is made in Python first.
 */

export type Who = "you" | "arm";
export type Side = "left" | "right";
type Place = "inside" | "stretched" | "folded" | "far" | "near" | "centre";

export const WHOS: readonly Who[] = ["you", "arm"];
export const SIDES: readonly Side[] = ["left", "right"];
export const LINK_CM: readonly [number, number] = [20, 45];
export const TABLE_CM: readonly [number, number] = [-90, 90];
export const TURN_DEG: readonly [number, number] = [-180, 180];
const ON_RIM = 1e-12;

/** The engine's `Setup`: the links, cm, the cup's place, cm, who sets the joints, the elbow's side, the reader's angles, degrees. */
export interface Setup {
  upper_cm: number;
  fore_cm: number;
  x_cm: number;
  y_cm: number;
  who: Who;
  side: Side;
  shoulder_deg: number;
  elbow_deg: number;
}

/** The engine's `Pose`. */
export interface Pose {
  shoulder_deg: number;
  elbow_deg: number;
}

/** The engine's `Figures`. */
export interface ArmFigures {
  distance_cm: number;
  inner_cm: number;
  outer_cm: number;
  place: Place;
  gap_cm: number;
  left: Pose;
  right: Pose;
  turn_deg_cm: number | null;
  pose: Pose;
  elbow_x_cm: number;
  elbow_y_cm: number;
  hand_x_cm: number;
  hand_y_cm: number;
  miss_cm: number;
}

type Measure = "upper_cm" | "fore_cm" | "x_cm" | "y_cm" | "shoulder_deg" | "elbow_deg";

function checkSetup(setup: Setup): void {
  if (!WHOS.includes(setup.who)) throw new Error("who is one of you, arm");
  if (!SIDES.includes(setup.side)) throw new Error("side is one of left, right");
  const bounds: [Measure, readonly [number, number]][] = [
    ["upper_cm", LINK_CM],
    ["fore_cm", LINK_CM],
    ["x_cm", TABLE_CM],
    ["y_cm", TABLE_CM],
    ["shoulder_deg", TURN_DEG],
    ["elbow_deg", TURN_DEG],
  ];
  for (const [name, [low, high]] of bounds) {
    // Written so that not-a-number is refused too.
    if (!(setup[name] >= low && setup[name] <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

/** The same direction between −180 and 180 degrees. */
function wrapped(deg: number): number {
  if (deg > 180) return deg - 360;
  return deg <= -180 ? deg + 360 : deg;
}

/** Forwards: the elbow's place and the hand's, cm. */
export function places(setup: Setup, pose: Pose): [number, number, number, number] {
  const first = radians(pose.shoulder_deg);
  const second = first + radians(pose.elbow_deg);
  const x = setup.upper_cm * Math.cos(first);
  const y = setup.upper_cm * Math.sin(first);
  return [x, y, x + setup.fore_cm * Math.cos(second), y + setup.fore_cm * Math.sin(second)];
}

/** Where the cup stands to the ring; in squares, which are exact for the sliders' steps. */
function placeOf(setup: Setup): Place {
  const square = setup.x_cm ** 2 + setup.y_cm ** 2;
  const outer = (setup.upper_cm + setup.fore_cm) ** 2;
  const inner = (setup.upper_cm - setup.fore_cm) ** 2;
  const near = ON_RIM * outer;
  if (inner <= near && square <= near) return "centre";
  if (Math.abs(square - outer) <= near) return "stretched";
  if (Math.abs(square - inner) <= near) return "folded";
  if (square > outer) return "far";
  return square < inner ? "near" : "inside";
}

/** The elbow's angle without its sign, radians, by the law of cosines. */
function bendOf(setup: Setup, place: Place): number {
  if (place === "stretched" || place === "far") return 0;
  if (place !== "inside") return Math.PI;
  const [a, b] = [setup.upper_cm, setup.fore_cm];
  return Math.acos((setup.x_cm ** 2 + setup.y_cm ** 2 - a * a - b * b) / (2 * a * b));
}

/** Backwards: the angles that take the hand to the cup, or point it there; the elbow left of the way, and right of it. */
function reckoned(setup: Setup, place: Place): [Pose, Pose] {
  const bend = bendOf(setup, place);
  const direction = Math.atan2(setup.y_cm, setup.x_cm);
  if (place !== "inside") {
    // Straight or folded there is one answer; folded back past the shoulder, the upper link points away from the cup.
    const away = bend > 0 && setup.fore_cm > setup.upper_cm;
    const only = { shoulder_deg: wrapped(degrees(direction) + (away ? 180 : 0)), elbow_deg: degrees(bend) };
    return [only, only];
  }
  const corner = Math.atan2(setup.fore_cm * Math.sin(bend), setup.upper_cm + setup.fore_cm * Math.cos(bend));
  return [
    { shoulder_deg: wrapped(degrees(direction + corner)), elbow_deg: -degrees(bend) },
    { shoulder_deg: wrapped(degrees(direction - corner)), elbow_deg: degrees(bend) },
  ];
}

/** The page's numbers. */
export function figures(setup: Setup): ArmFigures {
  checkSetup(setup);
  const place = placeOf(setup);
  const [left, right] = reckoned(setup, place);
  const distance = Math.hypot(setup.x_cm, setup.y_cm);
  const inner = Math.abs(setup.upper_cm - setup.fore_cm);
  const outer = setup.upper_cm + setup.fore_cm;
  const twist = setup.upper_cm * setup.fore_cm * Math.sin(radians(right.elbow_deg));
  const answer = setup.side === "left" ? left : right;
  const own = { shoulder_deg: setup.shoulder_deg, elbow_deg: setup.elbow_deg };
  const pose = setup.who === "you" ? own : answer;
  const [elbowX, elbowY, handX, handY] = places(setup, pose);
  const gap = place === "far" ? distance - outer : place === "near" ? inner - distance : 0;
  return {
    distance_cm: distance,
    inner_cm: inner,
    outer_cm: outer,
    place,
    gap_cm: gap,
    left,
    right,
    turn_deg_cm: place === "inside" ? degrees(distance / twist) : null,
    pose,
    elbow_x_cm: elbowX,
    elbow_y_cm: elbowY,
    hand_x_cm: handX,
    hand_y_cm: handY,
    miss_cm: Math.hypot(handX - setup.x_cm, handY - setup.y_cm),
  };
}
