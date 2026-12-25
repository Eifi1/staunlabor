/**
 * Where X-rays come from, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/xray_tube.py`: the braking rays and the anode's lines, what aluminium, flesh and
 * bone let through, the spectrum in channels 1 keV wide and the page's figures, held to the engine by `simulate.test.ts`.
 *
 * Why here: the reader moves the voltage, the filter and the limb, and the spectrum and the picture follow at once. No
 * time loop: the drawing's electrons and rays are the picture's own. A change to the model is made in Python first.
 */

const HC_KEV_PM = 1239.84198;
const RYDBERG_KEV = 0.013605693;
const YIELD_PER_KV = 1e-6;
const LINE_RATE = 5.1e11;
const LINE_POWER = 1.67;
const ELECTRONS_PER_MA_S = 1e-3 / 1.602176634e-19;
const FITTED_TO = 3.0;
const CHANNEL_KEV = 1.0;
const BONE_CM = 1.0;
export const LEAST_KEV = 5.0;
export const VOLTAGES_KV = [20.0, 150.0] as const;
export const FILTERS_MM = [0.0, 10.0] as const;
export const LIMBS_CM = [2.0, 25.0] as const;

export type MetalName = "tungsten" | "molybdenum" | "copper";

/** The engine's `Metal`: the atomic number, the K edge, keV, and the lines as [keV, relative number]. */
interface Metal {
  z: number;
  edge_kev: number;
  lines: readonly (readonly [number, number])[];
}

const METALS: Record<MetalName, Metal> = {
  tungsten: {
    z: 74,
    edge_kev: 69.525,
    lines: [
      [59.3182, 100.0],
      [57.9817, 58.0],
      [67.2443, 22.0],
      [66.9514, 11.0],
      [69.067, 8.0],
    ],
  },
  molybdenum: {
    z: 42,
    edge_kev: 19.9995,
    lines: [
      [17.4793, 100.0],
      [17.3743, 52.0],
      [19.6083, 15.0],
      [19.5903, 8.0],
      [19.9652, 3.0],
    ],
  },
  copper: {
    z: 29,
    edge_kev: 8.9789,
    lines: [
      [8.0478, 100.0],
      [8.0278, 51.0],
      [8.9053, 17.0],
    ],
  },
};
export const METAL_NAMES: readonly MetalName[] = ["tungsten", "molybdenum", "copper"];

type Stuff = "aluminium" | "flesh" | "bone";
const ROWS_KEV = [5.0, 6.0, 8.0, 10.0, 15.0, 20.0, 30.0, 40.0, 50.0, 60.0, 80.0, 100.0, 150.0] as const;
const DENSITY: Record<Stuff, number> = { aluminium: 2.699, flesh: 1.06, bone: 1.92 };
const PER_G: Record<Stuff, readonly number[]> = {
  aluminium: [193.4, 115.3, 50.33, 26.23, 7.955, 3.441, 1.128, 0.5685, 0.3681, 0.2778, 0.2018, 0.1704, 0.1378],
  flesh: [42.24, 24.56, 10.42, 5.379, 1.699, 0.823, 0.379, 0.2688, 0.2264, 0.2048, 0.1823, 0.1693, 0.1492],
  bone: [191.7, 117.1, 53.23, 28.51, 9.032, 4.001, 1.331, 0.6655, 0.4242, 0.3148, 0.2229, 0.1855, 0.148],
};

/** The engine's `Setup`. */
export interface Setup {
  metal: MetalName;
  voltage_kv: number;
  filter_mm: number;
  limb_cm: number;
}

/** The engine's `Channel`: the middle, keV, and what the rays carry an electron, keV. */
export interface Channel {
  kev: number;
  made: number;
  filtered: number;
  flesh: number;
  bone: number;
}

/** The engine's `Figures`. */
export interface XraytubeFigures {
  shortest_pm: number;
  brake_j: number;
  line_j: number;
  heat_j: number;
  line_kev: number;
  moseley_kev: number;
  edge_kev: number;
  line_rays: number;
  rough: boolean;
  filter_share: number;
  mean_kev: number;
  flesh_share: number;
  bone_share: number;
  contrast: number;
}

const within = (v: number, [low, high]: readonly [number, number]) => v >= low && v <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!Object.hasOwn(METALS, s.metal)) throw new Error("the anode is of tungsten, molybdenum or copper");
  if (!within(s.voltage_kv, VOLTAGES_KV)) throw new Error("the tube runs at 20 to 150 kV");
  if (!within(s.filter_mm, FILTERS_MM)) throw new Error("the filter is 0 to 10 mm thick");
  if (!within(s.limb_cm, LIMBS_CM)) throw new Error("the limb is 2 to 25 cm thick");
}

function perCm(stuff: Stuff, kev: number): number {
  if (!within(kev, [ROWS_KEV[0], ROWS_KEV[ROWS_KEV.length - 1]])) throw new Error("the table runs from 5 to 150 keV");
  const i = ROWS_KEV.findIndex((row, k) => k > 0 && kev <= row);
  const [low, high] = [PER_G[stuff][i - 1], PER_G[stuff][i]];
  const share = Math.log(kev / ROWS_KEV[i - 1]) / Math.log(ROWS_KEV[i] / ROWS_KEV[i - 1]);
  return DENSITY[stuff] * low * Math.exp(share * Math.log(high / low));
}

/** The shares behind the filter, and of those behind flesh alone and behind the bone. */
function through(s: Setup, kev: number): [number, number, number] {
  const flesh = perCm("flesh", kev);
  return [
    Math.exp((-perCm("aluminium", kev) * s.filter_mm) / 10),
    Math.exp(-flesh * s.limb_cm),
    Math.exp(-flesh * (s.limb_cm - BONE_CM) - perCm("bone", kev) * BONE_CM),
  ];
}

const moseleyKev = (z: number) => 0.75 * RYDBERG_KEV * (z - 1) ** 2;
const brakeKev = (s: Setup) => YIELD_PER_KV * METALS[s.metal].z * s.voltage_kv ** 2;

function linesMade(s: Setup): number {
  const over = s.voltage_kv / METALS[s.metal].edge_kev - 1;
  return over > 0 ? ((4 * Math.PI * LINE_RATE) / ELECTRONS_PER_MA_S) * over ** LINE_POWER : 0;
}

/** The rays by channel as [energy of one, energy of all], the braking ones first, then the lines. */
function raysOf(s: Setup): [number, number][][] {
  const slope = 2 * YIELD_PER_KV * METALS[s.metal].z;
  const count = Math.ceil((s.voltage_kv - LEAST_KEV) / CHANNEL_KEV);
  const found = Array.from({ length: count }, (_, k): [number, number][] => {
    const low = LEAST_KEV + k * CHANNEL_KEV;
    const high = Math.min(low + CHANNEL_KEV, s.voltage_kv);
    const middle = (low + high) / 2;
    return [[middle, slope * (s.voltage_kv - middle) * (high - low)]];
  });
  const number = linesMade(s);
  if (number > 0) {
    const { lines } = METALS[s.metal];
    const whole = lines.reduce((sum, [, part]) => sum + part, 0);
    for (const [energy, part] of lines) {
      found[Math.floor((energy - LEAST_KEV) / CHANNEL_KEV)].push([energy, ((number * part) / whole) * energy]);
    }
  }
  return found;
}

export function channels(s: Setup): Channel[] {
  checkSetup(s);
  return raysOf(s).map((rays) => {
    const out: Channel = { kev: rays[0][0], made: 0, filtered: 0, flesh: 0, bone: 0 };
    for (const [energy, carried] of rays) {
      const [filtered, flesh, bone] = through(s, energy);
      const behind = carried * filtered;
      out.made += carried;
      out.filtered += behind;
      out.flesh += behind * flesh;
      out.bone += behind * bone;
    }
    return out;
  });
}

export function figures(s: Setup, seen: readonly Channel[] = channels(s)): XraytubeFigures {
  const metal = METALS[s.metal];
  const number = linesMade(s);
  const whole = metal.lines.reduce((sum, [, part]) => sum + part, 0);
  const lines = (number * metal.lines.reduce((sum, [energy, part]) => sum + energy * part, 0)) / whole;
  const brake_j = (1000 * brakeKev(s)) / s.voltage_kv;
  const line_j = (1000 * lines) / s.voltage_kv;
  const total = (key: "filtered" | "flesh" | "bone") => seen.reduce((sum, c) => sum + c[key], 0);
  const [filtered, flesh, bone] = [total("filtered"), total("flesh"), total("bone")];
  return {
    shortest_pm: HC_KEV_PM / s.voltage_kv,
    brake_j,
    line_j,
    heat_j: 1000 - brake_j - line_j,
    line_kev: metal.lines[0][0],
    moseley_kev: moseleyKev(metal.z),
    edge_kev: metal.edge_kev,
    line_rays: 1e6 * number,
    rough: s.voltage_kv > FITTED_TO * metal.edge_kev,
    filter_share: filtered / (brakeKev(s) + lines),
    mean_kev: filtered / seen.reduce((sum, c) => sum + c.filtered / c.kev, 0),
    flesh_share: flesh / filtered,
    bone_share: bone / filtered,
    contrast: 1 - bone / flesh,
  };
}
