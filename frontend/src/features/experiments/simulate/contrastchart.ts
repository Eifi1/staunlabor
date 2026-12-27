/**
 * The hill everyone sees differently, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/contrast_sensitivity.py` — the chart's stripes, the angle
 * they fill, the two hills of 96 adults and what the visitor's mark reads — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the hill and the mark follow the finger, and the picture is worked out point by point.
 * Closed forms, no time loop. A change to the model is made in Python first.
 */

import { encode } from "./shadows";

export const DISTANCE_CM: [number, number] = [20, 600];
export const WIDTH_CM: [number, number] = [5, 60];
const WAVES = [2, 128] as const;
const DECADES = 3;
const PLACES = 240;
const CHART_PER_DEG = [0.25, 64] as const;
const CHART_STEPS = 10;

const RADIAN = Math.PI / 180;

interface Curve {
  peak: number;
  per_deg: number;
  octaves: number;
  cut: number;
}

/** Which of the engine's two hills. */
export type Who = "drawn" | "measured";

/** Tardif et al. (2021), Table 1, adults: "QUEST" and "Campbell-Robson", run 3. */
const CURVES: Record<Who, Curve> = {
  drawn: { peak: 722.51, per_deg: 2.96, octaves: 3.19, cut: 1.01 },
  measured: { peak: 294.33, per_deg: 3.62, octaves: 5.13, cut: 0.9 },
};

/** The engine's `Setup`: how far the eye, how wide the picture, and the visitor's mark on it. */
export interface Setup {
  distance_cm: number;
  width_cm: number;
  across: number;
  up: number;
}

/** The engine's `Hill`: its top's place on the picture, the stripes there and the finest still seen, mm. */
export interface Hill {
  place: number;
  peak_mm: number;
  finest_mm: number;
}

/** The engine's `ContrastchartFigures`. */
export interface ContrastchartFigures {
  per_deg: number;
  contrast: number;
  sensitivity: number;
  average: number;
  drawn: Hill;
  measured: Hill;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!(s.distance_cm >= DISTANCE_CM[0] && s.distance_cm <= DISTANCE_CM[1])) {
    throw new Error("the eye is 20 cm to 6 m away");
  }
  if (!(s.width_cm >= WIDTH_CM[0] && s.width_cm <= WIDTH_CM[1])) throw new Error("the picture is 5 to 60 cm wide");
  if (!(s.across >= 0 && s.across <= 1)) throw new Error("the mark stands on the picture, 0 to 1 across");
  if (!(s.up >= 0 && s.up <= 1)) throw new Error("the mark stands on the picture, 0 to 1 up");
}

const contrastAt = (up: number) => 10 ** (-DECADES * up);

const wavesAt = (across: number) => WAVES[0] * (WAVES[1] / WAVES[0]) ** across;

function lightAt(across: number, up: number): number {
  const phase = (2 * Math.PI * (wavesAt(across) - WAVES[0])) / Math.log(WAVES[1] / WAVES[0]);
  return (1 + contrastAt(up) * Math.sin(phase)) / 2;
}

/** The grey that gives the picture's light at a place, 0 to 255, not rounded: the drawing dithers it. */
export const levelAt = (across: number, up: number) => 255 * encode(lightAt(across, up));

const wavesPerDegree = (s: Setup, across: number) => (wavesAt(across) * (s.distance_cm * RADIAN)) / s.width_cm;

/** Where on the picture so many waves fill a degree, from its left edge; outside 0 to 1 it is off the picture. */
export const placeOf = (s: Setup, perDeg: number) =>
  Math.log(perDeg / wavesPerDegree(s, 0)) / Math.log(WAVES[1] / WAVES[0]);

function logSensitivity(curve: Curve, perDeg: number): number {
  const fallen = (Math.log10(perDeg / curve.per_deg) / ((curve.octaves * Math.log10(2)) / 2)) ** 2;
  return Math.log10(curve.peak) - (perDeg < curve.per_deg ? Math.min(fallen, curve.cut) : fallen);
}

const sensitivity = (who: Who, perDeg: number) => 10 ** logSensitivity(CURVES[who], perDeg);

function hill(s: Setup, who: Who): Hill {
  const curve = CURVES[who];
  const finest = curve.per_deg * 2 ** ((curve.octaves / 2) * Math.sqrt(Math.log10(curve.peak)));
  const degreeMm = 10 * s.distance_cm * RADIAN;
  return { place: placeOf(s, curve.per_deg), peak_mm: degreeMm / curve.per_deg, finest_mm: degreeMm / finest };
}

export function figures(s: Setup): ContrastchartFigures {
  checkSetup(s);
  const perDeg = wavesPerDegree(s, s.across);
  const contrast = contrastAt(s.up);
  return {
    per_deg: perDeg,
    contrast,
    sensitivity: 1 / contrast,
    average: sensitivity("measured", perDeg),
    drawn: hill(s, "drawn"),
    measured: hill(s, "measured"),
  };
}

/** The hill on the picture, from the left: places across and up, as far as it stands above the foot. */
export function outline(s: Setup, who: Who): [number, number][] {
  checkSetup(s);
  const points: [number, number][] = [];
  for (let i = 0; i <= PLACES; i++) {
    const across = i / PLACES;
    const up = Math.log10(sensitivity(who, wavesPerDegree(s, across))) / DECADES;
    if (up >= 0) points.push([across, up]);
  }
  return points;
}

/** The chart: waves a degree, and the sensitivity drawn and measured. */
export function bothHills(): [number, number, number][] {
  const [low, high] = CHART_PER_DEG;
  const steps = Math.round(CHART_STEPS * Math.log2(high / low));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const f = low * 2 ** (i / CHART_STEPS);
    return [f, sensitivity("drawn", f), sensitivity("measured", f)];
  });
}
