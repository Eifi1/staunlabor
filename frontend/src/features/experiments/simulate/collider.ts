/**
 * Head-on counts for more, in the browser: a port of `backend/staunlabor/domain/experiments/collision_energy.py`, what a collision of two
 * protons leaves for new particles when one rests and when both come head-on, held to it by `simulate.test.ts`.
 *
 * Why here: the picture, the ladder and the figures follow the slider at once. Closed forms, no time loop. Not ported: how often the LHC's
 * protons meet, which only a check case reads. A change to the model is made in Python first.
 */

/** A proton's rest energy, GeV. */
const REST_GEV = 0.93827208943;
/** What two protons can make besides themselves, by its rest energy, GeV, the lightest first. */
export const MADE_GEV = {
  pion: 0.1349768,
  antiproton: 2 * REST_GEV,
  jpsi: 3.0969,
  z: 91.188,
  higgs: 125.2,
} as const;
export const BEAM_GEV: readonly [number, number] = [0.1, 10_000];
const TRACKS = 12;

export type Way = "resting" | "headon";

/** The engine's `Setup`: whether the other proton rests or comes head-on, and the kinetic energy, GeV, of each that moves. */
export interface Setup {
  way: Way;
  beam_gev: number;
}

/** The engine's `CollisionFigures`. */
export interface CollisionFigures {
  given_gev: number;
  free_gev: number;
  onward_gev: number;
  share_pct: number;
  resting_gev: number;
  headon_gev: number;
  rival_gev: number;
  half_deg: number;
  made: number;
}

function wayOk(way: Way): void {
  if (way !== "resting" && way !== "headon") throw new Error("the other proton rests or comes head-on");
}

/** The engine's `Setup.__post_init__`. */
function setupOk({ way, beam_gev }: Setup): void {
  wayOk(way);
  if (!(Number.isFinite(beam_gev) && beam_gev >= BEAM_GEV[0] && beam_gev <= BEAM_GEV[1])) {
    throw new Error(`beam_gev must be ${BEAM_GEV[0]} to ${BEAM_GEV[1]}`);
  }
}

/** The energy free for new particles, GeV. */
export function freeGev(way: Way, beamGev: number): number {
  wayOk(way);
  if (way === "headon") return 2 * beamGev;
  const twice = 2 * beamGev * REST_GEV;
  return twice / (Math.sqrt(twice + 4 * REST_GEV ** 2) + 2 * REST_GEV);
}

/** The kinetic energy, GeV, each moving proton needs so that `wantedGev` is free. */
export function beamFor(way: Way, wantedGev: number): number {
  wayOk(way);
  if (!(Number.isFinite(wantedGev) && wantedGev > 0)) throw new Error("the energy wanted must be above naught");
  return way === "headon" ? wantedGev / 2 : wantedGev ** 2 / (2 * REST_GEV) + 2 * wantedGev;
}

/** The common motion's β and γ. */
function motion({ way, beam_gev }: Setup): { beta: number; gamma: number } {
  if (way === "headon") return { beta: 0, gamma: 1 };
  const withRest = beam_gev + 2 * REST_GEV;
  return { beta: Math.sqrt(beam_gev / withRest), gamma: Math.sqrt(withRest / (2 * REST_GEV)) };
}

const degrees = (angle: number) => (angle * 180) / Math.PI;

/** The directions of the drawn fragments in the laboratory, degrees from the beam, −180 to 180. */
export function tracks(setup: Setup): number[] {
  setupOk(setup);
  const { beta, gamma } = motion(setup);
  return Array.from({ length: TRACKS }, (_, i) => {
    const angle = (2 * Math.PI * (i + 0.5)) / TRACKS;
    return degrees(Math.atan2(Math.sin(angle), gamma * (Math.cos(angle) + beta)));
  });
}

/** Everything the page says of one collision. */
export function figures(setup: Setup): CollisionFigures {
  setupOk(setup);
  const { way, beam_gev } = setup;
  const headon = way === "headon";
  const given = headon ? 2 * beam_gev : beam_gev;
  const free = freeGev(way, beam_gev);
  const { beta, gamma } = motion(setup);
  return {
    given_gev: given,
    free_gev: free,
    onward_gev: given - free,
    share_pct: (100 * free) / given,
    resting_gev: freeGev("resting", beam_gev),
    headon_gev: freeGev("headon", beam_gev),
    rival_gev: beamFor(headon ? "resting" : "headon", free),
    half_deg: degrees(Math.atan2(1, gamma * beta)),
    made: Object.values(MADE_GEV).filter((rest) => rest <= free).length,
  };
}
