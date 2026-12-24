/**
 * Seven bridges, one walk, in the browser: a port of
 * `backend/staunlabor/domain/experiments/euler_bridges.py` — the nets of the
 * page, how many bridges end at each place, Euler's rule, how many walks there
 * are, Hierholzer's walk and the shortest one where some bridges have to be
 * crossed twice — held to it by `simulate.test.ts`.
 *
 * Why here: every bridge built, taken away or crossed is judged at once. Whole
 * numbers throughout. A change to the model is made in Python first.
 */

export const MOST_BRIDGES = 16;

type Pair = readonly [number, number];

/** Places counted from 0, and the bridges between them; two may join the same two. */
export interface Net {
  places: number;
  bridges: readonly Pair[];
}

/** Where a walk begins and the bridges it crosses, in turn, by their place in the net. */
export interface Walk {
  start: number;
  bridges: readonly number[];
}

/** Room for two lines between any two dots; line `2k` and `2k + 1` join the same. */
function pairsOf(places: number): Pair[] {
  const pairs: Pair[] = [];
  for (let a = 0; a < places; a++) for (let b = a + 1; b < places; b++) pairs.push([a, b], [a, b]);
  return pairs;
}

/**
 * Königsberg: 0 the Altstadt on the north bank, 1 the Kneiphof, 2 the Vorstadt
 * on the south bank, 3 the Lomse. In turn: Krämer-, Schmiede-, Grüne, Köttel-,
 * Honig-, Holz-, Hohe Brücke; the Kaiserbrücke of 1905; one of ours in the west
 * and one in the east.
 */
const TOWN: readonly Pair[] = [
  [0, 1],
  [0, 1],
  [1, 2],
  [1, 2],
  [1, 3],
  [0, 3],
  [2, 3],
  [2, 3],
  [0, 2],
  [0, 3],
];

export const NETS = ["old", "today", "house", "star", "euler", "own"] as const;
export type NetName = (typeof NETS)[number];
export const PLACES: Record<NetName, number> = { old: 4, today: 4, house: 5, star: 5, euler: 6, own: 6 };
/** Where a bridge can stand, by net. */
export const SITES: Record<NetName, readonly Pair[]> = {
  old: TOWN,
  today: TOWN,
  house: pairsOf(PLACES.house),
  star: pairsOf(PLACES.star),
  euler: pairsOf(PLACES.euler),
  own: pairsOf(PLACES.own),
};
/** The sites with a bridge as the page opens a net. */
export const START: Record<NetName, readonly number[]> = {
  old: [0, 1, 2, 3, 4, 5, 6],
  today: [0, 2, 4, 5, 6],
  house: [0, 2, 4, 8, 10, 14, 16, 18],
  star: [0, 2, 4, 6, 8, 10, 12, 14, 16, 18],
  euler: [0, 2, 3, 4, 6, 7, 8, 9, 14, 16, 17, 18, 22, 24, 28],
  own: [],
};

export function netOf(name: NetName, built: readonly number[] = START[name]): Net {
  if (!NETS.includes(name)) throw new Error(`the nets are ${NETS.join(", ")}`);
  const sites = SITES[name];
  if (built.length > MOST_BRIDGES) throw new Error(`a net has at most ${MOST_BRIDGES} bridges`);
  if (!built.every((site) => site in sites) || new Set(built).size !== built.length)
    throw new Error("a bridge stands on a site of its own");
  return { places: PLACES[name], bridges: built.map((site) => sites[site]) };
}

// ── what the numbers of bridges say ──────────────────────────────────────────

const range = (n: number) => Array.from({ length: n }, (_, k) => k);

/** How many bridges end at each place. */
export const counts = (net: Net): number[] =>
  range(net.places).map((place) => net.bridges.filter((bridge) => bridge.includes(place)).length);

/** The places where an odd number of bridges ends. */
export const odd = (net: Net): number[] => counts(net).flatMap((count, place) => (count % 2 ? [place] : []));

/** Into how many parts the bridges fall; places without a bridge do not count. */
export function pieces(net: Net): number {
  let group = range(net.places);
  for (const [a, b] of net.bridges) {
    const [to, from] = [group[a], group[b]];
    group = group.map((g) => (g === from ? to : g));
  }
  return new Set(net.bridges.map(([a]) => group[a])).size;
}

/** The places from which a walk over every bridge, each once, can begin. */
export function starts(net: Net): number[] {
  const ends = odd(net);
  if (pieces(net) !== 1 || ends.length > 2) return [];
  return ends.length ? ends : counts(net).flatMap((count, place) => (count ? [place] : []));
}

// ── how many walks ───────────────────────────────────────────────────────────

/** From each place, the number of walks over every bridge, each once. */
export function ways(net: Net): number[] {
  const { places, bridges } = net;
  // In turn for every choice of bridges: over one of them first, then the ways over the others.
  const table = new Float64Array((1 << bridges.length) * places).fill(1, 0, places);
  for (let chosen = 1; chosen < 1 << bridges.length; chosen++)
    bridges.forEach(([a, b], k) => {
      if (!((chosen >> k) & 1)) return;
      const rest = (chosen ^ (1 << k)) * places;
      table[chosen * places + a] += table[rest + b];
      table[chosen * places + b] += table[rest + a];
    });
  return [...table.slice(-places)];
}

/** Every walk, from anywhere, until no unused bridge leads on: how many end after no bridge, one, … all. */
export function attempts(net: Net): number[] {
  const ends = net.bridges.map(() => 0).concat(0);
  const used = new Set<number>();
  const on = (place: number) => {
    let stuck = true;
    net.bridges.forEach(([a, b], k) => {
      if (used.has(k) || (a !== place && b !== place)) return;
      stuck = false;
      used.add(k);
      on(a + b - place);
      used.delete(k);
    });
    if (stuck) ends[used.size] += 1;
  };
  range(net.places).forEach(on);
  return ends;
}

// ── the walk ─────────────────────────────────────────────────────────────────

/** On over unused bridges until none is left, then back along the way, and further loops put in. */
function hierholzer(net: Net, start: number): Walk {
  const used = new Set<number>();
  const trail: Pair[] = [[start, -1]];
  const done: number[] = [];
  while (trail.length) {
    const [place, came] = trail[trail.length - 1];
    const bridge = net.bridges.findIndex((pair, k) => !used.has(k) && pair.includes(place));
    if (bridge < 0) {
      trail.pop();
      done.push(came);
    } else {
      used.add(bridge);
      const [a, b] = net.bridges[bridge];
      trail.push([a + b - place, bridge]);
    }
  }
  return { start, bridges: done.slice(0, -1).reverse() };
}

/** A walk over every bridge, each once, from one of {@link starts}. */
export function route(net: Net, start: number): Walk {
  if (!starts(net).includes(start)) throw new Error("no walk over every bridge begins here");
  return hierholzer(net, start);
}

/** The bridges of a shortest way from one place to another. */
function wayFrom(net: Net, a: number, b: number): readonly number[] {
  const waysTo = new Map<number, readonly number[]>([[a, []]]);
  // A map hands out what is put in while one goes through it: the queue.
  for (const [place, way] of waysTo)
    net.bridges.forEach((bridge, k) => {
      const there = bridge[0] + bridge[1] - place;
      if (bridge.includes(place) && !waysTo.has(there)) waysTo.set(there, [...way, k]);
    });
  return waysTo.get(b)!;
}

const shorter = (best: readonly number[], next: readonly number[]) => (next.length < best.length ? next : best);

/** The fewest bridges that join these places two by two. */
function paired(net: Net, places: readonly number[]): readonly number[] {
  if (!places.length) return [];
  const [first, ...others] = places;
  return others
    .map((other): readonly number[] => [
      ...wayFrom(net, first, other),
      ...paired(
        net,
        others.filter((p) => p !== other),
      ),
    ])
    .reduce(shorter);
}

/** The fewest bridges to cross a second time in a walk over all, or in a round trip. */
export function twice(net: Net, roundTrip = false): readonly number[] {
  if (pieces(net) !== 1) throw new Error("the bridges do not hang together");
  const ends = odd(net);
  if (roundTrip) return paired(net, ends);
  if (ends.length <= 2) return [];
  return ends
    .flatMap((a, i) => ends.slice(i + 1).map((b) => ends.filter((p) => p !== a && p !== b)))
    .map((rest) => paired(net, rest))
    .reduce(shorter);
}

/** How often the walker turns round on the far bank and goes back over the same bridge. */
const turns = ({ bridges }: Walk) => bridges.filter((bridge, k) => k > 0 && bridge === bridges[k - 1]).length;

/** A walk over every bridge with as few as possible crossed twice; of those found from
 *  either end the one that turns round on the spot less often. */
export function shortest(net: Net): Walk {
  const again = twice(net);
  // The second crossings first: the walk then takes them early and seldom back at once.
  const own = [...again, ...net.bridges.map((_, k) => k)];
  const whole = { places: net.places, bridges: own.map((k) => net.bridges[k]) };
  return starts(whole)
    .map((start) => ({ start, bridges: hierholzer(whole, start).bridges.map((k) => own[k]) }))
    .reduce((best, next) => (turns(next) < turns(best) ? next : best));
}
