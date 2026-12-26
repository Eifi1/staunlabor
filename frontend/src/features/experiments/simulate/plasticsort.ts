/**
 * Plastics told apart by floating and sinking, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/density_sorting.py` — the bath's density, which of six flakes comes up and how fast,
 * and which plastics a row of baths leaves together — held to it by `simulate.test.ts`.
 *
 * Why here: the flakes move while the reader changes the bath. A change to the model is made in Python first.
 */

export type Additive = "alcohol" | "salt";
export type Plastic = "PP" | "PE" | "PS" | "ABS" | "PET" | "PVC";

/** g/cm³: the flake in the tub, then the least and the most its kind has. */
const PLASTICS: Record<Plastic, readonly [number, number, number]> = {
  PP: [0.91, 0.895, 0.93],
  PE: [0.953, 0.93, 0.97],
  PS: [1.04, 1.016, 1.06],
  ABS: [1.07, 1.04, 1.07],
  PET: [1.35, 1.33, 1.37],
  PVC: [1.345, 1.32, 1.37],
};
const NAMES = Object.keys(PLASTICS) as Plastic[];
const TALC_G_CM3 = 2.705;

/** Share by mass, %, and density at 20 °C, g/cm³. */
const ALCOHOL: readonly (readonly [number, number])[] = [
  [0, 0.99823],
  [5, 0.98938],
  [10, 0.98187],
  [15, 0.97514],
  [20, 0.96864],
  [25, 0.96168],
  [30, 0.95382],
  [35, 0.94494],
  [40, 0.93518],
  [45, 0.92472],
  [50, 0.91384],
  [60, 0.89113],
];
const SALT: readonly (readonly [number, number])[] = [
  [0, 0.99823],
  [2, 1.0125],
  [4, 1.0268],
  [6, 1.0413],
  [8, 1.0559],
  [10, 1.0707],
  [12, 1.0857],
  [14, 1.1008],
  [16, 1.1162],
  [18, 1.1319],
  [20, 1.1478],
  [26, 1.193],
];
export const MOST_TALC_PCT = 40;

const GRAVITY_M_S2 = 9.81;
const FLAKE_M = 0.003;
const DRAG = 1;
const DEPTH_M = 0.2;
const HANGS_G_CM3 = 0.0005;

/** The engine's `Tub`. */
export interface Tub {
  additive: Additive;
  share_pct: number;
  talc_pct: number;
}

/** The engine's `Piece`. */
export interface Piece {
  name: Plastic;
  density_g_cm3: number;
  least_g_cm3: number;
  most_g_cm3: number;
  fate: "floats" | "hangs" | "sinks";
  speed_cm_s: number;
  arrive_s: number | null;
}

/** The engine's `PlasticsortFigures`. */
export interface PlasticsortFigures {
  bath_g_cm3: number;
  pieces: Piece[];
  sorted_s: number | null;
  hanging_talc_pct: number | null;
}

const tableOf = (additive: Additive) => (additive === "salt" ? SALT : ALCOHOL);

/** The most of the additive that a bath takes, % by mass. */
export const mostShare = (additive: Additive): number => tableOf(additive)[tableOf(additive).length - 1][0];

function checkTalc(talcPct: number): void {
  if (!(talcPct >= 0 && talcPct <= MOST_TALC_PCT)) throw new Error("polypropylene here holds 0 to 40 % talc");
}

/** The engine's `Tub.__post_init__`: the same bounds, the same refusals. */
function checkTub(tub: Tub): void {
  if (tub.additive !== "alcohol" && tub.additive !== "salt") throw new Error("the bath takes alcohol or salt");
  if (!(tub.share_pct >= 0 && tub.share_pct <= mostShare(tub.additive)))
    throw new Error("a bath has up to 60 % alcohol or 26 % salt");
  checkTalc(tub.talc_pct);
}

function bathGCm3(tub: Tub): number {
  const rows = tableOf(tub.additive);
  const next = rows.findIndex((row, i) => i > 0 && tub.share_pct <= row[0]);
  const [[x0, y0], [x1, y1]] = [rows[next - 1], rows[next]];
  return y0 + ((y1 - y0) * (tub.share_pct - x0)) / (x1 - x0);
}

function densityOf(name: Plastic, talcPct: number): number {
  const talc = talcPct / 100;
  return name === "PP" ? 1 / (talc / TALC_G_CM3 + (1 - talc) / PLASTICS.PP[0]) : PLASTICS[name][0];
}

function pieceOf(name: Plastic, density: number, bath: number): Piece {
  const apart = density - bath;
  const [, least, most] = PLASTICS[name];
  const kind = { name, density_g_cm3: density, least_g_cm3: least, most_g_cm3: most };
  if (Math.abs(apart) < HANGS_G_CM3) return { ...kind, fate: "hangs", speed_cm_s: 0, arrive_s: null };
  const speed = Math.sqrt((4 * Math.abs(apart) * GRAVITY_M_S2 * FLAKE_M) / (3 * DRAG * bath));
  return {
    ...kind,
    fate: apart > 0 ? "sinks" : "floats",
    speed_cm_s: 100 * speed,
    arrive_s: DEPTH_M / 2 / speed,
  };
}

export function figures(tub: Tub): PlasticsortFigures {
  checkTub(tub);
  const bath = bathGCm3(tub);
  const pieces = NAMES.map((name) => pieceOf(name, densityOf(name, tub.talc_pct), bath));
  const ways = pieces.flatMap((piece) => (piece.arrive_s === null ? [] : [piece.arrive_s]));
  const [light, heavy] = [1 / PLASTICS.PP[0], 1 / TALC_G_CM3];
  const talc = (100 * (light - 1 / bath)) / (light - heavy);
  return {
    bath_g_cm3: bath,
    pieces,
    sorted_s: ways.length === pieces.length ? Math.max(...ways) : null,
    hanging_talc_pct: talc >= 0 ? talc : null,
  };
}

/** The plastics that no bath among those of the densities `baths` parts, group by group, the lightest first. */
export function groups(talcPct: number, baths: readonly number[]): Plastic[][] {
  checkTalc(talcPct);
  if (!baths.every((bath) => Number.isFinite(bath) && bath > 0)) throw new Error("a bath has a density above naught");
  const found: Plastic[][] = Array.from({ length: baths.length + 1 }, () => []);
  for (const name of NAMES) {
    const density = densityOf(name, talcPct);
    found[baths.filter((bath) => density > bath).length].push(name);
  }
  return found.filter((group) => group.length > 0);
}
