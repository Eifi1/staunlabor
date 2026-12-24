/**
 * The twisting somersault in the browser: the port of the engine's `twisting_somersault.py` (the page `twist`), held
 * to it by `engine-cases.json` (`simulate.test.ts`).
 *
 * A rigid diver whose arms are a disc turning in the body's frontal plane ("The diver with a rotor",
 * arXiv:1510.02978): the swings stepped by Runge and Kutta, between them the tilt stands and the twist runs evenly.
 * What is assumed and what is left out is in the engine's docstring.
 */

/** The body's moments of inertia, kg·m²: across it, along it; the arms' disc. */
export const ACROSS_KG_M2 = 20;
export const ALONG_KG_M2 = 1;
export const ARMS_KG_M2 = 2;
/** I₁/I₃ − 1: how many twists a somersault holds, times the sine of the tilt. */
export const GAMMA = ACROSS_KG_M2 / ALONG_KG_M2 - 1;
/** How long the flight lasts and when the arms begin to turn, s. */
export const FLIGHT_S = 1.5;
export const ARMS_START_S = 0.1;
export const SWING_STEPS = 100;
/** A tilt after the swing back below this, rad, is the steps' rounding and no lean. */
export const UPRIGHT = 1e-9;
/** The bounds: somersaults a second, the arms' turn in degrees, the swing's time in s, the twists they go back at. */
export const RATES = [0.5, 1.5] as const;
export const SWINGS_DEG = [10, 90] as const;
export const SWINGS_S = [0.05, 0.5] as const;
export const BACKS = [0.5, 4] as const;

const TURN = 2 * Math.PI;

/** What the visitor sets: the somersaults a second at take-off, how far the arms turn and in what time, and about how
 *  many twists they go back. */
export interface Diver {
  rate_per_s: number;
  swing_deg: number;
  swing_s: number;
  back_twists: number;
}

/** One moment of the dive: the time in s, the angles in radians. */
export interface Moment {
  t_s: number;
  somersault: number;
  tilt: number;
  twist: number;
  arms: number;
}

/** The swings' moments, first and back (empty where the water comes first), and the diver. */
export interface Dive {
  diver: Diver;
  out: readonly Moment[];
  back: readonly Moment[];
}

const TAKE_OFF: Moment = { t_s: 0, somersault: 0, tilt: 0, twist: 0, arms: 0 };

const outside = (value: number, [low, high]: readonly [number, number]) => !(value >= low && value <= high);

/** Throws on what the engine refuses. */
function checkDiver(d: Diver): void {
  if (outside(d.rate_per_s, RATES)) throw new Error("a somersault rate of 0.5 to 1.5 turns a second");
  if (outside(d.swing_deg, SWINGS_DEG)) throw new Error("the arms turn by 10 to 90 degrees");
  if (outside(d.swing_s, SWINGS_S)) throw new Error("a swing of the arms takes 0.05 to 0.5 seconds");
  if (outside(d.back_twists, BACKS)) throw new Error("the arms go back about half a twist to 4 twists");
}

/** The three angles' rates with the arms' share `rho` of the angular momentum. */
function rates(omega: number, rho: number, tilt: number, twist: number): [number, number, number] {
  return [
    omega * (1 + (rho * Math.sin(twist)) / Math.cos(tilt)),
    -omega * rho * Math.cos(twist),
    omega * (GAMMA * Math.sin(tilt) - rho * Math.tan(tilt) * Math.sin(twist)),
  ];
}

/** The arms turned from `start` by the diver's angle, `way` +1 out and −1 back: every step's moment. */
function swing(d: Diver, start: Moment, way: 1 | -1): Moment[] {
  const omega = TURN * d.rate_per_s;
  const angle = (d.swing_deg * Math.PI) / 180;
  const rho = (-way * ARMS_KG_M2 * angle) / d.swing_s / (ACROSS_KG_M2 * omega);
  const h = d.swing_s / SWING_STEPS;
  let [p, a, b] = [start.somersault, start.tilt, start.twist];
  const moments = [start];
  for (let k = 1; k <= SWING_STEPS; k++) {
    const k1 = rates(omega, rho, a, b);
    const k2 = rates(omega, rho, a + (h / 2) * k1[1], b + (h / 2) * k1[2]);
    const k3 = rates(omega, rho, a + (h / 2) * k2[1], b + (h / 2) * k2[2]);
    const k4 = rates(omega, rho, a + h * k3[1], b + h * k3[2]);
    const next = (y: number, i: 0 | 1 | 2) => y + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
    [p, a, b] = [next(p, 0), next(a, 1), next(b, 2)];
    const share = k / SWING_STEPS;
    moments.push({
      t_s: start.t_s + share * d.swing_s,
      somersault: p,
      tilt: a,
      twist: b,
      arms: start.arms + way * share * angle,
    });
  }
  return moments;
}

/** On to `tS` with the arms still since `start`: the tilt stands, somersault and twist run evenly. */
function coast(d: Diver, start: Moment, tS: number): Moment {
  const turned = TURN * d.rate_per_s * (tS - start.t_s);
  return {
    t_s: tS,
    somersault: start.somersault + turned,
    tilt: start.tilt,
    twist: start.twist + GAMMA * Math.sin(start.tilt) * turned,
    arms: start.arms,
  };
}

/** The two swings; the second only where it begins before the water. */
export function dive(d: Diver): Dive {
  checkDiver(d);
  const out = swing(d, coast(d, TAKE_OFF, ARMS_START_S), 1);
  const end = out[SWING_STEPS];
  const stillToTwist = Math.max(0, TURN * d.back_twists - 2 * end.twist);
  const speed = TURN * d.rate_per_s * GAMMA * Math.sin(end.tilt);
  if (stillToTwist >= speed * (FLIGHT_S - end.t_s)) return { diver: d, out, back: [] };
  const back = swing(d, coast(d, end, end.t_s + stillToTwist / speed), -1);
  const last = back[SWING_STEPS];
  if (Math.abs(last.tilt) < UPRIGHT) back[SWING_STEPS] = { ...last, tilt: 0 };
  return { diver: d, out, back };
}

/** The dive at `tS`: exact while the arms are still, between two steps of a swing in a straight line. */
export function at(way: Dive, tS: number): Moment {
  if (!(tS >= 0 && tS <= FLIGHT_S)) throw new Error("a moment of the flight, 0 to 1.5 seconds");
  let last = TAKE_OFF;
  for (const part of [way.out, way.back]) {
    if (part.length === 0 || tS <= part[0].t_s) break;
    if (tS < part[SWING_STEPS].t_s) {
      const place = ((tS - part[0].t_s) / way.diver.swing_s) * SWING_STEPS;
      const k = Math.min(SWING_STEPS - 1, Math.floor(place));
      const [f, a, b] = [place - k, part[k], part[k + 1]];
      const between = (key: "somersault" | "tilt" | "twist" | "arms") => a[key] + f * (b[key] - a[key]);
      return {
        t_s: tS,
        somersault: between("somersault"),
        tilt: between("tilt"),
        twist: between("twist"),
        arms: between("arms"),
      };
    }
    last = part[SWING_STEPS];
  }
  return coast(way.diver, last, tS);
}

/** The body's energy of turning at a tilt, J. */
function energyJ(d: Diver, tilt: number): number {
  const omega = TURN * d.rate_per_s;
  return ((ACROSS_KG_M2 * omega * omega) / 2) * (1 + GAMMA * Math.sin(tilt) ** 2);
}

/** What the page says of a dive: the engine's `TwistFigures`. */
export interface TwistFigures {
  tilt_deg: number;
  end_tilt_deg: number;
  per_somersault: number;
  twists_per_s: number;
  somersaults: number;
  twists: number;
  energy_j: number;
  work_j: number;
  back_s: number | null;
  finished: boolean;
}

export function figures(d: Diver): TwistFigures {
  const way = dive(d);
  const end = way.out[SWING_STEPS];
  const water = at(way, FLIGHT_S);
  const perSomersault = GAMMA * Math.sin(end.tilt);
  const plain = energyJ(d, 0);
  return {
    tilt_deg: (end.tilt * 180) / Math.PI,
    end_tilt_deg: (water.tilt * 180) / Math.PI,
    per_somersault: perSomersault,
    twists_per_s: perSomersault * d.rate_per_s,
    somersaults: water.somersault / TURN,
    twists: water.twist / TURN,
    energy_j: plain,
    work_j: energyJ(d, end.tilt) - plain,
    back_s: way.back.length > 0 ? way.back[0].t_s : null,
    finished: way.back.length > 0 && way.back[SWING_STEPS].t_s <= FLIGHT_S,
  };
}
