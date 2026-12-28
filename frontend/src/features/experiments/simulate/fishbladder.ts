/**
 * The fish and its bubble of gas, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/swim_bladder.py` — the
 * page's figures for a fish, and the fish some hours later — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the fish and lets the hours run, and the drawing follows at once. Closed forms, no time loop. Not ported:
 * the exhibit's fish, which the page takes from the defaults. A change to the model is made in Python first.
 */

const MASS_KG = 2.0;
const FLESH_KG_M3 = 1081.0;
const WATER_KG_M3 = 1026.0;
const G_M_S2 = 9.81;
const METRES_PER_ATM = 10.0;
const BLOOD_ML_MIN = 26.6;
const OVAL_SHARE = 0.25;
const GLAND_SHARE = 0.1;
const BLOOD_OXYGEN = 0.1;
const SOLUBILITY_PER_ATM = 0.04;
const OXYGEN_IN_GAS = 0.63;
const FREE_HAEMOGLOBIN = 0.15;
const GLAND_EFFICIENCY = 0.2;
const WALL_M_ATM_S = 1.5e-9;
const SLENDER = 10.0;
const EASY = [0.89, 1.06] as const;
/** The perch's bound: it swims freely up to a pressure lower by this share. */
export const PERCH_DROP = 0.16;
/** The page's depths, m. */
export const DEEPEST_M = 100.0;

/** The engine's `Fish`: the depth at which its gas balances it, and the depth where it is, m. */
export interface Fish {
  balance_m: number;
  depth_m: number;
}

export type Zone = "balanced" | "easy" | "light" | "stranded" | "heavy";

/** The engine's `FishFigures`. */
export interface FishFigures {
  pressure_atm: number;
  ratio: number;
  bladder_ml: number;
  right_ml: number;
  lift_n: number;
  lift_g: number;
  easy_top_m: number;
  easy_bottom_m: number;
  perch_top_m: number;
  drift_m_h: number;
  hours: number;
  slow_rise_h: number | null;
  zone: Zone;
}

/** The engine's `Fish.__post_init__`: the same bounds, the same refusals. */
function checkFish(fish: Fish): void {
  for (const name of ["balance_m", "depth_m"] as const) {
    const metres = fish[name];
    if (!(Number.isFinite(metres) && metres >= 0 && metres <= DEEPEST_M))
      throw new Error(`${name} must be 0 to ${DEEPEST_M}`);
  }
}

const atm = (depthM: number) => 1 + depthM / METRES_PER_ATM;
const BALANCING_M3 = (MASS_KG * (1 - WATER_KG_M3 / FLESH_KG_M3)) / WATER_KG_M3;

/** The surface of a long ellipsoid of the balancing volume. */
function wallM2(): number {
  const b = ((3 * BALANCING_M3) / (4 * Math.PI * SLENDER)) ** (1 / 3);
  const e = Math.sqrt(1 - 1 / SLENDER ** 2);
  return 2 * Math.PI * b ** 2 * (1 + (SLENDER * Math.asin(e)) / e);
}

/** Gas, ml a minute at one atmosphere, as atmospheres of balance an hour. */
const perHour = (mlMin: number) => (mlMin * 60) / (BALANCING_M3 * 1e6);
/** Through the wall, atmospheres of balance an hour for each atmosphere above the surface's. */
const LEAK = perHour(WALL_M_ATM_S * wallM2() * 6e7);
/** What goes when the fish has too much gas: at the surface, and more for each atmosphere of water. */
const HELD = perHour(BLOOD_ML_MIN * OVAL_SHARE * BLOOD_OXYGEN * FREE_HAEMOGLOBIN);
const MORE = perHour((BLOOD_ML_MIN * OVAL_SHARE * SOLUBILITY_PER_ATM) / OXYGEN_IN_GAS) + LEAK;
/** What the gland brings, at any depth. */
const BROUGHT = perHour((BLOOD_ML_MIN * GLAND_SHARE * BLOOD_OXYGEN * GLAND_EFFICIENCY) / OXYGEN_IN_GAS);

function driftAtmH(balance: number, here: number): number {
  if (balance === here) return 0;
  return balance > here ? -(HELD + MORE * (here - 1)) : BROUGHT - LEAK * (here - 1);
}

function zoneOf(fish: Fish, ratio: number): Zone {
  if (fish.balance_m === fish.depth_m) return "balanced";
  if (ratio < EASY[0]) return "heavy";
  if (ratio <= EASY[1]) return "easy";
  return ratio * (1 - PERCH_DROP) <= 1 ? "light" : "stranded";
}

/** The bladder's volume as a share of the balancing one, for a fish in balance at `balanceM`, at `depthM`. */
export const ratioAt = (balanceM: number, depthM: number) => atm(balanceM) / atm(depthM);

/** The page's numbers for `fish`. */
export function figures(fish: Fish): FishFigures {
  checkFish(fish);
  const balance = atm(fish.balance_m);
  const here = atm(fish.depth_m);
  const ratio = ratioAt(fish.balance_m, fish.depth_m);
  const drift = driftAtmH(balance, here);
  const lift = (ratio - 1) * BALANCING_M3 * WATER_KG_M3 * G_M_S2;
  const level = (pressure: number) => Math.max(0, METRES_PER_ATM * (pressure - 1));
  return {
    pressure_atm: here,
    ratio,
    bladder_ml: ratio * BALANCING_M3 * 1e6,
    right_ml: BALANCING_M3 * 1e6,
    lift_n: lift,
    lift_g: (1000 * lift) / G_M_S2,
    easy_top_m: level(balance / EASY[1]),
    easy_bottom_m: level(balance / EASY[0]),
    perch_top_m: level(balance * (1 - PERCH_DROP)),
    drift_m_h: METRES_PER_ATM * drift,
    hours: drift === 0 ? 0 : (here - balance) / drift,
    slow_rise_h: balance > here ? Math.log((HELD + MORE * (balance - 1)) / (HELD + MORE * (here - 1))) / MORE : null,
    zone: zoneOf(fish, ratio),
  };
}

/** The fish after so many hours at its depth: its depth of balance has come nearer, or is there. */
export function after(fish: Fish, hours: number): Fish {
  if (!(Number.isFinite(hours) && hours >= 0)) throw new Error("hours must be naught or more");
  const shown = figures(fish);
  if (hours >= shown.hours) return { balance_m: fish.depth_m, depth_m: fish.depth_m };
  return { balance_m: fish.balance_m + shown.drift_m_h * hours, depth_m: fish.depth_m };
}
