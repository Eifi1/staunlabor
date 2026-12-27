/**
 * Stand on the right, walk on the left?, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/escalator_flow.py` —
 * what each side of an escalator carries, what it clears with a walking side and with everyone standing, who waits how long, and who is up at
 * a given time — held to it by `simulate.test.ts`.
 *
 * Why here: two crowds board before the reader's eyes, and the sliders change them as they do. Closed forms, no time loop. A change to the
 * model is made in Python first.
 */

const STEP_M = 0.4;
const WALK_STEPS = 3;
const SLOPE_DEG = 30.0;
export const PEOPLE = [10, 1000] as const;
export const RISE_M = [10.0, 30.0] as const;
export const BELT_M_S = [0.5, 0.75] as const;
export const WALK_M_S = [0.3, 0.8] as const;
export const STAND_STEPS = [1.5, 3.0] as const;
const CURVE = 101;

export type Queue = "mixed" | "sorted";

/** The engine's `Setup`: the crowd, the share that walks, how it queues, the height, both speeds, the steps a standing person takes up. */
export interface Setup {
  people: number;
  share: number;
  queue: Queue;
  rise_m: number;
  belt_m_s: number;
  walk_m_s: number;
  stand_steps: number;
}

/** The engine's `Lane`: so many get on, one every so many seconds, at this speed, for so long. */
export interface Lane {
  people: number;
  every_s: number;
  speed_m_s: number;
  ride_s: number;
}

/** The engine's `Moment`: who waits and who is up, with a walking side and with everyone standing. */
interface Moment {
  keep_standing: number;
  keep_walking: number;
  keep_up: number;
  all_waiting: number;
  all_up: number;
}

/** The engine's `EscalatorFigures`: people a minute, seconds, and the crowds from which standing is quicker. */
export interface EscalatorFigures {
  stand_min: number;
  walk_min: number;
  keep_min: number;
  all_min: number;
  right_min: number;
  left_min: number;
  best_share: number;
  best_min: number;
  pays_to: number | null;
  keep_s: number;
  all_s: number;
  ride_s: number;
  walk_s: number;
  own_m: number;
  stander_s: number | null;
  walker_s: number | null;
  mean_s: number;
  standing_s: number;
  mean_from: number | null;
  walkers_from: number | null;
}

const within = (value: number, [lo, hi]: readonly [number, number]) =>
  Number.isFinite(value) && lo <= value && value <= hi;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!Number.isInteger(s.people) || !within(s.people, PEOPLE)) throw new Error("a crowd is 10 to 1000 whole people");
  if (!within(s.share, [0, 1])) throw new Error("the share that walks is 0 to 1");
  if (s.queue !== "mixed" && s.queue !== "sorted") throw new Error("the crowd is mixed or sorted");
  if (!within(s.rise_m, RISE_M)) throw new Error("the escalator is 10 to 30 m high");
  if (!within(s.belt_m_s, BELT_M_S)) throw new Error("the escalator runs at 0.5 to 0.75 m/s");
  if (!within(s.walk_m_s, WALK_M_S)) throw new Error("a walker adds 0.3 to 0.8 m/s");
  if (!within(s.stand_steps, STAND_STEPS)) throw new Error("a standing person takes up 1.5 to 3 steps");
}

function standMin(s: Setup): number {
  return (60 * s.belt_m_s) / (STEP_M * s.stand_steps);
}

function walkMin(s: Setup): number {
  return (60 * (s.belt_m_s + s.walk_m_s)) / (STEP_M * WALK_STEPS);
}

function keepMin(s: Setup): number {
  const right = s.share < 1 ? standMin(s) / (1 - s.share) : Infinity;
  const left = s.share > 0 ? walkMin(s) / s.share : Infinity;
  return Math.min(right, left);
}

/** What an escalator with a walking side clears a minute, from nobody walking to everybody. */
export function curve(s: Setup): number[] {
  checkSetup(s);
  return Array.from({ length: CURVE }, (_, i) => keepMin({ ...s, share: i / (CURVE - 1) }));
}

/** The way up, standing and walking, s. */
function rides(s: Setup): [number, number] {
  const length = s.rise_m / Math.sin((SLOPE_DEG * Math.PI) / 180);
  return [length / s.belt_m_s, length / (s.belt_m_s + s.walk_m_s)];
}

/** The mean wait of those who stand and those who walk, s for every person in the crowd. */
function waits(s: Setup): [number, number] {
  if (s.queue === "mixed") return [30 / keepMin(s), 30 / keepMin(s)];
  return [(30 * (1 - s.share)) / standMin(s), (30 * s.share) / walkMin(s)];
}

/** The standing and the walking side, then both sides with everyone standing. */
export function lanes(s: Setup): [Lane, Lane, Lane, Lane] {
  checkSetup(s);
  const walkers = Math.floor(s.share * s.people + 0.5);
  const standers = s.people - walkers;
  const [ride, walk] = rides(s);
  const [standWait, walkWait] = waits(s);
  const all = (people: number): Lane => ({
    people,
    every_s: 60 / standMin(s),
    speed_m_s: s.belt_m_s,
    ride_s: ride,
  });
  return [
    {
      people: standers,
      every_s: (2 * standWait * s.people) / Math.max(1, standers),
      speed_m_s: s.belt_m_s,
      ride_s: ride,
    },
    {
      people: walkers,
      every_s: (2 * walkWait * s.people) / Math.max(1, walkers),
      speed_m_s: s.belt_m_s + s.walk_m_s,
      ride_s: walk,
    },
    all(Math.floor((s.people + 1) / 2)),
    all(Math.floor(s.people / 2)),
  ];
}

/** How many have got on by then, the first after half a gap. */
function boarded(lane: Lane, timeS: number): number {
  if (lane.people === 0) return 0;
  return Math.min(lane.people, Math.max(0, Math.floor(timeS / lane.every_s + 0.5)));
}

/** Who waits and who is up `timeS` after the crowd came. */
export function moment(s: Setup, timeS: number): Moment {
  if (!(Number.isFinite(timeS) && timeS >= 0)) throw new Error("the time is naught or more");
  const sides = lanes(s);
  const waiting = sides.map((lane) => lane.people - boarded(lane, timeS));
  const up = sides.map((lane) => boarded(lane, timeS - lane.ride_s));
  return {
    keep_standing: waiting[0],
    keep_walking: waiting[1],
    keep_up: up[0] + up[1],
    all_waiting: waiting[2] + waiting[3],
    all_up: up[2] + up[3],
  };
}

/** The crowd whose longer wait, `moreS` a person, eats up `savedS` on the way; null if the wait is no longer. */
const crowdFrom = (savedS: number, moreS: number) => (moreS > 1e-12 ? savedS / moreS : null);

/** The page's numbers. */
export function figures(s: Setup): EscalatorFigures {
  checkSetup(s);
  const stand = standMin(s);
  const walk = walkMin(s);
  const keep = keepMin(s);
  const [rideS, walkS] = rides(s);
  const [standWait, walkWait] = waits(s);
  const meanWait = (1 - s.share) * standWait + s.share * walkWait;
  const allWait = 15 / stand;
  const saved = rideS - walkS;
  return {
    stand_min: stand,
    walk_min: walk,
    keep_min: keep,
    all_min: 2 * stand,
    right_min: keep * (1 - s.share),
    left_min: keep * s.share,
    best_share: walk / (stand + walk),
    best_min: stand + walk,
    pays_to: walk > stand ? walk / (2 * stand) : null,
    keep_s: (60 * s.people) / keep,
    all_s: (30 * s.people) / stand,
    ride_s: rideS,
    walk_s: walkS,
    own_m: (s.rise_m * s.walk_m_s) / (s.belt_m_s + s.walk_m_s),
    stander_s: s.share < 1 ? standWait * s.people + rideS : null,
    walker_s: s.share > 0 ? walkWait * s.people + walkS : null,
    mean_s: meanWait * s.people + rideS - s.share * saved,
    standing_s: allWait * s.people + rideS,
    mean_from: crowdFrom(s.share * saved, meanWait - allWait),
    walkers_from: s.share > 0 ? crowdFrom(saved, walkWait - allWait) : null,
  };
}
