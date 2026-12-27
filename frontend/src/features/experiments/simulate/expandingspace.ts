/**
 * The stars that were too faint, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/supernova_expansion.py` — the 31 measured points with their errors, how faint
 * supernovae look in a universe of matter and dark energy, how badly that fits, and which universes are allowed — held
 * to it by `simulate.test.ts`.
 *
 * Why here: a slider moves the curve at once, and the map asks 2600 universes. The page's start comes with the defaults.
 * A change to the model is made in Python first.
 */

/** Betoule and others 2014, table F.1: the redshift and the distance modulus, magnitudes. */
const POINTS: readonly (readonly [number, number])[] = [
  [0.01, 32.9538],
  [0.012, 33.879],
  [0.014, 33.8421],
  [0.016, 34.1185],
  [0.019, 34.5934],
  [0.023, 34.939],
  [0.026, 35.252],
  [0.031, 35.7485],
  [0.037, 36.0697],
  [0.043, 36.4345],
  [0.051, 36.6511],
  [0.06, 37.158],
  [0.07, 37.4301],
  [0.082, 37.9566],
  [0.097, 38.2532],
  [0.114, 38.6128],
  [0.134, 39.0678],
  [0.158, 39.3414],
  [0.186, 39.7921],
  [0.218, 40.1565],
  [0.257, 40.5649],
  [0.302, 40.9052],
  [0.355, 41.4214],
  [0.418, 41.7909],
  [0.491, 42.2314],
  [0.578, 42.617],
  [0.679, 43.0527],
  [0.799, 43.5041],
  [0.94, 43.9725],
  [1.105, 44.514],
  [1.3, 44.8218],
];
/** Their table F.2, millionths of a square magnitude: the matrix's upper half, row by row. */
const COVARIANCE = `
21282 -10840 1918 451 946 614 785 686 581 233 881 133 475 295 277 282 412 293 337 278 219 297 156 235 133 179
-25 -106 0 137 168 28155 -2217 1702 74 322 380 273 424 487 266 303 406 468 447 398 464 403 455 468 417 444 351
399 83 167 -86 15 -2 76 243 6162 -1593 1463 419 715 580 664 465 613 268 570 376 405 352 456 340 412 355 317
341 242 289 119 152 -69 -33 -44 37 209 5235 -722 776 588 591 583 403 651 212 555 353 355 323 442 319 372 337
288 343 210 272 92 167 -48 -29 -21 50 229 7303 -508 1026 514 596 315 621 247 493 320 375 290 383 286 350 300
269 313 198 251 99 126 18 46 13 10 203 3150 -249 800 431 358 414 173 514 231 248 221 293 187 245 198 175 231
126 210 103 170 51 66 -8 -51 308 3729 -88 730 321 592 188 546 316 342 290 389 267 341 285 252 301 189 242 122
159 35 72 30 28 255 3222 -143 568 421 203 491 257 280 240 301 221 275 227 210 249 148 220 123 160 43 69 27 7
253 3225 -508 774 156 502 273 323 276 370 260 316 273 231 273 171 226 111 154 0 29 19 23 206 5646 -1735 691
295 362 316 305 370 280 346 313 276 310 217 274 131 175 38 118 78 48 303 8630 -1642 944 152 253 184 274 202
254 233 196 237 156 207 27 115 -32 7 -15 0 176 3855 -754 502 225 278 294 274 285 253 239 255 173 229 181 177
93 124 132 108 227 4340 -634 660 240 411 256 326 276 235 290 184 256 135 222 90 152 67 17 318 2986 -514 479
340 363 377 362 315 343 265 311 144 198 17 62 86 147 226 3592 -134 606 333 422 374 333 349 267 300 157 184 9
71 85 136 202 1401 22 431 343 349 302 322 245 284 171 186 70 70 93 142 202 1491 141 506 386 356 394 278 306
188 212 79 71 106 145 240 1203 200 435 331 379 281 311 184 209 49 51 110 197 181 1032 258 408 398 305 330 197
223 78 79 113 174 225 1086 232 453 298 328 120 189 -48 22 42 142 204 1006 151 329 282 169 195 58 80 95 192 188
1541 124 400 199 261 150 166 202 251 251 1127 72 227 222 93 118 93 171 161 1723 -105 406 -3 180 190 198 247
1550 144 946 502 647 437 215 1292 187 524 393 387 284 3941 587 1657 641 346 2980 360 1124 305 4465 -1891 713
23902 -1826 19169
`
  .trim()
  .split(/\s+/)
  .map(Number);

export const POINT_COUNT = POINTS.length;
export const MATTER: readonly [number, number] = [0, 1];
export const DARK: readonly [number, number] = [0, 1];
const NEAR_Z = 0.1;
const FAR_Z: readonly [number, number] = [0.16, 0.62];
export const ALLOWED = 6.18;
export const HARDLY = 11.83;
const HUBBLE = 70;
const HUBBLE_GYR = 3.085677581491367e19 / 3.15576e16;
const STEPS = 4;
const TIME_STEPS = 200;
const MAP_STEP = 0.02;
const SEARCH: readonly [number, number] = [0.1, 1e-4];
export const ROUNDING = 1e-9;

/** The engine's `Setup`. */
export interface Setup {
  matter: number;
  dark: number;
  point: number;
}

/** The engine's `Seen`: a measured point against the empty universe, magnitudes. */
export interface Seen {
  z: number;
  gap: number;
  error: number;
}

/** The engine's `Figures`. */
export interface ExpandingspaceFigures {
  expected_pct: number;
  measured_pct: number;
  share_pct: number;
  farther_pct: number;
  misfit: number;
  worse: number;
  slowing: number;
  turn_z: number | null;
  turn_gyr: number | null;
  travel_gyr: number;
}

/** The engine's `Span`: the dark energy a universe of so much matter may have. */
export interface Span {
  matter: number;
  least: number;
  most: number;
}

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/** The same refusals as the engine's `Setup`. */
function check({ matter, dark, point }: Setup): void {
  if (!(matter >= MATTER[0] && matter <= MATTER[1])) throw new Error("matter is 0 to 1 of the critical density");
  if (!(dark >= DARK[0] && dark <= DARK[1])) throw new Error("dark energy is 0 to 1 of the critical density");
  if (!(Number.isInteger(point) && point >= 0 && point < POINT_COUNT))
    throw new Error(`the points are numbered 0 to ${POINT_COUNT - 1}`);
}

/** `E`: how fast all distances grew at redshift `z`, for their size, against today. */
function growth(z: number, matter: number, dark: number): number {
  return Math.sqrt(matter * (1 + z) ** 3 + (1 - matter - dark) * (1 + z) ** 2 + dark);
}

/** The way as space's bend changes it. */
function bent(way: number, curvature: number): number {
  if (Math.abs(curvature) < 1e-9) return way;
  const root = Math.sqrt(Math.abs(curvature));
  return (curvature > 0 ? Math.sinh(root * way) : Math.sin(root * way)) / root;
}

/** How much fainter the supernovae at the 31 redshifts look than in the empty universe, magnitudes. */
export function gaps(matter: number, dark: number): number[] {
  let way = 0;
  let before = 0;
  return POINTS.map(([z]) => {
    const h = (z - before) / STEPS;
    let total = 1 / growth(before, matter, dark) + 1 / growth(z, matter, dark);
    for (let k = 1; k < STEPS; k++) total += (k % 2 ? 4 : 2) / growth(before + k * h, matter, dark);
    way += (h / 3) * total;
    before = z;
    const distance = (1 + z) * bent(way, 1 - matter - dark);
    return 5 * Math.log10(distance / (z * (1 + z / 2)));
  });
}

/** `make`, worked out when first asked for and kept. */
function once<T>(make: () => T): () => T {
  let kept: { value: T } | null = null;
  return () => (kept ??= { value: make() }).value;
}

/** The errors' matrix taken apart into a lower triangle times itself (Cholesky), magnitudes. */
const spread = once((): number[][] => {
  const whole: number[][] = POINTS.map(() => []);
  let entry = 0;
  for (let i = 0; i < POINT_COUNT; i++) for (let j = i; j < POINT_COUNT; j++) whole[j][i] = COVARIANCE[entry++] * 1e-6;
  const lower: number[][] = [];
  for (let i = 0; i < POINT_COUNT; i++) {
    lower.push([]);
    for (let j = 0; j <= i; j++) {
      let left = whole[i][j];
      for (let k = 0; k < j; k++) left -= lower[i][k] * lower[j][k];
      lower[i].push(i === j ? Math.sqrt(left) : left / lower[j][j]);
    }
  }
  return lower;
});

/** The values as so many errors that have nothing in common. */
function apart(values: readonly number[]): number[] {
  const out: number[] = [];
  spread().forEach((row, i) => {
    let left = values[i];
    for (let k = 0; k < i; k++) left -= row[k] * out[k];
    out.push(left / row[i]);
  });
  return out;
}

/** The 31 points against the empty universe, at the drawing's height. */
export const measured = once((): Seen[] => {
  const raw = POINTS.map(([z, modulus], i) => ({
    z,
    gap: modulus - 5 * Math.log10(z * (1 + z / 2)),
    error: Math.sqrt(sum(spread()[i].map((x) => x * x))),
  }));
  const near = raw.filter(({ z }) => z < NEAR_Z);
  const height = sum(near.map((p) => p.gap / p.error ** 2)) / sum(near.map((p) => 1 / p.error ** 2));
  return raw.map((p) => ({ ...p, gap: p.gap - height }));
});

const evenHeight = once(() => apart(POINTS.map(() => 1)));

/** `χ²` at the height of all points together that suits this universe best. */
function misfit(matter: number, dark: number): number {
  const model = gaps(matter, dark);
  const misses = apart(measured().map((seen, i) => seen.gap - model[i]));
  const height = evenHeight();
  const along = sum(misses.map((miss, i) => miss * height[i]));
  return sum(misses.map((miss) => miss * miss)) - along ** 2 / sum(height.map((x) => x * x));
}

/** Walks downhill along `ways` inside 0 to 1, with half the step whenever no way leads down. */
function lowest(value: (at: number[]) => number, start: number[], ways: readonly number[][]): number[] {
  let at = start;
  let here = value(start);
  let step = SEARCH[0];
  while (step > SEARCH[1]) {
    let moved = false;
    for (const way of ways) {
      const to = at.map((x, i) => Math.min(1, Math.max(0, x + step * way[i])));
      const there = value(to);
      if (there < here) {
        at = to;
        here = there;
        moved = true;
        break;
      }
    }
    if (!moved) step /= 2;
  }
  return at;
}

const WAYS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [-1, -1],
];

const leastMisfit = once(() => {
  const [matter, dark] = lowest(([m, d]) => misfit(m, d), [0.5, 0.5], WAYS);
  return misfit(matter, dark);
});

/** The matter of the best universe without a bend, whose dark energy is the rest to one. */
export const bestFlat = once(() => lowest(([matter]) => misfit(matter, 1 - matter), [0.5], [[1], [-1]])[0]);

/** The universes whose misfit is at most `above` over the best: for each amount of matter the dark energy it may have. */
export function spans(above: number): Span[] {
  const limit = leastMisfit() + above;
  const count = Math.round(1 / MAP_STEP);
  const out: Span[] = [];
  for (let column = 0; column <= count; column++) {
    const matter = column / count;
    const over = Array.from({ length: count + 1 }, (_, row) => misfit(matter, row / count) - limit);
    const low = over.findIndex((value) => value <= 0);
    if (low < 0) continue;
    const high = low + over.filter((value) => value <= 0).length - 1;
    out.push({
      matter,
      least: low === 0 ? 0 : (low - over[low] / (over[low] - over[low - 1])) / count,
      most: high === count ? 1 : (high + over[high] / (over[high] - over[high + 1])) / count,
    });
  }
  return out;
}

/** How long light of redshift `z` was under way, thousand million years; below naught for the time until all distances
 *  are `1/(1+z)` of today's. */
export function agoGyr(z: number, matter: number, dark: number): number {
  const h = Math.log(1 + z) / TIME_STEPS;
  let total = 0;
  for (let k = 0; k <= TIME_STEPS; k++) {
    const weight = k === 0 || k === TIME_STEPS ? 1 : k % 2 ? 4 : 2;
    total += weight / growth(Math.exp(k * h) - 1, matter, dark);
  }
  return ((HUBBLE_GYR / HUBBLE) * h * total) / 3;
}

/** A gap in magnitudes as light, percent. */
export function lightPct(gap: number): number {
  return 100 * 10 ** (-0.4 * gap);
}

export function figures(setup: Setup): ExpandingspaceFigures {
  check(setup);
  const { matter, dark, point } = setup;
  const expected = gaps(matter, dark);
  const points = measured();
  const seen = points[point];
  const far = points.flatMap(({ z, gap }, i) => (z >= FAR_Z[0] && z <= FAR_Z[1] ? [gap - expected[i]] : []));
  const slowing = matter / 2 - dark;
  const turn = matter > 0 && slowing < -ROUNDING ? ((2 * dark) / matter) ** (1 / 3) - 1 : null;
  const chi2 = misfit(matter, dark);
  return {
    expected_pct: lightPct(expected[point]),
    measured_pct: lightPct(seen.gap),
    share_pct: lightPct(seen.gap - expected[point]),
    farther_pct: 100 * (10 ** (sum(far) / far.length / 5) - 1),
    misfit: chi2,
    worse: chi2 - leastMisfit(),
    slowing,
    turn_z: turn,
    turn_gyr: turn === null ? null : agoGyr(turn, matter, dark),
    travel_gyr: agoGyr(seen.z, matter, dark),
  };
}
