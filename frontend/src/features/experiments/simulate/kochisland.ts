/**
 * The island with an endless shore, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/koch_snowflake.py`,
 * a side of the island step by step, the page's figures and the plant drawn by a rule, held to it by `simulate.test.ts`.
 *
 * Why here: the bumps grow while the reader looks on, and the sliders answer at once. A change to the model is made in Python first.
 */

type Range = readonly [number, number];
export type Point = readonly [number, number];
/** From where to where. */
type Stroke = readonly [number, number, number, number];

export const STEPS: Range = [0, 80];
export const BEND_DEG: Range = [0, 75];
export const ZOOM: Range = [0, 20];
/** The triangle's side, mm. */
export const SIDE_MM = 20;
/** A carbon atom's width, mm. */
const ATOM_MM = 1e-7;
/** The plant's rules and by how much its branches turn, degrees. */
const PLANT_RULES: Readonly<Record<string, string>> = { X: "F+[[X]-X]-F[-FX]+X", F: "FF" };
const PLANT_DEG = 25;

/** The engine's `Setup`: how often bumps were set on, how steeply a bump rises, degrees, and how often the lens has enlarged the
 *  topmost tip. */
export interface Setup {
  steps: number;
  bend_deg: number;
  zoom: number;
}

/** The engine's `Figures`. */
export interface KochislandFigures {
  shrink: number;
  pieces: number;
  piece_mm: number;
  edge_mm: number;
  growth_pct: number;
  area_mm2: number;
  area_limit_mm2: number;
  room_mm: number;
  dimension: number;
  lens_mm: number;
  atom_step: number;
  atom_edge_mm: number;
}

const whole = (value: number, [low, high]: Range) => Number.isInteger(value) && value >= low && value <= high;
const radians = (deg: number) => (deg * Math.PI) / 180;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function check(s: Setup): void {
  if (!whole(s.steps, STEPS)) throw new Error("0 to 80 steps are done");
  if (!(s.bend_deg >= BEND_DEG[0] && s.bend_deg <= BEND_DEG[1])) throw new Error("a bump rises by 0 to 75 degrees");
  if (!whole(s.zoom, ZOOM)) throw new Error("the lens enlarges 0 to 20 times");
}

const shrinkOf = (bendDeg: number) => 2 + 2 * Math.cos(radians(bendDeg));

/** The page's numbers. */
export function figures(s: Setup): KochislandFigures {
  check(s);
  const k = shrinkOf(s.bend_deg);
  const bend = radians(s.bend_deg);
  const edge = (steps: number) => 3 * SIDE_MM * (4 / k) ** steps;
  const triangle = (Math.sqrt(3) / 4) * SIDE_MM ** 2;
  const first = (3 * SIDE_MM ** 2 * Math.sin(bend) * Math.cos(bend)) / k ** 2;
  const left = 4 / k ** 2;
  let atomStep = 0;
  while (SIDE_MM / k ** atomStep > ATOM_MM) atomStep += 1;
  const middle = SIDE_MM / (2 * Math.sqrt(3));
  return {
    shrink: k,
    pieces: 3 * 4 ** s.steps,
    piece_mm: SIDE_MM / k ** s.steps,
    edge_mm: edge(s.steps),
    growth_pct: 100 * (4 / k - 1),
    area_mm2: triangle + (first * (1 - left ** s.steps)) / (1 - left),
    area_limit_mm2: triangle + first / (1 - left),
    room_mm: 2 * Math.max(2 * middle, middle + (SIDE_MM / 2) * Math.tan(bend / 2)),
    dimension: Math.log(4) / Math.log(k),
    lens_mm: SIDE_MM / k ** s.zoom,
    atom_step: atomStep,
    atom_edge_mm: edge(atomStep),
  };
}

/** One side of the triangle, from (0, 0) to (1, 0), after so many steps, its bumps upwards; of the last step's only the share
 *  `grown` of their height stands. */
export function side(steps: number, bendDeg: number, grown: number): Point[] {
  const k = shrinkOf(bendDeg);
  const high = Math.sin(radians(bendDeg)) / k;
  let points: Point[] = [
    [0, 0],
    [1, 0],
  ];
  for (let step = 1; step <= steps; step += 1) {
    const up = high * (step === steps ? grown : 1);
    const bent: Point[] = [points[0]];
    for (let n = 1; n < points.length; n += 1) {
      const [ax, ay] = points[n - 1];
      const [bx, by] = points[n];
      const [dx, dy] = [bx - ax, by - ay];
      bent.push(
        [ax + dx / k, ay + dy / k],
        [ax + dx * 0.5 - dy * up, ay + dx * up + dy * 0.5],
        [bx - dx / k, by - dy / k],
        [bx, by],
      );
    }
    points = bent;
  }
  return points;
}

/** The plant's strokes, each 1 long, from its foot at (0, 0). `F` draws, `+` turns left and `-` right, `[` keeps the place and `]`
 *  goes back to it. */
export function plant(rounds: number): Stroke[] {
  let word = "-X";
  for (let n = 0; n < rounds; n += 1) word = [...word].map((letter) => PLANT_RULES[letter] ?? letter).join("");
  let [x, y, wx, wy] = [0, 0, 0, 1];
  const turn = (deg: number) => {
    const [c, s] = [Math.cos(radians(deg)), Math.sin(radians(deg))];
    [wx, wy] = [wx * c - wy * s, wx * s + wy * c];
  };
  const kept: Stroke[] = [];
  const strokes: Stroke[] = [];
  for (const letter of word) {
    if (letter === "F") {
      strokes.push([x, y, x + wx, y + wy]);
      [x, y] = [x + wx, y + wy];
    } else if (letter === "+") turn(PLANT_DEG);
    else if (letter === "-") turn(-PLANT_DEG);
    else if (letter === "[") kept.push([x, y, wx, wy]);
    else if (letter === "]") [x, y, wx, wy] = kept.pop() ?? [x, y, wx, wy];
  }
  return strokes;
}
