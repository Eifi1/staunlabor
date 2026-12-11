/**
 * The drawings of the convection exhibit's page: `SideView`, `TopView`.
 *
 * Apart from `convection-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `convection-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { MOST_HEATING_K, SEED, figures, onset, shape, type Layer } from "./simulate/convection";
import { STAGE, VIEW_FRAME } from "./stage";

/** The amplitude at which the rolls are drawn at their plainest: the drawing's. */
const PLAIN = 0.5;
/** The side view shows this many pairs of rolls, cut out of the dish. */
const PAIRS = 2;
/** The side view's width and its strips above and below the oil, in its own units. */
const SIDE_W = 400;
const SIDE_TOP = 26;
const LID = 7;
const PLATE = 10;
/** The streamlines drawn in each roll, as shares of the fastest rise. */
const LEVELS = [0.2, 0.5, 0.8];
/** The streamlines are drawn from the shape sampled this finely up the layer. */
const FINE = 120;
/** The dish from above: its radius in the view's units, and in metres. */
const DISH_R = 80;
const DISH_M = 0.06;
export const WARM_HUE = 4;
export const COOL_HUE = 2;
/** How plainly the rolls are drawn at amplitude `a`, from none at the
 *  disturbance to all at `PLAIN`. */
export const plainness = (a: number) => Math.min(1, Math.max(0, (a - SEED) / (PLAIN - SEED)));

/** A closed streamline of the roll between `x0` and `x0 + width`, where the
 *  rolls' rise `W(ζ)·sin(π(x − x0)/width)` is `level`: up one side, down the
 *  other, the two meeting where `W = level`. */
function streamline(w: number[], level: number, x0: number, width: number, y: (z: number) => number): string {
  const n = w.length - 1;
  const up: [number, number][] = [];
  const down: [number, number][] = [];
  for (let k = 0; k <= n; k++) {
    const z = k / n;
    if (w[k] >= level) {
      const s = (Math.asin(level / w[k]) / Math.PI) * width;
      up.push([x0 + s, y(z)]);
      down.push([x0 + width - s, y(z)]);
    }
  }
  if (up.length === 0) return "";
  // Where the loop closes, between the samples: W = level, both sides meet.
  const first = w.findIndex((v) => v >= level);
  const last = n - [...w].reverse().findIndex((v) => v >= level);
  const at = (i: number, j: number) => (i + ((level - w[i]) / (w[j] - w[i])) * (j - i)) / n;
  const bottom = first > 0 ? y(at(first - 1, first)) : y(0);
  const topEnd = last < n ? y(at(last + 1, last)) : y(1);
  const mid = x0 + width / 2;
  const points = [[mid, bottom], ...up, [mid, topEnd], ...down.reverse()];
  return `M${points.map(([x, yy]) => `${x.toFixed(1)} ${yy.toFixed(1)}`).join("L")}Z`;
}

/** The shape sampled `FINE` times up the layer, between the engine's points. */
function finer(values: number[]): number[] {
  const n = values.length - 1;
  return Array.from({ length: FINE + 1 }, (_, k) => {
    const x = (k / FINE) * n;
    const i = Math.min(n - 1, Math.floor(x));
    return values[i] + (values[i + 1] - values[i]) * (x - i);
  });
}

/**
 * The layer from the side, cut out of the dish two roll pairs wide, true to
 * scale: the plate under it, the lid over it (or the air), the oil warm below
 * and cool above, and once the rolls turn, their streamlines and the warm
 * plumes rising between them, drawn as plainly as they are strong.
 */
export function SideView({ layer, amplitude, flow }: { layer: Layer; amplitude: number; flow: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const ids = useId();
  const c = onset(layer.top);
  const profile = useMemo(() => shape(layer.top), [layer.top]);
  const pairM = (2 * Math.PI * layer.depth_m) / c.wavenumber;
  const scale = SIDE_W / (PAIRS * pairM);
  const h = layer.depth_m * scale;
  const y0 = SIDE_TOP + LID;
  const roll = SIDE_W / (2 * PAIRS);
  const loops = useMemo(() => {
    const w = finer(profile.w);
    return Array.from({ length: 2 * PAIRS }, (_, r) =>
      LEVELS.map((level) => streamline(w, level, r * roll, roll, (z) => y0 + h * (1 - z))),
    );
  }, [profile, roll, y0, h]);
  const plain = plainness(amplitude);
  const warmth = Math.min(1, layer.heating_k / MOST_HEATING_K);
  const [warm, cool] = [hue(WARM_HUE), hue(COOL_HUE)];
  return (
    <svg
      viewBox={`0 0 ${SIDE_W} ${y0 + h + PLATE + 2}`}
      role="img"
      aria-label={t("experiments.convection.view_side")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <linearGradient id={`${ids}-layer`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={cool} stopOpacity={0.25} />
          <stop offset="1" stopColor={warm} stopOpacity={0.25 + 0.3 * warmth} />
        </linearGradient>
        <linearGradient
          id={`${ids}-plumes`}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2={2 * roll}
          y2="0"
          spreadMethod="repeat"
        >
          <stop offset="0" stopColor={warm} stopOpacity={0.6} />
          <stop offset="0.25" stopColor={warm} stopOpacity={0} />
          <stop offset="0.5" stopColor={cool} stopOpacity={0.6} />
          <stop offset="0.75" stopColor={cool} stopOpacity={0} />
          <stop offset="1" stopColor={warm} stopOpacity={0.6} />
        </linearGradient>
        <linearGradient id={`${ids}-theta`} x1="0" y1="0" x2="0" y2="1">
          {/* From the top down: a gradient's stops must not run backwards. */}
          {[...profile.theta].reverse().map((v, k) => (
            <stop key={k} offset={k / (profile.theta.length - 1)} stopColor="#fff" stopOpacity={Math.max(0, v)} />
          ))}
        </linearGradient>
        <mask id={`${ids}-mask`}>
          <rect x={0} y={y0} width={SIDE_W} height={h} fill={`url(#${ids}-theta)`} />
        </mask>
      </defs>
      <rect x={0} y={y0} width={SIDE_W} height={h} fill={`url(#${ids}-layer)`} />
      {plain > 0 && (
        <rect
          x={0}
          y={y0}
          width={SIDE_W}
          height={h}
          fill={`url(#${ids}-plumes)`}
          mask={`url(#${ids}-mask)`}
          opacity={plain}
        />
      )}
      {plain > 0 && (
        <g fill="none" stroke="currentColor" strokeWidth={1.2} strokeDasharray="5 4" opacity={0.25 + 0.6 * plain}>
          {loops.map((paths, r) =>
            paths.map((d, j) => <path key={`${r}-${j}`} d={d} strokeDashoffset={r % 2 === 0 ? -flow : flow} />),
          )}
        </g>
      )}
      {layer.top === "lid" ? (
        <rect x={0} y={SIDE_TOP} width={SIDE_W} height={LID} className="fill-current" fillOpacity={0.25} />
      ) : (
        <line x1={0} y1={y0} x2={SIDE_W} y2={y0} stroke={cool} strokeWidth={1} strokeDasharray="2 3" />
      )}
      <rect x={0} y={y0 + h} width={SIDE_W} height={PLATE} fill={warm} fillOpacity={0.2 + 0.7 * warmth} />
      {/* A pair of rolls, measured over the middle one. */}
      <g stroke="currentColor" strokeWidth={1}>
        <line x1={roll} y1={SIDE_TOP - 6} x2={3 * roll} y2={SIDE_TOP - 6} />
        <line x1={roll} y1={SIDE_TOP - 10} x2={roll} y2={SIDE_TOP - 2} />
        <line x1={3 * roll} y1={SIDE_TOP - 10} x2={3 * roll} y2={SIDE_TOP - 2} />
      </g>
      <text x={2 * roll} y={SIDE_TOP - 9} textAnchor="middle" fontSize={12} className="fill-current">
        {`${formatNumber(pairM * 1000, 1, locale)} mm`}
      </text>
      <text x={4} y={SIDE_TOP - 9} fontSize={12} className="fill-current">
        {`d = ${formatNumber(layer.depth_m * 1000, 1, locale)} mm`}
      </text>
    </svg>
  );
}

/** The whole dish from above, true to scale: the oil, and once the rolls
 *  turn, their stripes, warm where the oil rises and cool where it sinks. */
export function TopView({ layer, amplitude }: { layer: Layer; amplitude: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const ids = useId();
  const f = figures(layer);
  const period = f.pair_width_m * (DISH_R / DISH_M);
  const plain = plainness(amplitude);
  const [warm, cool] = [hue(WARM_HUE), hue(COOL_HUE)];
  return (
    <svg
      viewBox={`${-DISH_R - 6} ${-DISH_R - 6} ${2 * DISH_R + 12} ${2 * DISH_R + 12}`}
      role="img"
      aria-label={t("experiments.convection.view_top")}
      className={`${VIEW_FRAME} aspect-square`}
    >
      <defs>
        <clipPath id={`${ids}-dish`}>
          <circle r={DISH_R} />
        </clipPath>
        <linearGradient
          id={`${ids}-stripes`}
          gradientUnits="userSpaceOnUse"
          x1={-period / 2}
          y1="0"
          x2={period / 2}
          y2="0"
          spreadMethod="repeat"
        >
          <stop offset="0" stopColor={cool} stopOpacity={0.75} />
          <stop offset="0.25" stopColor={cool} stopOpacity={0} />
          <stop offset="0.5" stopColor={warm} stopOpacity={0.75} />
          <stop offset="0.75" stopColor={warm} stopOpacity={0} />
          <stop offset="1" stopColor={cool} stopOpacity={0.75} />
        </linearGradient>
      </defs>
      <circle r={DISH_R} fill={warm} fillOpacity={0.12} />
      {plain > 0 && (
        <rect
          x={-DISH_R}
          y={-DISH_R}
          width={2 * DISH_R}
          height={2 * DISH_R}
          fill={`url(#${ids}-stripes)`}
          clipPath={`url(#${ids}-dish)`}
          opacity={plain}
        />
      )}
      <circle r={DISH_R} fill="none" stroke="currentColor" strokeWidth={2.5} />
      {layer.top === "lid" && (
        <circle r={DISH_R + 3} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeWidth={1.5} />
      )}
    </svg>
  );
}
