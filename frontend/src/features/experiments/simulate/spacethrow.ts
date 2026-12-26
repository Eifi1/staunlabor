/**
 * Throwing to get about in space, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/space_throw.py`, held to it by `simulate.test.ts`: what each throw gives, where the
 * astronaut and the thrown tools are at any moment, and the page's figures.
 *
 * Why here: they are drawn at every frame and answer the sliders at once. Straight lines from throw to throw, no time loop.
 * Not ported: the page's start, which comes with the defaults. A change to the model is made in Python first.
 */

export const ASTRONAUT_KG = [80, 300] as const;
export const TOOL_KG = [0.5, 20] as const;
export const TOOLS = [1, 10] as const;
export const THROW_M_S = [1, 10] as const;
export const DRIFT_M_S = [0, 0.8] as const;
export const GAP_M = [5, 200] as const;
export const THROW_EVERY_S = 10;
export const AIR_S = 1800;
const WATCH_S = 60;
export const STILL_M_S = 1e-9;

/** The engine's `Setup`: the astronaut in her suit, one tool, how many, the throw, the drift, the gap, which way she throws. */
export interface Setup {
  astronaut_kg: number;
  tool_kg: number;
  tools: number;
  throw_m_s: number;
  drift_m_s: number;
  gap_m: number;
  way: "away" | "towards";
}

/** The engine's `Place`: how far from the ship, how fast towards it, the tools thrown and how far each is from the ship. */
export interface Place {
  gap_m: number;
  home_m_s: number;
  thrown: number;
  tools_m: number[];
}

/** The engine's `SpaceThrowFigures`. */
export interface SpaceThrowFigures {
  first_m_s: number;
  gain_m_s: number;
  bundle_m_s: number;
  same_work_m_s: number;
  limit_m_s: number;
  home_m_s: number;
  turned_by: number | null;
  home_s: number | null;
  farthest_m: number;
  run_s: number;
}

function between(value: number, [low, high]: readonly [number, number], says: string): void {
  if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(says);
}

/** The engine's bounds, which its `Setup` checks as it is made. */
function checkSetup(setup: Setup): void {
  between(setup.astronaut_kg, ASTRONAUT_KG, "the astronaut in her suit has 80 to 300 kg");
  between(setup.tool_kg, TOOL_KG, "a tool has 0.5 to 20 kg");
  between(setup.tools, TOOLS, "there are 1 to 10 tools");
  if (!Number.isInteger(setup.tools)) throw new Error("the number of tools is whole");
  between(setup.throw_m_s, THROW_M_S, "a tool is thrown at 1 to 10 m/s");
  between(setup.drift_m_s, DRIFT_M_S, "the drift is 0 to 0.8 m/s");
  between(setup.gap_m, GAP_M, "the ship is 5 to 200 m away");
}

/** `Σ u·m/(M − k·m)`: what so many throws one after the other give, m/s, `M` the mass before the first. */
function gained(total: number, tool: number, tools: number, speed: number): number {
  let sum = 0;
  for (let k = 0; k < tools; k += 1) sum += (speed * tool) / (total - k * tool);
  return sum;
}

/** Her speed towards the ship after so many throws. */
function homeMS(setup: Setup, thrown: number): number {
  const total = setup.astronaut_kg + setup.tools * setup.tool_kg;
  const gain = gained(total, setup.tool_kg, thrown, setup.throw_m_s);
  return (setup.way === "away" ? gain : -gain) - setup.drift_m_s;
}

/** Where she and the thrown tools are, `seconds` after the first throw. */
export function place(setup: Setup, seconds: number): Place {
  if (!(Number.isFinite(seconds) && seconds >= 0)) {
    throw new Error("the time is a number, and not before the first throw");
  }
  let [gap, home, thrown] = [setup.gap_m, -setup.drift_m_s, 0];
  const tools: number[] = [];
  while (thrown < setup.tools && thrown * THROW_EVERY_S <= seconds) {
    const start = thrown * THROW_EVERY_S;
    if (thrown > 0) gap -= home * THROW_EVERY_S;
    thrown += 1;
    home = homeMS(setup, thrown);
    const leaves = (setup.way === "away" ? setup.throw_m_s : -setup.throw_m_s) - home;
    tools.push(gap + leaves * (seconds - start));
  }
  return {
    gap_m: gap - home * (seconds - (thrown - 1) * THROW_EVERY_S),
    home_m_s: home,
    thrown,
    tools_m: tools,
  };
}

/** When she reaches the ship: in the first stretch between two throws, or after the last, that takes her there. */
function homeS(setup: Setup): number | null {
  for (let thrown = 1; thrown <= setup.tools; thrown += 1) {
    const start = (thrown - 1) * THROW_EVERY_S;
    const at = place(setup, start);
    if (at.home_m_s <= STILL_M_S) continue;
    const there = at.gap_m / at.home_m_s;
    if (thrown === setup.tools || there <= THROW_EVERY_S) return start + there;
  }
  return null;
}

/** The page's numbers for one setup. */
export function figures(setup: Setup): SpaceThrowFigures {
  checkSetup(setup);
  const { tool_kg: tool, tools, throw_m_s: u } = setup;
  const bundle = tools * tool;
  const total = setup.astronaut_kg + bundle;
  const slower = Math.sqrt((tool * (total - tool)) / (bundle * (total - bundle)));
  const home = homeS(setup);
  const last = (tools - 1) * THROW_EVERY_S;
  const run = home === null ? last + WATCH_S : Math.min(home, AIR_S);
  const throws = Array.from({ length: tools }, (_, k) => k + 1);
  const moments = throws.map((k) => (k - 1) * THROW_EVERY_S).filter((t) => t < run);
  return {
    first_m_s: (u * tool) / total,
    gain_m_s: gained(total, tool, tools, u),
    bundle_m_s: (u * bundle) / total,
    same_work_m_s: (u * slower * bundle) / total,
    limit_m_s: u * Math.log(total / setup.astronaut_kg),
    home_m_s: homeMS(setup, tools),
    turned_by: throws.find((k) => homeMS(setup, k) > STILL_M_S) ?? null,
    home_s: home,
    farthest_m: Math.max(setup.gap_m, ...[...moments, run].map((t) => place(setup, t).gap_m)),
    run_s: run,
  };
}
