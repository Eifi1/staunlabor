/**
 * How one counts atoms, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/avogadro_count.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the reader sets the ball and how well it is read, and the count's known digits change at once. No time loop.
 * Not ported: the page's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

/** The edge of the box a silicon crystal repeats, pm. */
export const SPACING_PM = 543.0996219;
const DENSITY_KG_M3 = 2320.070943;
const MOLAR_G_MOL = 27.97697009;
const ATOMS_A_BOX = 8;
/** Avogadro's number as it is fixed today, in 10²³. */
export const TODAY_E23 = 6.02214076;
const WIDEST_NM = 3e8;

type Ends = readonly [number, number];
const DIAMETER_MM: Ends = [20.0, 120.0];
const DIAMETER_OFF_NM: Ends = [0.1, 100_000.0];
const SPACING_OFF_FM: Ends = [0.001, 10_000.0];
/** How far the picture zooms in, in powers of ten. */
export const ZOOM: Ends = [0.0, 8.2];

/** What Perrin named in 1926, in 10²², from least to most: by his own emulsions first, then by others' ways. */
export const WAYS: readonly (readonly [string, number, number])[] = [
  ["height", 68.0, 68.0],
  ["dense", 62.0, 62.0],
  ["crowding", 60.0, 60.0],
  ["wander", 64.0, 64.0],
  ["turn", 65.0, 65.0],
  ["opalescence", 75.0, 75.0],
  ["sky", 65.0, 65.0],
  ["scatter", 65.0, 65.0],
  ["glow", 64.0, 64.0],
  ["charge", 61.0, 61.0],
  ["radium", 62.0, 70.0],
  ["viscosity", 40.0, 120.0],
];
const SPHERES: readonly (readonly [string, number, number])[] = [
  ["s5", 6.02214072, 0.00000013],
  ["s8", 6.0221408, 0.00000014],
];
const BALANCES: readonly (readonly [string, number, number])[] = [
  ["nrc", 6.62607011, 0.00000012],
  ["nist", 6.62606936, 0.00000037],
];
const MOLAR_PLANCK_E10 = 3.9903127176;

/** The engine's `Setup`: the ball's mean diameter, mm; by how much it, nm, and the box's edge, fm, may be off; the zoom. */
export interface Setup {
  diameter_mm: number;
  diameter_off_nm: number;
  spacing_off_fm: number;
  zoom: number;
}

/** The engine's `CountatomsFigures`. */
interface CountatomsFigures {
  volume_cm3: number;
  mass_g: number;
  boxes: number;
  atoms: number;
  atoms_per_kg: number;
  diameter_part: number;
  spacing_part: number;
  part: number;
  known_digits: number;
  avogadro_e23: number;
  window_nm: number;
  boxes_across: number;
}

/** The engine's `Modern`: how far a value lies from today's and its standard uncertainty, in parts in 10⁸. */
interface Modern {
  key: string;
  away: number;
  off: number;
}

/** What the engine's `Setup` refuses. */
function check(s: Setup): void {
  const rows: [string, number, Ends][] = [
    ["the ball's diameter, mm,", s.diameter_mm, DIAMETER_MM],
    ["the diameter's uncertainty, nm,", s.diameter_off_nm, DIAMETER_OFF_NM],
    ["the spacing's uncertainty, fm,", s.spacing_off_fm, SPACING_OFF_FM],
    ["the zoom", s.zoom, ZOOM],
  ];
  for (const [name, value, [least, most]] of rows)
    if (!(value >= least && value <= most)) throw new Error(`${name} is ${least} to ${most}`);
}

/** The page's numbers for one ball and its two readings. */
export function figures(s: Setup): CountatomsFigures {
  check(s);
  const volume = (Math.PI * s.diameter_mm ** 3) / 6 / 1000;
  const box = (SPACING_PM * 1e-10) ** 3;
  const boxes = volume / box;
  const atoms = ATOMS_A_BOX * boxes;
  const mass = (volume * DENSITY_KG_M3) / 1000;
  const diameterPart = (3 * s.diameter_off_nm) / (s.diameter_mm * 1e6);
  const spacingPart = (3 * s.spacing_off_fm) / (SPACING_PM * 1000);
  const part = Math.hypot(diameterPart, spacingPart);
  const windowNm = WIDEST_NM / 10 ** s.zoom;
  return {
    volume_cm3: volume,
    mass_g: mass,
    boxes,
    atoms,
    atoms_per_kg: (1000 * atoms) / mass,
    diameter_part: diameterPart,
    spacing_part: spacingPart,
    part,
    known_digits: Math.floor(Math.log10(atoms)) - Math.floor(Math.log10(atoms * part)),
    avogadro_e23: (MOLAR_G_MOL * atoms) / mass / 1e23,
    window_nm: windowNm,
    boxes_across: (windowNm * 1000) / SPACING_PM,
  };
}

/** The two spheres of 2015 and two watt balances against today's number. */
export function modern(): Modern[] {
  const rows = [
    ...SPHERES.map(([key, value, off]) => ({ key, value, part: off / value })),
    ...BALANCES.map(([key, planck, off]) => ({ key, value: (10 * MOLAR_PLANCK_E10) / planck, part: off / planck })),
  ];
  return rows.map(({ key, value, part }) => ({ key, away: 1e8 * (value / TODAY_E23 - 1), off: 1e8 * part }));
}
