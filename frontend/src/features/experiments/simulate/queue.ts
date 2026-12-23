/**
 * Why there is a queue although the till has time to spare, in the browser: a
 * line-for-line port of `backend/staunlabor/domain/experiments/waiting_queue.py`
 * — the long run's means, one day customer by customer from the seed, what it
 * comes to by any minute, and the mean of all days over the ten hours — held to
 * it by `simulate.test.ts`.
 *
 * Why here: the day runs at sixty frames a second, and the sliders change the
 * shop under it. A change to the model is made in Python first.
 */

export const SERVICE_MIN = 1.0;
export const DAY_MIN = 600.0;
export const COURSE_STEP_MIN = 10.0;
export const MOST_TILLS = 4;
export const LEAST_ARRIVALS_H = 6.0;
export const MOST_ARRIVALS_TILL_H = 66.0;

const STEP = 0x6d2b79f5;
const TINY = 1e-14;

export type Lines = "one" | "each";

export interface Shop {
  /** λ: customers an hour, all the tills together. */
  arrivals_h: number;
  tills: number;
  lines: Lines;
  /** Whether customers and service come by chance, or by the clock. */
  chance: boolean;
}

export interface QueueFigures {
  busy: number;
  spare_min_h: number;
  must_wait: number;
  /** The long-run means; null where the queue grows without end. */
  people: number | null;
  waiting: number | null;
  wait_min: number | null;
  stay_min: number | null;
}

/** Refuses what the engine's `Shop` refuses. */
function checkShop({ arrivals_h, tills, lines }: Shop): void {
  if (!(Number.isInteger(tills) && tills >= 1 && tills <= MOST_TILLS))
    throw new RangeError(`the tills are 1 to ${MOST_TILLS}, whole`);
  if (!(arrivals_h >= LEAST_ARRIVALS_H && arrivals_h <= MOST_ARRIVALS_TILL_H * tills))
    throw new RangeError(`the customers are ${LEAST_ARRIVALS_H} to ${MOST_ARRIVALS_TILL_H} a till and hour`);
  if (lines !== "one" && lines !== "each") throw new RangeError("the lines are 'one' or 'each'");
}

/** The chance that all `tills` are busy at a load of `load` tills' work. */
function erlangC(tills: number, load: number): number {
  let blocked = 1;
  for (let k = 1; k <= tills; k++) blocked = (load * blocked) / (k + load * blocked);
  const busy = load / tills;
  return blocked / (1 - busy * (1 - blocked));
}

/** People at one till, customers and service by chance: ρ/(1 − ρ). */
export function chancePeople(busy: number): number {
  if (!(busy >= 0 && busy < 1)) throw new RangeError("a till has a mean only while it is busy less than all its time");
  return busy / (1 - busy);
}

/** People at one till, every service of the same length: ρ + ρ²/(2·(1 − ρ)). */
export const evenPeople = (busy: number): number => busy + (busy * chancePeople(busy)) / 2;

/** The long run's means for `shop`. */
export function figures(shop: Shop): QueueFigures {
  checkShop(shop);
  const perMin = shop.arrivals_h / 60;
  const load = perMin * SERVICE_MIN;
  const busy = load / shop.tills;
  const spare_min_h = 60 * Math.max(0, 1 - busy);
  if (busy > 1 || (shop.chance && busy >= 1))
    return { busy, spare_min_h, must_wait: 1, people: null, waiting: null, wait_min: null, stay_min: null };
  if (!shop.chance)
    return { busy, spare_min_h, must_wait: 0, people: load, waiting: 0, wait_min: 0, stay_min: SERVICE_MIN };
  const must_wait = shop.lines === "each" ? busy : erlangC(shop.tills, load);
  const servedBy = shop.lines === "each" ? 1 : shop.tills;
  const wait_min = (must_wait * SERVICE_MIN) / (servedBy * (1 - busy));
  const waiting = perMin * wait_min;
  return { busy, spare_min_h, must_wait, people: waiting + load, waiting, wait_min, stay_min: wait_min + SERVICE_MIN };
}

/** Minutes since opening: come, served from, gone; and at which till. */
export interface Customer {
  came: number;
  served: number;
  gone: number;
  till: number;
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Everybody who comes in the ten hours, in the order they come. */
export function day(shop: Shop, seed: number): Customer[] {
  checkShop(shop);
  const perMin = shop.arrivals_h / 60;
  const free = Array.from({ length: shop.tills }, () => 0);
  const out: Customer[] = [];
  let now = 0;
  for (let k = 0; ; k++) {
    let takes = SERVICE_MIN;
    let line = k % shop.tills;
    if (shop.chance) {
      now += -Math.log(1 - draw(seed, 3 * k)) / perMin;
      takes = -Math.log(1 - draw(seed, 3 * k + 1)) * SERVICE_MIN;
      line = Math.floor(draw(seed, 3 * k + 2) * shop.tills);
    } else now = (k + 1) / perMin;
    if (now >= DAY_MIN) return out;
    const till = shop.lines === "each" ? line : free.indexOf(Math.min(...free));
    const served = Math.max(now, free[till]);
    free[till] = served + takes;
    out.push({ came: now, served, gone: free[till], till });
  }
}

/** How many are at the tills over the day: every time it changes and the number from then on. */
export function steps(customers: readonly Customer[]): [number, number][] {
  const changes = customers.flatMap((c): [number, number][] =>
    c.gone < DAY_MIN
      ? [
          [c.came, 1],
          [c.gone, -1],
        ]
      : [[c.came, 1]],
  );
  changes.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let there = 0;
  return [[0, 0], ...changes.map(([minute, change]): [number, number] => [minute, (there += change)])];
}

export interface SoFar {
  people: number;
  wait_min: number | null;
  came: number;
}

/** What the day comes to by `minute`. */
export function soFar(customers: readonly Customer[], minute: number): SoFar {
  if (!(minute >= 0 && minute <= DAY_MIN)) throw new RangeError(`the day runs from naught to ${DAY_MIN} minutes`);
  let [stood, waited, served, came] = [0, 0, 0, 0];
  for (const c of customers) {
    if (c.came > minute) break;
    came += 1;
    stood += Math.min(c.gone, minute) - c.came;
    if (c.served <= minute) {
      served += 1;
      waited += c.served - c.came;
    }
  }
  return { people: minute > 0 ? stood / minute : 0, wait_min: served ? waited / served : null, came };
}

/** The mean number of people after 0 to `jumps` jumps of the chain, from an empty shop. */
function jumpMeans(come: number, tills: number, jumps: number): number[] {
  const total = come + tills;
  let p = [1];
  const means = [0];
  for (let j = 0; j < jumps; j++) {
    const after = new Array<number>(p.length + 1).fill(0);
    for (let n = 0; n < p.length; n++) {
      const leave = Math.min(n, tills);
      after[n + 1] += (p[n] * come) / total;
      after[n] += (p[n] * (tills - leave)) / total;
      if (n) after[n - 1] += (p[n] * leave) / total;
    }
    if (after[after.length - 1] < TINY) after.pop();
    p = after;
    let mean = 0;
    for (let n = 1; n < p.length; n++) mean += n * p[n];
    means.push(mean);
  }
  return means;
}

/** The mean of `values[k]` for a Poisson-distributed `k`, from its likeliest outwards. */
function poissonMean(values: readonly number[], mean: number): number {
  const mode = Math.floor(mean);
  let [weight, total, out] = [1, 1, values[mode]];
  for (let k = mode; k + 1 < values.length && weight > TINY;) {
    k += 1;
    weight *= mean / k;
    total += weight;
    out += weight * values[k];
  }
  weight = 1;
  for (let k = mode; k > 0 && weight > TINY;) {
    weight *= k / mean;
    k -= 1;
    total += weight;
    out += weight * values[k];
  }
  return out / total;
}

/** The mean number of people every ten minutes from opening to closing, over all days there could be. */
export function course(shop: Shop): number[] {
  checkShop(shop);
  if (!shop.chance) throw new RangeError("by the clock every day is the same");
  const several = shop.lines === "each" ? shop.tills : 1;
  const tills = shop.tills / several;
  const come = ((shop.arrivals_h / 60) * SERVICE_MIN) / several;
  const rate = (come + tills) / SERVICE_MIN;
  const most = rate * DAY_MIN;
  const means = jumpMeans(come, tills, Math.ceil(most + 9 * Math.sqrt(most) + 30));
  return Array.from(
    { length: Math.round(DAY_MIN / COURSE_STEP_MIN) + 1 },
    (_, k) => several * poissonMean(means, rate * COURSE_STEP_MIN * k),
  );
}
