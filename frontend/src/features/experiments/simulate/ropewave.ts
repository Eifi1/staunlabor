/**
 * The wave at the rope's end, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/rope_reflection.py` (the hump going out and coming back, the rope's height anywhere
 * and the page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the hump runs along the rope and the reader moves the sliders, and the drawing follows at once. Closed forms, no
 * time loop. A change to the model is made in Python first.
 */

export const LENGTH_M = 6.0;
export const HEIGHT_M = 0.1;
export const ENDS = ["wall", "ring", "rope"] as const;
export type End = (typeof ENDS)[number];

/** The settings' ends, as the engine's `BOUNDS`. */
export const BOUNDS: Record<Exclude<keyof Setup, "end">, [number, number]> = {
  tension_n: [5, 20],
  rope_g_m: [50, 200],
  second_g_m: [5, 5000],
  flick_s: [0.1, 0.2],
};

/** The engine's `Setup`: what the rope ends at, the pull, both ropes' mass a metre, and how long the flick takes. */
export interface Setup {
  end: End;
  tension_n: number;
  rope_g_m: number;
  second_g_m: number;
  flick_s: number;
}

/** The engine's `RopeFigures`. */
export interface RopeFigures {
  speed_m_s: number;
  second_m_s: number | null;
  back: number;
  on: number | null;
  energy_back: number;
  energy_on: number;
  arrive_s: number;
  turned_s: number;
  home_s: number;
  hump_m: number;
  second_hump_m: number | null;
  end_m: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!ENDS.includes(setup.end)) throw new Error("the rope ends at a wall, a ring or a second rope");
  for (const name of Object.keys(BOUNDS) as (keyof typeof BOUNDS)[]) {
    const [low, high] = BOUNDS[name];
    const value = setup[name];
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
}

const speedMS = (tensionN: number, gM: number) => Math.sqrt(tensionN / (gM / 1000));

function returned(setup: Setup): number {
  if (setup.end === "wall") return -1;
  if (setup.end === "ring") return 1;
  const first = speedMS(setup.tension_n, setup.rope_g_m);
  const second = speedMS(setup.tension_n, setup.second_g_m);
  return (second - first) / (second + first);
}

function flickM(setup: Setup, sinceS: number): number {
  if (!(sinceS > 0 && sinceS < setup.flick_s)) return 0;
  return HEIGHT_M * Math.sin((Math.PI * sinceS) / setup.flick_s) ** 2;
}

/** The wave going out and the one coming back, `xM` from the hand, each as if it ran on through the end. */
export function wavesM(setup: Setup, xM: number, tS: number): [number, number] {
  const v = speedMS(setup.tension_n, setup.rope_g_m);
  return [flickM(setup, tS - xM / v), returned(setup) * flickM(setup, tS - (2 * LENGTH_M - xM) / v)];
}

/** The rope's height `xM` from the hand `tS` after the flick began; past the end the second rope's, or naught. */
export function displacementM(setup: Setup, xM: number, tS: number): number {
  if (!(Number.isFinite(xM) && xM >= 0 && Number.isFinite(tS) && tS >= 0)) {
    throw new Error("a place on the rope and a time are naught or more");
  }
  if (xM <= LENGTH_M) {
    const [forth, back] = wavesM(setup, xM, tS);
    return forth + back;
  }
  if (setup.end !== "rope") return 0;
  const arrive = LENGTH_M / speedMS(setup.tension_n, setup.rope_g_m);
  const on = 1 + returned(setup);
  return on * flickM(setup, tS - arrive - (xM - LENGTH_M) / speedMS(setup.tension_n, setup.second_g_m));
}

/** The page's numbers for `setup`. */
export function figures(setup: Setup): RopeFigures {
  checkSetup(setup);
  const v = speedMS(setup.tension_n, setup.rope_g_m);
  const second = setup.end === "rope" ? speedMS(setup.tension_n, setup.second_g_m) : null;
  const r = returned(setup);
  const arrive = LENGTH_M / v;
  return {
    speed_m_s: v,
    second_m_s: second,
    back: r,
    on: second === null ? null : 1 + r,
    energy_back: r * r,
    energy_on: second === null ? 0 : ((1 + r) ** 2 * v) / second,
    arrive_s: arrive,
    turned_s: arrive + setup.flick_s,
    home_s: 2 * arrive,
    hump_m: v * setup.flick_s,
    second_hump_m: second === null ? null : second * setup.flick_s,
    end_m: (1 + r) * HEIGHT_M,
  };
}
