/**
 * Three views of one heart, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/electrocardiogram.py` — the beat's arrow out of six bell curves, the
 * potentials it makes at two arms and a leg, the three leads between them however the cables are plugged, and the
 * page's figures with the direction read back from two leads — held to it by `simulate.test.ts`.
 *
 * Why here: the arrow turns and grows with every frame, and the curves follow the slider at once. Closed forms, no
 * time loop. A change to the model is made in Python first.
 */

export type Cables = "right" | "arms" | "right_leg" | "left_leg";

/** Which limb each cable (right arm, left arm, leg) hangs on: 0 the right arm, 1 the left arm, 2 the left leg. */
export const PLUGS: Record<Cables, readonly [number, number, number]> = {
  right: [0, 1, 2],
  arms: [1, 0, 2],
  right_leg: [2, 1, 0],
  left_leg: [0, 2, 1],
};
export const CORNERS_DEG = [-150, -30, 90] as const;
export const BEAT_MS = 1000;
/** Each wave's middle, ms, width, ms, size, mV, and direction, degrees, before the beat is turned. */
export const WAVES: readonly (readonly [number, number, number, number])[] = [
  [110, 20, 0.15, 60],
  [230, 8, 0.25, 180],
  [252, 10, 1.2, 75],
  [272, 10, 0.55, 10],
  [292, 8, 0.3, -100],
  [500, 45, 0.3, 55],
];
export const SPIKE = [1, 5] as const;
export const SPIKE_SHARE = 0.05;

/** The engine's `Setup`: the arrow's mean direction, degrees, and how the cables are plugged. */
export interface Setup {
  axis_deg: number;
  cables: Cables;
}

/** The leads I, II and III. */
export type Leads = [number, number, number];
/** To the person's left and down to the feet, mV. */
export type Arrow = [number, number];

/** The engine's `Figures`. */
export interface EcgFigures {
  shares: Leads;
  read_deg: number;
  off_deg: number;
  longest_mv: number;
  longest_ms: number;
  spike_ms: number;
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!(Number.isFinite(setup.axis_deg) && setup.axis_deg >= -180 && setup.axis_deg <= 180)) {
    throw new Error("the direction is -180 to 180 degrees");
  }
  if (!Object.hasOwn(PLUGS, setup.cables)) throw new Error(`the cables one of ${Object.keys(PLUGS).join(", ")}`);
}

function sum(tMs: number, first: number, last: number): Arrow {
  let [x, y] = [0, 0];
  for (const [middle, width, size, direction] of WAVES.slice(first, last)) {
    const now = size * Math.exp(-0.5 * ((tMs - middle) / width) ** 2);
    x += now * Math.cos(radians(direction));
    y += now * Math.sin(radians(direction));
  }
  return [x, y];
}

function whole(): Arrow {
  let [x, y] = [0, 0];
  for (const [, width, size, direction] of WAVES.slice(SPIKE[0], SPIKE[1])) {
    const area = size * width * Math.sqrt(2 * Math.PI);
    x += area * Math.cos(radians(direction));
    y += area * Math.sin(radians(direction));
  }
  return [x, y];
}

function turned(setup: Setup, [x, y]: Arrow): Arrow {
  const [wx, wy] = whole();
  const turn = radians(setup.axis_deg) - Math.atan2(wy, wx);
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return [c * x - s * y, s * x + c * y];
}

export function arrow(setup: Setup, tMs: number): Arrow {
  checkSetup(setup);
  if (!(Number.isFinite(tMs) && tMs >= 0 && tMs <= BEAT_MS)) throw new Error(`a beat lasts ${BEAT_MS} ms`);
  return turned(setup, sum(tMs, 0, WAVES.length));
}

function potentialsOf([x, y]: Arrow): Leads {
  const at = (corner: number) => (x * Math.cos(radians(corner)) + y * Math.sin(radians(corner))) / Math.sqrt(3);
  return [at(CORNERS_DEG[0]), at(CORNERS_DEG[1]), at(CORNERS_DEG[2])];
}

function leadsOf(setup: Setup, now: Arrow): Leads {
  const limbs = potentialsOf(now);
  const [right, left, leg] = PLUGS[setup.cables].map((limb) => limbs[limb]);
  return [left - right, leg - right, leg - left];
}

/** The potential at the right arm, the left arm and the left leg, mV, whatever cable hangs there. */
export function potentials(setup: Setup, tMs: number): Leads {
  return potentialsOf(arrow(setup, tMs));
}

/** What the leads I, II and III show, mV. */
export function leads(setup: Setup, tMs: number): Leads {
  return leadsOf(setup, arrow(setup, tMs));
}

/** Each lead's spike, up less down over its whole time, as a share of what a lead along the mean direction shows. */
export function shares(setup: Setup): Leads {
  checkSetup(setup);
  const all = whole();
  const size = Math.hypot(...all);
  const [one, two, three] = leadsOf(setup, turned(setup, all));
  return [one / size, two / size, three / size];
}

function readDeg(one: number, two: number): number {
  const read = (Math.atan2(2 * two - one, Math.sqrt(3) * one) * 180) / Math.PI;
  return read <= -180 + 1e-9 ? read + 360 : read;
}

export function figures(setup: Setup): EcgFigures {
  const seen = shares(setup);
  const read = readDeg(seen[0], seen[1]);
  const lengths = Array.from({ length: BEAT_MS + 1 }, (_, t) => Math.hypot(...sum(t, SPIKE[0], SPIKE[1])));
  const longest = Math.max(...lengths);
  // As Python's %, whose rest is never negative.
  const round = (((read - setup.axis_deg + 180) % 360) + 360) % 360;
  return {
    shares: seen,
    read_deg: read,
    off_deg: Math.abs(round - 180),
    longest_mv: longest,
    longest_ms: lengths.indexOf(longest),
    spike_ms: lengths.filter((length) => length > SPIKE_SHARE * longest).length,
  };
}
