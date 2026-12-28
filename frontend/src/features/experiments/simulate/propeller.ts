/**
 * The propeller as a disc, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/propeller_disc.py` — the least
 * power for a thrust, the speeds through and behind the disc, and what four times the disc would need — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader changes the disc, and the stream follows at once. A closed form, no time loop. A change to the model is made in
 * Python first.
 */

/** The engine's `Propeller`: the disc's diameter, the thrust, the speed of travel and the medium's density. */
export interface Propeller {
  diameter_m: number;
  thrust_n: number;
  speed_m_s: number;
  density: number;
}

/** The engine's `PropellerFigures`. */
export interface PropellerFigures {
  area_m2: number;
  disc_m_s: number;
  jet_m_s: number;
  flow_kg_s: number;
  power_w: number;
  useful_pct: number;
  fourfold_w: number;
}

const BOUNDS: Record<keyof Propeller, readonly [number, number]> = {
  diameter_m: [0.1, 50],
  thrust_n: [1, 1e6],
  speed_m_s: [0, 100],
  density: [0.5, 1100],
};

/** The engine's refusals. */
function checkPropeller(propeller: Propeller): void {
  for (const name of ["diameter_m", "thrust_n", "speed_m_s", "density"] as const) {
    const [least, most] = BOUNDS[name];
    if (!(propeller[name] >= least && propeller[name] <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
}

/** What the disc adds to the speed of the medium until it is through. */
function added(propeller: Propeller, area: number): number {
  const square = (2 * propeller.thrust_n) / (propeller.density * area);
  return square / (2 * (propeller.speed_m_s + Math.sqrt(propeller.speed_m_s ** 2 + square)));
}

/** The page's numbers for `propeller`. */
export function figures(propeller: Propeller): PropellerFigures {
  checkPropeller(propeller);
  const area = (Math.PI * propeller.diameter_m ** 2) / 4;
  const more = added(propeller, area);
  const disc = propeller.speed_m_s + more;
  return {
    area_m2: area,
    disc_m_s: disc,
    jet_m_s: disc + more,
    flow_kg_s: propeller.density * area * disc,
    power_w: propeller.thrust_n * disc,
    useful_pct: (100 * propeller.speed_m_s) / disc,
    fourfold_w: propeller.thrust_n * (propeller.speed_m_s + added(propeller, 4 * area)),
  };
}
