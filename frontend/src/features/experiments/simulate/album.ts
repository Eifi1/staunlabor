/**
 * The sticker album, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/sticker_album.py` — the chain of the
 * stickers collected alone (the packets' mean and spread, the chance to be
 * short after so many), the groups' packets each, the share filled, the seeded
 * generator (Mulberry32, any draw at once) and the packets and collections it
 * deals — held to it by `simulate.test.ts`.
 *
 * Why here: a press opens a packet, or every packet to the full album, at
 * once, and the sliders redraw the expectation's curve and the groups' chart
 * as they move. The generator works on 32-bit integers (`Math.imul`, `>>>`),
 * so a seed gives the same packets here as in the engine, bit for bit. There
 * is no route; a change is made in Python first. Not ported: the exhibit's
 * album, packet, group, price and seed, which come with the defaults the page
 * fetches.
 */

/** The albums, packets and groups the page offers. */
export const FEWEST_STICKERS = 50;
export const MOST_STICKERS = 1000;
export const MOST_PACKET = 10;
export const MOST_COLLECTORS = 20;
/** The most rounds one collection runs. */
export const MOST_ROUNDS = 50_000;
/** Where `each` stops: every group's chance to be short below this. */
const NEGLIGIBLE = 1e-17;
/** The least chance `beyond` carries at the short end: below it a double turns
 *  subnormal, and the largest album with single stickers took 0.7 s here. */
const FLOOR = 1e-300;

/** The engine's `Spread`: packets bought alone, their mean and standard deviation. */
export interface Spread {
  mean: number;
  sd: number;
}

/** The engine's `Collection`: the places filled after each round, each sticker's copies, the round that filled every album. */
export interface Collection {
  filled: number[];
  copies: number[];
  full: number | null;
}

/** `a` choose `b` as a float, multiplied out in the engine's order. */
function choose(a: number, b: number): number {
  if (b < 0 || b > a) return 0;
  let out = 1;
  for (let i = 1; i <= b; i++) out = (out * (a - b + i)) / i;
  return out;
}

/** For each count `c` of different stickers, the chance a packet brings `j` new ones. */
function rows(stickers: number, packet: number): number[][] {
  const total = choose(stickers, packet);
  const out: number[][] = [];
  for (let c = 0; c <= stickers; c++) {
    const row: number[] = [];
    for (let j = 0; j <= Math.min(packet, stickers - c); j++)
      row.push((choose(stickers - c, j) * choose(c, packet - j)) / total);
    out.push(row);
  }
  return out;
}

/** The packets bought alone from `start` stickers until at least `target` (all unless asked): the chain backwards. */
export function spread(stickers: number, packet: number, target: number | null = null, start = 0): Spread {
  const goal = target ?? stickers;
  const r = rows(stickers, packet);
  const mean = new Array<number>(stickers + 1).fill(0);
  const variance = new Array<number>(stickers + 1).fill(0);
  for (let c = goal - 1; c >= start; c--) {
    const row = r[c];
    let leave = 0;
    for (let j = 1; j < row.length; j++) leave += row[j];
    let ahead = 0;
    let aheadSq = 0;
    let aheadVar = 0;
    for (let j = 1; j < row.length; j++) {
      const w = row[j] / leave;
      ahead += w * mean[c + j];
      aheadSq += w * mean[c + j] * mean[c + j];
      aheadVar += w * variance[c + j];
    }
    mean[c] = 1 / leave + ahead;
    variance[c] = row[0] / (leave * leave) + aheadVar + Math.max(0, aheadSq - ahead * ahead);
  }
  return { mean: mean[start], sd: Math.sqrt(variance[start]) };
}

/** The chance that `packets` packets bought alone leave the album short: the chain forwards. */
export function beyond(stickers: number, packet: number, packets: number): number {
  const r = rows(stickers, packet);
  let dist = new Array<number>(stickers + 1).fill(0);
  dist[0] = 1;
  let low = 0;
  let high = 0;
  for (let p = 0; p < packets; p++) {
    const after = new Array<number>(stickers + 1).fill(0);
    for (let c = low; c <= high; c++) {
      const mass = dist[c];
      if (mass === 0) continue;
      const row = r[c];
      for (let j = 0; j < row.length; j++) after[c + j] += mass * row[j];
    }
    high = Math.min(stickers, high + packet);
    while (low < high && after[low] <= FLOOR) low += 1;
    dist = after;
  }
  let short = 0;
  for (let c = low; c < stickers; c++) short += dist[c];
  return short;
}

/** The binomial chances of 0 to `terms.length − 1` copies, one packet on. */
function step(terms: number[], q: number): void {
  const keep = 1 - q;
  for (let i = terms.length - 1; i > 0; i--) terms[i] = terms[i] * keep + terms[i - 1] * q;
  terms[0] *= keep;
}

/** The chance some sticker is short, `1 − (1 − below)^n`, the stickers taken as independent. */
function short(below: number, stickers: number): number {
  if (below >= 1) return 1;
  return -Math.expm1(stickers * Math.log1p(-below));
}

/** The rounds (packets each) until every album of a group is full, for 1 to `most` collectors: alone the chain, with friends the product. */
export function each(stickers: number, packet: number, most = MOST_COLLECTORS): number[] {
  const q = packet / stickers;
  const terms = [1, ...new Array<number>(most - 1).fill(0)];
  const sums = new Array<number>(most).fill(0);
  let packets = 0;
  for (;;) {
    let below = 0;
    for (let m = 1; m <= most; m++) {
      below += terms[m - 1];
      if (packets % m === 0) sums[m - 1] += short(below, stickers);
    }
    if (packets > 0 && stickers * below < NEGLIGIBLE) break;
    step(terms, q);
    packets += 1;
  }
  sums[0] = spread(stickers, packet).mean;
  return sums;
}

function filledShare(terms: number[], collectors: number): number {
  let below = 0;
  let partial = 0;
  terms.forEach((p, i) => {
    below += p;
    partial += i * p;
  });
  return (partial + collectors * (1 - below)) / collectors;
}

/** The share of the group's albums filled on average after 0 to `rounds` rounds: the mean of min(B, m)/m. */
export function share(stickers: number, packet: number, collectors: number, rounds: number): number[] {
  const q = packet / stickers;
  const terms = [1, ...new Array<number>(collectors - 1).fill(0)];
  const out = [filledShare(terms, collectors)];
  for (let r = 0; r < rounds; r++) {
    for (let m = 0; m < collectors; m++) step(terms, q);
    out.push(filledShare(terms, collectors));
  }
  return out;
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1): its state is the seed plus `index + 1` steps. */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, 0x6d2b79f5)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Packet `index` (from 0) of the collection from `seed`: its stickers, numbered from 0, in the order drawn. */
export function contents(stickers: number, packet: number, seed: number, index: number): number[] {
  const chosen: number[] = [];
  for (let j = 0; j < packet; j++) {
    let place = Math.floor(draw(seed, packet * index + j) * (stickers - j));
    for (const taken of [...chosen].sort((a, b) => a - b)) if (taken <= place) place += 1;
    chosen.push(place);
  }
  return chosen;
}

/** `rounds` rounds of a group's collection from `seed`, or fewer if every album is full before. */
export function collect(
  stickers: number,
  packet: number,
  collectors: number,
  seed: number,
  rounds: number,
): Collection {
  const copies = new Array<number>(stickers).fill(0);
  const filled: number[] = [];
  let places = 0;
  let full: number | null = null;
  for (let r = 0; r < rounds; r++) {
    for (let who = 0; who < collectors; who++) {
      for (const s of contents(stickers, packet, seed, collectors * r + who)) {
        if (copies[s] < collectors) places += 1;
        copies[s] += 1;
      }
    }
    filled.push(places);
    if (places === stickers * collectors) {
      full = r + 1;
      break;
    }
  }
  return { filled, copies, full };
}
