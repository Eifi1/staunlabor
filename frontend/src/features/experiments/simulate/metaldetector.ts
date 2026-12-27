/**
 * The treasure in the sand, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/metal_detector.py`: how
 * strongly a find in the sand answers a coil that was just switched off, and how long, held to it by `simulate.test.ts`.
 *
 * Why here: the coil moves over the sand frame by frame and the sliders answer at once. A change to the model is made in Python first.
 */

export type Find = "silver" | "franc" | "pull" | "gold" | "foil";

const MU0 = 4e-7 * Math.PI;
/** A disc or a ring; its radius, m; a disc's thickness, m, or a ring's cross-section, m²; the resistivity, Ω·m. */
const FINDS: Record<Find, readonly ["disc" | "ring", number, number, number]> = {
  silver: ["disc", 0.0116, 0.00155, 2.0e-8],
  franc: ["disc", 0.0116, 0.00155, 34e-8],
  pull: ["ring", 0.009, 2.0e-6, 5.6e-8],
  gold: ["ring", 0.0095, 3.0e-6, 10e-8],
  foil: ["disc", 0.02, 15e-6, 2.65e-8],
};
export const FIND_NAMES: readonly Find[] = ["silver", "franc", "pull", "gold", "foil"];
const POLES = [
  0.8768551, 1.8751352, 2.8725246, 3.8651025, 4.8480195, 5.8147181, 6.756351, 7.6611613, 8.5126922, 9.2858252,
  9.9596476, 10.65294, 11.565606, 12.125054, 12.775746, 14.355486, 16.420935, 19.151031, 22.823289, 27.880159,
  35.055186, 45.625953, 61.958086, 88.782297, 136.5461, 231.60502, 454.24227, 1131.9155, 4536.2877, 81104.991,
];
const AMPLITUDES = [
  0.6355414, 0.2334135, 0.1380313, 0.0965691, 0.0734911, 0.058568, 0.0479884, 0.0397497, 0.0328696, 0.0264066,
  0.0218315, 0.0246335, 0.0303418, 0.0000002, 0.0357576, 0.0411725, 0.0468693, 0.053071, 0.0600117, 0.0679791,
  0.0773592, 0.0887028, 0.1028391, 0.1210893, 0.1457075, 0.1808932, 0.2354904, 0.3319354, 0.5494628, 1.5494668,
];
const TURNS = 20;
const CURRENT_A = 2;
export const EARLY_US = 15;
export const LATE_US = 40;
export const LEAST_UV = 5;
const TONE_HZ = 220;
export const DEPTH_M: readonly [number, number] = [0.05, 0.5];
export const SIDE_M: readonly [number, number] = [-0.5, 0.5];
export const COIL_M: readonly [number, number] = [0.15, 0.5];
export const REJECT_US: readonly [number, number] = [0, 80];

/** The engine's `Setup`: what lies in the sand, how deep, how far beside the coil's middle, the coil's diameter, m, and the
 *  shortest fall let through, µs. */
export interface Setup {
  find: Find;
  depth_m: number;
  side_m: number;
  coil_m: number;
  reject_us: number;
}

/** The engine's `Figures`. */
export interface DetectorFigures {
  field_mt: number;
  moment_uam2: number;
  tau_us: number;
  early_uv: number;
  late_uv: number;
  measured_us: number;
  heard: boolean;
  passes: boolean;
  tone_hz: number;
  deepest_m: number;
}

function checkSetup(setup: Setup): void {
  if (!FIND_NAMES.includes(setup.find)) throw new Error(`the find is one of ${FIND_NAMES.join(", ")}`);
  const bounds: ["depth_m" | "side_m" | "coil_m" | "reject_us", readonly [number, number]][] = [
    ["depth_m", DEPTH_M],
    ["side_m", SIDE_M],
    ["coil_m", COIL_M],
    ["reject_us", REJECT_US],
  ];
  for (const [name, [low, high]] of bounds) {
    // Written so that not-a-number is refused too.
    if (!(setup[name] >= low && setup[name] <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

/** The complete elliptic integrals K and E of the parameter `m`, by the arithmetic-geometric mean. */
function elliptic(m: number): [number, number] {
  let [a, g] = [1, Math.sqrt(1 - m)];
  let [lost, weight] = [m / 2, 0.5];
  for (let step = 0; step < 8; step++) {
    const half = (a - g) / 2;
    [a, g] = [(a + g) / 2, Math.sqrt(a * g)];
    weight *= 2;
    lost += weight * half * half;
  }
  const k = Math.PI / (2 * a);
  return [k, k * (1 - lost)];
}

/** The field along the axis, `side_m` beside and `depth_m` below the middle of the round coil, T. */
function fieldT(coil_m: number, side_m: number, depth_m: number): number {
  const [b, x] = [coil_m / 2, Math.abs(side_m)];
  const near = (b - x) ** 2 + depth_m ** 2;
  const far = (b + x) ** 2 + depth_m ** 2;
  const [k, e] = elliptic((4 * b * x) / far);
  return (
    ((MU0 * TURNS * CURRENT_A) / (2 * Math.PI * Math.sqrt(far))) * (k + ((b * b - x * x - depth_m ** 2) / near) * e)
  );
}

/** How strong a magnet the find becomes for every tesla, A·m²/T, and its currents: each one's share and its time to fall to 37 %, s. */
function currents(find: Find): [number, [number, number][]] {
  const [shape, a, size, resistivity] = FINDS[find];
  if (shape === "disc") {
    const unit = (MU0 * a * size) / (2 * Math.PI * resistivity);
    return [(8 * a ** 3) / (3 * MU0), AMPLITUDES.map((c, n) => [c / POLES[n], unit / POLES[n]])];
  }
  const inductance = MU0 * a * (Math.log((8 * a) / Math.sqrt(size / Math.PI)) - 1.75);
  const resistance = (resistivity * 2 * Math.PI * a) / size;
  return [(Math.PI ** 2 * a ** 4) / inductance, [[1, inductance / resistance]]];
}

/** How fast the find's magnet falls `t_us` after switching off, as a share of its first strength, 1/s. */
const fallOf = (parts: [number, number][], t_us: number) =>
  parts.reduce((sum, [share, tau]) => sum + (share / tau) * Math.exp((-t_us * 1e-6) / tau), 0);

/** The voltage the find's dying currents make in the coil `t_us` after switching off, µV. */
export function voltageUv(setup: Setup, t_us: number): number {
  if (!(t_us > 0)) throw new Error("the time must be after switching off");
  const [strength, parts] = currents(setup.find);
  const field = fieldT(setup.coil_m, setup.side_m, setup.depth_m);
  return ((1e6 * field ** 2) / CURRENT_A) * strength * fallOf(parts, t_us);
}

/** The page's numbers. */
export function figures(setup: Setup): DetectorFigures {
  checkSetup(setup);
  const field = fieldT(setup.coil_m, setup.side_m, setup.depth_m);
  const [strength, parts] = currents(setup.find);
  const early = voltageUv(setup, EARLY_US);
  const fall = fallOf(parts, EARLY_US);
  const measured = (LATE_US - EARLY_US) / Math.log(fall / fallOf(parts, LATE_US));
  const top = ((1e6 * fieldT(setup.coil_m, 0, 0) ** 2) / CURRENT_A) * strength * fall;
  return {
    field_mt: 1e3 * field,
    moment_uam2: 1e6 * strength * Math.abs(field),
    tau_us: 1e6 * parts[0][1],
    early_uv: early,
    late_uv: voltageUv(setup, LATE_US),
    measured_us: measured,
    heard: early >= LEAST_UV,
    passes: measured >= setup.reject_us,
    tone_hz: TONE_HZ * Math.sqrt(measured / 10),
    deepest_m: (setup.coil_m / 2) * Math.sqrt(Math.max(0, (top / LEAST_UV) ** (1 / 3) - 1)),
  };
}
