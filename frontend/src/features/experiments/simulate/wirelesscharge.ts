/**
 * Charging without a plug, in the browser: a port of `backend/staunlabor/domain/experiments/resonant_coupling.py`, function for function:
 * a round turn's vector potential, what two turns and two whole coils share, how far aside the coupling is naught, the best share of the
 * power with and without the phone's capacitor, and the page's figures. Held to the engine by `simulate.test.ts`.
 *
 * Why here: the reader shifts the phone, and the field, the share and the curves follow at once. No time loop. The naught is kept for the
 * height last asked: it takes thirty couplings, and shifting the phone does not move it. A change to the model is made in Python first.
 */

const MU_0 = 4e-7 * Math.PI;
const TURNS = 10;
const INNER_M = 0.019;
const OUTER_M = 0.04;
const WIRE_M = 0.0005;
export const PHONE_W = 5;
export const LEAST_SHARE = 0.01;
const STEPS = 32;
const ROUNDS = 6;
const FAR_M = 0.1;
const HALVINGS = 30;

/** The turns' radii, m, from the innermost to the outermost. */
export const RADII = Array.from({ length: TURNS }, (_, n) => (INNER_M + ((OUTER_M - INNER_M) * n) / (TURNS - 1)) / 2);

/** The engine's `Setup`: how far the coils are apart and aside, mm, their quality, and whether the phone has its capacitor. */
export interface Setup {
  gap_mm: number;
  offset_mm: number;
  quality: number;
  tuned: boolean;
}

/** The engine's `WirelesschargeFigures`. */
export interface ChargeFigures {
  coupling: number;
  middle_coupling: number;
  merit: number;
  share: number;
  middle_share: number;
  other_share: number;
  heat_w: number | null;
  held: number;
  null_mm: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ gap_mm, offset_mm, quality }: Setup): void {
  if (!(gap_mm >= 3 && gap_mm <= 40)) throw new Error("the coils are 3 to 40 mm apart");
  if (!(offset_mm >= 0 && offset_mm <= 100)) throw new Error("the phone is naught to 100 mm aside");
  if (!(quality >= 1 && quality <= 1000)) throw new Error("a coil's quality is 1 to 1000");
}

function potential(a: number, r: number, z: number): number {
  const far = (a + r) ** 2 + z * z;
  let g = Math.sqrt(((a - r) ** 2 + z * z) / far);
  let mean = (1 + g) / 2;
  g = Math.sqrt(g);
  let u = a / (far * mean);
  let c = u * r;
  let total = u * u;
  let weight = 1;
  for (let n = 0; n < ROUNDS; n++) {
    const next = (mean + g) / 2;
    g = Math.sqrt(mean * g);
    mean = next;
    u = (c * u) / (4 * mean);
    c = u * r;
    weight *= 2;
    total += weight * u * u;
  }
  return ((MU_0 * Math.sqrt(far)) / (4 * mean)) * total;
}

export function fluxWb(a: number, r: number, z: number): number {
  return 2 * Math.PI * r * r * potential(a, r, z);
}

function mutualH(a: number, b: number, gap_m: number, offset_m: number): number {
  let total = 0;
  for (let n = 0; n <= STEPS; n++) {
    const cos = Math.cos((Math.PI * n) / STEPS);
    const r = Math.sqrt(Math.max(0, b * b + offset_m * offset_m + 2 * b * offset_m * cos));
    const end = n === 0 || n === STEPS ? 0.5 : 1;
    total += end * potential(a, r, gap_m) * b * (b + offset_m * cos);
  }
  return (total * 2 * Math.PI) / STEPS;
}

function coilH(): number {
  let total = 0;
  RADII.forEach((a, i) => {
    total += MU_0 * a * (Math.log((8 * a) / WIRE_M) - 2 + 1 / 4);
    for (const b of RADII.slice(0, i)) total += 2 * fluxWb(a, b, 0);
  });
  return total;
}

const COIL_H = coilH();

export function coupling(gap_m: number, offset_m: number): number {
  let total = 0;
  RADII.forEach((a, i) => {
    total += mutualH(a, a, gap_m, offset_m);
    for (const b of RADII.slice(0, i)) total += 2 * mutualH(a, b, gap_m, offset_m);
  });
  return total / COIL_H;
}

let kept = { gap_m: Number.NaN, null_m: Number.NaN };

function nullM(gap_m: number): number {
  if (kept.gap_m === gap_m) return kept.null_m;
  let near = 0;
  let far = FAR_M;
  for (let n = 0; n < HALVINGS; n++) {
    const middle = (near + far) / 2;
    if (coupling(gap_m, middle) > 0) near = middle;
    else far = middle;
  }
  kept = { gap_m, null_m: (near + far) / 2 };
  return kept.null_m;
}

export function efficiency(k: number, quality: number, tuned: boolean): number {
  const u2 = (k * quality) ** 2;
  const rest = tuned ? 0 : quality * quality;
  const x = Math.sqrt(1 + rest + u2);
  return (u2 * x) / ((1 + x) ** 2 + rest + u2 * (1 + x));
}

export function figures(setup: Setup): ChargeFigures {
  checkSetup(setup);
  const { quality, tuned } = setup;
  const gap = setup.gap_mm / 1000;
  const k = coupling(gap, setup.offset_mm / 1000);
  const middle = coupling(gap, 0);
  const share = efficiency(k, quality, tuned);
  return {
    coupling: k,
    middle_coupling: middle,
    merit: Math.abs(k) * quality,
    share,
    middle_share: efficiency(middle, quality, tuned),
    other_share: efficiency(k, quality, !tuned),
    heat_w: share >= LEAST_SHARE ? PHONE_W * (1 / share - 1) : null,
    held: (k / middle) ** 2,
    null_mm: nullM(gap) * 1000,
  };
}
