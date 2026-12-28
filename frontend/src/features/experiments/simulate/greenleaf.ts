/**
 * The light of a green leaf (`backend/staunlabor/domain/experiments/leaf_colour.py`) in the browser: the shares of the sun's
 * blue, green and red photons that a leaf keeps, throws back and lets through, line for line, held to the engine by
 * `simulate.test.ts` over `cases/greenleaf.json`.
 *
 * Why here: the leaf yellows and its beams change with every step of a slider. The engine is the authority; a change begins there.
 */

import { lamp, onScreen, planck, seen, WAVELENGTHS_NM, type Rgb } from "./colour";
import { e1 } from "./drain";

export const PLATES = 1.4;
export const DRY_G_CM2 = 0.012;
const FIRST_DEG = 40.0;
const SUN_K = 5800.0;
const ANGLES = 90;
const PALE = [0.2, 0.5] as const;
const YELLOW_DEG = 60.0;

export const CHLOROPHYLL = [0.0, 100.0] as const;
export const CAROTENOIDS = [0.0, 30.0] as const;

const BLUE_NM = [400, 500] as const;
const GREEN_NM = [500, 600] as const;
const RED_NM = [600, 700] as const;
const MIDDLE_GREEN_NM = 550;

const FROM_NM = 400;
/** PROSPECT-D's table, every 5 nm from 400 to 780: refractive index, chlorophyll and carotenoids, cm²/µg, dry matter, cm²/g. */
const TABLE: readonly (readonly [number, number, number, number])[] = [
  [1.5115, 0.06488, 0.1673, 109.7], // 400
  [1.5115, 0.07133, 0.1676, 82.31], // 405
  [1.5081, 0.07149, 0.1659, 63.0], // 410
  [1.5055, 0.07113, 0.1662, 47.23], // 415
  [1.5032, 0.06982, 0.1672, 35.67], // 420
  [1.5016, 0.07053, 0.1685, 26.79], // 425
  [1.5002, 0.07245, 0.1676, 20.24], // 430
  [1.499, 0.07454, 0.168, 14.81], // 435
  [1.498, 0.07379, 0.1696, 10.96], // 440
  [1.4966, 0.06757, 0.1698, 8.508], // 445
  [1.4955, 0.05877, 0.1674, 6.66], // 450
  [1.4945, 0.04957, 0.1598, 5.573], // 455
  [1.4937, 0.04387, 0.1517, 4.575], // 460
  [1.4929, 0.0413, 0.1435, 3.945], // 465
  [1.4923, 0.03973, 0.137, 3.462], // 470
  [1.4916, 0.03852, 0.1344, 3.051], // 475
  [1.491, 0.03678, 0.1333, 2.803], // 480
  [1.4903, 0.03391, 0.1292, 2.679], // 485
  [1.4896, 0.02966, 0.1207, 2.573], // 490
  [1.4889, 0.02452, 0.1101, 2.486], // 495
  [1.488, 0.01905, 0.099, 2.417], // 500
  [1.4871, 0.01398, 0.08754, 2.365], // 505
  [1.4861, 0.009701, 0.07595, 2.328], // 510
  [1.4849, 0.006387, 0.06443, 2.307], // 515
  [1.4836, 0.004334, 0.05321, 2.3], // 520
  [1.4822, 0.003612, 0.0425, 2.3], // 525
  [1.4807, 0.004069, 0.03252, 2.3], // 530
  [1.4791, 0.005273, 0.02348, 2.3], // 535
  [1.4774, 0.006786, 0.0156, 2.3], // 540
  [1.4757, 0.008208, 0.009101, 2.3], // 545
  [1.4739, 0.009309, 0.004189, 2.3], // 550
  [1.4721, 0.01021, 0.001083, 2.3], // 555
  [1.4701, 0.01105, 0.0, 2.3], // 560
  [1.4681, 0.01207, 0.0, 2.3], // 565
  [1.4662, 0.0136, 0.0, 2.3], // 570
  [1.4643, 0.01536, 0.0, 2.3], // 575
  [1.4624, 0.01695, 0.0, 2.3], // 580
  [1.4605, 0.01832, 0.0, 2.3], // 585
  [1.4588, 0.01942, 0.0, 2.3], // 590
  [1.4573, 0.0202, 0.0, 2.3], // 595
  [1.4559, 0.02085, 0.0, 2.3], // 600
  [1.4545, 0.02176, 0.0, 2.3], // 605
  [1.4533, 0.02318, 0.0, 2.3], // 610
  [1.4521, 0.02492, 0.0, 2.3], // 615
  [1.451, 0.02653, 0.0, 2.3], // 620
  [1.45, 0.02752, 0.0, 2.3], // 625
  [1.4492, 0.02798, 0.0, 2.3], // 630
  [1.4485, 0.02885, 0.0, 2.3], // 635
  [1.448, 0.03125, 0.0, 2.3], // 640
  [1.4476, 0.0351, 0.0, 2.3], // 645
  [1.4473, 0.03901, 0.0, 2.3], // 650
  [1.4471, 0.04211, 0.0, 2.3], // 655
  [1.4468, 0.04749, 0.0, 2.3], // 660
  [1.4467, 0.05676, 0.0, 2.3], // 665
  [1.4464, 0.06611, 0.0, 2.3], // 670
  [1.4462, 0.07099, 0.0, 2.3], // 675
  [1.4458, 0.06892, 0.0, 2.3], // 680
  [1.4455, 0.05275, 0.0, 2.3], // 685
  [1.4451, 0.03367, 0.0, 2.3], // 690
  [1.4448, 0.02014, 0.0, 2.3], // 695
  [1.4444, 0.01224, 0.0, 2.3], // 700
  [1.4439, 0.007915, 0.0, 2.3], // 705
  [1.4433, 0.005421, 0.0, 2.3], // 710
  [1.4425, 0.003792, 0.0, 2.3], // 715
  [1.4417, 0.002643, 0.0, 2.3], // 720
  [1.4407, 0.001821, 0.0, 2.3], // 725
  [1.4398, 0.001239, 0.0, 2.3], // 730
  [1.4389, 0.0008361, 0.0, 2.3], // 735
  [1.438, 0.0005676, 0.0, 2.3], // 740
  [1.4372, 0.0003981, 0.0, 2.3], // 745
  [1.4366, 0.0002984, 0.0, 2.3], // 750
  [1.4358, 0.0002232, 0.0, 2.3], // 755
  [1.4352, 0.0001531, 0.0, 2.3], // 760
  [1.4347, 9.184e-5, 0.0, 2.3], // 765
  [1.4343, 4.337e-5, 0.0, 2.3], // 770
  [1.4341, 1.148e-5, 0.0, 2.3], // 775
  [1.434, 0.0, 0.0, 2.3], // 780
];

/** The engine's `Setup`: chlorophyll and carotenoids, µg on a cm² of leaf. */
export interface Setup {
  chlorophyll: number;
  carotenoids: number;
}

/** The engine's `Band`: what becomes of a colour's photons, as shares, and of 100 of them: back, through, kept. */
export interface Band {
  back: number;
  through: number;
  kept: number;
  of_100: [number, number, number];
  chlorophyll: number;
  straight: number;
  of_sun: number;
  of_back: number;
}

/** The engine's `GreenleafFigures`. */
export interface GreenleafFigures {
  blue: Band;
  green: Band;
  red: Band;
  middle_kept: number;
  middle_straight: number;
  colour: Rgb;
  name: "green" | "yellow" | "pale";
}

const within = (x: number, [least, most]: readonly [number, number]) => x >= least && x <= most;

/** The engine's `Setup.__post_init__`. */
function check(setup: Setup): void {
  if (!within(setup.chlorophyll, CHLOROPHYLL)) throw new Error("a leaf holds 0 to 100 µg/cm² of chlorophyll");
  if (!within(setup.carotenoids, CAROTENOIDS)) throw new Error("a leaf holds 0 to 30 µg/cm² of carotenoids");
}

const row = (nm: number) => TABLE[Math.max(0, Math.floor((nm - FROM_NM) / 5))];

/** The share of the light that passes from air into the leaf's matter, from all directions up to `mostDeg` from upright. */
function enters(index: number, mostDeg: number): number {
  let total = 0.0;
  let weight = 0.0;
  for (let i = 0; i < ANGLES; i++) {
    const angle = (((mostDeg * Math.PI) / 180) * (i + 0.5)) / ANGLES;
    const inside = Math.sqrt(1 - (Math.sin(angle) / index) ** 2);
    const across = ((Math.cos(angle) - index * inside) / (Math.cos(angle) + index * inside)) ** 2;
    const along = ((index * Math.cos(angle) - inside) / (index * Math.cos(angle) + inside)) ** 2;
    const share = Math.sin(2 * angle);
    total += share * (1 - (across + along) / 2);
    weight += share;
  }
  return total / weight;
}

/** What enters each of the table's rows, on the first plate and from all sides: once, as the engine keeps it. */
const ENTERS = TABLE.map(([index]) => ({ first: enters(index, FIRST_DEG), all: enters(index, 90.0) }));

function swallowed(setup: Setup, nm: number): [number, number] {
  const [, chlorophyll, carotenoids, dry] = row(nm);
  const green = chlorophyll * setup.chlorophyll;
  return [green + carotenoids * setup.carotenoids + dry * DRY_G_CM2, green];
}

/** One plate: what it throws back and lets through of the light of which `into` enters. */
function plate(k: number, index: number, into: number, all: number): [number, number] {
  const tau = (1 - k) * Math.exp(-k) + k ** 2 * e1(k);
  const out = all / index ** 2;
  const keptIn = 1 - out;
  const through = (into * tau * out) / (1 - (keptIn * tau) ** 2);
  return [1 - into + keptIn * tau * through, through];
}

/** The shares of the light of `nm` that the leaf throws back and lets through: a plate and, under it, Stokes's pile. */
function leaf(setup: Setup, nm: number): [number, number] {
  const index = row(nm)[0];
  const { first, all } = ENTERS[TABLE.indexOf(row(nm))];
  const k = swallowed(setup, nm)[0] / PLATES;
  const [r, t] = plate(k, index, all, all);
  const [firstR, firstT] = plate(k, index, first, all);
  const root = Math.sqrt((1 + r + t) * (1 + r - t) * (1 - r + t) * (1 - r - t));
  const a = (1 + r ** 2 - t ** 2 + root) / (2 * r);
  const b = ((1 - r ** 2 + t ** 2 + root) / (2 * t)) ** (PLATES - 1);
  const under = (a * b) ** 2 - 1;
  const restR = (a * (b ** 2 - 1)) / under;
  const restT = (b * (a ** 2 - 1)) / under;
  const between = 1 - restR * r;
  return [firstR + (firstT * restR * t) / between, (firstT * restT) / between];
}

const straight = (setup: Setup, nm: number) => -Math.expm1(-swallowed(setup, nm)[0]);

const photons = (nm: number) => (planck(nm, SUN_K) * nm) / 560;

/** 100 photons dealt out by `shares`: each its whole ones, and those left over to the largest remainders. */
function counted(shares: readonly [number, number, number]): [number, number, number] {
  const whole = shares.map((share) => Math.floor(100 * share)) as [number, number, number];
  const order = [0, 1, 2].sort((i, j) => whole[i] - 100 * shares[i] - (whole[j] - 100 * shares[j]));
  for (const k of order.slice(0, 100 - (whole[0] + whole[1] + whole[2]))) whole[k] += 1;
  return whole;
}

const STEPS = Array.from({ length: (RED_NM[1] - BLUE_NM[0]) / 5 + 1 }, (_, k) => BLUE_NM[0] + 5 * k);
const FALLS = STEPS.map(photons);

/** The band's sum of `value` (by step) over its photons, half weight at either end. */
function total([first, last]: readonly [number, number], value: (step: number) => number): number {
  let sum = 0.0;
  for (let nm = first; nm <= last; nm += 5) {
    const step = (nm - BLUE_NM[0]) / 5;
    sum += FALLS[step] * value(step) * (nm === first || nm === last ? 0.5 : 1.0);
  }
  return sum;
}

function bands(setup: Setup): [Band, Band, Band] {
  const split = STEPS.map((nm) => leaf(setup, nm));
  const kept = split.map(([r, t]) => 1 - (r + t));
  const parts = STEPS.map((nm) => swallowed(setup, nm));
  const once = STEPS.map((nm) => straight(setup, nm));
  const whole = [BLUE_NM[0], RED_NM[1]] as const;
  const of = (band: readonly [number, number]): Band => {
    const fallen = total(band, () => 1.0);
    const thrown = total(band, (i) => split[i][0]);
    const through = total(band, (i) => split[i][1]) / fallen;
    const stays = total(band, (i) => kept[i]) / fallen;
    return {
      back: thrown / fallen,
      through,
      kept: stays,
      of_100: counted([thrown / fallen, through, stays]),
      chlorophyll: total(band, (i) => (kept[i] * parts[i][1]) / parts[i][0]) / fallen,
      straight: total(band, (i) => once[i]) / fallen,
      of_sun: fallen / total(whole, () => 1.0),
      of_back: thrown / total(whole, (i) => split[i][0]),
    };
  };
  return [of(BLUE_NM), of(GREEN_NM), of(RED_NM)];
}

/** Python's `colorsys.rgb_to_hsv` and the engine's `colour_name`. */
function colourName([r, g, b]: Rgb): GreenleafFigures["name"] {
  const most = Math.max(r, g, b);
  const span = most - Math.min(r, g, b);
  if (span / most < PALE[0] && most > PALE[1]) return "pale";
  // A grey has no hue, and blue never leads: a leaf throws back more green than blue.
  const degrees = most === g ? 60 * (2 + (b - r) / span) : 60 * ((g - b) / span);
  return degrees > YELLOW_DEG ? "green" : "yellow";
}

export function figures(setup: Setup): GreenleafFigures {
  check(setup);
  const [blue, green, red] = bands(setup);
  const colour = onScreen(
    seen(
      lamp(SUN_K),
      WAVELENGTHS_NM.map((nm) => leaf(setup, nm)[0]),
    ),
  );
  const [back, through] = leaf(setup, MIDDLE_GREEN_NM);
  return {
    blue,
    green,
    red,
    middle_kept: 1 - (back + through),
    middle_straight: straight(setup, MIDDLE_GREEN_NM),
    colour,
    name: colourName(colour),
  };
}

/** What the leaf keeps at one wavelength, and what the same matter would, crossed once: the spectrum's two lines. */
export function keptAt(setup: Setup, nm: number): { leaf: number; straight: number } {
  const [back, through] = leaf(setup, nm);
  return { leaf: 1 - (back + through), straight: straight(setup, nm) };
}
