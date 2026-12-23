/**
 * Three gears in one hub, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/planetary_gear.py` — the ring's teeth,
 * the speeds of sun, carrier and ring with one of them held, a planet's spin,
 * the torques, where the planets fit, and the angles that keep every tooth in a
 * gap — held to it by `simulate.test.ts`.
 *
 * Why here: the wheels turn at 60 frames a second and answer every choice at
 * once. Closed forms, no time loop. Not ported: the hub's three gears, which
 * the page's buttons set (`planetary-page.tsx`) and the cases hold. A change to
 * the model is made in Python first.
 */

export type Part = "sun" | "carrier" | "ring";

export const PARTS: readonly Part[] = ["sun", "carrier", "ring"];
export const SUN_TEETH = [12, 40] as const;
export const PLANET_TEETH = [12, 30] as const;
export const MOST_PLANETS = 8;
export const LEAST_PLANETS = 2;
export const TIP_MODULES = 2;
/** A three-speed hub's gears: held, driver, output. */
export const GEARS: Readonly<Record<"low" | "middle" | "high", readonly [Part, Part, Part]>> = {
  low: ["sun", "ring", "carrier"],
  middle: ["sun", "ring", "ring"],
  high: ["sun", "carrier", "ring"],
};

/** The engine's `Gear`: teeth of sun and planet, how many planets, and the parts' roles. */
export interface Gear {
  sun: number;
  planet: number;
  planets: number;
  held: Part;
  driver: Part;
  output: Part;
}

/** The engine's `PlanetaryFigures`. */
export interface PlanetaryFigures {
  ring: number;
  sun_turns: number;
  carrier_turns: number;
  ring_turns: number;
  spin: number;
  ratio: number;
  torque: number;
  hold: number;
  even: boolean;
  clear: boolean;
  most_planets: number;
}

export interface Angles {
  sun: number;
  carrier: number;
  ring: number;
  planets: number[];
}

function whole(what: string, n: number, lowest: number, highest: number): void {
  if (!Number.isInteger(n) || n < lowest || n > highest) throw new Error(`${what} has ${lowest} to ${highest}`);
}

/** The engine's `Gear.__post_init__`: the same bounds, the same refusals. */
function checkGear(g: Gear): void {
  whole("the sun", g.sun, SUN_TEETH[0], SUN_TEETH[1]);
  whole("a planet", g.planet, PLANET_TEETH[0], PLANET_TEETH[1]);
  whole("the carrier", g.planets, LEAST_PLANETS, MOST_PLANETS);
  if (![g.held, g.driver, g.output].every((part) => PARTS.includes(part))) {
    throw new Error("a part is the sun, the carrier or the ring");
  }
  if (g.held === g.driver || g.held === g.output) throw new Error("the part held still neither drives nor is driven");
}

const ringTeeth = (g: Pick<Gear, "sun" | "planet">): number => g.sun + 2 * g.planet;

function speeds(g: Gear): Record<Part, number> {
  const ring = ringTeeth(g);
  const w: Record<Part, number> = { sun: g.sun, carrier: -(g.sun + ring), ring };
  const third = PARTS.find((p) => p !== g.held && p !== g.driver) as Part;
  const of = (p: Part) => (p === g.held ? 0 : p === g.driver ? 1 : -w[g.driver] / w[third]);
  return { sun: of("sun"), carrier: of("carrier"), ring: of("ring") };
}

/** Where the planets stand, in steps of `1/(N_s + N_r)` of a turn. */
export function places(g: Pick<Gear, "sun" | "planet" | "planets">): number[] {
  const total = g.sun + ringTeeth(g);
  return Array.from({ length: g.planets }, (_, k) => Math.floor((2 * k * total + g.planets) / (2 * g.planets)));
}

function clear(g: Pick<Gear, "sun" | "planet" | "planets">): boolean {
  const total = g.sun + ringTeeth(g);
  const at = [...places(g), total];
  const gap = Math.min(...at.slice(1).map((b, k) => b - at[k]));
  return (g.sun + g.planet) * Math.sin((Math.PI * gap) / total) > g.planet + TIP_MODULES;
}

/** The most planets up to which every number finds room. */
export function mostPlanets(sun: number, planet: number): number {
  let n = LEAST_PLANETS;
  while (n < MOST_PLANETS && clear({ sun, planet, planets: n + 1 })) n += 1;
  return n;
}

/** The parts' angles after `turns` of the driver, every tooth in a gap. */
export function angles(g: Gear, turns: number): Angles {
  if (!Number.isFinite(turns)) throw new Error("the driver's turns are a number");
  const v = speeds(g);
  const ring = ringTeeth(g);
  const full = 2 * Math.PI;
  const sun = full * v.sun * turns;
  const carrier = full * v.carrier * turns;
  const start = (Math.PI * (g.planet % 2)) / ring;
  const planets = places(g).map((place) => {
    const at = (full * place) / (g.sun + ring);
    const rolled = (g.sun * (carrier + at - sun)) / g.planet;
    return carrier + at + Math.PI - Math.PI / g.planet + rolled;
  });
  return { sun, carrier, ring: start + full * v.ring * turns, planets };
}

/** The page's numbers for `g`. */
export function figures(g: Gear): PlanetaryFigures {
  checkGear(g);
  const v = speeds(g);
  const ring = ringTeeth(g);
  const ratio = v[g.output];
  return {
    ring,
    sun_turns: v.sun,
    carrier_turns: v.carrier,
    ring_turns: v.ring,
    spin: (g.sun * (v.carrier - v.sun)) / g.planet,
    ratio,
    torque: 1 / ratio,
    hold: 1 / ratio - 1,
    even: (g.sun + ring) % g.planets === 0,
    clear: clear(g),
    most_planets: mostPlanets(g.sun, g.planet),
  };
}
