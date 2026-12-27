/**
 * The dots that vanish, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/motion_blind.py` — what
 * a laboratory's persons told of one dot and what that makes for three, a run by lot, and what the reader's own run comes to —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader's run is read at once, and the pattern turns with the frames. Closed forms and seeded draws, no time
 * loop. The page's start comes with the defaults. A change to the model is made in Python first.
 */

import { uniforms } from "./wander";

/** The patterns, in the order the page offers them. */
export const PATTERNS = ["fast", "slow", "static", "none"] as const;
export type Pattern = (typeof PATTERNS)[number];

export const TURNS_PER_S: Record<Pattern, number> = { fast: 0.37, slow: 0.023, static: 0.0, none: 0.0 };
export const STEPS = [1, 7] as const;
export const STEP_DECADES = 0.15;
export const DOTS = [1, 3] as const;
export const WIDE_CM = [4.0, 40.0] as const;
export const DOT_DEG = [0.3, 1.2] as const;
export const OUT_DEG = 5.45;
export const CROSS_DEG = 0.8;
export const SPACING_DEG = 1.2;
export const CLEAR_DEG = 1.8;
export const PICTURE_DEG = 15.0;
export const LENGTH_S = 30.0;
export const LEAST_S = 10.0;
const WHILES = 80;
/** Bonneh and others (2014), figure 3 d and b, corrected: percent of the time gone, and how often a minute, by step. */
const SHARES_PCT: Record<Pattern, readonly number[]> = {
  fast: [58, 47, 39, 31, 26, 25, 25],
  slow: [57, 44, 37, 22, 15, 10, 10],
  static: [52, 34, 22, 12, 7, 6, 3],
  none: [33, 23, 15, 10, 6, 5, 4],
};
const RATES: Record<Pattern, readonly number[]> = {
  fast: [6.6, 7.7, 8.3, 8.8, 9.0, 9.2, 10.9],
  slow: [4.8, 4.8, 5.3, 5.5, 5.5, 4.3, 4.5],
  static: [4.1, 3.7, 4.2, 3.5, 2.8, 2.8, 1.7],
  none: [4.8, 4.3, 4.1, 3.1, 2.2, 2.7, 2.2],
};

/** The engine's `Setup`: how the pattern turns, the dot's brightness, one dot or three, how wide the picture is on the
 *  reader's screen, cm, and how wide a dot is drawn, degrees. */
export interface Setup {
  pattern: Pattern;
  step: number;
  dots: number;
  wide_cm: number;
  dot_deg: number;
}

/** The engine's `Told`: one brightness in the laboratory. */
export interface Told {
  step: number;
  share: number;
  per_min: number;
}

/** The engine's `VanishingdotsFigures`: with three dots, of the times at least one is gone. */
export interface VanishingdotsFigures {
  share: number;
  per_min: number;
  gone_s: number;
  seen_s: number;
  all_share: number;
  turn_s: number | null;
  past_deg_s: number;
  away_cm: number;
}

/** From when to when a dot is gone, seconds from the start. */
export type Span = readonly [number, number];

/** The engine's `Reading`: what a run comes to. */
export interface Reading {
  share: number;
  count: number;
  per_min: number;
  gone_s: number | null;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!PATTERNS.includes(s.pattern)) throw new Error("the pattern turns fast or slow, is static, or none");
  if (!(Number.isInteger(s.step) && s.step >= STEPS[0] && s.step <= STEPS[1])) {
    throw new Error(`a brightness step ${STEPS[0]} to ${STEPS[1]}`);
  }
  if (s.dots !== DOTS[0] && s.dots !== DOTS[1]) throw new Error("one dot or three");
  for (const [name, value, [low, high]] of [
    ["the picture is", s.wide_cm, WIDE_CM],
    ["a dot is", s.dot_deg, DOT_DEG],
  ] as const) {
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(`${name} ${low} to ${high} wide`);
  }
}

/** The seven brightnesses with one pattern. */
export function study(pattern: Pattern): Told[] {
  return SHARES_PCT[pattern].map((pct, i) => ({
    step: STEPS[0] + i,
    share: pct / 100,
    per_min: RATES[pattern][i],
  }));
}

/** The page's numbers for one setting. */
export function figures(s: Setup): VanishingdotsFigures {
  checkSetup(s);
  const one = study(s.pattern)[s.step - 1];
  const seen = 1 - one.share;
  const share = 1 - seen ** s.dots;
  const per_min = s.dots * one.per_min * seen ** (s.dots - 1);
  const turns = TURNS_PER_S[s.pattern];
  return {
    share,
    per_min,
    gone_s: (60 * share) / per_min,
    seen_s: (60 * (1 - share)) / per_min,
    all_share: one.share ** s.dots,
    turn_s: turns > 0 ? 1 / turns : null,
    past_deg_s: 2 * Math.PI * OUT_DEG * turns,
    away_cm: s.wide_cm / (2 * Math.tan((PICTURE_DEG / 2) * (Math.PI / 180))),
  };
}

/** What a run of `length_s` comes to, its spans in order and apart. */
export function read(spans: readonly Span[], length_s: number): Reading {
  if (!(Number.isFinite(length_s) && length_s >= LEAST_S)) throw new Error(`a run of at least ${LEAST_S} s`);
  let before = 0;
  let total = 0;
  for (const [start, end] of spans) {
    if (!(before <= start && start <= end && end <= length_s)) {
      throw new Error("the times gone lie in order inside the run");
    }
    before = end;
    total += end - start;
  }
  const count = spans.length;
  return {
    share: total / length_s,
    count,
    per_min: (60 * count) / length_s,
    gone_s: count > 0 ? total / count : null,
  };
}

/** A run of the reader's length by lot, for each dot shown: when it is gone. */
export function minute(s: Setup, seed: number): Span[][] {
  checkSetup(s);
  const one = study(s.pattern)[s.step - 1];
  const means = [(60 * (1 - one.share)) / one.per_min, (60 * one.share) / one.per_min];
  const draws = uniforms(seed, WHILES * s.dots);
  return Array.from({ length: s.dots }, (_, dot) => {
    const spans: Span[] = [];
    let now = 0;
    for (let i = 0; i < WHILES && now < LENGTH_S; i += 1) {
      const then = now - means[i % 2] * Math.log(1 - draws[dot * WHILES + i]);
      if (i % 2 === 1) spans.push([now, Math.min(then, LENGTH_S)]);
      now = then;
    }
    return spans;
  });
}

/** When at least one of the dots is gone: their spans laid over one another. */
export function together(dots: readonly (readonly Span[])[]): Span[] {
  const out: [number, number][] = [];
  for (const [start, end] of dots.flat().sort((a, b) => a[0] - b[0] || a[1] - b[1])) {
    const last = out.at(-1);
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else out.push([start, end]);
  }
  return out;
}
