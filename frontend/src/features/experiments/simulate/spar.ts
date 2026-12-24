/**
 * The crystal that sees double, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/birefringence.py` — calcite's two
 * indices by Ghosh's dispersion formula, the cleavage rhomb's axis, edges and
 * faces from the cleavage angle, the extraordinary wave's index and its ray's
 * lean, the second image's distance, every image of a point of the page
 * through the crystal and a filter or a second crystal, and the page's
 * figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader turns the crystal, the filter and the second crystal
 * and sets the thickness and the light, and the images follow at once, every
 * frame while the crystal turns. Closed forms, no time loop. Not ported: the
 * page's start, which the page takes from the defaults. A change to the model
 * is made in Python first.
 */

export const ORDINARY = [0.73358749, 0.96464345, 1.94325203e-2, 1.82831454, 120.0] as const;
export const EXTRAORDINARY = [0.35859695, 0.8242783, 1.06689543e-2, 0.14429128, 120.0] as const;
export const SODIUM_NM = 589.3;
export const SHORTEST_NM = 380.0;
export const LONGEST_NM = 780.0;
export const CLEAVAGE_DEG = 74 + 55 / 60;
export const START_THICKNESS_MM = 30.0;
export const PLATE_AXIS_DEG = 45.0;
export const FAINTEST = 1e-9;
export const NEAREST_MM = 1e-6;
export const THINNEST_MM = 0.5;
export const THICKEST_MM = 100.0;
export const WHOLE_TURN_DEG = 360.0;

export type Cut = "rhomb" | "plate";
export type Above = "none" | "filter" | "crystal";
export const CUTS: readonly Cut[] = ["rhomb", "plate"];
export const ABOVE: readonly Above[] = ["none", "filter", "crystal"];

/** The engine's `Crystal`: thickness, turn, cut and a plate's axis, the light, what lies above. */
export interface Crystal {
  thickness_mm: number;
  turn_deg: number;
  cut: Cut;
  plate_axis_deg: number;
  wavelength_nm: number;
  above: Above;
  filter_deg: number;
  second_turn_deg: number;
}

/** The engine's `Image`: its way, where a point is seen, its share of the light, its polarisation. */
export interface Image {
  path: string;
  x_mm: number;
  y_mm: number;
  share: number;
  polarisation_deg: number;
}

/** The engine's `SparFigures`. */
export interface SparFigures {
  n_o: number;
  n_e: number;
  birefringence: number;
  axis_deg: number;
  wave_index: number;
  walk_off_deg: number;
  separation_mm: number;
  steepest_deg: number;
  steepest_walk_off_deg: number;
  face_angle_deg: number;
  edge_tilt_deg: number;
  images: Image[];
  places: number;
}

const finite = (x: number) => Number.isFinite(x);
const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;
/** Python's `%`: the result takes the divisor's sign, as the engine's angles do. */
const mod = (x: number, m: number) => ((x % m) + m) % m;

function checkTurn(value: number, what: string): void {
  if (!(finite(value) && value >= -WHOLE_TURN_DEG && value <= WHOLE_TURN_DEG)) {
    throw new Error(`${what} is turned within a whole turn either way`);
  }
}

function checkWavelength(nm: number): void {
  if (!(finite(nm) && nm >= SHORTEST_NM && nm <= LONGEST_NM)) {
    throw new Error(`the light is ${SHORTEST_NM} to ${LONGEST_NM} nm`);
  }
}

/** The engine's `Crystal.__post_init__`: the same bounds, the same refusals. */
export function checkCrystal(c: Crystal): void {
  if (!(finite(c.thickness_mm) && c.thickness_mm >= THINNEST_MM && c.thickness_mm <= THICKEST_MM)) {
    throw new Error(`the crystal is ${THINNEST_MM} to ${THICKEST_MM} mm thick`);
  }
  if (!CUTS.includes(c.cut)) throw new Error("the crystal is a cleavage rhomb or a cut plate");
  if (!(finite(c.plate_axis_deg) && c.plate_axis_deg >= 0 && c.plate_axis_deg <= 90)) {
    throw new Error("a plate's axis stands 0 to 90° from its normal");
  }
  checkWavelength(c.wavelength_nm);
  if (!ABOVE.includes(c.above)) throw new Error("above the crystal lies nothing, a filter or a second crystal");
  checkTurn(c.turn_deg, "the crystal");
  checkTurn(c.filter_deg, "the filter");
  checkTurn(c.second_turn_deg, "the second crystal");
}

function sellmeier(c: readonly number[], nm: number): number {
  const l2 = (nm / 1000) ** 2;
  return Math.sqrt(1 + c[0] + (c[1] * l2) / (l2 - c[2]) + (c[3] * l2) / (l2 - c[4]));
}

/** `(n_o, n_e)` at `nm`, Ghosh's dispersion formula. */
export function indices(nm: number): [number, number] {
  checkWavelength(nm);
  return [sellmeier(ORDINARY, nm), sellmeier(EXTRAORDINARY, nm)];
}

/** `θ`: the optic axis' angle from a cleavage face's normal, `cos²θ = (1 + 2·cos δ)/3`. */
export function axisTiltDeg(): number {
  return Math.acos(Math.sqrt((1 + 2 * Math.cos(CLEAVAGE_DEG * RAD)) / 3)) * DEG;
}

/** The faces' obtuse angle at the blunt corner: `cos D = cos α/(1 + cos α)`, `D = 180° − δ`. */
export function faceAngleDeg(): number {
  const inner = Math.cos((180 - CLEAVAGE_DEG) * RAD);
  return Math.acos(inner / (1 - inner)) * DEG;
}

/** How far an edge from the blunt corner leans off the normal of the face it leaves. */
export function edgeTiltDeg(): number {
  const c = Math.cos(faceAngleDeg() * RAD);
  return Math.acos(Math.sqrt(1 - 3 * c * c + 2 * c ** 3) / Math.sqrt(1 - c * c)) * DEG;
}

function angle(thetaDeg: number): number {
  if (!(finite(thetaDeg) && thetaDeg >= 0 && thetaDeg <= 90)) throw new Error("the wave meets the axis at 0 to 90°");
  return thetaDeg * RAD;
}

function checkPair(nO: number, nE: number): void {
  if (!(finite(nO) && finite(nE) && nO >= 1 && nE >= 1)) throw new Error("an index of refraction is 1 or more");
}

/** `1/n² = cos²θ/n_o² + sin²θ/n_e²`: the index the extraordinary wave meets. */
export function waveIndex(nO: number, nE: number, thetaDeg: number): number {
  checkPair(nO, nE);
  const t = angle(thetaDeg);
  return 1 / Math.sqrt(Math.cos(t) ** 2 / nO ** 2 + Math.sin(t) ** 2 / nE ** 2);
}

/** `ρ`: `tan(θ + ρ) = (n_o/n_e)²·tan θ`, the ray's lean off its wave normal. */
export function walkOffDeg(nO: number, nE: number, thetaDeg: number): number {
  checkPair(nO, nE);
  const t = angle(thetaDeg);
  return (Math.atan2(Math.sin(t) / nE ** 2, Math.cos(t) / nO ** 2) - t) * DEG;
}

/** Where the split is largest and how large: `tan θ = n_e/n_o`, `tan ρ = (n_o² − n_e²)/(2·n_o·n_e)`. */
export function steepest(nO: number, nE: number): [number, number] {
  checkPair(nO, nE);
  return [Math.atan(nE / nO) * DEG, Math.atan((nO ** 2 - nE ** 2) / (2 * nO * nE)) * DEG];
}

/** The axis' angle from the faces' normal: the rhomb's, or the plate's own. */
export function axisDeg(c: Crystal): number {
  return c.cut === "rhomb" ? axisTiltDeg() : c.plate_axis_deg;
}

/** `s = d·tan ρ`: how far the circling image stands from the steady one. */
export function separationMm(c: Crystal): number {
  const [nO, nE] = indices(c.wavelength_nm);
  return c.thickness_mm * Math.tan(walkOffDeg(nO, nE, axisDeg(c)) * RAD);
}

function split(image: Image, turnDeg: number, s: number): [Image, Image] {
  const off = (image.polarisation_deg - turnDeg) * RAD;
  const t = turnDeg * RAD;
  const o: Image = {
    path: `${image.path}o`,
    x_mm: image.x_mm,
    y_mm: image.y_mm,
    share: image.share * Math.sin(off) ** 2,
    polarisation_deg: mod(turnDeg + 90, 180),
  };
  const e: Image = {
    path: `${image.path}e`,
    x_mm: image.x_mm + s * Math.cos(t),
    y_mm: image.y_mm + s * Math.sin(t),
    share: image.share * Math.cos(off) ** 2,
    polarisation_deg: mod(turnDeg, 180),
  };
  return [o, e];
}

/** Every image of a point of the page, the ordinary first. */
export function images(c: Crystal): Image[] {
  const s = separationMm(c);
  const t = c.turn_deg * RAD;
  const first: Image[] = [
    { path: "o", x_mm: 0, y_mm: 0, share: 0.5, polarisation_deg: mod(c.turn_deg + 90, 180) },
    { path: "e", x_mm: s * Math.cos(t), y_mm: s * Math.sin(t), share: 0.5, polarisation_deg: mod(c.turn_deg, 180) },
  ];
  if (c.above === "filter") {
    return first.map((i) => ({
      ...i,
      share: i.share * Math.cos((i.polarisation_deg - c.filter_deg) * RAD) ** 2,
      polarisation_deg: mod(c.filter_deg, 180),
    }));
  }
  if (c.above === "crystal") return first.flatMap((i) => split(i, c.second_turn_deg, s));
  return first;
}

/** How many places a point of the page is seen at: images on one another as one, the dark left out. */
export function places(found: Image[]): number {
  const groups: [number, number, number][] = [];
  for (const i of found) {
    const g = groups.find(([x, y]) => Math.hypot(i.x_mm - x, i.y_mm - y) <= NEAREST_MM);
    if (g) g[2] += i.share;
    else groups.push([i.x_mm, i.y_mm, i.share]);
  }
  return groups.filter((g) => g[2] > FAINTEST).length;
}

/** The page's numbers for `c`. */
export function figures(c: Crystal): SparFigures {
  checkCrystal(c);
  const [nO, nE] = indices(c.wavelength_nm);
  const theta = axisDeg(c);
  const [topDeg, topRho] = steepest(nO, nE);
  const found = images(c);
  return {
    n_o: nO,
    n_e: nE,
    birefringence: nE - nO,
    axis_deg: theta,
    wave_index: waveIndex(nO, nE, theta),
    walk_off_deg: walkOffDeg(nO, nE, theta),
    separation_mm: separationMm(c),
    steepest_deg: topDeg,
    steepest_walk_off_deg: topRho,
    face_angle_deg: faceAngleDeg(),
    edge_tilt_deg: edgeTiltDeg(),
    images: found,
    places: places(found),
  };
}
