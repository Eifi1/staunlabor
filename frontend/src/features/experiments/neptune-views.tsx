/**
 * The drawings of the reckoned planet's page: `SceneView`, `ErrorChart`, `LeftChart`, `ValleyChart`.
 *
 * Apart from `neptune-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `neptune-sections.tsx` the text below it. Every number drawn is the
 * port's (`simulate/neptune.ts`).
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  degYear,
  DISTANCE_AU,
  EPOCH,
  ERRORS,
  NEPTUNE,
  URANUS_AU,
  URANUS_DEG,
  URANUS_DEG_YEAR,
  valley,
  YEARS,
  type Planet,
} from "./simulate/neptune";
import { STAGE, VIEW_FRAME } from "./stage";

const URANUS_HUE = 0;
const PLANET_HUE = 1;
const SUN_HUE = 3;

/** The scene from the north, the Sun in the middle: so many units an au, and the ring that carries Neptune's true place. */
const SCENE = { width: 480, height: 334, cx: 240, cy: 155, au: 2.8, ring: 144, dot: 8 };
/** The line of the pull: this thick where the planet is nearest, thinner with the square of the distance. */
const PULL = { thick: 5, thin: 0.6 };

/** A direction at a year, degrees, of what goes `degYear` a year and stood at `atEpoch` on 1 January 1847. */
const wayAt = (atEpoch: number, perYear: number, year: number) => atEpoch + perYear * (year - EPOCH);

/** The point `r` from the Sun in the direction `deg`, counted from the right against the clock, as the planets go. */
function toward(r: number, deg: number): [number, number] {
  const angle = (deg * Math.PI) / 180;
  return [SCENE.cx + r * Math.cos(angle), SCENE.cy - r * Math.sin(angle)];
}

const line = (points: [number, number][]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** A planet as a ring with a letter in it. */
function Body({
  at,
  letter,
  hue,
  dashed = false,
}: {
  at: [number, number];
  letter: string;
  hue: string;
  dashed?: boolean;
}) {
  const [x, y] = at;
  return (
    <>
      <circle
        cx={x}
        cy={y}
        r={SCENE.dot}
        fill="var(--bg-surface-2)"
        stroke={hue}
        strokeWidth={2}
        strokeDasharray={dashed ? "3 2" : undefined}
      />
      <text x={x} y={y + 4} fontSize={11} textAnchor="middle" className="fill-current">
        {letter}
      </text>
    </>
  );
}

/** The unseen planet beside Uranus: ahead of it, behind it, or (no planet, or level with it) neither. */
function pullsWhere(planet: Planet, year: number): "none" | "ahead" | "behind" {
  if (planet.mass_earths === 0) return "none";
  const apart =
    wayAt(planet.direction_deg, degYear(planet.distance_au), year) - wayAt(URANUS_DEG, URANUS_DEG_YEAR, year);
  return Math.sin((apart * Math.PI) / 180) >= 0 ? "ahead" : "behind";
}

/**
 * Uranus and the unseen planet on their ways round the Sun in a year, a line between them for the pull; Neptune's true
 * place on the outer ring once `reveal` asks for it.
 */
export function SceneView({ planet, year, reveal }: { planet: Planet; year: number; reveal: boolean }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { width, height, cx, cy, au, ring, dot } = SCENE;
  const uranus = toward(URANUS_AU * au, wayAt(URANUS_DEG, URANUS_DEG_YEAR, year));
  const unseen = toward(planet.distance_au * au, wayAt(planet.direction_deg, degYear(planet.distance_au), year));
  const real = wayAt(NEPTUNE.direction_deg, degYear(NEPTUNE.distance_au), year);
  const apart = Math.hypot(uranus[0] - unseen[0], uranus[1] - unseen[1]);
  const share = (((planet.distance_au - URANUS_AU) * au) / Math.max(apart, 1)) ** 2;
  const [innerX, innerY] = toward(NEPTUNE.distance_au * au + dot + 2, real);
  const [outerX, outerY] = toward(ring - dot, real);
  const where = pullsWhere(planet, year);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.neptune.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={cx} cy={cy} r={URANUS_AU * au} fill="none" stroke="currentColor" strokeOpacity={0.4} />
      <line x1={cx + ring - 6} y1={cy} x2={cx + ring + 6} y2={cy} stroke="currentColor" />
      <text x={cx + ring + 11} y={cy + 4} fontSize={12} className="fill-current">
        0°
      </text>
      <circle cx={cx} cy={cy} r={10} fill={hue(SUN_HUE)} />
      {where !== "none" && (
        <>
          <circle
            cx={cx}
            cy={cy}
            r={planet.distance_au * au}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.4}
            strokeDasharray="3 4"
          />
          <line
            x1={uranus[0]}
            y1={uranus[1]}
            x2={unseen[0]}
            y2={unseen[1]}
            stroke={hue(PLANET_HUE)}
            strokeWidth={PULL.thin + (PULL.thick - PULL.thin) * Math.min(1, share)}
          />
          <Body at={unseen} letter="?" hue={hue(PLANET_HUE)} dashed />
        </>
      )}
      {reveal && (
        <>
          <line x1={innerX} y1={innerY} x2={outerX} y2={outerY} stroke="currentColor" strokeDasharray="2 3" />
          <Body at={toward(ring, real)} letter="N" hue="currentColor" />
        </>
      )}
      <Body at={uranus} letter="U" hue={hue(URANUS_HUE)} />
      <text x={12} y={height - 9} fontSize={14} className="fill-current">
        {Math.floor(year)}
      </text>
      <text x={width - 12} y={height - 9} fontSize={14} textAnchor="end" className="fill-current">
        {t(`experiments.neptune.drawing.${where}`)}
      </text>
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 320, height: 178, left: 34, right: 308, base: 142, top: 28 };
const X_YEARS = [1780, 1800, 1820, 1840];

interface Span {
  low: number;
  high: number;
  ticks: number[];
}

const chartX = (value: number, { low, high }: Span) =>
  CHART.left + ((value - low) / (high - low)) * (CHART.right - CHART.left);
/** The height of a value; what lies beyond the chart stands at its edge. */
const chartY = (value: number, { low, high }: Span) =>
  CHART.base - ((Math.min(high, Math.max(low, value)) - low) / (high - low)) * (CHART.base - CHART.top);

/** Both axes with their numbers and names, round whatever the chart draws. */
function Chart({
  name,
  x,
  y,
  xName,
  yName,
  children,
}: {
  name: string;
  x: Span;
  y: Span;
  xName: string;
  yName: string;
  children: ReactNode;
}) {
  const locale = useLocale();
  const { width, height, left, right, base, top } = CHART;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={name}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      {y.low < 0 && (
        <line x1={left} y1={chartY(0, y)} x2={right} y2={chartY(0, y)} stroke="currentColor" strokeOpacity={0.4} />
      )}
      {children}
      {x.ticks.map((tick) => (
        <text key={tick} x={chartX(tick, x)} y={base + 14} fontSize={9} textAnchor="middle" className="fill-current">
          {tick}
        </text>
      ))}
      {y.ticks.map((tick) => (
        <text key={tick} x={left - 5} y={chartY(tick, y) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(tick, 0, locale)}
        </text>
      ))}
      <text x={4} y={12} fontSize={9} className="fill-current">
        {yName}
      </text>
      <text x={right} y={height - 7} fontSize={9} textAnchor="end" className="fill-current">
        {xName}
      </text>
    </svg>
  );
}

const YEAR_SPAN: Span = { low: 1777, high: 1848, ticks: X_YEARS };
const ERROR_SPAN: Span = { low: -80, high: 40, ticks: [-80, -40, 0, 40] };
const LEFT_SPAN: Span = { low: -20, high: 20, ticks: [-20, -10, 0, 10, 20] };

/** Where the clock stands, as a thin upright line. */
function YearLine({ year }: { year: number }) {
  const at = chartX(year, YEAR_SPAN);
  return <line x1={at} y1={CHART.top} x2={at} y2={CHART.base} stroke="currentColor" strokeDasharray="2 3" />;
}

/** Uranus's errors as dots, and what the theory with this planet says of them as a line. */
export function ErrorChart({ theory, year }: { theory: number[]; year: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <Chart
      name={t("experiments.neptune.view_errors")}
      x={YEAR_SPAN}
      y={ERROR_SPAN}
      xName={t("experiments.neptune.chart.year")}
      yName={t("experiments.neptune.chart.error")}
    >
      <YearLine year={year} />
      <polyline
        points={line(theory.map((value, i) => [chartX(YEARS[i], YEAR_SPAN), chartY(value, ERROR_SPAN)]))}
        fill="none"
        stroke={hue(PLANET_HUE)}
        strokeWidth={2}
      />
      {ERRORS.map((value, i) => (
        <circle
          key={YEARS[i]}
          cx={chartX(YEARS[i], YEAR_SPAN)}
          cy={chartY(value, ERROR_SPAN)}
          r={3}
          fill={hue(URANUS_HUE)}
        />
      ))}
    </Chart>
  );
}

/** What is left of the errors, a bar for each; a hollow end where one runs beyond the chart. */
export function LeftChart({ left }: { left: number[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <Chart
      name={t("experiments.neptune.view_left")}
      x={YEAR_SPAN}
      y={LEFT_SPAN}
      xName={t("experiments.neptune.chart.year")}
      yName={t("experiments.neptune.chart.left")}
    >
      {left.map((value, i) => {
        const [x, y] = [chartX(YEARS[i], YEAR_SPAN), chartY(value, LEFT_SPAN)];
        const beyond = Math.abs(value) > LEFT_SPAN.high;
        return (
          <g key={YEARS[i]}>
            <line x1={x} y1={chartY(0, LEFT_SPAN)} x2={x} y2={y} stroke={hue(URANUS_HUE)} strokeWidth={3} />
            <circle
              cx={x}
              cy={y}
              r={3}
              fill={beyond ? "var(--bg-surface-2)" : hue(URANUS_HUE)}
              stroke={hue(URANUS_HUE)}
              strokeWidth={1.5}
            />
          </g>
        );
      })}
    </Chart>
  );
}

const VALLEY_X: Span = { low: 1790, high: 1860, ticks: [1790, 1810, 1830, 1850] };
const VALLEY_Y: Span = { low: 0, high: 8, ticks: [0, 2, 4, 6, 8] };
const VALLEY_YEARS = Array.from({ length: 71 }, (_, i) => VALLEY_X.low + i);
const VALLEY_AU = [DISTANCE_AU[0], NEPTUNE.distance_au, DISTANCE_AU[1]];
const DASHES = ["6 3", undefined, "2 3"];

/** What is left at the best mass, over the year in which Uranus overtakes the unseen planet, for three distances. */
export function ValleyChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const valleys = useMemo(() => VALLEY_AU.map((distance) => valley(distance, VALLEY_YEARS)), []);
  return (
    <Chart
      name={t("experiments.neptune.view_valley")}
      x={VALLEY_X}
      y={VALLEY_Y}
      xName={t("experiments.neptune.chart.overtaken")}
      yName={t("experiments.neptune.chart.middle_left")}
    >
      {valleys.map((lefts, i) => (
        <g key={VALLEY_AU[i]}>
          <polyline
            points={line(lefts.map((left, k) => [chartX(VALLEY_YEARS[k], VALLEY_X), chartY(left, VALLEY_Y)]))}
            fill="none"
            stroke={hue(i)}
            strokeWidth={2}
            strokeDasharray={DASHES[i]}
          />
          <line
            x1={44}
            y1={104 + 13 * i}
            x2={62}
            y2={104 + 13 * i}
            stroke={hue(i)}
            strokeWidth={2}
            strokeDasharray={DASHES[i]}
          />
          <text x={67} y={107 + 13 * i} fontSize={9} className="fill-current">
            {`${formatNumber(VALLEY_AU[i], i === 1 ? 2 : 0, locale)} au`}
          </text>
        </g>
      ))}
    </Chart>
  );
}
