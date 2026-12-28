/**
 * The shortest network, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/steiner_tree.py`: the road that joins four
 * towns at a rectangle's corners over two crossings, the pull at them, the film that moves them to their rest, and the number of ways to join many
 * towns; held to it by `simulate.test.ts`.
 *
 * Why here: the map and the chart follow the sliders and the film at every frame. A change to the model is made in Python first.
 */

export type Way = "across" | "up";
export const WAYS: readonly Way[] = ["across", "up"];
export const SIDE_KM: readonly [number, number] = [50, 150];
const PACE_KM_S = 100;
const STEP_S = 0.01;
const NEAR_KM = 0.05;
const LONGEST_S = 60;
const MOST_TOWNS = 12;

/** The engine's `Setup`. */
export interface Setup {
  width: number;
  height: number;
  way: Way;
  gap: number;
}

/** The engine's `NetworkFigures`. */
export interface NetworkFigures {
  length_km: number;
  angle_deg: number;
  pull: number;
  rest_km: number | null;
  sides_km: number;
  cross_km: number;
  shortest_km: number;
}

/** The side along the road between the crossings, and the one across it. */
function sides(s: Setup): readonly [number, number] {
  return s.way === "across" ? [s.width, s.height] : [s.height, s.width];
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!WAYS.includes(s.way)) throw new Error(`the way is one of ${WAYS.join(", ")}`);
  for (const name of ["width", "height"] as const) {
    if (!(s[name] >= SIDE_KM[0] && s[name] <= SIDE_KM[1])) {
      throw new Error(`${name} must be ${SIDE_KM[0]} to ${SIDE_KM[1]} km`);
    }
  }
  if (!(s.gap >= 0 && s.gap <= sides(s)[0])) throw new Error("the crossings lie between the towns");
}

function pullOf(s: Setup): number {
  const [along, across] = sides(s);
  return (2 * (along - s.gap)) / Math.hypot(along - s.gap, across) - 1;
}

function restKm(s: Setup): number | null {
  const [along, across] = sides(s);
  const rest = along - across / Math.sqrt(3);
  return rest > 0 ? rest : null;
}

/** The network as it stands, and what the others would take. */
export function figures(s: Setup): NetworkFigures {
  checkSetup(s);
  const [along, across] = sides(s);
  const [longer, shorter] = [Math.max(along, across), Math.min(along, across)];
  return {
    length_km: s.gap + 2 * Math.hypot(along - s.gap, across),
    angle_deg: (2 * Math.atan2(across, along - s.gap) * 180) / Math.PI,
    pull: pullOf(s),
    rest_km: restKm(s),
    sides_km: longer + 2 * shorter,
    cross_km: 2 * Math.hypot(along, across),
    shortest_km: longer + Math.sqrt(3) * shorter,
  };
}

/** One step of the film: apart or together by the pull; met and still pulled together, it parts the other way. */
function step(s: Setup, dt: number): Setup {
  const rest = restKm(s);
  if (rest !== null && Math.abs(s.gap - rest) <= NEAR_KM) return { ...s, gap: rest };
  const pull = pullOf(s);
  if (s.gap === 0 && pull <= 0) return { ...s, way: s.way === "across" ? "up" : "across" };
  return { ...s, gap: Math.min(sides(s)[0], Math.max(0, s.gap + PACE_KM_S * pull * dt)) };
}

/** The network after the film has pulled at its crossings for so long. */
export function film(s: Setup, seconds: number): Setup {
  checkSetup(s);
  if (!(seconds >= 0 && seconds <= LONGEST_S)) throw new Error(`the film is watched for 0 to ${LONGEST_S} s`);
  const steps = Math.ceil(seconds / STEP_S);
  let now = s;
  for (let i = 0; i < steps; i += 1) now = step(now, seconds / steps);
  return now;
}

/** How many ways there are to join so many towns with two crossings fewer, three roads at each: (2n − 5)!!. */
export function wirings(towns: number): number {
  if (!(Number.isInteger(towns) && towns >= 3 && towns <= MOST_TOWNS)) throw new Error(`3 to ${MOST_TOWNS} towns`);
  let ways = 1;
  for (let odd = 3; odd <= 2 * towns - 5; odd += 2) ways *= odd;
  return ways;
}
