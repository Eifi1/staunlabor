/**
 * Four colours are enough, in the browser: a port of
 * `backend/staunlabor/domain/experiments/map_colouring.py` — the maps of
 * hexagons and who borders on whom, the rule of the first free colour in four
 * orders, the search that takes back, and the number of colourings — held to
 * it by `simulate.test.ts`.
 *
 * Why here: every tap paints and compares anew. Whole numbers but for the mean
 * columns, and the number of colourings, which a double holds exactly up to
 * 2⁵³ (Switzerland's up to six colours) and to its sixteen digits beyond. Not
 * ported: the smallest number of colours that does, which the texts state and
 * the engine's tests count. A change to the model is made in Python first.
 */

export const COLS = 23;
export const ROWS = 17;
export const SEA = -1;
export const MAPS = ["swiss", "ring", "twelve", "drawn"] as const;
export type MapName = (typeof MAPS)[number];
export const LEAST_COUNTRIES = 5;
export const MOST_COUNTRIES = 40;
export const LEAST_COLOURS = 3;
export const MOST_COLOURS = 7;
const MOST_SEED = 2 ** 32 - 1;
const TRIES = 300;

/** The cantons as the Federal Constitution lists them; on `SWISS` the letters A to Z. */
export const CANTONS = "ZH BE LU UR SZ OW NW GL ZG FR SO BS BL SH AR AI SG GR AG TG TI VD VS NE GE JU".split(" ");
const SWISS = [
  ".............NNT.......",
  "........LL...ANTTT.....",
  "........LMSSAAATQQQ....",
  "......ZZMMSSSAAAQOOQ...",
  ".....ZZKKSSSIAAQOPPQ...",
  ".....XZKKBCCCIEQQQPQ...",
  "....XXBBBBCCCIEHHQQ....",
  "....XXBBBBBCCEEEHHQRRR.",
  "..VVJJBBBBFFGGDDRRRRRRR",
  "..VVVJJBBBBFBGDDRRRRRRR",
  ".VVVJJJBBBBBBDUURRRRRRR",
  ".VVVVJJBBBBBBDUURRRRRRR",
  "VV..VVBBWWWWWUUURRRRRR.",
  "YY...VWWWWWW.UUUUR.....",
  "Y...WWWWWWW..UUUU......",
  ".....WWWWWW............",
  ".....WWWWW.............",
];
const RING = [
  "..........BBB..........",
  "........BBBBBBBB.......",
  ".......FBBBBBBBC.......",
  "......FFFBBBBBBCCC.....",
  ".....FFFFBBBBBCCCC.....",
  ".....FFFFFBAABCCCCC....",
  ".....FFFFAAAAACCCC.....",
  ".....FFFFAAAAAACCCC....",
  "....FFFFFAAAAACCCCC....",
  ".....FFFFAAAAAACCCC....",
  ".....FEEEAAAAADDDC.....",
  ".....EEEEEEAADDDDDD....",
  ".....EEEEEEEDDDDDD.....",
  "......EEEEEEDDDDDD.....",
  ".......EEEEEDDDD.......",
  "........EEEEDDDD.......",
  "..........EED..........",
];
const TWELVE = [
  ".......LLLLLLLLL.......",
  "......LLLLLKGLLLLL.....",
  ".....LLLKKKGGGGLLL.....",
  ".....LLLKKKKGGGGLLL....",
  "....LLKKKKBBBGGGGLL....",
  "....LLKKKFBBBBCGGGLL...",
  "...LLLKKFFBBBCCGGLLL...",
  "....LLJJFFFAACCCHHLL...",
  "...LLJJJFFAAACCHHHLL...",
  "....LLJJFEEAADDCHHLL...",
  "...LLLJJEEEEDDDHHLLL...",
  "....LLJJJEEEDDDHHHLL...",
  "....LLJJJIEEDIHHHLL....",
  ".....LLLJIIIIIIHLLL....",
  ".....LLLIIIIIIILLL.....",
  "......LLLLLIILLLLL.....",
  ".......LLLLLLLLL.......",
];

/** For each country its neighbours, the smallest number first. */
type Net = readonly (readonly number[])[];
export interface Atlas {
  /** Whose each hexagon is, row by row. */
  cells: readonly number[];
  net: Net;
}
/** A country and its colour; colour 0 takes the country's colour back. */
type Step = readonly [country: number, colour: number];
export interface Attempt {
  steps: Step[];
  done: boolean;
  /** The country for which no colour was left, or -1. */
  stuck: number;
}

function checkPot(colours: number): void {
  if (!(Number.isInteger(colours) && colours >= LEAST_COLOURS && colours <= MOST_COLOURS))
    throw new Error(`the pot holds ${LEAST_COLOURS} to ${MOST_COLOURS} colours`);
}

/** Refuses a map the engine's `Task` would refuse. */
function checkMap(name: string, countries: number, seed: number): asserts name is MapName {
  if (!(MAPS as readonly string[]).includes(name)) throw new Error(`the maps are ${MAPS.join(", ")}`);
  if (!(Number.isInteger(countries) && countries >= LEAST_COUNTRIES && countries <= MOST_COUNTRIES))
    throw new Error(`a drawn map has ${LEAST_COUNTRIES} to ${MOST_COUNTRIES} countries`);
  if (!(Number.isInteger(seed) && seed >= 0 && seed <= MOST_SEED))
    throw new Error("a seed is a whole number below 2³²");
}

/** The hexagons that share a side with this one. */
export function beside(cell: number): number[] {
  const [row, col] = [Math.floor(cell / COLS), cell % COLS];
  const shift = 1 - (row % 2);
  const places = [
    [row, col - 1],
    [row, col + 1],
    [row - 1, col - 1 + shift],
    [row - 1, col + shift],
    [row + 1, col - 1 + shift],
    [row + 1, col + shift],
  ];
  return places.filter(([r, c]) => r >= 0 && r < ROWS && c >= 0 && c < COLS).map(([r, c]) => r * COLS + c);
}

function netOf(cells: readonly number[]): Net {
  const net = Array.from({ length: Math.max(...cells) + 1 }, () => new Set<number>());
  cells.forEach((country, cell) => {
    for (const other of beside(cell).map((b) => cells[b]))
      if (country !== SEA && other !== SEA && other !== country) net[country].add(other);
  });
  return net.map((near) => [...near].sort((a, b) => a - b));
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, 0x6d2b79f5)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Countries grown from a hexagon each until the sheet is full. */
function drawn(countries: number, seed: number): number[] {
  const cells = Array.from({ length: COLS * ROWS }, () => SEA);
  const free: [number, number][] = [];
  let index = 0;
  const claim = (cell: number, country: number) => {
    cells[cell] = country;
    for (const b of beside(cell)) if (cells[b] === SEA) free.push([b, country]);
  };
  for (let country = 0; country < countries;) {
    const cell = Math.floor(COLS * ROWS * draw(seed, index++));
    if (cells[cell] === SEA) claim(cell, country++);
  }
  while (free.length) {
    const pick = Math.floor(free.length * draw(seed, index++));
    const [cell, country] = free[pick];
    free[pick] = free[free.length - 1];
    free.pop();
    if (cells[cell] === SEA) claim(cell, country);
  }
  return cells;
}

const DRAWN_ON = { swiss: SWISS, ring: RING, twelve: TWELVE };

/** One of the maps; the two numbers matter for a drawn one only. */
export function atlas(name: string, countries = 20, seed = 1): Atlas {
  checkMap(name, countries, seed);
  const cells =
    name === "drawn"
      ? drawn(countries, seed)
      : [...DRAWN_ON[name].join("")].map((c) => (c === "." ? SEA : c.charCodeAt(0) - 65));
  return { cells, net: netOf(cells) };
}

export const borders = (net: Net): number => net.reduce((sum, near) => sum + near.length, 0) / 2;

/** The pairs of neighbours in one colour; 0 is unpainted. */
export const clashes = (net: Net, colours: readonly number[]): [number, number][] =>
  net.flatMap((near, a) =>
    near.filter((b) => a < b && colours[a] === colours[b] && colours[a] !== 0).map((b): [number, number] => [a, b]),
  );

// ── without a second look ────────────────────────────────────────────────────

export const listedOrder = (net: Net): number[] => net.map((_, country) => country);

/** The country with the fewest neighbours lifted off again and again, then all put back the other way round. */
export function peeledOrder(net: Net): number[] {
  const left = new Set(net.keys());
  const near = (country: number) => net[country].filter((n) => left.has(n)).length;
  const lifted: number[] = [];
  while (left.size) {
    const country = [...left].reduce((a, b) => ((near(b) - near(a) || a - b) < 0 ? b : a));
    left.delete(country);
    lifted.push(country);
  }
  return lifted.reverse();
}

/** For each country in turn: how many of its neighbours come before it. */
export function paintedBefore(net: Net, order: readonly number[]): number[] {
  return order.map((country, i) => net[country].filter((n) => order.indexOf(n) < i).length);
}

/** The first colour of the pot that no painted neighbour has, or 0. */
function firstFree(net: Net, painted: readonly number[], country: number, colours: number): number {
  const taken = new Set(net[country].map((n) => painted[n]));
  for (let c = 1; c <= colours; c++) if (!taken.has(c)) return c;
  return 0;
}

/** Each country in the first colour no painted neighbour has, until one finds none. */
export function paintInOrder(net: Net, order: readonly number[], colours: number): Attempt {
  checkPot(colours);
  const painted = net.map(() => 0);
  const steps: Step[] = [];
  for (const country of order) {
    const colour = firstFree(net, painted, country, colours);
    if (colour === 0) return { steps, done: false, stuck: country };
    painted[country] = colour;
    steps.push([country, colour]);
  }
  return { steps, done: true, stuck: -1 };
}

/** Of `TRIES` shuffled orders the first in which the rule takes the most colours. */
export function unluckyOrder(net: Net, seed = 1): number[] {
  let worst: number[] = [];
  let most = 0;
  let index = 0;
  for (let k = 0; k < TRIES; k++) {
    const order = listedOrder(net);
    for (let last = net.length - 1; last > 0; last--) {
      const pick = Math.floor((last + 1) * draw(seed, index++));
      [order[last], order[pick]] = [order[pick], order[last]];
    }
    const painted = net.map(() => 0);
    for (const country of order) painted[country] = firstFree(net, painted, country, net.length);
    const used = Math.max(...painted);
    if (used > most) [worst, most] = [order, used];
  }
  return worst;
}

// ── with a second look ───────────────────────────────────────────────────────

/** Next always the country with the most neighbours already in line, then the one with the most neighbours. */
function tightOrder(net: Net): number[] {
  const order: number[] = [];
  const inLine = (country: number) => net[country].filter((n) => order.includes(n)).length;
  const later = (a: number, b: number) => inLine(b) - inLine(a) || net[b].length - net[a].length || a - b;
  while (order.length < net.length)
    order.push(
      listedOrder(net)
        .filter((c) => !order.includes(c))
        .reduce((a, b) => (later(a, b) > 0 ? b : a)),
    );
  return order;
}

/** Paint one after the other and take back what leads nowhere, until all are painted or every way has been tried. */
export function search(net: Net, colours: number): Attempt {
  checkPot(colours);
  const order = tightOrder(net);
  const painted = net.map(() => 0);
  const steps: Step[] = [];
  /** How many colours were open before each country in line. */
  const opened = [0];
  let at = 0;
  while (at >= 0 && at < order.length) {
    const country = order[at];
    const before = painted[country];
    if (before) {
      painted[country] = 0;
      steps.push([country, 0]);
    }
    const taken = new Set(net[country].map((n) => painted[n]));
    let colour = before + 1;
    while (taken.has(colour)) colour++;
    if (colour <= Math.min(colours, opened[at] + 1)) {
      painted[country] = colour;
      steps.push([country, colour]);
      opened[at + 1] = Math.max(opened[at], colour);
      at++;
    } else at--;
  }
  return { steps, done: at === order.length, stuck: -1 };
}

/** The countries from west to east, by the mean column of their hexagons. */
function fromWest(sheet: Atlas): number[] {
  const columns = sheet.net.map((): number[] => []);
  sheet.cells.forEach((country, cell) => {
    if (country !== SEA) columns[country].push(cell % COLS);
  });
  const mean = columns.map((c) => c.reduce((a, b) => a + b, 0) / c.length);
  return listedOrder(sheet.net).sort((a, b) => mean[a] - mean[b] || a - b);
}

/** The groups numbered as they first come, so that equal cases are counted as one. */
function renamed(groups: readonly number[]): number[] {
  const names = new Map<number, number>();
  return groups.map((g) => {
    if (!names.has(g)) names.set(g, names.size);
    return names.get(g)!;
  });
}

/** The number of colourings with at most `colours` colours, clashes excluded. */
export function ways(sheet: Atlas, colours: number): number {
  const { net } = sheet;
  const order = fromWest(sheet);
  let tallies = new Map<string, { groups: number[]; count: number }>([["", { groups: [], count: 1 }]]);
  let active: number[] = [];
  order.forEach((country, at) => {
    const rest = new Set(order.slice(at + 1));
    const line = [...active, country];
    const keep = line.flatMap((c, i) => (net[c].some((n) => rest.has(n)) ? [i] : []));
    const touching = active.flatMap((c, i) => (net[country].includes(c) ? [i] : []));
    const following: typeof tallies = new Map();
    for (const { groups, count } of tallies.values()) {
      const inUse = new Set(groups).size;
      const barred = new Set(touching.map((i) => groups[i]));
      for (let group = 0; group <= inUse; group++) {
        const weight = group < inUse ? 1 : colours - inUse;
        if (barred.has(group) || weight <= 0) continue;
        const all = [...groups, group];
        const now = renamed(keep.map((i) => all[i]));
        const key = now.join();
        const known = following.get(key);
        if (known) known.count += count * weight;
        else following.set(key, { groups: now, count: count * weight });
      }
    }
    tallies = following;
    active = keep.map((i) => line[i]);
  });
  return [...tallies.values()].reduce((sum, t) => sum + t.count, 0);
}
