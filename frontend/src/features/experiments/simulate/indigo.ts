/**
 * Dyeing with indigo, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/indigo_vat.py` — what a
 * dip takes up and dissolves, the blue border moving into the yarn, the colour both forms make together, and the wear — held to
 * it by `simulate.test.ts`.
 *
 * Why here: the yarn turns blue while the reader watches. A change to the model is made in Python first.
 */
import { lamp, onScreen, seen, tristimulus, WAVELENGTHS_NM, type Rgb } from "./colour";

const PICKUP_L_KG = 0.7;
const LOSS_S = 1426.0;
export const LONG_DIPS: readonly number[] = [5.29, 6.26, 7.15, 7.18];
const SHADE_KG_G = 1.2;
const INDIGO_G_MOL = 262.27;
const OXYGEN_M2_S = 2.1e-9;
const OXYGEN_MOL_M3_ATM = 1.3;
const OXYGEN_SHARE = 0.2095;
const MOLE_L = 24.47;
export const YARN_UM = 200.0;
const BLUE_NM = 660.0;
const BLUE_WIDTHS_NM = [74.0, 20.0] as const;
const BLUE_FLOOR = 0.18;
const YELLOW_NM = 407.0;
const YELLOW_WIDTH_NM = 35.0;
const YELLOW_SHARE = 0.5;
const DAYLIGHT = lamp(6500.0);

export const MOST_DIPS = 12;
export const DIP_S: readonly [number, number] = [5, 1800];
export const AIR_S: readonly [number, number] = [1, 180];
export const BATH_G_L: readonly [number, number] = [0.5, 5];
export const RING_UM: readonly [number, number] = [20, 200];
export const MOST_WEAR_UM = 200;

/** The engine's `Vat`: dips, seconds in the vat and in the air, g/L of indigo, and µm of dyed ring and of wear. */
export interface Vat {
  dips: number;
  dip_s: number;
  air_s: number;
  bath_g_l: number;
  ring_um: number;
  wear_um: number;
}

/** The engine's `Moment`. */
export interface Moment {
  dip: number;
  phase: "dip" | "air" | "done";
  turned: number;
  front_um: number;
  blue_g_kg: number;
  yellow_g_kg: number;
  colour: Rgb;
  outside: Rgb;
  inside: Rgb;
}

/** The engine's `IndigoFigures`. */
export interface IndigoFigures {
  blue_s: number;
  turned: number;
  kept: number;
  dye_g_kg: number;
  shade: number;
  shade_once: number;
  lightness: number;
  colour: Rgb;
  bare: number;
  worn_colour: Rgb;
  air_l_kg: number;
  minutes: number;
  air_total_s: number;
}

const within = (x: number, [lo, hi]: readonly [number, number]) => x >= lo && x <= hi;

/** The engine's `Vat.__post_init__`: the same bounds, the same refusals. */
function checkVat(vat: Vat): void {
  if (!Number.isInteger(vat.dips) || !within(vat.dips, [1, MOST_DIPS]))
    throw new Error("the yarn is dipped 1 to 12 times");
  if (!within(vat.dip_s, DIP_S)) throw new Error("a dip lasts 5 to 1800 s");
  if (!within(vat.air_s, AIR_S)) throw new Error("the yarn hangs in the air for 1 to 180 s");
  if (!within(vat.bath_g_l, BATH_G_L)) throw new Error("the vat holds 0.5 to 5 g of indigo per litre");
  if (!within(vat.ring_um, RING_UM)) throw new Error("the dye gets 20 to 200 µm deep");
  if (!within(vat.wear_um, [0, MOST_WEAR_UM])) throw new Error("0 to 200 µm are rubbed off");
}

/** The time until the border has passed the share `X` of the cross-section, over the whole cylinder's. */
function reach(share: number): number {
  const left = 1 - share;
  return share + (left > 0 ? left * Math.log(left) : 0);
}

const ringShare = (ringUm: number) => 1 - (1 - ringUm / YARN_UM) ** 2;

function throughS(bathGL: number): number {
  const dye = (bathGL * 1000) / INDIGO_G_MOL;
  const oxygen = OXYGEN_MOL_M3_ATM * OXYGEN_SHARE;
  return (dye * (YARN_UM * 1e-6) ** 2) / (4 * OXYGEN_M2_S * oxygen);
}

const blueS = (vat: Vat) => throughS(vat.bath_g_l) * reach(ringShare(vat.ring_um));

/** The share of the ring that is blue after `seconds` in the air, by halving. */
function turnedAfter(vat: Vat, seconds: number): number {
  const whole = ringShare(vat.ring_um);
  if (seconds >= blueS(vat)) return 1;
  const aim = seconds / throughS(vat.bath_g_l);
  let low = 0;
  let high = whole;
  for (let i = 0; i < 60; i += 1) {
    const middle = (low + high) / 2;
    if (reach(middle) < aim) low = middle;
    else high = middle;
  }
  return low / whole;
}

/** The share of the light of each wavelength that the dyed cotton throws back. */
function factors(blueGKg: number, yellowGKg: number): number[] {
  return WAVELENGTHS_NM.map((nm) => {
    const width = BLUE_WIDTHS_NM[nm < BLUE_NM ? 0 : 1];
    const bell = Math.exp(-0.5 * ((nm - BLUE_NM) / width) ** 2);
    const blue = BLUE_FLOOR + (1 - BLUE_FLOOR) * bell;
    const yellow = YELLOW_SHARE * Math.exp(-0.5 * ((nm - YELLOW_NM) / YELLOW_WIDTH_NM) ** 2);
    const ks = SHADE_KG_G * (blueGKg * blue + yellowGKg * yellow);
    return 1 + ks - Math.sqrt(ks * ks + 2 * ks);
  });
}

/** The colour in daylight, `bare` of it white cotton. */
function look(blueGKg: number, yellowGKg: number, bare = 0): Rgb {
  return onScreen(seen(DAYLIGHT, factors(blueGKg, yellowGKg)).map((c) => c + bare * (1 - c)));
}

function lightnessOf(blueGKg: number): number {
  const back = factors(blueGKg, 0);
  const light = DAYLIGHT.map((s, k) => s * back[k]);
  return 116 * (tristimulus(light)[1] / tristimulus(DAYLIGHT)[1]) ** (1 / 3) - 16;
}

function bareShare(ringUm: number, wearUm: number): number {
  const core = YARN_UM - ringUm;
  const cut = YARN_UM - wearUm;
  return cut < core ? Math.sqrt(core * core - cut * cut) / YARN_UM : 0;
}

/** The blue dye after so many whole rounds, g/kg. */
function after(vat: Vat, dips: number): number {
  const kept = Math.exp(-vat.dip_s / LOSS_S);
  const fresh = PICKUP_L_KG * vat.bath_g_l * turnedAfter(vat, vat.air_s);
  let dye = 0;
  for (let i = 0; i < dips; i += 1) dye = kept * dye + fresh;
  return dye;
}

/** The yarn `seconds` after the first dip began. */
export function moment(vat: Vat, seconds: number): Moment {
  checkVat(vat);
  if (!(Number.isFinite(seconds) && seconds >= 0)) throw new Error("the clock starts at 0");
  const roundS = vat.dip_s + vat.air_s;
  if (seconds >= vat.dips * roundS) {
    const dye = after(vat, vat.dips);
    const colour = look(dye, 0);
    return {
      dip: vat.dips,
      phase: "done",
      turned: 1,
      front_um: vat.ring_um,
      blue_g_kg: dye,
      yellow_g_kg: 0,
      colour,
      outside: colour,
      inside: colour,
    };
  }
  const done = Math.min(vat.dips - 1, Math.floor(seconds / roundS));
  const into = seconds - done * roundS;
  const fresh = PICKUP_L_KG * vat.bath_g_l;
  const before = after(vat, done) * Math.exp(-Math.min(into, vat.dip_s) / LOSS_S);
  const turned = into > vat.dip_s ? turnedAfter(vat, into - vat.dip_s) : 0;
  const blue = before + fresh * turned;
  const yellow = fresh * (1 - turned);
  return {
    dip: done + 1,
    phase: into < vat.dip_s ? "dip" : "air",
    turned,
    front_um: YARN_UM * (1 - Math.sqrt(1 - turned * ringShare(vat.ring_um))),
    blue_g_kg: blue,
    yellow_g_kg: yellow,
    colour: look(blue, yellow),
    outside: look(before + fresh, 0),
    inside: look(before, fresh),
  };
}

export function figures(vat: Vat): IndigoFigures {
  checkVat(vat);
  const turned = turnedAfter(vat, vat.air_s);
  const dye = after(vat, vat.dips);
  const fresh = PICKUP_L_KG * vat.bath_g_l * turned;
  const bare = bareShare(vat.ring_um, vat.wear_um);
  return {
    blue_s: blueS(vat),
    turned,
    kept: Math.exp(-vat.dip_s / LOSS_S),
    dye_g_kg: dye,
    shade: SHADE_KG_G * dye,
    shade_once: SHADE_KG_G * fresh,
    lightness: lightnessOf(dye),
    colour: look(dye, 0),
    bare,
    worn_colour: look(dye, 0, bare),
    air_l_kg: (((vat.dips * fresh) / INDIGO_G_MOL) * MOLE_L) / OXYGEN_SHARE,
    minutes: (vat.dips * (vat.dip_s + vat.air_s)) / 60,
    air_total_s: vat.dips * vat.air_s,
  };
}
