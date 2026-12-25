/**
 * The pressure wave of a volcano round the earth, in the browser: a port of
 * `backend/staunlabor/domain/experiments/atmospheric_pulse.py`, held to it by `simulate.test.ts`: the barometer's distance on
 * the ball, the wave's passages, the recorded ones and how far they are apart, the speed and the wind that meet a record best,
 * the ring's length, and the ring itself, bearing by bearing.
 *
 * Why here: the ring runs over the drawn globes at 60 frames a second, and every slider moves the passages. Closed forms, no
 * time loop. Not ported: the page's start, which it takes from the defaults. A change to the model is made in Python first.
 */

export type Volcano = "krakatau" | "hunga";
export type Station = "kew" | "toronto" | "mauritius" | "sydney" | "zurich" | "hohenpeissenberg";
export type Vector = readonly [number, number, number];

export const EARTH_KM = 6371;
export const PASSAGES = 7;
export const SPEED_M_S = [290, 340] as const;
export const WIND_M_S = [-15, 15] as const;
export const END_H = 144;
const BEARINGS = 120;
export const VOLCANOES: Record<Volcano, readonly [number, number]> = {
  krakatau: [-(6 + 9 / 60), 105 + 22 / 60],
  hunga: [-20.55, -175.39],
};
export const STATIONS: Record<Station, readonly [number, number]> = {
  kew: [51 + 28 / 60, -19 / 60],
  toronto: [43 + 39 / 60, -(79 + 23 / 60)],
  mauritius: [-(20 + 6 / 60), 57 + 33 / 60],
  sydney: [-(33 + 54 / 60), 151 + 14 / 60],
  zurich: [47.38, 8.54],
  hohenpeissenberg: [47.8, 11.01],
};
const EAR_KM: Record<Volcano, number> = { krakatau: 4800, hunga: 10_000 };
const SOUND_0_M_S = 331.3;
const ZERO_K = 273.15;

type Times = readonly (number | null)[];

/** Clock times in hours and minutes as hours after the wave set out, `start` minutes past midnight; "-" unread. */
function after(start: number, clocks: string): Times {
  return clocks.split(" ").map((clock) => {
    if (clock === "-") return null;
    const [h, m] = clock.split(":").map(Number);
    return (h * 60 + m - start) / 60;
  });
}

/** Strachey's Tables III and IV, counted from 3 h 32 GMT; the German weather service's two of 2022 from 04:14:45 UTC. */
const RECORDS: Record<Volcano, Partial<Record<Station, Times>>> = {
  krakatau: {
    kew: after(212, "13:48 28:05 50:12 62:42 87:10 98:00 124:10"),
    toronto: after(212, "17:33 25:48 55:18 57:53 92:00 91:18 127:43"),
    mauritius: after(212, "8:17 34:30 42:50 70:40 77:25 105:55 112:10"),
    sydney: after(212, "8:24 33:55 43:18 69:25 78:39 - -"),
  },
  hunga: { hohenpeissenberg: after(254.75, "20:02 25:12 - - - - -") },
};

/** The engine's `Setup`. */
export interface Setup {
  volcano: Volcano;
  station: Station;
  speed_m_s: number;
  wind_m_s: number;
}

/** The engine's `PulseFigures`. */
export interface PulseFigures {
  away_deg: number;
  away_km: number;
  back_km: number;
  passages_h: number[];
  round_out_h: number;
  round_back_h: number;
  air_c: number;
  ear_km: number;
  miss_h: number | null;
}

const within = (v: number, [low, high]: readonly [number, number]) => Number.isFinite(v) && low <= v && v <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!(s.volcano in VOLCANOES)) throw new Error("the volcano is krakatau or hunga");
  if (!(s.station in STATIONS)) throw new Error("there is no barometer of that name");
  if (!within(s.speed_m_s, SPEED_M_S)) throw new Error("the wave runs at 290 to 340 m/s");
  if (!within(s.wind_m_s, WIND_M_S)) throw new Error("the wind along the way is -15 to 15 m/s");
}

const radians = (deg: number) => (deg * Math.PI) / 180;

/** A place on a ball of radius 1 as seen from above the volcano: right (east), up (north), towards the eye. */
export function seenFrom(volcano: Volcano, latDeg: number, lonDeg: number): Vector {
  const [lat0, lon0] = VOLCANOES[volcano].map(radians);
  const lat = radians(latDeg);
  const turn = radians(lonDeg) - lon0;
  return [
    Math.cos(lat) * Math.sin(turn),
    Math.cos(lat0) * Math.sin(lat) - Math.sin(lat0) * Math.cos(lat) * Math.cos(turn),
    Math.sin(lat0) * Math.sin(lat) + Math.cos(lat0) * Math.cos(lat) * Math.cos(turn),
  ];
}

/** The barometer's distance from the volcano as an angle, and the bearing it lies on, both in radians. */
function away(s: Setup): readonly [number, number] {
  const [x, y, z] = seenFrom(s.volcano, ...STATIONS[s.station]);
  return [Math.atan2(Math.hypot(x, y), z), Math.atan2(x, y)];
}

function waysRad(s: Setup): number[] {
  const [angle] = away(s);
  return Array.from({ length: PASSAGES }, (_, k) => (k % 2 === 0 ? Math.PI * k + angle : Math.PI * (k + 1) - angle));
}

const hours = (wayRad: number, speed: number) => (wayRad * EARTH_KM) / (3.6 * speed);

function passagesH(s: Setup): number[] {
  return waysRad(s).map((way, k) => hours(way, k % 2 ? s.speed_m_s - s.wind_m_s : s.speed_m_s + s.wind_m_s));
}

/** What was read at the barometer, h; empty without a record. */
export function records(s: Setup): Times {
  return RECORDS[s.volcano][s.station] ?? [];
}

function missH(s: Setup): number | null {
  const reckoned = passagesH(s);
  const off = records(s).flatMap((seen, k) => (seen === null ? [] : [reckoned[k] - seen]));
  return off.length ? Math.sqrt(off.reduce((sum, x) => sum + x * x, 0) / off.length) : null;
}

/** The speed and the wind that meet the barometer's record best, m/s; null without a record. */
export function fit(s: Setup): readonly [number, number] | null {
  const seen = records(s);
  if (!seen.length) return null;
  const ways = waysRad(s);
  const [out, back] = [0, 1].map((first) => {
    let [across, square] = [0, 0];
    seen.forEach((t, k) => {
      if (t === null || k % 2 !== first) return;
      across += ways[k] * t;
      square += ways[k] * ways[k];
    });
    return (EARTH_KM * square) / (3.6 * across);
  });
  return [(out + back) / 2, (out - back) / 2];
}

/** How long the ring is once the wave has run `wayKm` in still air. */
export function ringKm(wayKm: number): number {
  if (!(Number.isFinite(wayKm) && wayKm >= 0)) throw new Error("the way is naught or more");
  return 2 * Math.PI * EARTH_KM * Math.abs(Math.sin(wayKm / EARTH_KM));
}

/** The ring after `atH` hours, bearing by bearing, as `seenFrom` sees it. */
export function front(s: Setup, atH: number): Vector[] {
  if (!within(atH, [0, END_H])) throw new Error("the clock runs from 0 to 144 hours");
  const [, towards] = away(s);
  return Array.from({ length: BEARINGS }, (_, k) => {
    const turn = (2 * Math.PI * k) / BEARINGS;
    const way = (3.6 * atH * (s.speed_m_s + s.wind_m_s * Math.cos(turn))) / EARTH_KM;
    const bearing = towards + turn;
    return [Math.sin(way) * Math.sin(bearing), Math.sin(way) * Math.cos(bearing), Math.cos(way)];
  });
}

/** What the page shows of a setup. */
export function figures(s: Setup): PulseFigures {
  checkSetup(s);
  const [angle] = away(s);
  const [c, w] = [s.speed_m_s, s.wind_m_s];
  return {
    away_deg: (angle * 180) / Math.PI,
    away_km: EARTH_KM * angle,
    back_km: EARTH_KM * (2 * Math.PI - angle),
    passages_h: passagesH(s),
    round_out_h: hours(2 * Math.PI, c + w),
    round_back_h: hours(2 * Math.PI, c - w),
    air_c: ZERO_K * ((c / SOUND_0_M_S) ** 2 - 1),
    ear_km: EAR_KM[s.volcano],
    miss_h: missH(s),
  };
}
