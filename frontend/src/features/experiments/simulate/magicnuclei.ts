/**
 * Numbers that nuclei like, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/nuclear_shells.py` (the measured masses of five elements'
 * isotopes and what their last neutron costs, the drop's value for it, the model's levels, its big
 * gaps and the page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the levels slide while the reader moves the coupling. Closed forms, no time loop. The
 * drop is the one of `binding.ts`. A change to the model is made in Python first.
 */

import { drop } from "./binding";

export type ElementName = "oxygen" | "calcium" | "zirconium" | "tin" | "lead";
export type Well = "round" | "flat";

export const MAGIC: readonly number[] = [2, 8, 20, 28, 50, 82, 126];
const NEUTRON_KEV = 8071.31806;
const KAPPA = 0.06;
const MU = 0.4;
const OSCILLATOR_MEV = 42;
const BIG_GAP = 0.35;
const GROUPS = 8;
export const STRONGEST = 1.5;
export const WELLS: readonly Well[] = ["round", "flat"];

/** The engine's `Element`: its protons, the first mass's neutrons, the atoms' mass excesses, keV. */
interface Row {
  protons: number;
  first: number;
  excess_kev: readonly number[];
}

export const ELEMENTS: Readonly<Record<ElementName, Row>> = {
  oxygen: {
    protons: 8,
    first: 4,
    excess_kev: [
      32013.335, 23115.432, 8007.781, 2855.622, -4737.00217, -808.76421, -782.81634, 3332.858, 3796.172, 8062.034,
    ],
  },
  calcium: {
    protons: 20,
    first: 16,
    excess_kev: [
      -6451.166, -13136.07, -22058.503, -27282.707, -34846.402, -35137.908, -38547.293, -38408.873, -41468.73,
      -40812.23, -43139.61, -42344.665, -44224.868, -41300.003, -39589.23, -36332.31, -34266.272, -29387.707,
      -25160.587, -18650.375, -13510.39,
    ],
  },
  zirconium: {
    protons: 40,
    first: 41,
    excess_kev: [
      -57524.418, -63614.063, -65911.659, -71421.692, -73175.196, -77969.023, -79347.147, -83628.874, -84877.974,
      -88772.547, -87895.592, -88459.024, -87122.028, -87269.332, -85659.94, -85438.86, -82936.693, -81281.757,
      -77616.67, -76372.736, -73160.987, -71581.427, -67808.993, -65717.66,
    ],
  },
  tin: {
    protons: 50,
    first: 54,
    excess_kev: [
      -71627.057, -73338.001, -77353.698, -78512.239, -82069.949, -82630.18, -85841.993, -85938.581, -88655.049,
      -88328.129, -90559.735, -90033.846, -91525.979, -90397.742, -91652.843, -90064.985, -91097.741, -89196.626,
      -89939.953, -87814.683, -88231.475, -85893.657, -86015.135, -83469.578, -83361.43, -80590.597, -80132.217,
      -77264.579, -76546.554, -70873.89, -66433.759, -60632.252,
    ],
  },
  lead: {
    protons: 82,
    first: 96,
    excess_kev: [
      3573.371, 2051.608, -1941.069, -3110.631, -6824.556, -7580.008, -11051.586, -11541.211, -14680.897, -14986.955,
      -17811.024, -17844.019, -20416.607, -20291.243, -22551.846, -22229.255, -24207.866, -23738.039, -25348.234,
      -24745.385, -26067.443, -25231.734, -26250.858, -25271.033, -25940.608, -24786.483, -25109.815, -23770.162,
      -23785.506, -22451.968, -21748.519, -17614.574, -14728.429, -10493.012, -7548.929, -3203.598, -183.019, 4342.245,
    ],
  },
};

/** The engine's `Setup`: the element, its neutrons, the coupling as a share of nature's, the well's floor. */
export interface Setup {
  element: ElementName;
  neutrons: number;
  coupling: number;
  well: Well;
}

/** The engine's `Level`: its group N and orbit l, whether the spin turns along, its places, its energy in ħω. */
export interface Level {
  group: number;
  orbit: number;
  along: boolean;
  places: number;
  energy: number;
}

/** The engine's `ShellFigures`. */
export interface ShellFigures {
  nucleons: number;
  last_mev: number;
  next_mev: number;
  drop_next_mev: number;
  step_mev: number;
  gap: number;
  gap_mev: number;
  closed: boolean;
  hits: number[];
  wrong: number[];
}

export const fewest = (element: ElementName) => ELEMENTS[element].first + 1;
export const most = (element: ElementName) => ELEMENTS[element].first + ELEMENTS[element].excess_kev.length - 2;

function checkModel(coupling: number, well: Well): void {
  if (!(Number.isFinite(coupling) && coupling >= 0 && coupling <= STRONGEST)) {
    throw new Error(`the coupling is 0 to ${STRONGEST} times nature's`);
  }
  if (!WELLS.includes(well)) throw new Error("the well is round or flat");
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!(s.element in ELEMENTS)) throw new Error("no such element here");
  const [low, high] = [fewest(s.element), most(s.element)];
  if (!(Number.isInteger(s.neutrons) && s.neutrons >= low && s.neutrons <= high)) {
    throw new Error(`${s.element} has ${low} to ${high} neutrons here`);
  }
  checkModel(s.coupling, s.well);
}

export function levels(coupling: number, well: Well): Level[] {
  checkModel(coupling, well);
  const floor = well === "flat" ? MU * KAPPA : 0;
  const out: Level[] = [];
  for (let group = 0; group < GROUPS; group++) {
    for (let orbit = group % 2; orbit <= group; orbit += 2) {
      const middle = group + 1.5 - floor * (orbit * (orbit + 1) - (group * (group + 3)) / 2);
      const along = middle - coupling * KAPPA * orbit;
      out.push({ group, orbit, along: true, places: 2 * orbit + 2, energy: along });
      if (orbit) {
        const against = middle + coupling * KAPPA * (orbit + 1);
        out.push({ group, orbit, along: false, places: 2 * orbit, energy: against });
      }
    }
  }
  return out.sort((a, b) => a.energy - b.energy);
}

export function gaps(ladder: readonly Level[]): [number, number][] {
  let below = 0;
  return ladder.slice(0, -1).map((level, k) => {
    below += level.places;
    return [below, ladder[k + 1].energy - level.energy];
  });
}

export function closings(ladder: readonly Level[]): number[] {
  return gaps(ladder)
    .filter(([count, gap]) => gap >= BIG_GAP && count <= MAGIC[MAGIC.length - 1])
    .map(([count]) => count);
}

function massMev(element: ElementName, neutrons: number): number {
  const row = ELEMENTS[element];
  return row.excess_kev[neutrons - row.first] / 1000;
}

export function lastMev(element: ElementName, neutrons: number): number {
  if (!(neutrons >= fewest(element) && neutrons <= most(element) + 1)) throw new Error("no mass measured here");
  return massMev(element, neutrons - 1) + NEUTRON_KEV / 1000 - massMev(element, neutrons);
}

/** The engine's `drop_mev` of `binding_energy.py`. */
function dropMev(a: number, z: number): number {
  const d = drop(a, z);
  return d.volume - d.surface - d.repulsion - d.unequal + d.pairs;
}

export function dropLastMev(element: ElementName, neutrons: number): number {
  const z = ELEMENTS[element].protons;
  const a = z + neutrons;
  return a * dropMev(a, z) - (a - 1) * dropMev(a - 1, z);
}

export function figures(s: Setup): ShellFigures {
  checkSetup(s);
  const ladder = levels(s.coupling, s.well);
  const a = ELEMENTS[s.element].protons + s.neutrons;
  const step = OSCILLATOR_MEV * a ** (-1 / 3);
  const gap = gaps(ladder).find(([count]) => count === s.neutrons)?.[1] ?? 0;
  const closed = closings(ladder);
  return {
    nucleons: a,
    last_mev: lastMev(s.element, s.neutrons),
    next_mev: lastMev(s.element, s.neutrons + 1),
    drop_next_mev: dropLastMev(s.element, s.neutrons + 1),
    step_mev: step,
    gap,
    gap_mev: gap * step,
    closed: gap >= BIG_GAP,
    hits: closed.filter((n) => MAGIC.includes(n)),
    wrong: closed.filter((n) => !MAGIC.includes(n)),
  };
}
