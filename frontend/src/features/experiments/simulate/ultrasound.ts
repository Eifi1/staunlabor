/**
 * A picture made of echoes, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/ultrasound_image.py` (where each echo comes from, how
 * strong it is, and how grey the picture is there), held to it by `simulate.test.ts`.
 *
 * Why here: the picture grows line by line and is worked out anew while a slider moves. Closed
 * forms, no time loop. A change to the model is made in Python first.
 */

export const SOUND_M_S = 1540.0;
export const SOFT_DB = 0.5;
/** Impedance, kg/(m²·s), and loss, dB per cm and MHz. */
export const MATERIALS = {
  water: [1.5e6, 0.0022],
  air: [429.0, 1.64],
  fat: [1.34e6, 0.48],
  tissue: [1.7e6, SOFT_DB],
  blood: [1.66e6, 0.2],
  bone: [7.8e6, 6.9],
} as const;
export const CONTACTS = { gel: "water", air: "air" } as const;

export const CYCLES = 2;
export const PROBE_MM = 20.0;
export const BUDGET_DB = 60.0;

export const MHZ = [1, 18] as const;
export const LINES = 120;
export const LINE_MM = 0.5;
export const DEPTH_MM = 75.0;

export const FAT_MM = 12.0;
/** Place across, depth and radius, mm. */
export const BLOOD = [14, 32, 8] as const;
export const BONE = [47, 30, 5] as const;
/** Each pair of wires: its place across and the gap in it, mm. */
export const PAIRS = [
  [27, 1],
  [30, 0.5],
  [33, 0.25],
  [36, 0.15],
] as const;
export const ROWS_MM = [20, 66] as const;
export const WIRE_DB = -40.0;
export const GRAIN_DB = -62.0;
export const FLOOR_DB = -100.0;
export const BLACK_DB = -70.0;
export const WHITE_DB = -15.0;

type Material = keyof typeof MATERIALS;
export type Contact = keyof typeof CONTACTS;

/** The engine's `Setup`: the click's pitch, what is between probe and skin, and the probe's line. */
export interface Setup {
  mhz: number;
  contact: Contact;
  line: number;
}

/** The engine's `UltrasoundFigures`. */
export interface UltrasoundFigures {
  pulse_us: number;
  detail_mm: number;
  reach_mm: number;
  echo_us: number;
  pictures_s: number;
  step_share: number;
  air_share: number;
  skin_db: number;
  finest_mm: number | null;
  deep_heard: boolean;
}

/** From `top` mm down: which material, the loss there and back at its top, dB, and per mm in it. */
interface Layer {
  top: number;
  material: Material;
  lost: number;
  perMm: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ mhz, contact, line }: Setup): void {
  if (!(mhz >= MHZ[0] && mhz <= MHZ[1])) throw new Error("the click has 1 to 18 MHz");
  if (!(contact in CONTACTS)) throw new Error("between probe and skin is gel or air");
  if (!(Number.isInteger(line) && line >= 0 && line < LINES)) {
    throw new Error("a line is a whole number from 0 to 119");
  }
}

/** The share of the sound's energy that a step from one material to another throws back. */
function thrownBack(first: Material, second: Material): number {
  const z1 = MATERIALS[first][0];
  const z2 = MATERIALS[second][0];
  return ((z2 - z1) / (z2 + z1)) ** 2;
}

const toDb = (share: number) => 10 * Math.log10(share);

const crossingDb = (first: Material, second: Material) => -2 * toDb(1 - thrownBack(first, second));

const skinDb = (contact: Contact) => crossingDb("water", CONTACTS[contact]) + crossingDb(CONTACTS[contact], "fat");

function facesAt(x: number): [number, Material][] {
  const faces: [number, Material][] = [
    [0, "fat"],
    [FAT_MM, "tissue"],
  ];
  for (const [[cx, cz, radius], material] of [
    [BLOOD, "blood"],
    [BONE, "bone"],
  ] as const) {
    const half = radius ** 2 - (x - cx) ** 2;
    if (half > 0) faces.push([cz - Math.sqrt(half), material], [cz + Math.sqrt(half), "tissue"]);
  }
  return faces;
}

function layersOf(s: Setup): Layer[] {
  const layers: Layer[] = [];
  let lost = skinDb(s.contact);
  for (const [top, material] of facesAt(s.line * LINE_MM)) {
    const above = layers.at(-1);
    if (above) lost = above.lost + above.perMm * (top - above.top) + crossingDb(above.material, material);
    // Decibels per centimetre and megahertz; ten millimetres to a centimetre, there and back.
    layers.push({ top, material, lost, perMm: (2 * MATERIALS[material][1] * s.mhz) / 10 });
  }
  return layers;
}

function layerAt(layers: readonly Layer[], z: number): Layer {
  let i = layers.length - 1;
  while (i > 0 && layers[i].top > z) i -= 1;
  return layers[i];
}

function lostDb(layers: readonly Layer[], z: number): number {
  const layer = layerAt(layers, z);
  return layer.lost + layer.perMm * (z - layer.top);
}

const waveMm = (mhz: number) => SOUND_M_S / (1000 * mhz);
const detailMm = (mhz: number) => (CYCLES * waveMm(mhz)) / 2;

/** Every sharp echo of the line: its depth, mm, and its strength back at the probe, dB below the click. */
export function echoes(s: Setup): [number, number][] {
  checkSetup(s);
  const layers = layersOf(s);
  const contact = CONTACTS[s.contact];
  const found: [number, number][] = [];
  const into = thrownBack("water", contact);
  if (into > 0) found.push([0, toDb(into)]);
  found.push([0, toDb(thrownBack(contact, "fat")) - crossingDb("water", contact)]);
  for (let i = 1; i < layers.length; i += 1) {
    const above = layers[i - 1];
    const below = layers[i];
    const lost = above.lost + above.perMm * (below.top - above.top);
    found.push([below.top, toDb(thrownBack(above.material, below.material)) - lost]);
  }
  for (const row of ROWS_MM) {
    for (const [x, gap] of PAIRS) {
      const off = s.line * LINE_MM - x;
      for (const z of [row, row + gap]) {
        // Half as strong at half the beam's width from its middle.
        const aside = 4 * toDb(2) * (off / ((waveMm(s.mhz) * z) / PROBE_MM)) ** 2;
        const strength = WIRE_DB - aside - lostDb(layers, z);
        if (strength >= FLOOR_DB) found.push([z, strength]);
      }
    }
  }
  return found;
}

/** Mulberry32's first draw from `seed`, in [0, 1). */
function lotOf(seed: number): number {
  const state = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
}

/** The tissue's grain at a depth before any loss: one lot for each `Δ`, spread as speckle's brightness is. */
function grainDb(s: Setup, z: number): number {
  const lot = lotOf(4096 * s.line + Math.floor(z / detailMm(s.mhz)));
  return GRAIN_DB + toDb(-Math.log(1 - lot * (1 - 2 ** -20)) + 2 ** -20);
}

/** The line as the picture shows it, from `topMm` down in steps: 0 black, 1 white. */
export function greys(s: Setup, topMm: number, stepMm: number, count: number): number[] {
  const sharp = echoes(s);
  const layers = layersOf(s);
  const detail = detailMm(s.mhz);
  return Array.from({ length: count }, (_, i) => {
    const z = topMm + i * stepMm;
    let power = 0;
    for (const [depth, strength] of sharp) {
      const apart = Math.abs(z - depth);
      if (apart < detail / 2) power += 10 ** (strength / 10) * Math.cos((Math.PI * apart) / detail) ** 2;
    }
    const { material } = layerAt(layers, z);
    if (material === "fat" || material === "tissue") power += 10 ** ((grainDb(s, z) - lostDb(layers, z)) / 10);
    if (!(power > 0 && toDb(power) >= FLOOR_DB)) return 0;
    const madeUp = (2 * SOFT_DB * s.mhz * z) / 10;
    return Math.min(1, Math.max(0, (toDb(power) + madeUp - BLACK_DB) / (WHITE_DB - BLACK_DB)));
  });
}

/** Everything the page says of the whole picture. */
export function figures(s: Setup): UltrasoundFigures {
  checkSetup(s);
  const detail = detailMm(s.mhz);
  const echoUs = (2000 * DEPTH_MM) / SOUND_M_S;
  const apart = PAIRS.map(([, gap]) => gap).filter((gap) => gap >= detail);
  // The pairs' lines run through fat and tissue only, so one of them speaks for all.
  const pair = layersOf({ ...s, line: Math.round(PAIRS[0][0] / LINE_MM) });
  return {
    pulse_us: CYCLES / s.mhz,
    detail_mm: detail,
    reach_mm: (10 * BUDGET_DB) / (2 * SOFT_DB * s.mhz),
    echo_us: echoUs,
    pictures_s: 1e6 / (echoUs * LINES),
    step_share: thrownBack("fat", "tissue"),
    air_share: thrownBack("air", "fat"),
    skin_db: skinDb(s.contact),
    finest_mm: apart.length > 0 ? Math.min(...apart) : null,
    deep_heard: WIRE_DB - lostDb(pair, ROWS_MM[1]) >= FLOOR_DB,
  };
}
