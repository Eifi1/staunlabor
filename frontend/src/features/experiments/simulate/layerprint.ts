/**
 * The hollow ball from a 3D printer, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/layer_printing.py`, the layers and the page's figures, held to it by `simulate.test.ts`.
 *
 * Why here: the layers are drawn while the ball grows. Lengths are in mm, heights from the ball's middle. A change to the model is
 * made in Python first, where it is explained.
 */

type Range = readonly [number, number];
export type Way = "whole" | "domes" | "bowls";
export type Support = "on" | "off";

export const WAYS: readonly Way[] = ["whole", "domes", "bowls"];
export const DIAMETER_MM: Range = [20, 100];
export const WALL_MM: Range = [1, 5];
export const LAYER_MM: Range = [0.05, 0.3];
export const WIDTH_MM: Range = [0.4, 0.8];
const FILAMENT_MM = 1.75;
const DENSITY = 1.24;
const SPEED_MM_S = 60;
const FILL = 0.2;
const HAIR = 1e-9;

/** The engine's `Setup`: how the ball is printed, its diameter and wall, the layers' height and the thread's width, whether supports
 *  are printed, and how far the print has come, in percent of its layers. */
export interface Setup {
  way: Way;
  diameter_mm: number;
  wall_mm: number;
  layer_mm: number;
  width_mm: number;
  support: Support;
  done_pct: number;
}

/** The engine's `Rim`: a layer's height above the ball's middle, its outer and inner radius, and how far it reaches past the layer
 *  beneath, outwards and into the hollow. */
export interface Rim {
  z_mm: number;
  outer_mm: number;
  inner_mm: number;
  out_mm: number;
  in_mm: number;
}

/** The engine's `Figures`: a piece's layers, those printed and those that hang, the steepest slope that holds, how far the supports
 *  reach, the plastic, the filament and the time, and the last layer's step, rest and ridge. */
export interface LayerprintFigures {
  layers: number;
  printed: number;
  limit_deg: number;
  hanging: number;
  hung: number;
  outside_mm: number;
  inside_mm: number;
  wall_g: number;
  outside_g: number;
  inside_g: number;
  filament_m: number;
  minutes: number;
  step_mm: number | null;
  held: number | null;
  ridge_mm: number | null;
}

const within = (value: number, [low, high]: Range) => value >= low && value <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function check(s: Setup): void {
  if (!WAYS.includes(s.way)) throw new Error("the ball is printed whole, as two domes or as two bowls");
  if (!within(s.diameter_mm, DIAMETER_MM)) throw new Error("the ball is 20 to 100 mm across");
  if (!within(s.wall_mm, WALL_MM)) throw new Error("the wall is 1 to 5 mm thick");
  if (!within(s.layer_mm, LAYER_MM)) throw new Error("a layer is 0.05 to 0.3 mm high");
  if (!within(s.width_mm, WIDTH_MM)) throw new Error("a thread is 0.4 to 0.8 mm wide");
  if (s.support !== "on" && s.support !== "off") throw new Error("supports are on or off");
  if (!within(s.done_pct, [0, 100])) throw new Error("0 to 100 percent are printed");
}

const radiusAt = (ball: number, z: number) => Math.sqrt(Math.max(0, ball ** 2 - z ** 2));

/** The layers of one piece, from the plate up. */
export function rims(s: Setup): Rim[] {
  check(s);
  const radius = s.diameter_mm / 2;
  const hollow = radius - s.wall_mm;
  const half = Math.floor(radius / s.layer_mm + 0.5);
  const first = s.way === "domes" ? 0 : -half;
  const last = s.way === "bowls" ? 0 : half;
  const found: Rim[] = [];
  for (let k = first; k < last; k += 1) {
    const z = (k + 0.5) * s.layer_mm;
    const outer = radiusAt(radius, z);
    const inner = radiusAt(hollow, z);
    const below = found.at(-1);
    found.push({
      z_mm: z,
      outer_mm: outer,
      inner_mm: inner,
      out_mm: below ? Math.max(0, outer - below.outer_mm) : 0,
      in_mm: below ? Math.max(0, below.inner_mm - inner) : 0,
    });
  }
  return found;
}

/** The thread's cross-section: a rectangle with half circles for ends. */
const threadMm2 = (layer: number, width: number) => layer * (width - layer) + (Math.PI * layer ** 2) / 4;

/** From the axis to the supports' edge, outside and inside. */
function reaches(s: Setup, layers: readonly Rim[]): [number, number] {
  const most = s.width_mm / 2 + HAIR;
  let [outside, inside] = [0, 0];
  for (const rim of layers) {
    if (rim.out_mm > most) outside = Math.max(outside, rim.outer_mm);
    if (rim.in_mm > most) inside = Math.max(inside, rim.inner_mm + rim.in_mm);
  }
  return [outside, inside];
}

/** The last layer printed: its step, how much of its thread rests, and the ridge on the ball's outside. */
function topOf(s: Setup, top: Rim | undefined): Pick<LayerprintFigures, "step_mm" | "held" | "ridge_mm"> {
  if (!top) return { step_mm: null, held: null, ridge_mm: null };
  const step = Math.max(top.out_mm, top.in_mm);
  return {
    step_mm: step,
    held: Math.max(0, 1 - step / s.width_mm),
    ridge_mm: s.layer_mm * Math.min(1, Math.abs(top.z_mm) / (s.diameter_mm / 2)),
  };
}

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/** The page's numbers. */
export function figures(s: Setup): LayerprintFigures {
  const layers = rims(s);
  const printed = Math.floor((layers.length * s.done_pct) / 100 + 0.5);
  const most = s.width_mm / 2 + HAIR;
  const hangs = layers.map((rim) => Math.max(rim.out_mm, rim.in_mm) > most);
  const [outside, inside] = s.support === "on" ? reaches(s, layers) : [0, 0];
  const grams = ((Math.PI * s.layer_mm * DENSITY) / 1000) * (s.way === "whole" ? 1 : 2);
  const wall = grams * sum(layers.map((rim) => rim.outer_mm ** 2 - rim.inner_mm ** 2));
  const under = layers.filter((rim) => rim.z_mm < 0);
  const outsideG = grams * FILL * sum(under.map((rim) => Math.max(0, outside ** 2 - rim.outer_mm ** 2)));
  const insideG = grams * FILL * sum(layers.map((rim) => Math.min(inside, rim.inner_mm) ** 2));
  const plastic = ((wall + outsideG + insideG) / DENSITY) * 1000;
  return {
    layers: layers.length,
    printed,
    limit_deg: (Math.atan(s.width_mm / (2 * s.layer_mm)) * 180) / Math.PI,
    hanging: hangs.filter(Boolean).length,
    hung: hangs.slice(0, printed).filter(Boolean).length,
    outside_mm: outside,
    inside_mm: inside,
    wall_g: wall,
    outside_g: outsideG,
    inside_g: insideG,
    filament_m: plastic / ((Math.PI * FILAMENT_MM ** 2) / 4) / 1000,
    minutes: plastic / threadMm2(s.layer_mm, s.width_mm) / SPEED_MM_S / 60,
    ...topOf(s, layers[printed - 1]),
  };
}
