/**
 * The drawings of the page "The big moon on the horizon": `SceneView` (the night with the two moons the visitor sets
 * equal), `RisingView` (one moon at five heights, for the overview), `MoonView` (the moon as a telescope shows it, with its
 * width and height), `HeightChart` (both over the altitude), `WayView` (why the low moon is farther) and `SeenView`
 * (measured against seen).
 *
 * Apart from `moonillusion-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). The night's colours are the
 * same in light and dark: a white sky would be another picture.
 */

import { useId, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, SEEN_RATIO, type Moon, type MoonFigures } from "./simulate/moonillusion";
import { STAGE, VIEW_FRAME } from "./stage";

const NIGHT = {
  top: "#0a1230",
  low: "#33406e",
  ground: "#121d1a",
  tree: "#060c0a",
  road: "#2b3236",
  window: "#f2c86b",
  moon: "#f6efd6",
  sea: "#d8cdab",
  mark: "#ff8a65",
  words: "#ffffff",
} as const;

const WIDTH_HUE = 1;
const HEIGHT_HUE = 3;

const VIEW = { width: 400, height: 300 } as const;
/** The horizon, and the middle of the lower and of the upper moon. */
const HORIZON = 222;
const LOW = { x: 120, y: 185 } as const;
const HIGH = { x: 295, y: 75 } as const;
/** How many times as far as the nearest things the pairs of trees along the road stand. */
const TREES = [10, 6, 4, 2.6, 1.8, 1.3] as const;
/** The houses on the horizon: their left edge and their width. */
const HOUSES = [
  [172, 6],
  [184, 8],
  [196, 5],
  [226, 7],
  [60, 6],
  [48, 8],
] as const;

function Frame({ label, height, children }: { label: string; height: number; children: ReactNode }) {
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      {children}
    </svg>
  );
}

/** The moon's disc with three of its seas, `d` wide and, pressed flat, `h` high. */
function Disc({ x, y, d, h = d, opacity = 1 }: { x: number; y: number; d: number; h?: number; opacity?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${d / 2} ${h / 2})`} opacity={opacity}>
      <circle r={1} fill={NIGHT.moon} />
      <g fill={NIGHT.sea}>
        <ellipse cx={-0.3} cy={-0.35} rx={0.32} ry={0.27} />
        <ellipse cx={0.32} cy={-0.18} rx={0.24} ry={0.3} />
        <ellipse cx={-0.42} cy={0.25} rx={0.22} ry={0.28} />
      </g>
    </g>
  );
}

function Sky() {
  const id = useId();
  return (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={NIGHT.top} />
          <stop offset="0.74" stopColor={NIGHT.low} />
        </linearGradient>
      </defs>
      <rect width={VIEW.width} height={VIEW.height} fill={`url(#${id})`} />
    </>
  );
}

function Tree({ x, foot, height }: { x: number; foot: number; height: number }) {
  return (
    <g fill={NIGHT.tree}>
      <rect x={x - height * 0.04} y={foot - height * 0.4} width={height * 0.08} height={height * 0.4} />
      <ellipse cx={x} cy={foot - height * 0.64} rx={height * 0.24} ry={height * 0.36} />
    </g>
  );
}

/** A road to the horizon, trees along it that shrink with the distance, and small houses far out. */
function Landscape() {
  const { width, height } = VIEW;
  return (
    <g data-testid="landscape">
      <path
        d={`M0,${HORIZON} L40,${HORIZON - 5} L90,${HORIZON - 1} L230,${HORIZON - 2} L310,${HORIZON - 9} L${width},${HORIZON - 3} V${height} H0 Z`}
        fill={NIGHT.ground}
      />
      <path d={`M40,${height} L${LOW.x - 1},${HORIZON} h2 L200,${height} Z`} fill={NIGHT.road} />
      {HOUSES.map(([x, w]) => (
        <g key={x}>
          <path
            d={`M${x},${HORIZON + 2} v${-w * 0.7} l${w / 2},${-w * 0.5} l${w / 2},${w * 0.5} v${w * 0.7} Z`}
            fill={NIGHT.tree}
          />
          <rect x={x + w * 0.35} y={HORIZON + 2 - w * 0.5} width={1.6} height={1.6} fill={NIGHT.window} />
        </g>
      ))}
      {TREES.flatMap((far) =>
        [-1, 1].map((side) => (
          <Tree key={side * far} x={LOW.x + (side * 110) / far} foot={HORIZON + 78 / far} height={110 / far} />
        )),
      )}
    </g>
  );
}

/** A moon's width as a line with two ends, its share of the lower moon's beside it. */
function Measure({ x, y, d, text, below = false }: { x: number; y: number; d: number; text: string; below?: boolean }) {
  return (
    <g>
      <path
        d={`M${x - d / 2},${y - 4} v8 M${x + d / 2},${y - 4} v8 M${x - d / 2},${y} h${d}`}
        stroke={NIGHT.mark}
        strokeWidth={1.5}
        fill="none"
      />
      <text x={x} y={below ? y + 20 : y - 8} fontSize={14} textAnchor="middle" fill={NIGHT.words}>
        {text}
      </text>
    </g>
  );
}

/** Two moons in one night: the lower one given, the upper one the visitor's; once told, both widths and the lower one's rim
 *  laid over the upper one. */
export function SceneView(props: { landscape: boolean; low: number; high: number; told: boolean }) {
  const { landscape, low, high, told } = props;
  const { t } = useTranslation();
  const locale = useLocale();
  const percent = (ratio: number) => `${formatNumber(100 * ratio, 0, locale)} %`;
  return (
    <Frame label={t(`experiments.moonillusion.view.${landscape ? "with" : "without"}`)} height={VIEW.height}>
      <Sky />
      {landscape && <Landscape />}
      <Disc {...LOW} d={low} />
      <Disc {...HIGH} d={high} />
      {told && (
        <g data-testid="told">
          <circle
            cx={HIGH.x}
            cy={HIGH.y}
            r={low / 2}
            fill="none"
            stroke={NIGHT.mark}
            strokeWidth={1.5}
            strokeDasharray="4 3"
          />
          <Measure x={LOW.x} y={LOW.y - low / 2 - 9} d={low} text={percent(1)} />
          <Measure x={HIGH.x} y={HIGH.y + Math.max(low, high) / 2 + 9} d={high} text={percent(high / low)} below />
        </g>
      )}
    </Frame>
  );
}

/** The preview's five moons: equally wide, on a line from the horizon up; the way of the bright one is `part` of it. */
const RISING = { size: 48, moons: 5, faint: 0.35 } as const;

export function RisingView({ part }: { part: number }) {
  const { t } = useTranslation();
  const at = (share: number) => ({ x: LOW.x + share * (HIGH.x - LOW.x), y: LOW.y + share * (HIGH.y - LOW.y) });
  return (
    <Frame label={t("experiments.moonillusion.view.preview")} height={VIEW.height}>
      <Sky />
      <Landscape />
      {Array.from({ length: RISING.moons }, (_, k) => (
        <Disc key={k} {...at(k / (RISING.moons - 1))} d={RISING.size} opacity={RISING.faint} />
      ))}
      <Disc {...at(part)} d={RISING.size} />
    </Frame>
  );
}

/** The telescope: units of the drawing for a minute of arc, and the disc's middle. */
const SCOPE = { scale: 5, x: 150, y: 165, gap: 14 } as const;

/** The moon large, its width and height, the same moon overhead as a dashed rim, and the horizon where it is in sight. */
export function MoonView({ shown }: { shown: MoonFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { scale, x, y, gap } = SCOPE;
  const [w, h] = [shown.width_arcmin * scale, shown.height_arcmin * scale];
  const overhead = w / (1 - shown.narrower_pct / 100);
  const horizon = y + h / 2 + 60 * shown.foot_deg * scale;
  const line = y - overhead / 2 - gap;
  const side = x + overhead / 2 + gap;
  const words = (key: string, value: number) =>
    t(`experiments.moonillusion.play.${key}`, { value: formatNumber(value, 1, locale) });
  return (
    <Frame label={t("experiments.moonillusion.view.moon")} height={VIEW.height}>
      <rect width={VIEW.width} height={VIEW.height} fill={NIGHT.top} />
      {horizon < VIEW.height && (
        <rect
          data-testid="horizon"
          y={horizon}
          width={VIEW.width}
          height={VIEW.height - horizon}
          fill={NIGHT.ground}
          stroke={NIGHT.low}
        />
      )}
      <Disc x={x} y={y} d={w} h={h} />
      <circle cx={x} cy={y} r={overhead / 2} fill="none" stroke={NIGHT.mark} strokeWidth={1.5} strokeDasharray="5 4" />
      <g stroke={NIGHT.words} strokeWidth={1.5} fill="none">
        <path d={`M${x - w / 2},${line - 5} v10 M${x + w / 2},${line - 5} v10 M${x - w / 2},${line} h${w}`} />
        <path d={`M${side - 5},${y - h / 2} h10 M${side - 5},${y + h / 2} h10 M${side},${y - h / 2} v${h}`} />
      </g>
      <g fill={NIGHT.words} fontSize={15}>
        <text x={x} y={line - 12} textAnchor="middle">
          {words("wide", shown.width_arcmin)}
        </text>
        <text x={side + 10} y={y + 5}>
          {words("high", shown.height_arcmin)}
        </text>
      </g>
    </Frame>
  );
}

/** The chart ends where the disc is round again, to the eye. */
const CHART = { step_deg: 0.25, end_deg: 20 } as const;

export function HeightChart({ moon }: { moon: Moon }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.moonillusion.chart.${key}`);
  const rows = Array.from({ length: CHART.end_deg / CHART.step_deg }, (_, k) => {
    const altitude = CHART.step_deg * (k + 1);
    const seen = figures({ ...moon, altitude_deg: altitude });
    return { altitude, width: seen.width_arcmin, height: seen.height_arcmin };
  });
  const series = [
    { key: "width", label: c("width"), color: hue(WIDTH_HUE) },
    { key: "height", label: c("height"), color: hue(HEIGHT_HUE) },
  ];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: c("axis"), format: (v) => formatNumber(v, 0, locale) }]}
        x={{ key: "altitude", title: c("altitude"), format: (v) => formatNumber(v, 0, locale) }}
        references={moon.altitude_deg <= CHART.end_deg ? [{ axis: "x", value: moon.altitude_deg }] : []}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

const WAY = { height: 220, earth: 35, x: 60, moon_x: 335, moon: 11, rows: [62, 170] } as const;

/** The earth twice, the visitor once on the side towards the moon and once with it on his horizon. */
export function WayView({ moon }: { moon: Moon }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { x, earth, moon_x, rows } = WAY;
  const color = useChartHue()(HEIGHT_HUE);
  const lanes = [
    { key: "high", y: rows[0], foot: [x + earth, rows[0]], altitude: 90, words: rows[0] - 10 },
    { key: "low", y: rows[1], foot: [x, rows[1] - earth], altitude: 0.25, words: rows[1] - 32 },
  ] as const;
  return (
    <Frame label={t("experiments.moonillusion.view.way")} height={WAY.height}>
      {lanes.map(({ key, y, foot, altitude, words }) => {
        const away = figures({ ...moon, altitude_deg: altitude }).range_km;
        return (
          <g key={key}>
            <circle cx={x} cy={y} r={earth} fill="none" stroke="currentColor" strokeWidth={1.5} />
            <circle cx={x} cy={y} r={2} className="fill-current" />
            <line x1={foot[0]} y1={foot[1]} x2={moon_x} y2={y} stroke={color} strokeWidth={2} />
            <circle cx={foot[0]} cy={foot[1]} r={4} fill={color} />
            <circle cx={moon_x} cy={y} r={WAY.moon} fill={NIGHT.moon} stroke="currentColor" />
            <g className="fill-current" fontSize={14}>
              <text x={8} y={y - earth - 13}>
                {t(`experiments.moonillusion.way.${key}`)}
              </text>
              <text x={215} y={words} textAnchor="middle">
                {`${formatNumber(100 * Math.round(away / 100), 0, locale)} km`}
              </text>
            </g>
          </g>
        );
      })}
    </Frame>
  );
}

const SEEN = { height: 190, radius: 36, y: 72, at: [68, 200, 332], words: 152, percent: 172 } as const;

/** Three discs in one scale: the moon overhead, the low one as measured, the low one as it usually looks. */
export function SeenView({ moon }: { moon: Moon }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { radius, y, at } = SEEN;
  const low = figures(moon);
  const wide = 1 - low.narrower_pct / 100;
  const discs = [
    { key: "top", ratio: 1, high: 1 },
    { key: "measured", ratio: wide, high: wide * (1 - low.flatter_pct / 100) },
    { key: "seen", ratio: SEEN_RATIO, high: SEEN_RATIO },
  ];
  return (
    <Frame label={t("experiments.moonillusion.view.seen")} height={SEEN.height}>
      {discs.map(({ key, ratio, high }, k) => (
        <g key={key}>
          <ellipse
            cx={at[k]}
            cy={y}
            rx={radius * ratio}
            ry={radius * high}
            fill={NIGHT.moon}
            fillOpacity={key === "seen" ? 0.35 : 1}
            stroke="currentColor"
            strokeDasharray={key === "seen" ? "5 4" : undefined}
          />
          <g className="fill-current" fontSize={14} textAnchor="middle">
            <text x={at[k]} y={SEEN.words}>
              {t(`experiments.moonillusion.seen.${key}`)}
            </text>
            <text x={at[k]} y={SEEN.percent}>
              {`${formatNumber(100 * ratio, 0, locale)} %`}
            </text>
          </g>
        </g>
      ))}
    </Frame>
  );
}
