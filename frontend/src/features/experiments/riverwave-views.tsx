/**
 * The drawings of the river wave's page: `SceneView`, `SpeedChart` and `HeightChart`.
 *
 * Apart from `riverwave-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `riverwave-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/riverwave.ts`); bed and
 * depths are to scale, the curve of the wave's face, the foam on it and the surfer are drawn freely.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  figures,
  FIRST_M,
  LAST_M,
  moment,
  RAMP_LONG_M,
  water,
  type Moment,
  type Setup,
  type WaveFigures,
} from "./simulate/riverwave";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 0;
const WAVE_HUE = 1;
const BED = "rgb(128,116,104)";
const FOAM = "rgb(244,248,250)";
const INK = "rgb(40,52,62)";
const BOARD = "rgb(226,178,74)";

/** The scene in its own units, 34 to a metre: where the ramp begins and the height of the river's bed below it. */
const VIEW = { width: 360, height: 214, start: 51, bed: 200, perM: 34 } as const;
/** The stretch of river in sight, m from the ramp's upper end. */
export const REACH_M = { from: -1.5, to: 9.1 } as const;
/** How long the wave's face is drawn, m, and where on it the surfer rides. */
const FACE = { long: 2, rider: 0.42 } as const;
/** The two arrows: where they begin and how long a metre a second is. */
const ARROW = { x: 240, perMs: 8 } as const;

const xOf = (m: number) => VIEW.start + VIEW.perM * m;
const smooth = (share: number) => {
  const s = Math.min(1, Math.max(0, share));
  return s * s * (3 - 2 * s);
};

/** The heights of the bed and of the water's surface at `x`, m above the river's bed below the ramp. */
function heights(setup: Setup, front: number, x: number): { bed: number; top: number } {
  const here = water(setup, front, x);
  const bed = setup.ramp_m - here.fallen_m;
  const since = (x - front) / FACE.long;
  if (since < 0 || since >= 1 || front <= FIRST_M) return { bed, top: bed + here.depth_m };
  const thin = moment(setup, Math.min(LAST_M, Math.max(FIRST_M, x))).thin_m;
  return { bed, top: bed + thin + (here.depth_m - thin) * smooth(since) };
}

/** Once the wave is off the ramp the shooting water before it is all there is in sight: beyond it the river is drawn as before it. */
const seen = (swept: boolean, front: number, x: number) => (swept ? Math.min(x, front - 0.01) : x);

const STATIONS = Array.from({ length: 107 }, (_, i) => REACH_M.from + i / 10);

/** The bed and the water on it, from the sill to the river below. */
function River({ setup, front, swept }: { setup: Setup; front: number; swept: boolean }) {
  const hue = useChartHue();
  const line = STATIONS.map((x) => ({ x, ...heights(setup, front, seen(swept, front, x)) }));
  const at = (x: number, height: number) => `${xOf(x).toFixed(1)},${(VIEW.bed - VIEW.perM * height).toFixed(1)}`;
  const top = line.map(({ x, top: height }) => at(x, height));
  const bed = line.map(({ x, bed: height }) => at(x, height));
  return (
    <g>
      <polygon points={[...top, ...[...bed].reverse()].join(" ")} fill={hue(WATER_HUE)} fillOpacity={0.4} />
      <polyline points={top.join(" ")} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2} />
      <polygon points={`${bed.join(" ")} ${VIEW.width},${VIEW.height} 0,${VIEW.height}`} fill={BED} />
    </g>
  );
}

/** The flecks of foam the water carries along, two thirds up in it. */
function Flecks({
  setup,
  front,
  flecks,
  swept,
}: {
  setup: Setup;
  front: number;
  flecks: readonly number[];
  swept: boolean;
}) {
  return (
    <g fill={FOAM} stroke={INK} strokeOpacity={0.5} strokeWidth={0.5}>
      {flecks.map((x, i) => {
        const { bed, top } = heights(setup, front, seen(swept, front, x));
        return (
          <circle
            key={i}
            cx={xOf(x).toFixed(1)}
            cy={(VIEW.bed - VIEW.perM * (bed + 0.66 * (top - bed))).toFixed(1)}
            r={2.2}
          />
        );
      })}
    </g>
  );
}

const CREST = [0.68, 0.8, 0.92, 1.04, 1.16];

/** The foam on the wave's crest and the surfer on its face, the board along the slope. */
function Rider({ setup, front }: { setup: Setup; front: number }) {
  const y = (x: number) => VIEW.bed - VIEW.perM * heights(setup, front, x).top;
  const x = front + FACE.rider * FACE.long;
  const lean = (Math.atan2(y(x + 0.2) - y(x - 0.2), 0.4 * VIEW.perM) * 180) / Math.PI;
  return (
    <g>
      <g fill={FOAM} stroke={INK} strokeOpacity={0.35} strokeWidth={0.6}>
        {CREST.map((share, i) => {
          const place = front + share * FACE.long;
          return <circle key={share} cx={xOf(place).toFixed(1)} cy={(y(place) - 1).toFixed(1)} r={3.4 - (i % 2)} />;
        })}
      </g>
      <g transform={`translate(${xOf(x).toFixed(1)} ${(y(x) - 2).toFixed(1)})`}>
        <ellipse
          rx={23}
          ry={2.4}
          transform={`rotate(${lean.toFixed(1)})`}
          fill={BOARD}
          stroke={INK}
          strokeWidth={0.8}
        />
        <g fill="none" stroke="currentColor" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round">
          <path d={`M-9,${(-9 * Math.tan((lean * Math.PI) / 180) - 3).toFixed(1)} L-5,-13 L2,-21`} />
          <path d={`M11,${(11 * Math.tan((lean * Math.PI) / 180) - 3).toFixed(1)} L9,-13 L2,-21`} />
          <path d="M2,-21 L-1,-37" />
          <path d="M-14,-29 L-1,-35 L13,-30" />
        </g>
        <circle cx={-3} cy={-44} r={4.6} fill="currentColor" />
      </g>
    </g>
  );
}

/** One of the two speeds: its words and an arrow as long as it is fast, the river's pointing down the river, the wave's up it. */
function Speed({ y, text, m_s, hue, up }: { y: number; text: string; m_s: number; hue: string; up: boolean }) {
  const end = ARROW.x + ARROW.perMs * m_s;
  const [tip, back] = up ? [ARROW.x, ARROW.x + 8] : [end, end - 8];
  return (
    <g>
      <text x={12} y={y} fontSize={13} className="fill-current">
        {text}
      </text>
      <line x1={up ? back : ARROW.x} y1={y - 4} x2={up ? end : back} y2={y - 4} stroke={hue} strokeWidth={3} />
      <polygon points={`${tip},${y - 4} ${back},${y - 9} ${back},${y + 1}`} fill={hue} />
    </g>
  );
}

/** The river cut along its middle: sill, ramp and the bed below, the wave and the surfer on it. `gone` once the wave is over the sill or off the ramp. */
export function SceneView({
  setup,
  front,
  at,
  flecks,
  gone,
}: {
  setup: Setup;
  front: number;
  at: Moment;
  flecks: readonly number[];
  gone: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (value: number) => formatNumber(value, 2, locale);
  const w = (key: string, values?: Record<string, string>) => t(`experiments.riverwave.scene.${key}`, values);
  const swept = gone && front > FIRST_M;
  // Over the sill the river streams on, and its speed is the deep water's.
  const speed = gone && !swept ? setup.flow_m2_s / at.deep_m : at.water_m_s;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.riverwave.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <River setup={setup} front={front} swept={swept} />
      <Flecks setup={setup} front={front} flecks={flecks} swept={swept} />
      {!gone && <Rider setup={setup} front={front} />}
      <Speed y={18} text={w("water", { speed: n(speed) })} m_s={speed} hue={hue(WATER_HUE)} up={false} />
      {gone ? (
        <text x={12} y={36} fontSize={13} className="fill-current">
          {w("gone")}
        </text>
      ) : (
        <>
          <Speed y={36} text={w("wave", { speed: n(at.wave_m_s) })} m_s={at.wave_m_s} hue={hue(WAVE_HUE)} up />
          <text x={12} y={54} fontSize={13} className="fill-current">
            {w("depths", { thin: n(at.thin_m), deep: n(at.deep_m) })}
          </text>
        </>
      )}
    </svg>
  );
}

const CHART = { width: 360, height: 262, left: 34, right: 346, top: 56, foot: 212 } as const;
/** How far down the ramp and a little beyond it the chart goes, m, and its speeds, m/s. */
const ALONG = { from: 0, to: 5 } as const;
const SPEEDS = { least: 2, most: 8 } as const;
const acrossM = (m: number) => CHART.left + ((CHART.right - CHART.left) * (m - ALONG.from)) / (ALONG.to - ALONG.from);
const downMs = (m_s: number) =>
  CHART.foot - ((CHART.foot - CHART.top) * (m_s - SPEEDS.least)) / (SPEEDS.most - SPEEDS.least);
const PLACES = Array.from({ length: 100 }, (_, i) => FIRST_M + (i * (ALONG.to - FIRST_M)) / 99);

/** Lines and figures of a chart: `rows` across at their heights, `ticks` along its foot, and what the foot counts. */
function Grid({
  rows,
  ticks,
  axis,
}: {
  rows: readonly { y: number; text: string }[];
  ticks: readonly { x: number; text: string }[];
  axis: string;
}) {
  return (
    <g fontSize={13} className="fill-current">
      {rows.map(({ y, text }) => (
        <g key={text}>
          <line
            x1={CHART.left}
            y1={y}
            x2={CHART.right}
            y2={y}
            stroke="currentColor"
            strokeOpacity={y === CHART.foot ? 1 : 0.2}
          />
          <text x={CHART.left - 6} y={y + 4} textAnchor="end">
            {text}
          </text>
        </g>
      ))}
      {ticks.map(({ x, text }) => (
        <g key={text}>
          <line x1={x} y1={CHART.foot} x2={x} y2={CHART.foot + 5} stroke="currentColor" />
          <text x={x} y={CHART.foot + 19} textAnchor="middle">
            {text}
          </text>
        </g>
      ))}
      <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 9} textAnchor="middle">
        {axis}
      </text>
    </g>
  );
}

/** The water's speed and the wave's at every place on the ramp: where the lines cross, the wave stands. The dots are the wave now. */
export function SpeedChart({
  setup,
  shown,
  front,
  at,
}: {
  setup: Setup;
  shown: WaveFigures;
  front: number;
  at: Moment;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.riverwave.chart.${key}`);
  const all = PLACES.map((x) => ({ x, ...moment(setup, x) }));
  // Speeds over the chart's top are cut off there, not drawn along it.
  const line = (key: "water_m_s" | "wave_m_s") =>
    all
      .filter((p) => p[key] <= SPEEDS.most)
      .map((p) => `${acrossM(p.x).toFixed(1)},${downMs(p[key]).toFixed(1)}`)
      .join(" ");
  const lines = [
    { key: "water_m_s", name: "water", hue: hue(WATER_HUE), y: 20 },
    { key: "wave_m_s", name: "wave", hue: hue(WAVE_HUE), y: 39 },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.riverwave.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Grid
        rows={[2, 4, 6, 8].map((m_s) => ({ y: downMs(m_s), text: formatNumber(m_s, 0, locale) }))}
        ticks={[0, 1, 2, 3, 4, 5].map((m) => ({ x: acrossM(m), text: formatNumber(m, 0, locale) }))}
        axis={w("axis")}
      />
      <line
        x1={acrossM(RAMP_LONG_M)}
        y1={CHART.top}
        x2={acrossM(RAMP_LONG_M)}
        y2={CHART.foot}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      {shown.stands_m !== null && (
        <line
          x1={acrossM(shown.stands_m)}
          y1={CHART.top}
          x2={acrossM(shown.stands_m)}
          y2={CHART.foot}
          stroke="currentColor"
          strokeDasharray="5 4"
        />
      )}
      {lines.map((l) => (
        <g key={l.key}>
          <line x1={12} y1={l.y - 4} x2={36} y2={l.y - 4} stroke={l.hue} strokeWidth={2.5} />
          <text x={43} y={l.y} fontSize={13} className="fill-current">
            {w(l.name)}
          </text>
          <polyline points={line(l.key)} fill="none" stroke={l.hue} strokeWidth={2.5} />
          {front <= ALONG.to && at[l.key] <= SPEEDS.most && (
            <circle
              cx={acrossM(front)}
              cy={downMs(at[l.key])}
              r={5}
              fill={l.hue}
              stroke="currentColor"
              strokeWidth={1.5}
            />
          )}
        </g>
      ))}
    </svg>
  );
}

const LEVELS = { from: 1.2, to: 2 } as const;
const HIGHEST_STEP_M = 1.2;
const acrossLevel = (m: number) =>
  CHART.left + ((CHART.right - CHART.left) * (m - LEVELS.from)) / (LEVELS.to - LEVELS.from);
const downStep = (m: number) => CHART.foot - ((CHART.foot - 40) * m) / HIGHEST_STEP_M;

/** How high the wave is at every level below the ramp at which it stands, for the page's river. */
export function HeightChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.riverwave.heights.${key}`);
  const { lowest_m, highest_m } = figures(setup);
  const curve = Array.from({ length: 61 }, (_, i) => lowest_m + ((highest_m - lowest_m) * (i + 0.02)) / 60.04)
    .map((level_m) => ({ level_m, step: figures({ ...setup, level_m }).step_m }))
    .flatMap(({ level_m, step }) => (step === null ? [] : [{ level_m, step }]))
    .map(({ level_m, step }) => `${acrossLevel(level_m).toFixed(1)},${downStep(step).toFixed(1)}`)
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.riverwave.view_heights")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Grid
        rows={[0, 0.4, 0.8, 1.2].map((m) => ({ y: downStep(m), text: formatNumber(m, 1, locale) }))}
        ticks={[1.2, 1.4, 1.6, 1.8, 2].map((m) => ({ x: acrossLevel(m), text: formatNumber(m, 1, locale) }))}
        axis={w("axis")}
      />
      {[lowest_m, highest_m].map((level) => (
        <line
          key={level}
          x1={acrossLevel(level)}
          y1={downStep(HIGHEST_STEP_M)}
          x2={acrossLevel(level)}
          y2={CHART.foot}
          stroke="currentColor"
          strokeDasharray="5 4"
        />
      ))}
      <polyline points={curve} fill="none" stroke={hue(WAVE_HUE)} strokeWidth={2.5} />
      <text x={12} y={22} fontSize={13} className="fill-current">
        {w("height")}
      </text>
    </svg>
  );
}
