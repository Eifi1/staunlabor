/**
 * The bus to Mars, in the browser: the engine's two circles and its ellipse (`mars_transfer.py`),
 * ported function for function and held to it by `engine-cases.json` (`simulate.test.ts`). The page
 * asks this file, not a route: the launch day is dragged and the picture has to follow. What the
 * model is and what it leaves out stands in the engine's docstring.
 */

import { helperAngle } from "./areas";

export const EARTH_MKM = 149.598;
export const MARS_MKM = 227.956;
export const EARTH_LAP_D = 365.256;
const FARTHER = MARS_MKM / EARTH_MKM;
export const MARS_LAP_D = EARTH_LAP_D * Math.sqrt(FARTHER * FARTHER * FARTHER);
export const WINDOW_D = 1 / (1 / EARTH_LAP_D - 1 / MARS_LAP_D);
export const EARTH_KM_S = (2 * Math.PI * EARTH_MKM * 1e6) / (EARTH_LAP_D * 86_400);
export const MARS_KM_S = EARTH_KM_S * Math.sqrt(EARTH_MKM / MARS_MKM);
export const LEAST_KM_S = EARTH_KM_S * (Math.sqrt((2 * MARS_MKM) / (EARTH_MKM + MARS_MKM)) - 1);
export const ESCAPE_KM_S = 10.93;
export const LOW_ORBIT_KM_S = 7.73;
export const DAYS = [-200, 800] as const;
export const PUSHES_KM_S = [2, 6] as const;
export const MET_D = 1;
export const TOUCH = 1e-9;

const TAU = 2 * Math.PI;
const degrees = (rad: number) => (rad * 180) / Math.PI;

/** The engine's `Launch`: the day, counted from the day Mars is closest, and the push. */
export interface Launch {
  day: number;
  push_km_s: number;
}

/** The engine's `Places`: degrees round the sun from the earth's place at the launch. */
export interface Places {
  earth_deg: number;
  mars_deg: number;
  probe_deg: number;
  probe_mkm: number;
}

/** The engine's `Flight`: the first crossing of Mars's circle. */
interface Flight {
  days: number;
  round_deg: number;
  differs_km_s: number;
}

/** The engine's `MarsFigures`. */
export interface MarsFigures {
  far_mkm: number;
  lap_d: number;
  ahead_deg: number;
  from_orbit_km_s: number;
  flight: Flight | null;
  lead_deg: number | null;
  gap_d: number | null;
  gap_mkm: number | null;
  met: boolean;
  next_day: number | null;
  wait_d: number | null;
  trip_d: number | null;
}

/** The engine's `Launch.__post_init__`: the same bounds, the same refusals. */
function checkLaunch({ day, push_km_s }: Launch): void {
  if (!(day >= DAYS[0] && day <= DAYS[1])) throw new Error("the launch is on day -200 to 800");
  if (!(push_km_s >= PUSHES_KM_S[0] && push_km_s <= PUSHES_KM_S[1])) throw new Error("the push is 2 to 6 km/s");
}

const wrapped = (deg: number): number => deg - 360 * Math.floor((deg + 180) / 360);

/** The path after the push: its eccentricity, and half its long axis, million km. */
function ellipse(pushKmS: number): readonly [number, number] {
  const faster = 1 + pushKmS / EARTH_KM_S;
  const e = faster * faster - 1;
  return [e, EARTH_MKM / (1 - e)];
}

function lapD(aMkm: number): number {
  const share = aMkm / EARTH_MKM;
  return EARTH_LAP_D * Math.sqrt(share * share * share);
}

/** The first crossing of Mars's circle; none where the probe turns round before it. */
export function crossing(pushKmS: number): Flight | null {
  const [e, a] = ellipse(pushKmS);
  const far = a * (1 + e);
  if (far < MARS_MKM * (1 - TOUCH)) return null;
  const angle = far > MARS_MKM * (1 + TOUCH) ? Math.acos(((EARTH_MKM * (1 + e)) / MARS_MKM - 1) / e) : Math.PI;
  const helper = 2 * Math.atan2(Math.sqrt(1 - e) * Math.sin(angle / 2), Math.sqrt(1 + e) * Math.cos(angle / 2));
  const across = ((EARTH_KM_S + pushKmS) * EARTH_MKM) / MARS_MKM;
  const whole = EARTH_KM_S * EARTH_KM_S * ((2 * EARTH_MKM) / MARS_MKM - EARTH_MKM / a);
  const outwards = Math.max(0, whole - across * across);
  return {
    days: (lapD(a) * (helper - e * Math.sin(helper))) / TAU,
    round_deg: degrees(angle),
    differs_km_s: Math.sqrt(outwards + (across - MARS_KM_S) * (across - MARS_KM_S)),
  };
}

/** Everyone `days` after the launch, at most a lap of the probe's later. */
export function places(launch: Launch, days: number): Places {
  checkLaunch(launch);
  const [e, a] = ellipse(launch.push_km_s);
  const helper = helperAngle(e, days / lapD(a));
  const turned = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(helper / 2), Math.sqrt(1 - e) * Math.cos(helper / 2));
  const ahead = 0 - (360 * launch.day) / WINDOW_D;
  return {
    earth_deg: (360 * days) / EARTH_LAP_D,
    mars_deg: ahead + (360 * days) / MARS_LAP_D,
    probe_deg: degrees(turned),
    probe_mkm: a * (1 - e * Math.cos(helper)),
  };
}

/** The first day after this one on which Mars is `leadDeg` ahead; one that still meets Mars is passed over. */
export function nextLaunch(day: number, leadDeg: number): number {
  const best = (-leadDeg * WINDOW_D) / 360;
  const slack = (MET_D * WINDOW_D) / MARS_LAP_D;
  return best + WINDOW_D * (Math.floor((day + slack - best) / WINDOW_D) + 1);
}

export function figures(launch: Launch): MarsFigures {
  checkLaunch(launch);
  const push = launch.push_km_s;
  const [e, a] = ellipse(push);
  const always = {
    far_mkm: a * (1 + e),
    lap_d: lapD(a),
    ahead_deg: wrapped(0 - (360 * launch.day) / WINDOW_D),
    from_orbit_km_s: Math.sqrt(push * push + ESCAPE_KM_S * ESCAPE_KM_S) - LOW_ORBIT_KM_S,
  };
  const flight = crossing(push);
  if (!flight) {
    const none = { lead_deg: null, gap_d: null, gap_mkm: null, met: false, next_day: null, wait_d: null, trip_d: null };
    return { ...always, flight, ...none };
  }
  const lead = flight.round_deg - (360 * flight.days) / MARS_LAP_D;
  const there = places(launch, flight.days);
  const gap = wrapped(there.mars_deg - there.probe_deg);
  const gapD = (gap * MARS_LAP_D) / 360;
  const turn = 2 * (flight.round_deg - (360 * flight.days) / EARTH_LAP_D);
  const wait = ((turn - 360 * Math.floor(turn / 360)) * WINDOW_D) / 360;
  return {
    ...always,
    flight,
    lead_deg: lead,
    gap_d: gapD,
    gap_mkm: 2 * MARS_MKM * Math.sin((Math.abs(gap) * Math.PI) / 360),
    met: Math.abs(gapD) <= MET_D,
    next_day: nextLaunch(launch.day, lead),
    wait_d: wait,
    trip_d: 2 * flight.days + wait,
  };
}
