/**
 * The moon that comes late, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/roemer_light.py` — the time between Io's eclipses, the
 * light's extra way as the earth goes round, how late an eclipse is seen, what a timetable allows
 * and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the earth moves at 60 frames a second and the reader's minutes redraw the timetable at
 * once. Closed forms, no time loop. A change to the model is made in Python first.
 */

export const AU_M = 149_597_870_700;
export const LIGHT_M_S = 299_792_458;
export const JUPITER_M = 778.479e9;
export const JUPITER_DAYS = 4332.59;
export const SYNODIC_DAYS = 398.88;
export const IO_H = 42.459;
export const VISIBLE_DAYS = 120;
export const ROEMER_MINUTES = 22;
export const MOST_MINUTES = 30;

/** The engine's `Setup`: the day after the opposition, the minutes allowed for the orbit's diameter. */
export interface Setup {
  day: number;
  minutes: number;
}

/** The engine's `RoemerFigures`. */
export interface RoemerFigures {
  eclipses: number;
  interval_h: number;
  seen_h: number;
  gain_s: number;
  extra_way_m: number;
  late_s: number;
  allowed_s: number;
  miss_s: number;
  worst_s: number;
  visible: boolean;
  crossing_s: number;
  speed_m_s: number | null;
}

function checkSetup({ day, minutes }: Setup): void {
  if (!(day >= 0 && day <= SYNODIC_DAYS)) {
    throw new Error(`the day is 0 to ${SYNODIC_DAYS}, from one opposition to the next`);
  }
  if (!(minutes >= 0 && minutes <= MOST_MINUTES)) {
    throw new Error(`the timetable allows light 0 to ${MOST_MINUTES} minutes`);
  }
}

export function intervalDays(): number {
  return 1 / (24 / IO_H - 1 / JUPITER_DAYS);
}

function extraWayM(day: number): number {
  const nearest = JUPITER_M - AU_M;
  const more = 4 * AU_M * JUPITER_M * Math.sin((Math.PI * day) / SYNODIC_DAYS) ** 2;
  return more / (Math.sqrt(nearest * nearest + more) + nearest);
}

export function lateS(day: number): number {
  return extraWayM(day) / LIGHT_M_S;
}

export function allowedS(day: number, minutes: number): number {
  return (60 * minutes * extraWayM(day)) / (2 * AU_M);
}

export function isVisible(day: number): boolean {
  return day <= VISIBLE_DAYS || day >= SYNODIC_DAYS - VISIBLE_DAYS;
}

export function figures(setup: Setup): RoemerFigures {
  checkSetup(setup);
  const { day, minutes } = setup;
  const interval = intervalDays();
  const late = lateS(day);
  const allowed = allowedS(day, minutes);
  const gain = lateS(day + interval) - late;
  return {
    eclipses: Math.floor(day / interval),
    interval_h: 24 * interval,
    seen_h: 24 * interval + gain / 3600,
    gain_s: gain,
    extra_way_m: extraWayM(day),
    late_s: late,
    allowed_s: allowed,
    miss_s: late - allowed,
    worst_s: lateS(VISIBLE_DAYS) - allowedS(VISIBLE_DAYS, minutes),
    visible: isVisible(day),
    crossing_s: (2 * AU_M) / LIGHT_M_S,
    speed_m_s: minutes > 0 ? (2 * AU_M) / (60 * minutes) : null,
  };
}
