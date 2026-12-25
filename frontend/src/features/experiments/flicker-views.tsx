/**
 * The drawings of the steady light's page: `TraceView`, `FusionChart`, `GazeView`, `ThresholdChart`. The page
 * (`flicker-page.tsx`) holds the state and the play, `flicker-sections.tsx` the text below it.
 * Every number drawn is the port's (`simulate/flicker.ts`). Nothing here flickers: the light is drawn as a curve.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  contrastSensitivity,
  fundamental,
  limitHz,
  LUMINANCE,
  spacingDeg,
  trolands,
  type FlickerFigures,
  type Lamp,
} from "./simulate/flicker";
import { STAGE, VIEW_FRAME } from "./stage";

const LIGHT_HUE = 3;
const EYE_HUE = 0;
const LIMIT_HUE = 4;

/** The scene in its own units: the lamp's light above, between dark and twice the mean, what is left of it below. */
const SCENE = { width: 560, height: 312, left: 16, right: 544, top: 34, base: 116, middle: 214, half: 58 };
/** The time shown, s, until so many swings would be drawn that they run together. */
const WINDOW_S = 0.1;
const MOST_SWINGS = 15;
/** The least height of the lower half, in just visible ripples: a steady light shows its grey band. */
const LEAST_SCALE = 2;
/** How fast the picture moves to the left, in its own units a second. */
const PACE = 24;

/** A share of a swing from 0 to 1, for a phase that may be negative. */
const part = (phase: number) => phase - Math.floor(phase);

/** The lamp's light at a phase of its swing, in units of its mean. */
function lightAt(lamp: Pick<Lamp, "swing" | "hard">, phase: number): number {
  const wave = lamp.hard ? (part(phase) < 0.5 ? 1 : -1) : Math.sin(2 * Math.PI * phase);
  return 1 + lamp.swing * wave;
}

/** The outline of the light over the time shown: a hard swing's steps, or a sine in short pieces. */
function lightOutline(lamp: Lamp, swings: number, phase: number): string {
  const x = (share: number) => SCENE.left + share * (SCENE.right - SCENE.left);
  const y = (light: number) => SCENE.base - (light / 2) * (SCENE.base - SCENE.top);
  const points: [number, number][] = [];
  if (lamp.hard) {
    // Every half swing a step: the level just after it holds until the next.
    let at = 0;
    while (at < swings) {
      const next = Math.min(swings, (Math.floor(2 * (at + phase) + 1e-9) + 1) / 2 - phase);
      const level = lightAt(lamp, (at + next) / 2 + phase);
      points.push([x(at / swings), y(level)], [x(next / swings), y(level)]);
      at = next;
    }
  } else {
    const pieces = Math.ceil(swings * 24);
    for (let k = 0; k <= pieces; k++) points.push([x(k / pieces), y(lightAt(lamp, (k / pieces) * swings + phase))]);
  }
  return points.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(" ");
}

/**
 * The lamp's light over a tenth of a second, or over fifteen swings where a tenth holds more, and below it the ripple
 * left behind the eye's stages, drawn against the grey band of ripples too weak to be seen.
 */
export function TraceView({ lamp, now, clock }: { lamp: Lamp; now: FlickerFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, base, middle, half } = SCENE;
  const wide = right - left;
  const swings = Math.min(lamp.rate_hz * WINDOW_S, MOST_SWINGS);
  const phase = part((clock * PACE * swings) / wide);
  const scale = Math.max(LEAST_SCALE, 1.15 * now.ripple);
  const band = half / scale;
  const pieces = Math.ceil(swings * 24);
  const remains = Array.from({ length: pieces + 1 }, (_, k) => k / pieces)
    .map((share) => {
      const wave = now.ripple * Math.sin(2 * Math.PI * (share * swings + phase));
      return `${(left + share * wide).toFixed(1)},${(middle - (wave / scale) * half).toFixed(1)}`;
    })
    .join(" ");
  const s = (key: string, o?: Record<string, string>) => t(`experiments.flicker.scene.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.flicker.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={left} y={22} fontSize={14} className="fill-current">
        {s("lamp")}
      </text>
      <text x={right} y={22} fontSize={14} textAnchor="end" className="fill-current">
        {s("window", { ms: formatNumber((1000 * swings) / lamp.rate_hz, swings < MOST_SWINGS ? 0 : 1, locale) })}
      </text>
      <polygon
        points={`${left},${base} ${lightOutline(lamp, swings, phase)} ${right},${base}`}
        fill={hue(LIGHT_HUE)}
        fillOpacity={0.55}
        stroke={hue(LIGHT_HUE)}
      />
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <text x={left} y={145} fontSize={14} className="fill-current">
        {s("eye")}
      </text>
      <rect x={left} y={middle - band} width={wide} height={2 * band} fill="currentColor" fillOpacity={0.22} />
      <polyline points={remains} fill="none" stroke={hue(EYE_HUE)} strokeWidth={2.5} />
      <rect x={left} y={288} width={14} height={12} fill="currentColor" fillOpacity={0.3} />
      <text x={left + 20} y={299} fontSize={14} className="fill-current">
        {s("band")}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units; its rates end at 80 Hz, a little above the highest limit. */
const CHART = { width: 320, height: 200, left: 28, right: 308, top: 26, base: 160, most: 80 };

const decade = (luminance: number) => Math.log10(luminance / LUMINANCE[0]) / Math.log10(LUMINANCE[1] / LUMINANCE[0]);

/**
 * The rate from which a lamp of this swing holds still, against how bright it is; below the line it flickers. The lamp's
 * own rate and brightness is the dot; one above the chart stands at its upper edge.
 */
export function FusionChart({ lamp }: { lamp: Lamp }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, most } = CHART;
  const x = (luminance: number) => left + decade(luminance) * (right - left);
  const y = (rate: number) => base - (rate / most) * (base - top);
  const swing = fundamental(lamp);
  const limits = Array.from({ length: 61 }, (_, k) => LUMINANCE[0] * (LUMINANCE[1] / LUMINANCE[0]) ** (k / 60))
    .map((luminance): [number, number | null] => [luminance, limitHz(luminance, swing)])
    .filter((point): point is [number, number] => point[1] !== null)
    .map(([luminance, limit]) => `${x(luminance).toFixed(1)},${y(limit).toFixed(1)}`);
  const from = limits[0]?.split(",")[0];
  const above = lamp.rate_hz > most;
  const c = (key: string, o?: Record<string, string>) => t(`experiments.flicker.chart.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.flicker.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[20, 40, 60, 80].map((rate) => (
        <g key={rate}>
          <line x1={left} y1={y(rate)} x2={right} y2={y(rate)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={left - 4} y={y(rate) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {rate}
          </text>
        </g>
      ))}
      {[1, 100, 10000].map((luminance) => (
        <g key={luminance}>
          <line x1={x(luminance)} y1={base} x2={x(luminance)} y2={base + 3} stroke="currentColor" />
          <text x={x(luminance)} y={base + 13} fontSize={9} textAnchor="middle" className="fill-current">
            {formatNumber(luminance, 0, locale)}
          </text>
        </g>
      ))}
      {from !== undefined && (
        <polygon
          points={`${from},${base} ${limits.join(" ")} ${right},${base}`}
          fill={hue(LIMIT_HUE)}
          fillOpacity={0.22}
        />
      )}
      <polyline points={limits.join(" ")} fill="none" stroke={hue(LIMIT_HUE)} strokeWidth={2} />
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <circle cx={x(lamp.luminance)} cy={y(Math.min(lamp.rate_hz, most))} r={4.5} fill={hue(EYE_HUE)} />
      <text x={4} y={13} fontSize={9} className="fill-current">
        {c("rate")}
      </text>
      {above && (
        <text x={right} y={13} fontSize={9} textAnchor="end" className="fill-current">
          {c("above", { n: formatNumber(lamp.rate_hz, 0, locale) })}
        </text>
      )}
      <rect x={left} y={CHART.height - 17} width={9} height={9} fill={hue(LIMIT_HUE)} fillOpacity={0.4} />
      <text x={left + 13} y={CHART.height - 9} fontSize={9} className="fill-current">
        {c("flickers")}
      </text>
      <text x={right} y={CHART.height - 9} fontSize={9} textAnchor="end" className="fill-current">
        {c("luminance")}
      </text>
    </svg>
  );
}

/** The dark room is dark in either appearance, as the stroboscope's. */
const ROOM = "#0b0d12";
const INK = "#c9ced8";
const GLOW = "#ffd27a";
/** Ten degrees of the field of view from edge to edge, the gaze at rest above, jumping below. */
const GAZE = { width: 560, height: 176, left: 20, right: 540, rest: 52, jump: 112, field: 10 };

/** How bright the trail is over one swing of the lamp, as the stops of a gradient that repeats. */
function trailStops(lamp: Lamp): [number, number][] {
  const share = (light: number) => light / (1 + lamp.swing);
  if (lamp.hard) {
    const [on, off] = [share(1 + lamp.swing), share(1 - lamp.swing)];
    return [
      [0, on],
      [0.5, on],
      [0.5, off],
      [1, off],
    ];
  }
  return Array.from({ length: 17 }, (_, k) => [k / 16, share(lightAt(lamp, k / 16))]);
}

/** A small lamp in the dark, as it falls on the retina: with the gaze at rest one spot, with the gaze jumping past it
 *  a trail that shows every swing side by side. */
export function GazeView({ lamp, gaze }: { lamp: Lamp; gaze: number }) {
  const { t } = useTranslation();
  const id = useId();
  const { left, right, rest, jump } = GAZE;
  const swing = (spacingDeg(gaze, lamp.rate_hz) / GAZE.field) * (right - left);
  const s = (key: string) => t(`experiments.flicker.gaze.${key}`);
  return (
    <svg
      viewBox={`0 0 ${GAZE.width} ${GAZE.height}`}
      role="img"
      aria-label={t("experiments.flicker.view_gaze")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={left} x2={left + swing} spreadMethod="repeat">
          {trailStops(lamp).map(([at, bright], k) => (
            <stop key={k} offset={at} stopColor={GLOW} stopOpacity={bright} />
          ))}
        </linearGradient>
      </defs>
      <rect width={GAZE.width} height={GAZE.height} fill={ROOM} />
      <text x={left} y={rest - 22} fontSize={14} fill={INK}>
        {s("rest")}
      </text>
      <circle cx={(left + right) / 2} cy={rest} r={6} fill={GLOW} />
      <text x={left} y={jump - 20} fontSize={14} fill={INK}>
        {s("jumping")}
      </text>
      <rect x={left} y={jump - 6} width={right - left} height={12} fill={`url(#${id})`} />
      <path
        d={`M ${left} ${jump + 20} v 8 M ${left} ${jump + 24} H ${right} M ${right} ${jump + 20} v 8`}
        stroke={INK}
      />
      <text x={(left + right) / 2} y={jump + 46} fontSize={14} textAnchor="middle" fill={INK}>
        {s("field")}
      </text>
    </svg>
  );
}

/** The trick's chart: rates from 10 to 70 Hz, the swing from half a percent to all of it. */
const NEEDED = { width: 320, height: 206, left: 40, right: 306, top: 34, base: 168, low: 10, high: 70, least: 0.005 };
/** Three lamps, each ten times as bright as the one before, cd/m². */
const LAMPS = [2, 20, 200];

/** The smallest swing the eye just notices against the rate, for three lamps: where a line meets the top, a lamp that
 *  swings all the way holds still. */
export function ThresholdChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, low, high, least } = NEEDED;
  const x = (rate: number) => left + ((rate - low) / (high - low)) * (right - left);
  const y = (swing: number) => base - (Math.log(swing / least) / Math.log(1 / least)) * (base - top);
  const c = (key: string) => t(`experiments.flicker.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${NEEDED.width} ${NEEDED.height}`}
      role="img"
      aria-label={t("experiments.flicker.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0.01, 0.1, 1].map((swing) => (
        <g key={swing}>
          <line x1={left} y1={y(swing)} x2={right} y2={y(swing)} stroke="currentColor" strokeOpacity={0.25} />
          <text x={left - 4} y={y(swing) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {`${100 * swing} %`}
          </text>
        </g>
      ))}
      {[10, 30, 50, 70].map((rate) => (
        <text key={rate} x={x(rate)} y={base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {rate}
        </text>
      ))}
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      {LAMPS.map((luminance, k) => {
        const end = limitHz(luminance, 1) ?? low;
        const retina = trolands(luminance);
        const line = Array.from({ length: 41 }, (_, i) => low + (i / 40) * (end - low))
          .map((rate) => `${x(rate).toFixed(1)},${y(1 / contrastSensitivity(retina, rate)).toFixed(1)}`)
          .join(" ");
        return (
          <g key={luminance}>
            <polyline points={line} fill="none" stroke={hue(k)} strokeWidth={2} />
            <circle cx={x(end)} cy={y(1)} r={3} fill={hue(k)} />
            <text x={x(end)} y={top - 7} fontSize={9} textAnchor="middle" className="fill-current">
              {formatNumber(luminance, 0, locale)}
            </text>
          </g>
        );
      })}
      <text x={4} y={12} fontSize={9} className="fill-current">
        {c("swing")}
      </text>
      <text x={right} y={12} fontSize={9} textAnchor="end" className="fill-current">
        {c("lamps")}
      </text>
      <text x={right} y={NEEDED.height - 9} fontSize={9} textAnchor="end" className="fill-current">
        {c("rate")}
      </text>
    </svg>
  );
}
