/**
 * The scratched sheet under a drop, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/corrosion_cell.py` — the oxygen's limit, Tafel's
 * equation for each metal, the potential along the drop by Newton's method, what iron and
 * zinc lose, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader changes the coat, the water and the scratch, and the drawing and the
 * chart follow at once. A change to the model is made in Python first.
 */

export const GAS_J_MOL_K = 8.31446261815324;
export const FARADAY_C_MOL = 96_485.33212331;
export const WATER_K = 298.15;
export const YEAR_S = 365.25 * 86_400;
export const DAY_S = 86_400;
export const OXYGEN_M2_S = 1.9e-9;
export const OXYGEN_MOL_M3 = 1000 * 8.18e-2 * Math.exp(-1.92e-2 * WATER_K);
export const OXYGEN_ELECTRONS = 4;
export const ELECTRONS = 2;
export const DROP_M = 0.02;
export const DEPTH_M = 0.001;
export const COAT_M = 85e-6;
export const SHEET_M = 0.5e-3;

export type Metal = "iron" | "zinc" | "tin";
export type Coat = "none" | "zinc" | "tin";
export type Water = "rain" | "tap" | "sea";
/** What has a loss of its own in the model: tin is a cathode only. */
type Lost = "iron" | "zinc";

export const COATS: readonly Coat[] = ["none", "zinc", "tin"];
export const OWN_V: Record<Metal, number> = { iron: -0.65, zinc: -1.0, tin: -0.32 };
export const OWN_A_M2: Record<Lost, number> = { iron: 0.18, zinc: 0.25 };
export const ALPHA: Record<Metal, number> = { iron: 0.38, zinc: 1.2, tin: 0.5 };
export const MOLAR_G: Record<Lost, number> = { iron: 55.845, zinc: 65.38 };
export const DENSITY_KG_M3: Record<Lost, number> = { iron: 7874.0, zinc: 7140.0 };
export const WATERS: readonly Water[] = ["rain", "tap", "sea"];
export const CONDUCTS_S_M: Record<Water, number> = { rain: 0.0008, tap: 0.05, sea: 4.8 };
export const AIR_ZINC_G_M2 = 7.0;
export const PROTECTED = 0.01;
export const LEAST_SCRATCH_MM = 0.5;
export const MOST_SCRATCH_MM = 16.0;
export const MOST_DAYS = 365.0;
export const CELLS = 200;
export const NEWTON_MOST = 200;
export const NEWTON_END_V = 1e-12;

/** The engine's `Sheet`. */
export interface Sheet {
  coat: Coat;
  water: Water;
  scratch_mm: number;
  days: number;
}

/** The engine's `RustFigures`. */
export interface RustFigures {
  bare_mm_year: number;
  iron_mm_year: number;
  times: number;
  middle_share: number;
  zinc_mm_year: number;
  middle_v: number;
  rim_v: number;
  protected: boolean;
  iron_mm: number;
  zinc_mm: number;
  ends_days: number | null;
}

/** The engine's `Sheet.__post_init__`: the same bounds, the same refusals. */
function checkSheet(s: Sheet): void {
  if (!COATS.includes(s.coat)) throw new Error(`the coat is one of ${COATS.join(", ")}`);
  if (!WATERS.includes(s.water)) throw new Error(`the water is one of ${WATERS.join(", ")}`);
  if (!(s.scratch_mm >= LEAST_SCRATCH_MM && s.scratch_mm <= MOST_SCRATCH_MM)) {
    throw new Error(`the scratch is ${LEAST_SCRATCH_MM} to ${MOST_SCRATCH_MM} mm wide`);
  }
  if (!(s.days >= 0 && s.days <= MOST_DAYS)) throw new Error(`the sheet is wet for 0 to ${MOST_DAYS} days`);
}

export function limitAM2(): number {
  return (OXYGEN_ELECTRONS * FARADAY_C_MOL * OXYGEN_M2_S * OXYGEN_MOL_M3) / DEPTH_M;
}

function steepPerV(metal: Metal): number {
  return (ALPHA[metal] * ELECTRONS * FARADAY_C_MOL) / (GAS_J_MOL_K * WATER_K);
}

export function givenAM2(metal: Metal, potentialV: number): number {
  const own = metal === "tin" ? limitAM2() : OWN_A_M2[metal];
  return own * Math.exp(steepPerV(metal) * (potentialV - OWN_V[metal]));
}

export function aloneV(metal: Metal): number {
  if (metal === "tin") return OWN_V.tin;
  return OWN_V[metal] + Math.log(limitAM2() / OWN_A_M2[metal]) / steepPerV(metal);
}

export function depthM(metal: Lost, currentAM2: number, seconds: number): number {
  return (currentAM2 * seconds * MOLAR_G[metal]) / 1000 / (ELECTRONS * FARADAY_C_MOL * DENSITY_KG_M3[metal]);
}

function bared(scratchMm: number, k: number): number {
  return Math.min(1, Math.max(0, scratchMm / 2000 / (DROP_M / 2 / CELLS) - k));
}

const sharesOf = (coat: Coat, scratchMm: number) =>
  Array.from({ length: CELLS }, (_, k) => (coat === "none" ? 1 : bared(scratchMm, k)));

/** One of Newton's steps for the balance in every cell, by Thomas's sweep. */
function newtonStep(potential: number[], shares: number[], other: Metal, link: number): number[] {
  const limit = limitAM2();
  const steepIron = steepPerV("iron");
  const steepCoat = steepPerV(other);
  const above = new Array<number>(CELLS).fill(0);
  const step = new Array<number>(CELLS).fill(0);
  potential.forEach((e, k) => {
    const iron = shares[k] * givenAM2("iron", e);
    const coated = (1 - shares[k]) * givenAM2(other, e);
    const left = k > 0 ? link : 0;
    const right = k < CELLS - 1 ? link : 0;
    const before = k > 0 ? potential[k - 1] : e;
    const after = k < CELLS - 1 ? potential[k + 1] : e;
    let rest = left * (before - e) + right * (after - e) - iron - coated + limit;
    let pivot = left + right + steepIron * iron + steepCoat * coated;
    if (k > 0) {
      pivot -= left * above[k - 1];
      rest += left * step[k - 1];
    }
    above[k] = right / pivot;
    step[k] = rest / pivot;
  });
  for (let k = CELLS - 2; k >= 0; k--) step[k] += above[k] * step[k + 1];
  return step;
}

export function solve(coat: Coat, water: Water, scratchMm: number): number[] {
  const cell = DROP_M / 2 / CELLS;
  const link = (CONDUCTS_S_M[water] * DEPTH_M) / cell ** 2;
  const shares = sharesOf(coat, scratchMm);
  const other = coat === "none" ? "zinc" : coat;
  let potential = new Array<number>(CELLS).fill(aloneV(coat === "tin" ? "tin" : "iron"));
  for (let round = 0; round < NEWTON_MOST; round++) {
    const step = newtonStep(potential, shares, other, link);
    potential = potential.map((e, k) => e + step[k]);
    if (step.every((s) => Math.abs(s) < NEWTON_END_V)) break;
  }
  return potential;
}

function middleShare(coat: Coat, water: Water, scratchMm: number): number {
  return givenAM2("iron", solve(coat, water, scratchMm)[0]) / limitAM2();
}

export function widestMm(water: Water): number | null {
  let low = 0;
  let high = MOST_SCRATCH_MM;
  if (middleShare("zinc", water, high) < PROTECTED) return null;
  for (let round = 0; round < 30; round++) {
    const half = (low + high) / 2;
    if (middleShare("zinc", water, half) < PROTECTED) low = half;
    else high = half;
  }
  return low;
}

export function airYears(): number {
  return (COAT_M * DENSITY_KG_M3.zinc * 1000) / AIR_ZINC_G_M2;
}

/** What iron and zinc give along the drop, A/m²: each cell's the mean over its metal within a drop's depth. */
export function losses(coat: Coat, scratchMm: number, potential: number[]): { iron: number[]; zinc: number[] } {
  const near = Math.round(DEPTH_M / (DROP_M / 2 / CELLS));
  const shares = sharesOf(coat, scratchMm);
  const along = (metal: Lost, worn: number[]) => {
    const given = potential.map((e) => givenAM2(metal, e));
    return worn.map((here, k) => {
      if (here <= 0) return 0;
      let area = 0;
      let sum = 0;
      for (let j = Math.max(0, k - near); j < Math.min(CELLS, k + near + 1); j++) {
        area += worn[j];
        sum += worn[j] * given[j];
      }
      return sum / area;
    });
  };
  return {
    iron: along("iron", shares),
    zinc: along(
      "zinc",
      shares.map((share) => (coat === "zinc" ? 1 - share : 0)),
    ),
  };
}

export function figures(s: Sheet, potential: number[]): RustFigures {
  checkSheet(s);
  const limit = limitAM2();
  const lines = losses(s.coat, s.scratch_mm, potential);
  const iron = Math.max(...lines.iron);
  const zinc = Math.max(...lines.zinc);
  const ironYear = 1000 * depthM("iron", iron, YEAR_S);
  const zincYear = 1000 * depthM("zinc", zinc, YEAR_S);
  let ends = (1000 * SHEET_M) / ironYear;
  if (zinc > 0) ends = Math.min(ends, (1000 * COAT_M) / zincYear);
  ends *= YEAR_S / DAY_S;
  const years = (s.days * DAY_S) / YEAR_S;
  const share = givenAM2("iron", potential[0]) / limit;
  return {
    bare_mm_year: 1000 * depthM("iron", limit, YEAR_S),
    iron_mm_year: ironYear,
    times: iron / limit,
    middle_share: share,
    zinc_mm_year: zincYear,
    middle_v: potential[0],
    rim_v: potential[potential.length - 1],
    protected: s.coat === "zinc" && share < PROTECTED,
    iron_mm: ironYear * years,
    zinc_mm: zincYear * years,
    ends_days: ends <= MOST_DAYS ? ends : null,
  };
}
