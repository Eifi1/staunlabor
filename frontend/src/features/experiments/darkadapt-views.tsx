/**
 * The drawings of the dark's page: `CatsView`, `ThresholdChart`, `TrickView`. The page (`darkadapt-page.tsx`) holds the
 * state and the play, `darkadapt-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/darkadapt.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  catLog,
  CATS_CD_M2,
  CONE_FLOOR,
  coneLog,
  fallMin,
  moment,
  NIGHT_MIN,
  ROD_HALF,
  ROD_RATE,
  rodLog,
  type Moment,
  type Night,
} from "./simulate/darkadapt";
import { STAGE, VIEW_FRAME } from "./stage";

/** The night is dark in either appearance, its words light. */
const NIGHT = { sky: "#0f1320", wall: "#1d2333", ink: "#e6e9f2", grey: "#a3a9b8" } as const;
const LAMP_INK = { white: "#fff3d6", red: "#e0261c", none: NIGHT.ink } as const;
const CAT_HUES = [1, 4, 2, 3, 0, 5] as const;
/** The scene in its own units: the wall's top, where the first cat sits and how far apart they sit. */
const SCENE = { width: 560, height: 236, wall: 172, first: 47, apart: 93.2 };
/** How many powers of ten above the threshold a cat is drawn at its fullest. */
const FULL_LOG = 1.5;

/** A cat sitting on the wall, its feet at the origin. */
function Cat({ x, fill, opacity }: { x: number; fill: string; opacity: number }) {
  return (
    <g transform={`translate(${x.toFixed(1)},${SCENE.wall})`} opacity={opacity} fill={fill}>
      <path d="M-22,0 C-31,-34 -14,-48 0,-48 C14,-48 31,-34 22,0 Z" />
      <circle cx={0} cy={-57} r={17} />
      <path d="M-16,-61 L-14,-83 L-3,-72 Z M16,-61 L14,-83 L3,-72 Z" />
      <path d="M20,-4 C38,-6 38,-24 31,-32" fill="none" stroke={fill} strokeWidth={6} strokeLinecap="round" />
      <circle cx={-6} cy={-59} r={2.4} fill={NIGHT.sky} />
      <circle cx={6} cy={-59} r={2.4} fill={NIGHT.sky} />
    </g>
  );
}

/**
 * Six cats on a wall, each a tenth as bright as the one before, and of them those the eye makes out at this minute: in
 * colour where the cones reach, grey where only the rods do. While the lamp shines, the lamp alone.
 */
export function CatsView({ night, minute, at }: { night: Night; minute: number; at: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.darkadapt.scene.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.darkadapt.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={SCENE.width} height={SCENE.height} fill={NIGHT.sky} />
      <rect y={SCENE.wall} width={SCENE.width} height={SCENE.height - SCENE.wall} fill={NIGHT.wall} />
      {at.lit && (
        <g fill={LAMP_INK[night.lamp]}>
          <circle cx={SCENE.width / 2} cy={100} r={64} fillOpacity={0.18} />
          <circle cx={SCENE.width / 2} cy={100} r={44} fillOpacity={0.35} />
          <circle cx={SCENE.width / 2} cy={100} r={25} />
        </g>
      )}
      {CATS_CD_M2.map((luminance, i) => {
        const x = SCENE.first + i * SCENE.apart;
        const above = catLog(luminance) - at.level;
        const seen = !at.lit && i < at.seen;
        return (
          <g key={luminance}>
            {seen && (
              <Cat
                x={x}
                fill={i < at.coloured ? hue(CAT_HUES[i]) : NIGHT.grey}
                opacity={0.4 + 0.6 * Math.min(1, above / FULL_LOG)}
              />
            )}
            <text x={x} y={194} fontSize={13} textAnchor="middle" fill={NIGHT.ink} fillOpacity={seen ? 1 : 0.6}>
              {formatNumber(luminance, i, locale)}
            </text>
          </g>
        );
      })}
      <text x={SCENE.width / 2} y={222} fontSize={13} textAnchor="middle" fill={NIGHT.ink}>
        {s("brightness")}
      </text>
      <text x={10} y={22} fontSize={14} fontWeight={600} fill={NIGHT.ink}>
        {s("minute", { min: formatNumber(minute, 1, locale) })}
      </text>
      <text x={SCENE.width - 10} y={22} fontSize={14} textAnchor="end" fill={NIGHT.ink}>
        {s(at.lit ? "lamp" : at.by_rods ? "rods" : "cones")}
      </text>
    </svg>
  );
}

const CHART = { width: 320, height: 176, left: 46, right: 310, base: 146, top: 20, most: 5.2 };
const CHART_STEP_MIN = 0.25;
const chartX = (minute: number) => CHART.left + (minute / NIGHT_MIN) * (CHART.right - CHART.left);
const chartY = (level: number) => CHART.base - (level / CHART.most) * (CHART.base - CHART.top);

/** The night's minutes in the runs the lamp leaves dark, with the runs' own ends. */
function darkRuns(night: Night): [number, Moment][][] {
  const off = night.lamp_min + night.lamp_s / 60;
  const spans =
    night.lamp === "none"
      ? [[0, NIGHT_MIN]]
      : [
          [0, night.lamp_min - 1e-6],
          [off + 1e-6, NIGHT_MIN],
        ];
  return spans
    .filter(([from, to]) => to > from)
    .map(([from, to]) => {
      const steps = Math.ceil((to - from) / CHART_STEP_MIN);
      return Array.from({ length: steps + 1 }, (_, i): [number, Moment] => {
        const minute = Math.min(to, from + (i * (to - from)) / steps);
        return [minute, moment(night, minute)];
      });
    });
}

const line = (run: [number, Moment][], level: (at: Moment) => number) =>
  run.map(([minute, at]) => `${chartX(minute).toFixed(1)},${chartY(level(at)).toFixed(1)}`).join(" ");

/**
 * How much light the eye needs over the whole night, in powers of ten: the threshold (thick), what the cones alone would
 * need (dashed), the lamp (a band) and the minute shown (a dot).
 */
export function ThresholdChart({ night, minute, at }: { night: Night; minute: number; at: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const runs = useMemo(() => darkRuns(night), [night]);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.darkadapt.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {night.lamp !== "none" && (
        <rect
          x={chartX(night.lamp_min)}
          y={CHART.top}
          width={Math.max(1.5, chartX(night.lamp_s / 60) - CHART.left)}
          height={CHART.base - CHART.top}
          fill={night.lamp === "red" ? LAMP_INK.red : hue(1)}
          fillOpacity={0.45}
        />
      )}
      {[0, 1, 2, 3, 4, 5].map((power) => (
        <g key={power}>
          <line
            x1={CHART.left}
            y1={chartY(power)}
            x2={CHART.right}
            y2={chartY(power)}
            stroke="currentColor"
            strokeOpacity={power === 0 ? 1 : 0.18}
          />
          <text x={CHART.left - 4} y={chartY(power) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {formatNumber(10 ** power, 0, locale)}
          </text>
        </g>
      ))}
      {runs.map((run) => (
        <g key={run[0][0]} fill="none" strokeLinejoin="round">
          <polyline
            points={line(run, (m) => coneLog(m.cones))}
            stroke={hue(4)}
            strokeWidth={1.5}
            strokeDasharray="4 3"
          />
          <polyline points={line(run, (m) => m.level)} stroke={hue(2)} strokeWidth={2.5} />
        </g>
      ))}
      {!at.lit && <circle cx={chartX(minute)} cy={chartY(at.level)} r={4.5} fill={hue(2)} />}
      {[0, 15, 30, 45, 60].map((tick) => (
        <text key={tick} x={chartX(tick)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {tick}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 5} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.darkadapt.chart.minutes")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.darkadapt.chart.light")}
      </text>
    </svg>
  );
}

const TRICK = { width: 320, height: 172, left: 12, right: 308, top: 18, base: 140, minutes: 30, start: 0.98 };
/** The share of the pigment still missing at the mark. */
const MARK = 0.01;

/**
 * The rods' pigment made anew (solid, from nothing at the foot to all at the top) and how much more light the rods still
 * need than at their best (dashed, in powers of ten, once they see better than the cones), with the minute marked at which
 * a hundredth of the pigment is missing.
 */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, minutes, start } = TRICK;
  const x = (minute: number) => left + (minute / minutes) * (right - left);
  const share = (v: number) => base - v * (base - top);
  const night: Night = { bleached: start, lamp: "none", lamp_cd_m2: 100, lamp_s: 60, lamp_min: 30 };
  const run = Array.from({ length: 121 }, (_, i) => {
    const minute = (i * minutes) / 120;
    return { minute, rods: moment(night, minute).rods };
  });
  const points = (rows: typeof run, y: (rods: number) => number) =>
    rows.map((row) => `${x(row.minute).toFixed(1)},${y(row.rods).toFixed(1)}`).join(" ");
  const need = (rods: number) => share(rodLog(rods) / CONE_FLOOR);
  const mark = x(fallMin(start, MARK, ROD_RATE, ROD_HALF));
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.darkadapt.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={mark} y1={top} x2={mark} y2={base} stroke="currentColor" strokeOpacity={0.4} strokeDasharray="2 3" />
      <polyline points={points(run, (rods) => share(1 - rods))} fill="none" stroke={hue(3)} strokeWidth={2.5} />
      <polyline
        points={points(
          run.filter((row) => rodLog(row.rods) <= CONE_FLOOR),
          need,
        )}
        fill="none"
        stroke={hue(2)}
        strokeWidth={2.5}
        strokeDasharray="6 3"
      />
      <circle cx={mark} cy={share(1 - MARK)} r={4} fill={hue(3)} />
      <circle cx={mark} cy={need(MARK)} r={4} fill={hue(2)} />
      <text x={mark + 8} y={share(1 - MARK) + 15} fontSize={10} className="fill-current">
        {t("experiments.darkadapt.trick.pigment", { pct: formatNumber(100 * (1 - MARK), 0, locale) })}
      </text>
      <text x={mark + 9} y={need(MARK) - 4} fontSize={10} className="fill-current">
        {t("experiments.darkadapt.trick.light", { n: formatNumber(10 ** rodLog(MARK), 0, locale) })}
      </text>
      {[0, 10, 20, 30].map((tick) => (
        <text key={tick} x={x(tick)} y={base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {tick}
        </text>
      ))}
      <text x={right} y={TRICK.height - 5} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.darkadapt.chart.minutes")}
      </text>
    </svg>
  );
}
