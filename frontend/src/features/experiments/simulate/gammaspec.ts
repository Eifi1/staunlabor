/**
 * The gamma spectrum, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/gamma_spectrum.py` — the samples' lines, the crystals, each quantum followed by
 * seeded chance, the blur, the spectrum's bins and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the counts come in while one looks, and the sliders blur and mark at once. A sample's twenty thousand pulses
 * are followed once per crystal and kept (`pulses`). Not ported: the page's start, which comes with the defaults. A change to
 * the model is made in Python first.
 */

import type { GammaspecRequest } from "@/shared/types/experiments";

export type Look = GammaspecRequest;
export type SampleKind = Look["sample"];
export type CrystalKind = Look["crystal"];

const ELECTRON_KEV = 510.99895;
const REFERENCE_KEV = 661.6553;
const RADIUS_CM = 3.81;
const LENGTH_CM = 7.62;
const DISTANCE_CM = 10;
const LOWEST_KEV = 40;
export const MOST_COUNTS = 20_000;
const SEED = 816;
export const BLUR_PCT = [0.1, 15] as const;
export const MARK_KEV = [20, 2800] as const;

const GRID_KEV = [
  40.0, 50.0, 60.0, 80.0, 100.0, 150.0, 200.0, 300.0, 400.0, 500.0, 600.0, 800.0, 1000.0, 1250.0, 1500.0, 2000.0,
  3000.0,
];

interface Crystal {
  density: number;
  blur_pct: number;
  bounce: readonly number[];
  swallow: readonly number[];
  pair: readonly number[];
}

export const CRYSTALS: Record<CrystalKind, Crystal> = {
  nai: {
    density: 3.67,
    blur_pct: 7.5,
    bounce: [
      0.1127, 0.1157, 0.1169, 0.1165, 0.1144, 0.1071, 0.1, 0.0886, 0.08009, 0.07351, 0.06822, 0.06012, 0.05413, 0.04846,
      0.04407, 0.03764, 0.02963,
    ],
    swallow: [
      18.24, 10.06, 6.111, 2.746, 1.462, 0.4592, 0.2019, 0.06481, 0.02987, 0.01684, 0.01079, 0.005588, 0.003491,
      0.00224, 0.001604, 0.0009761, 0.0005178,
    ],
    pair: [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0001634, 0.0007594, 0.002575, 0.006528],
  },
  germanium: {
    density: 5.323,
    blur_pct: 0.21,
    bounce: [
      0.1223, 0.1248, 0.1254, 0.1239, 0.121, 0.1125, 0.1047, 0.09228, 0.08316, 0.07618, 0.07061, 0.06216, 0.05594,
      0.05006, 0.04552, 0.03886, 0.03059,
    ],
    swallow: [
      5.841, 3.043, 1.774, 0.7513, 0.3834, 0.1124, 0.04731, 0.01437, 0.00641, 0.00354, 0.002238, 0.001143, 0.0007118,
      0.000457, 0.000329, 0.0002021, 0.000109,
    ],
    pair: [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 8.897e-5, 0.0004411, 0.001634, 0.00447],
  },
};

/** Lines by nucleus: the energy in keV and the quanta per 100 decays. */
export const NUCLEI: Record<string, readonly (readonly number[])[]> = {
  "Am-241": [[59.5409, 35.92]],
  "Ra-226": [[186.211, 3.555]],
  "Ac-228": [
    [209.248, 3.97],
    [270.245, 3.55],
    [328.004, 3.04],
    [338.32, 11.4],
    [463.002, 4.45],
    [794.942, 4.31],
    [911.196, 26.2],
    [964.786, 4.99],
    [968.96, 15.9],
    [1588.2, 3.06],
  ],
  "Pb-212": [
    [238.632, 43.26],
    [300.089, 3.238],
  ],
  "Pb-214": [
    [241.997, 7.268],
    [295.224, 18.414],
    [351.932, 35.6],
  ],
  "Tl-208": [
    [277.37, 6.6],
    [510.74, 22.5],
    [583.187, 85.0],
    [860.53, 12.4],
    [2614.511, 99.755],
  ],
  "Bi-214": [
    [609.312, 45.49],
    [768.356, 4.892],
    [934.061, 3.1],
    [1120.287, 14.91],
    [1238.111, 5.831],
    [1377.669, 3.968],
    [1764.494, 15.31],
    [2204.21, 4.913],
  ],
  "Cs-137": [[661.6553, 85.01]],
  "Bi-212": [[727.33, 6.65]],
  "Co-60": [
    [1173.228, 99.85],
    [1332.492, 99.9826],
  ],
  "K-40": [[1460.822, 10.34]],
};
const THALLIUM_PCT = 35.93;
/** The samples: the decays a second of each nucleus in them, Bq. */
const SAMPLES: Record<SampleKind, Record<string, number>> = {
  banana: { "K-40": 13 },
  granite: {
    "K-40": 1294,
    "Ra-226": 138,
    "Pb-214": 138,
    "Bi-214": 138,
    "Ac-228": 189,
    "Pb-212": 189,
    "Bi-212": 189,
    "Tl-208": (189 * THALLIUM_PCT) / 100,
  },
  bolete: { "K-40": 91.7, "Cs-137": 61.9 },
  smoke: { "Am-241": 37000 },
  cobalt: { "Co-60": 74000 },
};
export const SAMPLE_KINDS = Object.keys(SAMPLES) as SampleKind[];

interface Line {
  nucleus: string;
  kev: number;
  per_s: number;
}

/** One quantum that left something: its line, what stayed in the crystal, keV, and how far off its pulse is, in standard deviations. */
export interface Pulse {
  line: number;
  kept_kev: number;
  off: number;
}

interface Run {
  pulses: readonly Pulse[];
  quanta: number;
}

/** The engine's `GammaspecFigures`. */
export interface GammaspecFigures {
  width_kev: number;
  fitting: string[];
  present: string[];
  line_kev: number | null;
  edge_kev: number | null;
  whole_share: number | null;
  caught_share: number;
  time_s: number;
}

/** The engine's `Look.__post_init__`: the same bounds, the same refusals. */
function check(look: Look): void {
  if (!(look.sample in SAMPLES)) throw new RangeError(`the sample is one of ${SAMPLE_KINDS.join(", ")}`);
  if (!(look.crystal in CRYSTALS)) throw new RangeError(`the crystal is one of ${Object.keys(CRYSTALS).join(", ")}`);
  if (!(look.blur_pct >= BLUR_PCT[0] && look.blur_pct <= BLUR_PCT[1]))
    throw new RangeError(`the blur is ${BLUR_PCT[0]} to ${BLUR_PCT[1]}`);
  if (!(look.mark_kev >= MARK_KEV[0] && look.mark_kev <= MARK_KEV[1]))
    throw new RangeError(`the mark is ${MARK_KEV[0]} to ${MARK_KEV[1]}`);
  if (!(Number.isInteger(look.counts) && look.counts >= 0 && look.counts <= MOST_COUNTS))
    throw new RangeError(`naught to ${MOST_COUNTS} whole pulses are counted`);
}

export function lines(sample: SampleKind): Line[] {
  return Object.entries(SAMPLES[sample]).flatMap(([nucleus, bq]) =>
    NUCLEI[nucleus].map(([kev, per100]) => ({ nucleus, kev, per_s: (bq * per100) / 100 })),
  );
}

function edgeKev(kev: number): number {
  return kev - kev / (1 + (2 * kev) / ELECTRON_KEV);
}

export function widthKev(kev: number, blurPct: number): number {
  return (blurPct / 100) * Math.sqrt(kev * REFERENCE_KEV);
}

/** What a gram does with quanta of this energy, cm²/g: bounce, swallow, pair. */
function shares(crystal: Crystal, kev: number): [number, number, number] {
  let k = 1;
  while (k < GRID_KEV.length - 1 && GRID_KEV[k] < kev) k += 1;
  const way = Math.log(kev / GRID_KEV[k - 1]) / Math.log(GRID_KEV[k] / GRID_KEV[k - 1]);
  const at = (table: readonly number[]) => table[k - 1] * (table[k] / table[k - 1]) ** way;
  let pair = 0;
  if (kev > 2 * ELECTRON_KEV)
    pair =
      crystal.pair[k - 1] === 0
        ? (crystal.pair[k] * (kev - 2 * ELECTRON_KEV)) / (GRID_KEV[k] - 2 * ELECTRON_KEV)
        : at(crystal.pair);
  return [at(crystal.bounce), at(crystal.swallow), pair];
}

/** The site's seeded chance, Mulberry32. */
function mulberry(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Vec = readonly [number, number, number];

function turned([x, y, z]: Vec, cos: number, phi: number): Vec {
  const sin = Math.sqrt(Math.max(0, 1 - cos * cos));
  const a = sin * Math.cos(phi);
  const b = sin * Math.sin(phi);
  const across = Math.sqrt(x * x + y * y);
  if (across < 1e-9) return [a, b, z > 0 ? cos : -cos];
  return [x * cos + (a * x * z - b * y) / across, y * cos + (a * y * z + b * x) / across, z * cos - a * across];
}

function bounced(draw: () => number, kev: number): [number, number] {
  for (;;) {
    const cos = 2 * draw() - 1;
    const left = 1 / (1 + (kev / ELECTRON_KEV) * (1 - cos));
    if (2 * draw() < left * left * (left + 1 / left - 1 + cos * cos)) return [cos, kev * left];
  }
}

/** What one quantum from the sample leaves in the crystal, keV; naught if it goes through. */
function keptKev(draw: () => number, crystal: Crystal, kev: number): number {
  const reach = DISTANCE_CM / Math.sqrt(DISTANCE_CM ** 2 + RADIUS_CM ** 2);
  const cos = 1 - draw() * (1 - reach);
  const sin = Math.sqrt(1 - cos * cos);
  const flying: [number, Vec, Vec][] = [[kev, [(DISTANCE_CM * sin) / cos, 0, 0], [sin, 0, cos]]];
  let kept = 0;
  for (let next = flying.pop(); next; next = flying.pop()) {
    let [energy, place, way] = next;
    for (;;) {
      if (energy < LOWEST_KEV) {
        kept += energy;
        break;
      }
      const [bounce, swallow, pair] = shares(crystal, energy);
      const far = -Math.log(1 - draw()) / (crystal.density * (bounce + swallow + pair));
      place = [place[0] + far * way[0], place[1] + far * way[1], place[2] + far * way[2]];
      if (!(place[2] >= 0 && place[2] <= LENGTH_CM && place[0] ** 2 + place[1] ** 2 <= RADIUS_CM ** 2)) break;
      const chance = draw() * (bounce + swallow + pair);
      if (chance < bounce) {
        const [turn, left] = bounced(draw, energy);
        kept += energy - left;
        energy = left;
        way = turned(way, turn, 2 * Math.PI * draw());
      } else if (chance < bounce + swallow) {
        kept += energy;
        break;
      } else {
        kept += energy - 2 * ELECTRON_KEV;
        const there = turned([0, 0, 1], 2 * draw() - 1, 2 * Math.PI * draw());
        flying.push([ELECTRON_KEV, place, [-there[0], -there[1], -there[2]]]);
        energy = ELECTRON_KEV;
        way = there;
      }
    }
  }
  return kept;
}

const followed = new Map<string, Run>();

/** The first `MOST_COUNTS` pulses of a sample in a crystal, followed once and kept. */
export function pulses(sample: SampleKind, crystal: CrystalKind): Run {
  const name = `${sample} ${crystal}`;
  const known = followed.get(name);
  if (known) return known;
  const draw = mulberry(SEED);
  const sent = lines(sample);
  const total = sent.reduce((sum, line) => sum + line.per_s, 0);
  const out: Pulse[] = [];
  let quanta = 0;
  while (out.length < MOST_COUNTS) {
    quanta += 1;
    let chance = draw() * total;
    let k = 0;
    while (k < sent.length - 1 && chance >= sent[k].per_s) {
      chance -= sent[k].per_s;
      k += 1;
    }
    const kept = keptKev(draw, CRYSTALS[crystal], sent[k].kev);
    if (kept > 0) {
      const off = Math.sqrt(-2 * Math.log(1 - draw())) * Math.cos(2 * Math.PI * draw());
      out.push({ line: k, kept_kev: kept, off });
    }
  }
  const run = { pulses: out, quanta };
  followed.set(name, run);
  return run;
}

/** How many of the look's pulses lie in each bin from `lowKev` on, blurred as its detector blurs. */
export function spectrum(look: Look, lowKev: number, binKev: number, bins: number): number[] {
  const out = new Array<number>(bins).fill(0);
  const all = pulses(look.sample, look.crystal).pulses;
  for (let i = 0; i < look.counts; i++) {
    const { kept_kev, off } = all[i];
    const sigma = widthKev(kept_kev, look.blur_pct) / (2 * Math.sqrt(2 * Math.log(2)));
    const k = Math.floor((kept_kev + off * sigma - lowKev) / binKev);
    if (k >= 0 && k < bins) out[k] += 1;
  }
  return out;
}

export function figures(look: Look): GammaspecFigures {
  check(look);
  const width = widthKev(look.mark_kev, look.blur_pct);
  const near = (kev: number) => Math.abs(kev - look.mark_kev) <= width / 2;
  const sent = lines(look.sample);
  const here = sent.filter((line) => near(line.kev));
  // The first of the strongest, as Python's `max` takes it.
  const best = here.length ? here.reduce((top, line) => (line.per_s > top.per_s ? line : top)) : null;
  const run = pulses(look.sample, look.crystal);
  let ofLine = 0;
  let whole = 0;
  if (best) {
    const k = sent.indexOf(best);
    for (const pulse of run.pulses) {
      if (pulse.line !== k) continue;
      ofLine += 1;
      if (best.kev - pulse.kept_kev < 1e-6) whole += 1;
    }
  }
  const caught = run.pulses.length / run.quanta;
  const seen = (1 - DISTANCE_CM / Math.sqrt(DISTANCE_CM ** 2 + RADIUS_CM ** 2)) / 2;
  const rate = sent.reduce((sum, line) => sum + line.per_s, 0);
  return {
    width_kev: width,
    fitting: Object.keys(NUCLEI).filter((name) => NUCLEI[name].some(([kev]) => near(kev))),
    present: Object.keys(NUCLEI).filter((name) => here.some((line) => line.nucleus === name)),
    line_kev: best ? best.kev : null,
    edge_kev: best ? edgeKev(best.kev) : null,
    whole_share: ofLine ? whole / ofLine : null,
    caught_share: caught,
    time_s: look.counts / (rate * seen * caught),
  };
}
