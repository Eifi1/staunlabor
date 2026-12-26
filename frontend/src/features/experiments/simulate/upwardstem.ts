/**
 * The stem that finds its way up, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/gravitropism.py`:
 * a stem laid on its side bends up by the sine of its angle and straightens again, stepped through a day by Runge and Kutta, held to
 * the engine by `simulate.test.ts`.
 *
 * Why here: the stem moves at the reader's pace and the sliders answer at once. A change to the model is made in Python first.
 */

export type Pot = "still" | "disc";

export const POTS: readonly Pot[] = ["still", "disc"];
export const FEEL_CM_H = 0.2;
export const TILT_DEG: readonly [number, number] = [5, 175];
export const LENGTH_CM: readonly [number, number] = [2, 10];
export const STRAIGHTEN_H: readonly [number, number] = [0, 2];
export const DISC_H: readonly [number, number] = [0, 12];
export const DAY_H = 24;
const STEP_H = 0.05;
const STEPS = 480;
const PIECES = 100;
export const NEAR_DEG = 5;
const TURNS_H = 60;

/** The engine's `Setup`: the angle the pot is laid at, degrees, the length that can bend, cm, the straightening, 1/h, and whether and
 *  after how many hours the pot is put on the turning disc. */
export interface Setup {
  tilt_deg: number;
  length_cm: number;
  straighten_h: number;
  pot: Pot;
  disc_h: number;
}

/** The engine's `Figures`. */
export interface StemFigures {
  bending: number | null;
  start_deg_h: number;
  near_h: number | null;
  vertical_h: number | null;
  over_deg: number;
  places: number;
  rest_deg: number | null;
  put_deg: number;
  day_deg: number;
  tremble_deg: number;
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

function checkSetup(setup: Setup): void {
  if (!POTS.includes(setup.pot)) throw new Error("the pot is one of still, disc");
  const bounds: ["tilt_deg" | "length_cm" | "straighten_h" | "disc_h", readonly [number, number]][] = [
    ["tilt_deg", TILT_DEG],
    ["length_cm", LENGTH_CM],
    ["straighten_h", STRAIGHTEN_H],
    ["disc_h", DISC_H],
  ];
  for (const [name, [low, high]] of bounds) {
    // Written so that not-a-number is refused too.
    if (!(setup[name] >= low && setup[name] <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
  if ((2 * setup.disc_h) % 1) throw new Error("disc_h must be whole or half hours");
}

/** The angles along the stem, radians, from the bend at each place, summed from the pot by trapezia; into `out`. */
function anglesInto(out: number[], tilt: number, bends: number[]): number[] {
  out[0] = tilt;
  for (let i = 1; i <= PIECES; i++) out[i] = out[i - 1] + (bends[i - 1] + bends[i]) / (2 * PIECES);
  return out;
}

const places = () => new Array<number>(PIECES + 1).fill(0);

/** The day in steps: the stem's angle to the vertical, radians, from the pot to the tip. On the disc: to the direction that was up
 *  when the pot was put on it. */
export function run(setup: Setup): number[][] {
  checkSetup(setup);
  const tilt = radians(setup.tilt_deg);
  const straighten = setup.straighten_h;
  const pull = FEEL_CM_H * setup.length_cm;
  const bends = places();
  const rows = [anglesInto(places(), tilt, bends)];
  // Filled anew at every step: a slider moves two whole days at once.
  const angles = places();
  const between = places();
  const [a, b, c, d] = [places(), places(), places(), places()];

  /** How fast each bend changes when the stem is `by` ahead along `slope`, into `out`. */
  const change = (out: number[], slope: number[], by: number, feels: number) => {
    for (let i = 0; i <= PIECES; i++) between[i] = bends[i] + by * slope[i];
    if (feels > 0) anglesInto(angles, tilt, between);
    for (let i = 0; i <= PIECES; i++) {
      out[i] = (feels > 0 ? -feels * Math.sin(angles[i]) : 0) - straighten * between[i];
    }
  };

  // The step at which the pot goes on the disc.
  const put = setup.pot === "disc" ? Math.round(setup.disc_h / STEP_H) : STEPS;
  for (let step = 0; step < STEPS; step++) {
    const feels = step < put ? pull : 0;
    change(a, a, 0, feels);
    change(b, a, STEP_H / 2, feels);
    change(c, b, STEP_H / 2, feels);
    change(d, c, STEP_H, feels);
    for (let i = 0; i <= PIECES; i++) bends[i] += (STEP_H / 6) * (a[i] + 2 * b[i] + 2 * c[i] + d[i]);
    rows.push(anglesInto(places(), tilt, bends));
  }
  return rows;
}

/** The stem's angles at any moment of the day, radians, straight between two steps. */
export function stemAt(rows: number[][], hour: number): number[] {
  if (!(hour >= 0 && hour <= DAY_H)) throw new Error(`the hour must be 0 to ${DAY_H}`);
  const at = hour / STEP_H;
  const k = Math.min(STEPS - 1, Math.floor(at));
  return rows[k].map((before, i) => before + (at - k) * (rows[k + 1][i] - before));
}

/** When the tip first comes down to the angle `to`, h. */
function firstDown(tips: number[], to: number): number | null {
  if (tips[0] <= to) return 0;
  for (let k = 0; k < STEPS; k++) {
    if (tips[k + 1] <= to) return STEP_H * (k + (tips[k] - to) / (tips[k] - tips[k + 1]));
  }
  return null;
}

/** At how many places below the tip the stem stands vertical. */
const placesOf = (row: number[]) => row.filter((angle, i) => i > 0 && row[i - 1] > 0 !== angle > 0).length;

/** The page's numbers, from the day's `run`. */
export function figures(setup: Setup, rows: number[][]): StemFigures {
  const tilt = radians(setup.tilt_deg);
  const pull = FEEL_CM_H * setup.length_cm;
  const bending = setup.straighten_h > 0 ? pull / setup.straighten_h : null;
  const tips = rows.map((row) => row[PIECES]);
  const put = stemAt(rows, setup.disc_h)[PIECES];
  return {
    bending,
    start_deg_h: degrees(pull * Math.sin(tilt)),
    near_h: firstDown(tips, radians(NEAR_DEG)),
    vertical_h: firstDown(tips, 0),
    over_deg: degrees(Math.max(0, -Math.min(...tips))),
    places: Math.max(...rows.map(placesOf)),
    rest_deg: bending === null ? null : degrees(2 * Math.atan(Math.tan(tilt / 2) * Math.exp(-bending))),
    put_deg: degrees(tilt - put),
    day_deg: degrees(tilt - tips[STEPS]),
    tremble_deg: degrees((2 * pull) / (2 * Math.PI * TURNS_H)),
  };
}
