/**
 * The drawings of the climbing water's page: `RiseView`, `HeightChart`, `WidthChart`.
 *
 * Apart from `papertowel-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `papertowel-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/papertowel.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { TIME_MIN, figures, tubeCm, tubeEndCm, type Race, type RaceFigures } from "./simulate/papertowel";
import { STAGE, VIEW_FRAME } from "./stage";

type Point = readonly [number, number];
const curveOf = (points: Point[]) =>
  points.map(([x, y], k) => `${k ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)}`).join(" ");

/** The scene in its own units: the water's level, the ruler's top, the ruler, the tube, the paper and the words. */
const SCENE = {
  width: 520,
  height: 330,
  level: 280,
  top: 20,
  floor: 304,
  ruler: 52,
  tube: { x: 122, half: 7 },
  paper: { x: 192, width: 62 },
  right: 286,
  words: 304,
} as const;
/** The ruler's lengths and the steps of its figures, cm: the shortest that holds the tube's end is drawn. */
const RULERS = [
  { most: 32, step: 10 },
  { most: 55, step: 10 },
  { most: 105, step: 20 },
] as const;
/** The paper's fibres: where they start, across and up as shares of the strip, and how they lie. */
const FIBRES = Array.from({ length: 46 }, (_, k) => ({
  x: (k * 0.618034) % 1,
  y: (k + 0.5) / 46,
  turn: ((k * 137) % 180) - 90,
}));

/** The glass tube, open at both ends, with its water, the hollow surface and the mark of where it ends. */
function Tube({ stands, end }: { stands: number; end: number }) {
  const hue = useChartHue();
  const { x, half } = SCENE.tube;
  const left = x - half;
  const right = x + half;
  const dip = Math.min(5, Math.max(0, SCENE.level - stands));
  return (
    <g data-testid="tube">
      <path
        d={`M${left},${stands} Q${x},${stands + 2 * dip} ${right},${stands} V${SCENE.level + 12} H${left} Z`}
        fill={hue(0)}
        fillOpacity={0.75}
      />
      <path
        d={`M${left},${SCENE.top - 8} V${SCENE.level + 12} M${right},${SCENE.top - 8} V${SCENE.level + 12}`}
        stroke="currentColor"
        strokeWidth={2}
      />
      <path d={`M${left - 9},${end} H${right + 9}`} stroke="currentColor" strokeWidth={1.5} strokeDasharray="4 3" />
    </g>
  );
}

/** The strip of paper with its fibres, wet as far as the water has come, and the mark of where it ends. */
function Paper({ stands, end }: { stands: number; end: number }) {
  const hue = useChartHue();
  const { x, width } = SCENE.paper;
  const top = SCENE.top - 8;
  const long = SCENE.level + 12 - top;
  return (
    <g data-testid="paper">
      <rect x={x} y={top} width={width} height={long} fill="var(--bg-surface)" stroke="currentColor" />
      <rect x={x} y={stands} width={width} height={SCENE.level + 12 - stands} fill={hue(0)} fillOpacity={0.55} />
      <g stroke="currentColor" strokeOpacity={0.35}>
        {FIBRES.map((fibre) => {
          const [fx, fy] = [x + 9 + fibre.x * (width - 18), top + 8 + fibre.y * (long - 16)];
          return <path key={fibre.y} d="M-7,0 h14" transform={`translate(${fx} ${fy}) rotate(${fibre.turn})`} />;
        })}
      </g>
      <path d={`M${x - 9},${end} H${x + width + 9}`} stroke="currentColor" strokeWidth={1.5} strokeDasharray="4 3" />
    </g>
  );
}

/** The tube and the paper in one dish of water, on one ruler, with the time and both heights in words. */
export function RiseView({ race, shown }: { race: Race; shown: RaceFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.papertowel.scene.${key}`, values);
  const highest = Math.max(shown.tube_end_cm, shown.paper_end_cm);
  const ruler = RULERS.find(({ most }) => highest <= most) ?? RULERS[RULERS.length - 1];
  const y = (cm: number) => SCENE.level - (cm / ruler.most) * (SCENE.level - SCENE.top);
  const marks = Array.from({ length: Math.floor(ruler.most / ruler.step) + 1 }, (_, k) => k * ruler.step);
  const rows = [
    s("time", { minutes: formatNumber(race.time_min, 1, locale) }),
    s("tube", { height: formatNumber(shown.tube_cm, 1, locale) }),
    s("paper", { height: formatNumber(shown.paper_cm, 1, locale) }),
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.papertowel.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={74}
        y={SCENE.level}
        width={SCENE.right - 74}
        height={SCENE.floor - SCENE.level}
        fill={hue(0)}
        fillOpacity={0.35}
      />
      <Paper stands={y(shown.paper_cm)} end={y(shown.paper_end_cm)} />
      <Tube stands={y(shown.tube_cm)} end={y(shown.tube_end_cm)} />
      <path
        d={`M74,${SCENE.level - 10} V${SCENE.floor} H${SCENE.right} V${SCENE.level - 10}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <path d={`M${SCENE.ruler},${SCENE.top - 8} V${SCENE.level}`} stroke="currentColor" />
      <g fontSize={14} className="fill-current">
        {marks.map((cm) => (
          <g key={cm}>
            <path d={`M${SCENE.ruler - 6},${y(cm)} h6`} stroke="currentColor" />
            <text x={SCENE.ruler - 10} y={y(cm) + 5} textAnchor="end">
              {cm}
            </text>
          </g>
        ))}
        <text x={SCENE.ruler - 10} y={SCENE.floor + 18} textAnchor="end">
          cm
        </text>
        <text x={SCENE.tube.x} y={SCENE.floor + 18} textAnchor="middle">
          {s("glass")}
        </text>
        <text x={SCENE.paper.x + SCENE.paper.width / 2} y={SCENE.floor + 18} textAnchor="middle">
          {s("strip")}
        </text>
      </g>
      <g fontSize={15} className="fill-current">
        {rows.map((row, k) => (
          <text key={row} x={SCENE.words} y={34 + 24 * k}>
            {row}
          </text>
        ))}
      </g>
    </svg>
  );
}

/** A chart in its own units; its legend's rows stand above it. */
const CHART = { width: 340, left: 40, right: 322, high: 150, row: 18 } as const;
const SAMPLES = 60;

interface Row {
  text: string;
  colour: string;
  dash?: string;
}

interface Tick {
  value: number;
  text: string;
}

/** Where a chart with so many legend rows begins and ends. */
const boxOf = (rows: number) => {
  const top = 16 + CHART.row * rows;
  return { top, base: top + CHART.high, height: top + CHART.high + 44 };
};

/** The legend's rows, the frame and the axes' numbers, the same for both charts. */
function ChartFrame({
  rows,
  ticks,
  levels,
  x,
  y,
  axis,
}: {
  rows: readonly Row[];
  ticks: readonly Tick[];
  levels: readonly number[];
  x: (value: number) => number;
  y: (value: number) => number;
  axis: string;
}) {
  const { top, base } = boxOf(rows.length);
  return (
    <g fontSize={12} className="fill-current">
      {rows.map(({ text, colour, dash }, k) => (
        <g key={text}>
          <path d={`M10,${14 + CHART.row * k} h22`} stroke={colour} strokeWidth={3} strokeDasharray={dash} />
          <text x={38} y={18 + CHART.row * k}>
            {text}
          </text>
        </g>
      ))}
      <path d={`M${CHART.left},${top} V${base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {levels.map((value) => (
        <text key={value} x={CHART.left - 6} y={y(value) + 4} textAnchor="end">
          {value}
        </text>
      ))}
      {ticks.map(({ value, text }) => (
        <text key={value} x={x(value)} y={base + 17} textAnchor="middle">
          {text}
        </text>
      ))}
      <text x={CHART.right} y={base + 37} textAnchor="end">
        {axis}
      </text>
    </g>
  );
}

/** The height chart ends above what the square-root law gives after two hours, 26 cm. */
const HIGHEST_CM = 30;

/** The water in the paper over two hours, beside the square-root law that knows neither weight nor drying. */
export function HeightChart({ race, shown }: { race: Race; shown: RaceFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.papertowel.chart.${key}`);
  const { angle_deg, drying_g, width_mm } = race;
  // Closer together at the start, where the curve is steep.
  const course = useMemo(
    () =>
      Array.from({ length: SAMPLES + 1 }, (_, k) => {
        const time_min = TIME_MIN[1] * (k / SAMPLES) ** 2;
        return { time_min, ...figures({ angle_deg, drying_g, width_mm, time_min }) };
      }),
    [angle_deg, drying_g, width_mm],
  );
  const { base, height } = boxOf(2);
  const x = (minutes: number) => CHART.left + (minutes / TIME_MIN[1]) * (CHART.right - CHART.left);
  const y = (cm: number) => base - (cm / HIGHEST_CM) * CHART.high;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${height}`}
      role="img"
      aria-label={t("experiments.papertowel.view_height")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ChartFrame
        rows={[
          { text: c("paper"), colour: hue(0) },
          { text: c("root"), colour: hue(2), dash: "7 4" },
        ]}
        ticks={[0, 30, 60, 90, 120].map((value) => ({ value, text: String(value) }))}
        levels={[0, 10, 20, 30]}
        x={x}
        y={y}
        axis={c("time")}
      />
      <path
        d={curveOf(course.map((at): Point => [x(at.time_min), y(at.root_cm)]))}
        fill="none"
        stroke={hue(2)}
        strokeWidth={2}
        strokeDasharray="7 4"
      />
      <path
        d={curveOf(course.map((at): Point => [x(at.time_min), y(at.paper_cm)]))}
        fill="none"
        stroke={hue(0)}
        strokeWidth={2.5}
      />
      <circle cx={x(race.time_min)} cy={y(shown.paper_cm)} r={5} fill={hue(0)} stroke="currentColor" />
    </svg>
  );
}

/** The width chart: tubes from a hundredth of a millimetre to one, up to a metre, after a second, a minute and an hour. */
const TUBES = { thin: 0.01, decades: 2, most: 100, seconds: [1, 60, 3600] } as const;

/** How high the water stands in tubes of every width after three times, under Jurin's height: each time has its own best tube. */
export function WidthChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.papertowel.chart.${key}`);
  const { base, height } = boxOf(4);
  const x = (width: number) =>
    CHART.left + (Math.log10(width / TUBES.thin) / TUBES.decades) * (CHART.right - CHART.left);
  const y = (cm: number) => base - (cm / TUBES.most) * CHART.high;
  const curves = useMemo(() => {
    const widths = Array.from({ length: 2 * SAMPLES + 1 }, (_, k) => TUBES.thin * 10 ** (k / SAMPLES));
    return {
      ends: widths.map((width): Point => [width, tubeEndCm(width)]).filter(([, cm]) => cm <= TUBES.most),
      after: TUBES.seconds.map((seconds) => widths.map((width): Point => [width, tubeCm(width, seconds)])),
    };
  }, []);
  const drawn = (points: Point[]) => curveOf(points.map(([width, cm]): Point => [x(width), y(cm)]));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${height}`}
      role="img"
      aria-label={t("experiments.papertowel.view_width")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ChartFrame
        rows={[
          { text: c("end"), colour: "currentColor", dash: "3 4" },
          { text: c("hour"), colour: hue(2) },
          { text: c("minute"), colour: hue(0) },
          { text: c("second"), colour: hue(1) },
        ]}
        ticks={[0.01, 0.03, 0.1, 0.3, 1].map((value) => ({
          value,
          text: formatNumber(value, value < 0.1 ? 2 : value < 1 ? 1 : 0, locale),
        }))}
        levels={[0, 50, 100]}
        x={x}
        y={y}
        axis={c("width")}
      />
      {curves.after.map((points, k) => (
        <path key={TUBES.seconds[k]} d={drawn(points)} fill="none" stroke={hue([1, 0, 2][k])} strokeWidth={2.5} />
      ))}
      <path d={drawn(curves.ends)} fill="none" stroke="currentColor" strokeWidth={2} strokeDasharray="3 4" />
    </svg>
  );
}
