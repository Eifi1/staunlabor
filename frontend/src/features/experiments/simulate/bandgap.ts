/**
 * The band gap, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/band_gap.py` (the levels of a row of
 * atoms and the electrons on them, the electrons warmth holds above a gap, and the page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders, and the drawings, the tiles and the chart follow at once. Closed forms, no time loop.
 * A change to the model is made in Python first.
 */

export const APART_EV = 6.0;
const MEET_NM = 0.25;
const FADE_NM = 0.1;
const LOOSE_EV = 0.1;

const K_EV = 8.617333262e-5;
const HC_EV_NM = 1239.841984;
const PLACES_CM3 = 2.5094e19;
const ZERO_C = 273.15;
const WARMER_K = 10.0;

export const ATOMS = [1, 24] as const;
export const SPACING_NM = [0.2, 0.8] as const;
export const GAP_EV = [0.5, 10.0] as const;
export const WARMTH_C = [-50.0, 400.0] as const;
export const LIGHT_NM = [120.0, 2000.0] as const;

/** The engine's `Setup`: the row's atoms, their spacing in nm and outer electrons each; a real solid's gap in eV, its temperature in °C and
 *  the light on it in nm. */
export interface Setup {
  atoms: number;
  spacing_nm: number;
  electrons: number;
  gap_ev: number;
  warmth_c: number;
  light_nm: number;
}

/** The engine's `Level`: its energy and the electrons on it. */
export interface Level {
  ev: number;
  electrons: number;
}

type State = "loose" | "half" | "overlap" | "full";

/** The engine's `BandgapFigures`. */
export interface BandgapFigures {
  spread_ev: number;
  step_ev: number;
  left_ev: number;
  state: State;
  carriers_lg: number;
  warmer: number;
  tenth_ev: number;
  quantum_ev: number;
  edge_nm: number;
  taken: boolean;
}

function check(setup: Setup): void {
  if (setup.electrons !== 1 && setup.electrons !== 2) throw new Error("each atom brings one electron or two");
  if (setup.atoms !== Math.trunc(setup.atoms)) throw new Error("a row has whole atoms");
  const bounds: [number, readonly [number, number], string][] = [
    [setup.atoms, ATOMS, "the row has 1 to 24 atoms"],
    [setup.spacing_nm, SPACING_NM, "the atoms are 0.2 to 0.8 nm apart"],
    [setup.gap_ev, GAP_EV, "the gap is 0.5 to 10 eV"],
    [setup.warmth_c, WARMTH_C, "it is -50 to 400 °C warm"],
    [setup.light_nm, LIGHT_NM, "the light has 120 to 2000 nm"],
  ];
  for (const [value, [low, high], message] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(message);
  }
}

/** How strongly two neighbours are coupled, eV. */
export const couplingEv = (spacingNm: number) => (APART_EV / 4) * Math.exp((MEET_NM - spacingNm) / FADE_NM);

/** The levels one level of the atom becomes in the row, about the old one, from the lowest up, eV. */
export function chainEv(atoms: number, spacingNm: number): number[] {
  const reach = 2 * couplingEv(spacingNm);
  return Array.from({ length: atoms }, (_, i) => -reach * Math.cos(((i + 1) * Math.PI) / (atoms + 1)));
}

/** All levels of the row from the lowest up, with the electrons on them; the atom's lower level is 0 eV. */
export function ladder(setup: Setup): Level[] {
  check(setup);
  const row = chainEv(setup.atoms, setup.spacing_nm);
  const steps = [...row, ...row.map((ev) => APART_EV + ev)].sort((a, b) => a - b);
  let left = setup.atoms * setup.electrons;
  return steps.map((ev) => {
    const here = Math.min(2, left);
    left -= here;
    return { ev, electrons: here };
  });
}

/** The power of ten of the electrons that warmth holds above the gap, per cm³. */
export function carriersLg(gapEv: number, warmthC: number): number {
  const kelvin = warmthC + ZERO_C;
  return Math.log10(PLACES_CM3) + 1.5 * Math.log10(kelvin / 300) - gapEv / (2 * K_EV * kelvin * Math.LN10);
}

/** The page's numbers. */
export function figures(setup: Setup): BandgapFigures {
  const row = chainEv(setup.atoms, setup.spacing_nm);
  const levels = ladder(setup);
  const top = levels.filter((level) => level.electrons > 0).length - 1;
  const width = 4 * couplingEv(setup.spacing_nm);
  const left = APART_EV - width;
  let state: State = left > 0 ? "full" : "overlap";
  if (width < LOOSE_EV) state = "loose";
  else if (setup.electrons === 1) state = "half";
  const now = carriersLg(setup.gap_ev, setup.warmth_c);
  const quantum = HC_EV_NM / setup.light_nm;
  return {
    spread_ev: row[row.length - 1] - row[0],
    step_ev: levels[top + 1].ev - levels[top].ev,
    left_ev: left,
    state,
    carriers_lg: now,
    warmer: 10 ** (carriersLg(setup.gap_ev, setup.warmth_c + WARMER_K) - now),
    tenth_ev: 2 * K_EV * (setup.warmth_c + ZERO_C) * Math.LN10,
    quantum_ev: quantum,
    edge_nm: HC_EV_NM / setup.gap_ev,
    taken: quantum >= setup.gap_ev,
  };
}
