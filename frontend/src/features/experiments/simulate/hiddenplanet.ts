/**
 * The planet in its star's glare, in the browser: a line-for-line port of the engine's `direct_imaging.py`, held to it by
 * `simulate/cases` (`simulate.test.ts`). The page asks this file, not a route: every slider step is a new picture. What the
 * model is, where its numbers come from and what it leaves out stands in the engine's docstring.
 */
import { airy } from "./twinkle";

const PLANCK_J_S = 6.62607015e-34;
const LIGHT_M_S = 299792458;
const BOLTZMANN_J_K = 1.380649e-23;
const AU_M = 149597870700;
const LIGHT_YEAR_M = 9460730472580800;
const ARCSEC = Math.PI / 648000;
export const INNER = 3;
const HALF_U = 2.748706823577077;
const MOST_SINC = 1.2172336282112217;
const STOP = 1 - HALF_U / (Math.PI * INNER);
const PUSHERS = 64;
const APART = 1.22;
export const CLEAR = 10;
export const WINDOW = 24;
export const FINE = 4;
const REACH = 4;
const EDGE = 8;
const WITHIN = [-1, 1].flatMap((dx) => [-1, 1].map((dy) => [dx / (4 * FINE), dy / (4 * FINE)] as const));
const SEED = 767;
export const TELESCOPE_M = [1, 40] as const;
export const WAVE_UM = [0.4, 20] as const;
export const DISTANCE_LY = [10, 150] as const;
export const ROUGH_NM = [0.005, 20] as const;

export type PlanetName = "earth" | "jupiter" | "young";
type Disc = "off" | "on";
type State = "merged" | "glare" | "covered" | "ripple" | "seen";

/** The engine's `Planet`. */
interface Planet {
  apart_au: number;
  radius_m: number;
  albedo: number;
  kelvin: number;
  star_m: number;
  star_kelvin: number;
}

const planet = (
  apart_au: number,
  radius_m: number,
  albedo: number,
  kelvin: number,
  star_m: number,
  star_kelvin: number,
): Planet => ({ apart_au, radius_m, albedo, kelvin, star_m, star_kelvin });

const PLANETS: Readonly<Record<PlanetName, Planet>> = {
  earth: planet(1, 6.378e6, 0.367, 254, 6.957e8, 5778),
  jupiter: planet(5.203, 7.1492e7, 0.52, 124.4, 6.957e8, 5778),
  young: planet(25.85, 1.26 * 7.1492e7, 0.5, 1179, 1.502 * 6.957e8, 7193),
};

/** The engine's `Setup`: what the visitor sets. */
export interface Setup {
  planet: PlanetName;
  distance_ly: number;
  telescope_m: number;
  wave_um: number;
  disc: Disc;
  rough_nm: number;
}

/** The engine's `HiddenFigures`. */
export interface HiddenFigures {
  state: State;
  apart_arcsec: number;
  width_arcsec: number;
  widths: number;
  reflected: number;
  glow: number;
  contrast: number;
  glare: number;
  ripple: number;
  rest: number;
  passes: number;
  ratio: number;
  least_m: number;
  most_nm: number;
}

const within = (v: number, [low, high]: readonly [number, number]) => v >= low && v <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!Object.hasOwn(PLANETS, s.planet)) throw new Error("the planet is earth, jupiter or young");
  if (s.disc !== "off" && s.disc !== "on") throw new Error("the disc is off or on");
  if (!within(s.distance_ly, DISTANCE_LY)) throw new Error("the star is 10 to 150 light-years off");
  if (!within(s.telescope_m, TELESCOPE_M)) throw new Error("the telescope is 1 to 40 m across");
  if (!within(s.wave_um, WAVE_UM)) throw new Error("the light has 0.4 to 20 micrometres");
  if (!within(s.rough_nm, ROUGH_NM)) throw new Error("the wave is 0.005 to 20 nm uneven");
}

const black = (waveM: number, kelvin: number) =>
  1 / Math.expm1((PLANCK_J_S * LIGHT_M_S) / (waveM * BOLTZMANN_J_K * kelvin));

/** The planet's light over the star's: sent back, and glowing. */
function shares(setup: Setup): [number, number] {
  const p = PLANETS[setup.planet];
  const wave = setup.wave_um * 1e-6;
  const reflected = (p.albedo / Math.PI) * (p.radius_m / (p.apart_au * AU_M)) ** 2;
  return [reflected, (black(wave, p.kelvin) / black(wave, p.star_kelvin)) * (p.radius_m / p.star_m) ** 2];
}

/** Between star and planet, and the width of a star's image (rad). */
function angles(setup: Setup): [number, number] {
  const apart = (PLANETS[setup.planet].apart_au * AU_M) / (setup.distance_ly * LIGHT_YEAR_M);
  return [apart, (setup.wave_um * 1e-6) / setup.telescope_m];
}

const glareAt = (widths: number) => Math.min(1, 8 / (Math.PI * (Math.PI * widths) ** 3));

/** What the disc lets by of an amplitude `widths` from its middle. */
function through(widths: number): number {
  const u = (HALF_U * widths) / INNER;
  return u > 0 ? (1 - Math.sin(u) / u) / MOST_SINC : 0;
}

const rippleOf = (roughNm: number, waveUm: number) => Math.PI * ((4 * roughNm) / (PUSHERS * waveUm * 1e3)) ** 2;

/** The star's light `widths` off its middle, as the planet's own is counted: the rings' crests, the mean of the speckles. */
export function rest(setup: Setup, widths: number): [number, number] {
  const ripple = rippleOf(setup.rough_nm, setup.wave_um);
  return setup.disc === "off" ? [glareAt(widths), ripple] : [0, ripple / STOP ** 2];
}

function stateOf(setup: Setup, widths: number, glare: number, ripple: number, ratio: number): State {
  if (setup.disc === "off" && widths < APART) return "merged";
  if (setup.disc === "on" && widths < INNER) return "covered";
  if (ratio >= CLEAR) return "seen";
  return glare >= ripple ? "glare" : "ripple";
}

export function figures(setup: Setup): HiddenFigures {
  checkSetup(setup);
  const [apart, width] = angles(setup);
  const widths = apart / width;
  const [reflected, glow] = shares(setup);
  const contrast = reflected + glow;
  const [glare, ripple] = rest(setup, widths);
  const ratio = contrast / (glare + ripple);
  return {
    state: stateOf(setup, widths, glare, ripple, ratio),
    apart_arcsec: apart / ARCSEC,
    width_arcsec: width / ARCSEC,
    widths,
    reflected,
    glow,
    contrast,
    glare,
    ripple,
    rest: glare + ripple,
    passes: setup.disc === "on" ? through(widths) ** 2 : 1,
    ratio,
    least_m: (INNER * setup.wave_um * 1e-6) / apart,
    most_nm: (PUSHERS * setup.wave_um * 1e3 * STOP * Math.sqrt(contrast / CLEAR / Math.PI)) / 4,
  };
}

/** How many whole widths the picture's middle stands off the star, so that the planet stays in it. */
export const middle = (widths: number) => Math.max(0, Math.ceil(widths) - EDGE);

/** The drawn phase of the star's copy `i` widths across and `j` up (mulberry32 on the place). */
function phaseAt(i: number, j: number): number {
  const a = ((Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ SEED) + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), a | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return (2 * Math.PI * ((t ^ (t >>> 14)) >>> 0)) / 4294967296;
}

/** The field of the star's copy at (`i`, `j`): a ripple's two copies have opposite phases, and there is none on the star. */
function copyAt(i: number, j: number, covered: boolean): [number, number] {
  if (i === 0 && j === 0) return [0, 0];
  const turned = i < 0 || (i === 0 && j < 0);
  const phase = turned ? -phaseAt(-i, -j) : phaseAt(i, j);
  const size = covered ? through(Math.hypot(i, j)) : 1;
  return [-size * Math.sin(phase), size * Math.cos(phase)];
}

/** The field of all copies in the picture's pixels, row by row from the top, over the amplitude of one. */
function speckles(covered: boolean, first: number, pixels: number): [Float64Array, Float64Array] {
  const stop = covered ? STOP : 1;
  const span = 2 * REACH * FINE;
  const kernel = Array.from({ length: span }, (_, m) =>
    Array.from({ length: span }, (_, k) =>
      airy(Math.PI * stop * Math.hypot((k + 0.5) / FINE - REACH, (m + 0.5) / FINE - REACH)),
    ),
  );
  const [real, imaginary] = [new Float64Array(pixels ** 2), new Float64Array(pixels ** 2)];
  const half = WINDOW / 2;
  for (let j = -half - REACH; j <= half + REACH; j += 1) {
    const top = (half - j - REACH) * FINE;
    for (let i = first - REACH; i <= first + WINDOW + REACH; i += 1) {
      const [re, im] = copyAt(i, j, covered);
      const left = (i - first - REACH) * FINE;
      for (let m = Math.max(0, -top); m < Math.min(span, pixels - top); m += 1) {
        for (let k = Math.max(0, -left); k < Math.min(span, pixels - left); k += 1) {
          const at = (top + m) * pixels + left + k;
          real[at] += re * kernel[m][k];
          imaginary[at] += im * kernel[m][k];
        }
      }
    }
  }
  return [real, imaginary];
}

/** The telescope's picture, `WINDOW` widths across and `FINE` pixels to a width, row by row from the top: each pixel's light
 *  over the light of the planet's middle, were it not covered; 1, white, is the most. */
export function picture(setup: Setup): number[] {
  const f = figures(setup);
  const covered = setup.disc === "on";
  const stop = covered ? STOP : 1;
  const pixels = WINDOW * FINE;
  const first = middle(f.widths) - WINDOW / 2;
  const [real, imaginary] = speckles(covered, first, pixels);
  const size = Math.sqrt((Math.PI * rippleOf(setup.rough_nm, setup.wave_um)) / 4);
  return Array.from({ length: pixels ** 2 }, (_, n) => {
    const x = first + ((n % pixels) + 0.5) / FINE;
    const y = WINDOW / 2 - (Math.floor(n / pixels) + 0.5) / FINE;
    const stars = covered ? [0] : WITHIN.map(([dx, dy]) => airy(Math.PI * Math.hypot(x + dx, y + dy)));
    const own = f.passes * airy(Math.PI * stop * Math.hypot(x - f.widths, y)) ** 2;
    const light =
      stars.reduce((sum, star) => sum + (star + size * real[n]) ** 2, 0) / stars.length + (size * imaginary[n]) ** 2;
    return Math.min(1, light / f.contrast + own);
  });
}
