/**
 * Pencil or diamond, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/carbon_forms.py` — the two
 * crystals built from their lengths, their densities, the bonds across a cut and what it takes to part the piece there —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the piece is cut, pressed and pulled apart as the reader moves a slider. A change to the model is made in Python first.
 */

const WEIGHT_U = 12.011;
const U_YG = 1.66053907;
const MOLE_E23 = 6.02214076;
const SHEET_BOND_PM = 142;
export const SHEETS_PM = 335;
const CUBE_PM = 356.683;
const APART_KJ = 716.68;
const DIAMOND_LESS_KJ = 1.9;
const HOLD_J_M2 = 0.39;

export type Cut = "between" | "through" | "face" | "cube";
export const CUTS: readonly Cut[] = ["between", "through", "face", "cube"];
export const SHEETS: readonly [number, number] = [200, 400];
const HALF_WIDTH = 560;
const HALF_DEPTH = 290;

/** The engine's `Piece`. */
export interface Piece {
  cut: Cut;
  sheets_pm: number;
}

/** An atom's place, pm: across, into the depth, along the pull. */
export type Place = readonly [number, number, number];
type Pair = readonly [number, number];

/** The engine's `CarbonFigures`. */
export interface CarbonFigures {
  neighbours: number;
  bond_pm: number;
  density: number;
  bond_kj: number;
  crossing: number;
  energy: number | null;
  times: number | null;
  level_pm: number;
  atoms: Place[];
  bonds: Pair[];
  holds: Pair[];
}

/** The engine's `Piece.__post_init__`: the same bounds, the same refusals. */
function checkPiece(piece: Piece): void {
  if (!CUTS.includes(piece.cut)) throw new Error(`the cut is one of ${CUTS.join(", ")}`);
  const [least, most] = SHEETS;
  if (!(piece.sheets_pm >= least && piece.sheets_pm <= most))
    throw new Error(`the sheets are ${least} to ${most} pm apart`);
}

/** Half a hexagon: a sheet's area an atom has, nm². */
const SHEET_AREA_NM2 = 0.75 * Math.sqrt(3) * (SHEET_BOND_PM / 1000) ** 2;

export const isDiamond = (cut: Cut): boolean => cut === "face" || cut === "cube";

function bondKj(diamond: boolean): number {
  if (diamond) return (APART_KJ - DIAMOND_LESS_KJ) / 2;
  const held = HOLD_J_M2 * SHEET_AREA_NM2 * MOLE_E23 * 100;
  return (APART_KJ - held) / 1.5;
}

function crossingOf(piece: Piece): number {
  const cube = CUBE_PM / 1000;
  switch (piece.cut) {
    case "between":
      return 0;
    case "through":
      return 1e6 / (Math.sqrt(3) * SHEET_BOND_PM * piece.sheets_pm);
    case "face":
      return 4 / (Math.sqrt(3) * cube ** 2);
    case "cube":
      return 4 / cube ** 2;
  }
}

/** A centred rectangular grid, one point at (x0, y0) and one in the middle of each cell, inside the drawn piece. */
function grid(stepX: number, stepY: number, x0: number, y0: number, z: number): Place[] {
  const found: Place[] = [];
  for (let i = -8; i <= 8; i++)
    for (let j = -8; j <= 8; j++)
      for (const half of [0, 0.5]) {
        const x = x0 + (i + half) * stepX;
        const y = y0 + (j + half) * stepY;
        if (Math.abs(x) <= HALF_WIDTH && Math.abs(y) <= HALF_DEPTH) found.push([x, y, z]);
      }
  return found;
}

/** Of each layer of diamond on its octahedron's face the height in sixths of a bond and the shift in thirds. */
const FACE_LAYERS: readonly Pair[] = [
  [-13, 1],
  [-11, 2],
  [-5, 2],
  [-3, 0],
  [3, 0],
  [5, 1],
  [11, 1],
  [13, 2],
];

function faceAtoms(): Place[] {
  const bond = (CUBE_PM * Math.sqrt(3)) / 4;
  const step = CUBE_PM / Math.sqrt(2);
  return FACE_LAYERS.flatMap(([height, shift]) =>
    grid(step, step * Math.sqrt(3), 0, ((shift - 1) * step) / Math.sqrt(3), (height / 6) * bond),
  );
}

/** Diamond on its cube's face: where the grid of each of four layers begins, in cubes. */
const CUBE_LAYERS: readonly Pair[] = [
  [0, 0],
  [0.25, 0.25],
  [0, 0.5],
  [0.25, 0.75],
];

function cubeAtoms(): Place[] {
  return [-3, -2, -1, 0, 1, 2].flatMap((layer) => {
    const [x0, y0] = CUBE_LAYERS[(layer + 4) % 4];
    return grid(CUBE_PM, CUBE_PM, x0 * CUBE_PM, y0 * CUBE_PM, ((layer + 0.5) * CUBE_PM) / 4);
  });
}

function sheetAtoms(piece: Piece): Place[] {
  const b = SHEET_BOND_PM;
  const step = Math.sqrt(3) * b;
  if (piece.cut === "between")
    return [0, 1, 2, 3].flatMap((sheet) =>
      [0, 1].flatMap((k) => grid(step, 3 * b, 0, ((sheet % 2) + k - 1) * b, (sheet - 1.5) * piece.sheets_pm)),
    );
  return [-1, 0, 1].flatMap((sheet) =>
    [-0.5, 0.5].flatMap((k) =>
      grid(step, 3 * b, 0, (k + 0.25 + Math.abs(sheet)) * b, 0).map(([x, z]): Place => [x, sheet * piece.sheets_pm, z]),
    ),
  );
}

/** Every two atoms this far apart, to a pm. */
function pairs(atoms: readonly Place[], length: number): Pair[] {
  const found: Pair[] = [];
  for (let i = 0; i < atoms.length; i++)
    for (let j = i + 1; j < atoms.length; j++) {
      const [a, b] = [atoms[i], atoms[j]];
      if (Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) - length) < 1) found.push([i, j]);
    }
  return found;
}

/** Without the atoms at the piece's rim that hang on one bond or none. */
function trimmed(atoms: readonly Place[], bond: number): Place[] {
  const held = atoms.map(() => 0);
  for (const [i, j] of pairs(atoms, bond)) {
    held[i] += 1;
    held[j] += 1;
  }
  return atoms.filter((_, i) => held[i] > 1);
}

/** In graphite the atoms right above one another in neighbouring sheets. */
function holdsOf(piece: Piece, atoms: readonly Place[]): Pair[] {
  if (isDiamond(piece.cut)) return [];
  const axis = piece.cut === "between" ? 2 : 1;
  return pairs(atoms, piece.sheets_pm).filter(
    ([i, j]) => Math.abs(Math.abs(atoms[i][axis] - atoms[j][axis]) - piece.sheets_pm) < 1e-6,
  );
}

function atomsOf(piece: Piece): Place[] {
  if (piece.cut === "face") return faceAtoms();
  return piece.cut === "cube" ? cubeAtoms() : sheetAtoms(piece);
}

export function figures(piece: Piece): CarbonFigures {
  checkPiece(piece);
  const diamond = isDiamond(piece.cut);
  const bond = diamond ? (CUBE_PM * Math.sqrt(3)) / 4 : SHEET_BOND_PM;
  const cubeNm3 = (CUBE_PM / 1000) ** 3;
  const atomNm3 = diamond ? cubeNm3 / 8 : (SHEET_AREA_NM2 * piece.sheets_pm) / 1000;
  const crossing = crossingOf(piece);
  const bond_kj = bondKj(diamond);
  const known = diamond || piece.sheets_pm === SHEETS_PM;
  const energy = piece.cut === "between" ? HOLD_J_M2 : (crossing * bond_kj) / MOLE_E23 / 100;
  const atoms = trimmed(atomsOf(piece), bond);
  return {
    neighbours: diamond ? 4 : 3,
    bond_pm: bond,
    density: (WEIGHT_U * U_YG) / atomNm3 / 1000,
    bond_kj,
    crossing,
    energy: known ? energy : null,
    times: known ? energy / HOLD_J_M2 : null,
    level_pm: (cubeNm3 / 8 / SHEET_AREA_NM2) * 1000,
    atoms,
    bonds: pairs(atoms, bond),
    holds: holdsOf(piece, atoms),
  };
}
