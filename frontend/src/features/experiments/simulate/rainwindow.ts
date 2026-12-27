/**
 * The drop on the pane, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/creeping_drop.py` (what the
 * drop's edge can hold against its weight along the pane, the largest drop that stays, the angles at its two edges, and the
 * running drop that swallows the small ones in its way, by classical Runge-Kutta), held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and runs the drop at 60 frames a second. Not ported: the page's start, which comes with
 * the defaults. A change to the model is made in Python first.
 */

export type Surface = "glass" | "acrylic" | "teflon";

/** The engine's `Pane`: the pane, the drop on it, as a ball before it lands, and the small ones below. */
export interface Pane {
  surface: Surface;
  drop_mm: number;
  tilt_deg: number;
  per_cm2: number;
}

/** The engine's `Moment` of the running drop. */
export interface Moment {
  at_s: number;
  way_mm: number;
  speed_m_s: number;
  width_mm: number;
  drop_mm: number;
}

/** The engine's `RainwindowFigures`. */
export interface RainwindowFigures {
  critical_mm: number;
  critical_width_mm: number;
  volume_ul: number;
  width_mm: number;
  height_mm: number;
  weight_un: number;
  hold_un: number;
  runs: boolean;
  front_deg: number;
  back_deg: number;
  least_tilt_deg: number | null;
  steady_m_s: number;
  arrives: boolean;
  end_s: number;
  end_way_mm: number;
  end_speed_m_s: number;
  end_width_mm: number;
  end_mm: number;
  swallowed: number;
  too_fast: boolean;
}

const G_M_S2 = 9.81;
const DENSITY_KG_M3 = 998.0;
const TENSION_N_M = 0.072;
const VISCOSITY_PA_S = 0.92e-3;
const SHAPE = 24 / Math.PI ** 3;
const LONGEST_S = 10.0;
const STEP_S = 0.002;
const MEASURED_M_S = 0.7;

/** The sliders' ends, which the engine keeps to as well. */
export const DROP_MM: readonly [number, number] = [0.5, 5.0];
export const TILT_DEG: readonly [number, number] = [10.0, 90.0];
export const PER_CM2: readonly [number, number] = [0.0, 8.0];

/** The drops that rest on the pane, mm across as they fell, and the way down the pane that is shown, mm. */
export const SMALL_MM = 1.0;
export const WAY_MM = 150.0;

interface Skin {
  advancing_deg: number;
  receding_deg: number;
  friction: number;
}

const SKINS: Readonly<Record<Surface, Skin>> = {
  glass: { advancing_deg: 36.1, receding_deg: 11.6, friction: 216.0 },
  acrylic: { advancing_deg: 70.7, receding_deg: 25.2, friction: 104.0 },
  teflon: { advancing_deg: 122.0, receding_deg: 110.0, friction: 63.0 },
};

const within = (value: number, [low, high]: readonly [number, number]) =>
  Number.isFinite(value) && low <= value && value <= high;

/** The engine's `Pane.__post_init__`: the same bounds, the same refusals. */
function checkPane(pane: Pane): void {
  if (!Object.hasOwn(SKINS, pane.surface)) throw new Error("the pane is glass, acrylic or teflon");
  if (!within(pane.drop_mm, DROP_MM)) throw new Error("the drop is 0.5 to 5 mm across");
  if (!within(pane.tilt_deg, TILT_DEG)) throw new Error("the pane is tilted by 10 to 90 degrees");
  if (!within(pane.per_cm2, PER_CM2)) throw new Error("0 to 8 small drops rest on a square centimetre");
}

/** The numbers of the equation of motion, as the engine's `_Law` names them. */
interface Law {
  fill: number;
  hold: number;
  pull: number;
  water: number;
  drag: number;
  width_m: number;
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;
const degrees = (angle: number) => (angle * 180) / Math.PI;
const ballM3 = (across: number) => (Math.PI / 6) * (across / 1000) ** 3;
const acrossMm = (volume: number) => 1000 * Math.cbrt((6 * volume) / Math.PI);

function lawOf(pane: Pane): Law {
  const skin = SKINS[pane.surface];
  const front = radians(skin.advancing_deg);
  const back = radians(skin.receding_deg);
  const mean = (front + back) / 2;
  const c = Math.cos(mean);
  const fill = ((Math.PI / 24) * (2 - 3 * c + c ** 3)) / Math.sin(mean) ** 3;
  return {
    fill,
    hold: SHAPE * TENSION_N_M * (Math.cos(back) - Math.cos(front)),
    pull: DENSITY_KG_M3 * G_M_S2 * Math.sin(radians(pane.tilt_deg)),
    water: 1e4 * pane.per_cm2 * ballM3(SMALL_MM),
    drag: skin.friction * VISCOSITY_PA_S,
    width_m: Math.cbrt(ballM3(pane.drop_mm) / fill),
  };
}

/** `w² = w₀² + 2·s·y/(3·f)`. */
const widthM = (law: Law, way: number) => Math.sqrt(law.width_m ** 2 + (2 * law.water * way) / (3 * law.fill));

/** The acceleration, m/s². */
function gain(law: Law, way: number, speed: number): number {
  const width = widthM(law, way);
  const mass = DENSITY_KG_M3 * law.fill * width ** 3;
  const drive = law.pull * law.fill * width ** 3 - width * (law.hold + law.drag * speed);
  return (drive - DENSITY_KG_M3 * law.water * width * speed ** 2) / mass;
}

/** One step of classical Runge-Kutta. */
function step(law: Law, way: number, speed: number): [number, number] {
  const h = STEP_S;
  const v1 = speed;
  const a1 = gain(law, way, speed);
  const v2 = speed + (h / 2) * a1;
  const a2 = gain(law, way + (h / 2) * v1, speed + (h / 2) * a1);
  const v3 = speed + (h / 2) * a2;
  const a3 = gain(law, way + (h / 2) * v2, speed + (h / 2) * a2);
  const v4 = speed + h * a3;
  const a4 = gain(law, way + h * v3, speed + h * a3);
  return [way + (h / 6) * (v1 + 2 * v2 + 2 * v3 + v4), speed + (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4)];
}

function momentOf(law: Law, at_s: number, way: number, speed: number): Moment {
  const width = widthM(law, way);
  return {
    at_s,
    way_mm: 1000 * way,
    speed_m_s: speed,
    width_mm: 1000 * width,
    drop_mm: acrossMm(law.fill * width ** 3),
  };
}

/** A drop of the critical size itself stays, however the last bit falls. */
const runsOf = (law: Law) => law.pull * law.fill * law.width_m ** 2 > law.hold * (1 + 1e-12);

/** The drop from rest at every step down to the pane's foot, for ten seconds at most; one moment if it stays. */
export function course(pane: Pane): Moment[] {
  checkPane(pane);
  const law = lawOf(pane);
  const moments = [momentOf(law, 0, 0, 0)];
  if (!runsOf(law)) return moments;
  const foot = WAY_MM / 1000;
  const steps = Math.round(LONGEST_S / STEP_S);
  let [way, speed] = [0, 0];
  for (let k = 1; k <= steps; k++) {
    const [before, slower] = [way, speed];
    [way, speed] = step(law, way, speed);
    if (way >= foot) {
      const share = (foot - before) / (way - before);
      moments.push(momentOf(law, (k - 1 + share) * STEP_S, foot, slower + share * (speed - slower)));
      break;
    }
    moments.push(momentOf(law, k * STEP_S, way, speed));
  }
  return moments;
}

/** The drop `at_s` after it let go, straight between two steps of its `course`. */
export function moment(moments: readonly Moment[], at_s: number): Moment {
  const last = moments[moments.length - 1];
  if (!within(at_s, [0, last.at_s])) throw new Error("a moment from the drop's start to the end of what is shown");
  if (moments.length === 1) return last;
  const k = Math.min(Math.floor(at_s / STEP_S), moments.length - 2);
  const [a, b] = [moments[k], moments[k + 1]];
  const share = (at_s - a.at_s) / (b.at_s - a.at_s);
  const between = (key: Exclude<keyof Moment, "at_s">) => a[key] + share * (b[key] - a[key]);
  return {
    at_s,
    way_mm: between("way_mm"),
    speed_m_s: between("speed_m_s"),
    width_mm: between("width_mm"),
    drop_mm: between("drop_mm"),
  };
}

/** The angles at the lower and the upper edge of a drop that uses the share `used` of its hold. */
function edgesDeg(skin: Skin, used: number): [number, number] {
  const front = Math.cos(radians(skin.advancing_deg));
  const back = Math.cos(radians(skin.receding_deg));
  const mean = Math.cos(radians((skin.advancing_deg + skin.receding_deg) / 2));
  return [degrees(Math.acos(mean - used * (mean - front))), degrees(Math.acos(mean + used * (back - mean)))];
}

/** The page's numbers for `pane`; `moments` is its `course`, if it is there already. */
export function figures(pane: Pane, moments: readonly Moment[] = course(pane)): RainwindowFigures {
  checkPane(pane);
  const law = lawOf(pane);
  const skin = SKINS[pane.surface];
  const volume = law.fill * law.width_m ** 3;
  const weight = law.pull * volume;
  const hold = law.hold * law.width_m;
  const runs = runsOf(law);
  const critical = Math.sqrt(law.hold / (law.pull * law.fill));
  const [front, back] = edgesDeg(skin, Math.min(1, weight / hold));
  const upright = weight / Math.sin(radians(pane.tilt_deg));
  const end = moments[moments.length - 1];
  return {
    critical_mm: acrossMm(law.fill * critical ** 3),
    critical_width_mm: 1000 * critical,
    volume_ul: 1e9 * volume,
    width_mm: 1000 * law.width_m,
    height_mm: 500 * law.width_m * Math.tan(radians(skin.advancing_deg + skin.receding_deg) / 4),
    weight_un: 1e6 * weight,
    hold_un: 1e6 * hold,
    runs,
    front_deg: front,
    back_deg: back,
    least_tilt_deg: hold < upright ? degrees(Math.asin(hold / upright)) : null,
    steady_m_s: runs ? (weight / law.width_m - law.hold) / law.drag : 0,
    arrives: end.way_mm >= WAY_MM,
    end_s: end.at_s,
    end_way_mm: end.way_mm,
    end_speed_m_s: end.speed_m_s,
    end_width_mm: end.width_mm,
    end_mm: end.drop_mm,
    swallowed: runs && pane.per_cm2 > 0 ? (end.drop_mm ** 3 - pane.drop_mm ** 3) / SMALL_MM ** 3 : 0,
    too_fast: moments.some((at) => at.speed_m_s > MEASURED_M_S),
  };
}
