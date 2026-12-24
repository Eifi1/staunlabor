/**
 * The drawings of the gas in the cellar: `SceneView` (the house in section, the
 * chain's stations in the ground and, as bars, in the cellar's air), `CourseChart`
 * (the radon over the last ten days) and `TrickView` (the level it ends at over
 * the air changes, both on scales of ten).
 *
 * Apart from `radon-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `radon-sections.tsx` the
 * text below it. Every number drawn is the port's (`simulate/radon.ts`); the
 * places of the dots alone are this file's.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { WINDOW_H, airAt, type Course } from "./radon-course";
import { AIR_PER_H, HALF_LIVES_H, OUTSIDE_BQ_M3, steady, type Cellar, type CellarReading } from "./simulate/radon";
import { STAGE, VIEW_FRAME } from "./stage";

const GAS_HUE = 0;
const CHILD_HUE = 1;
const MARK_HUE = 3;
/** The Swiss reference value, Bq/m³, a year's average (Federal Office of Public Health). */
const REFERENCE = 300;

const digitsOf = (level: number) => (level < 99.5 ? 1 : 0);

/** The next of 1, 2, 5, 10, 20, … that holds `need`. */
function roundTop(need: number): number {
  const ten = 10 ** Math.floor(Math.log10(need));
  return [1, 2, 5, 10].map((k) => k * ten).find((top) => top >= need * 0.999) ?? 10 * ten;
}

/** The scene in its own units: the ground's level, the house and the cellar under it. */
const SCENE = { width: 400, height: 300, ground: 128 };
const HOUSE = { left: 222, right: 388, eaves: 62, ridge: 18, floor: 208 };
const WINDOW = { top: 134, foot: 156 };
const CRACK_X = 344;
/** One dot for so many Bq/m³, and no more dots than this. */
const DOT_BQ = 10;
const MOST_DOTS = 300;

/** A number from 0 to 1 that looks like chance and is the same for the same `n`. */
const share = (n: number) => Math.abs((Math.sin(n * 12.9898) * 43758.5453) % 1);

/** The radon in the cellar's air, drifting. */
function Dots({ radon, hours }: { radon: number; hours: number }) {
  const hue = useChartHue();
  const { left, right, floor } = HOUSE;
  const count = Math.min(MOST_DOTS, Math.round(radon / DOT_BQ));
  return (
    <g fill={hue(GAS_HUE)}>
      {Array.from({ length: count }, (_, i) => (
        <circle
          key={i}
          cx={left + 10 + share(i + 1) * (right - left - 20) + 3 * Math.sin(0.35 * hours + i)}
          cy={SCENE.ground + 12 + share(i + 501) * (floor - SCENE.ground - 22) + 3 * Math.cos(0.29 * hours + 2 * i)}
          r={2}
        />
      ))}
    </g>
  );
}

/** The house with its cellar, the window, the crack in the floor, and the level written over it. */
function House({ cellar, course, shown }: { cellar: Cellar; course: Course; shown: CellarReading }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, eaves, ridge, floor } = HOUSE;
  const { ground } = SCENE;
  const open = course.closes !== null;
  const middle = (left + right) / 2;
  const leak = open ? 5 : cellar.air_per_h === 0 ? 0 : 1 + 3 * Math.min(1, Math.sqrt(cellar.air_per_h));
  const rise = cellar.inflow_bq_m3_h === 0 ? 0 : 1.5 + 4 * Math.sqrt(cellar.inflow_bq_m3_h / 300);
  const windowY = (WINDOW.top + WINDOW.foot) / 2;
  return (
    <g>
      <rect x={left} y={ground} width={right - left} height={floor - ground} className="fill-surface" />
      <Dots radon={shown.radon} hours={course.hours} />
      <path
        d={`M${left - 8},${eaves + 4} L${middle},${ridge} L${right + 8},${eaves + 4} M${left},${eaves} V${ground} M${right},${eaves} V${ground} M${left},${ground} H${right} V${floor} H${CRACK_X + 3} M${CRACK_X - 3},${floor} H${left} V${WINDOW.foot} M${left},${WINDOW.top} V${ground}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
      />
      {/* The light shaft before the window, and the window: shut in the wall, or swung in. */}
      <path d={`M${left},${WINDOW.foot + 4} H${left - 16} V${ground}`} fill="none" stroke="currentColor" />
      <line
        x1={left}
        y1={WINDOW.top}
        x2={open ? left + 15 : left}
        y2={open ? WINDOW.top + 15 : WINDOW.foot}
        stroke={hue(MARK_HUE)}
        strokeWidth={2.5}
        data-testid={open ? "window-open" : "window-shut"}
      />
      {leak > 0 && (
        <path
          d={`M${left + 3},${windowY + 4} H${left - 9} V${ground - 9} m-4,5 l4,-6 l4,6`}
          fill="none"
          stroke={hue(GAS_HUE)}
          strokeWidth={leak}
          strokeOpacity={0.6}
        />
      )}
      {rise > 0 && (
        <path
          d={`M${CRACK_X},240 V${floor - 9} m-5,6 l5,-7 l5,7`}
          fill="none"
          stroke={hue(GAS_HUE)}
          strokeWidth={rise}
          strokeOpacity={0.6}
        />
      )}
      <text x={middle} y={94} fontSize={18} fontWeight={600} textAnchor="middle" className="fill-current">
        {`${formatNumber(shown.radon, digitsOf(shown.radon), locale)} Bq/m³`}
      </text>
      <text x={middle} y={111} fontSize={10} textAnchor="middle" className="fill-current">
        {t("experiments.radon.scene.level")}
      </text>
    </g>
  );
}

/** The chain's stations in the stone, from uranium-238 to radium-226, and the gas that leaves it. */
const STONE = ["U-238", "Th-234", "Pa-234m", "U-234", "Th-230", "Ra-226"] as const;
const BEADS = { left: 34, step: 62, y: 252 };

function Stone() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, step, y } = BEADS;
  return (
    <g>
      <line x1={left} y1={y} x2={left + 5 * step} y2={y} stroke="currentColor" strokeWidth={1.5} />
      {STONE.map((name, i) => (
        <g key={name}>
          <circle cx={left + i * step} cy={y} r={5.5} className="fill-current" />
          <text
            x={left + i * step}
            y={y + 19}
            fontSize={10}
            fontWeight={600}
            textAnchor="middle"
            className="fill-current"
          >
            {name}
          </text>
          <text x={left + i * step} y={y + 32} fontSize={8.5} textAnchor="middle" className="fill-current">
            {t(`experiments.radon.scene.stone.${i}`)}
          </text>
        </g>
      ))}
      <text x={10} y={y - 22} fontSize={10} className="fill-current">
        {t("experiments.radon.scene.ground")}
      </text>
      <text x={CRACK_X - 12} y={y - 22} fontSize={10} fontWeight={600} textAnchor="end" fill={hue(GAS_HUE)}>
        {t("experiments.radon.scene.gas")}
      </text>
    </g>
  );
}

const BARS = { left: 76, right: 164, top: 30, step: 19 };

/** Decays a second in a cubic metre of the cellar's air, station by station. */
function Bars({ shown }: { shown: CellarReading }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = [
    ["Rn-222", shown.radon],
    ["Po-218", shown.polonium],
    ["Pb-214", shown.lead],
    ["Bi-214", shown.bismuth],
    // It lasts 0.16 ms: as often as the bismuth before it.
    ["Po-214", shown.bismuth],
  ] as const;
  const top = roundTop(Math.max(shown.radon, shown.final, REFERENCE / 6));
  return (
    <g>
      <text x={10} y={17} fontSize={10} className="fill-current">
        {t("experiments.radon.scene.bars")}
      </text>
      {rows.map(([name, level], i) => {
        const y = BARS.top + i * BARS.step;
        return (
          <g key={name}>
            <text x={10} y={y + 6} fontSize={9.5} fontWeight={600} className="fill-current">
              {name}
            </text>
            <text x={10} y={y + 14.5} fontSize={7.5} className="fill-current">
              {t(`experiments.radon.scene.air.${i}`)}
            </text>
            <rect
              x={BARS.left}
              y={y}
              width={Math.max(0.5, (level / top) * (BARS.right - BARS.left))}
              height={11}
              fill={hue(i === 0 ? GAS_HUE : CHILD_HUE)}
              data-testid={`bar-${name}`}
            />
            <text x={BARS.right + 38} y={y + 9} fontSize={9.5} textAnchor="end" className="fill-current">
              {formatNumber(level, digitsOf(level), locale)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/**
 * The house in section: in the ground the chain's six stations up to radium, the
 * gas rising through the crack, one dot for every 10 Bq/m³ of radon in the
 * cellar, the window it leaves by; at the left, how often each station decays in
 * a cubic metre of the cellar's air.
 */
export function SceneView({ cellar, course, shown }: { cellar: Cellar; course: Course; shown: CellarReading }) {
  const { t } = useTranslation();
  const { width, height, ground } = SCENE;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.radon.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={0} y={ground} width={width} height={height - ground} className="fill-current" fillOpacity={0.1} />
      <line x1={0} y1={ground} x2={HOUSE.left - 16} y2={ground} stroke="currentColor" />
      <Bars shown={shown} />
      <Stone />
      <House cellar={cellar} course={course} shown={shown} />
    </svg>
  );
}

const CHART = { width: 360, height: 190, left: 46, right: 350, top: 14, foot: 158 };
const SAMPLES = 160;

/** The radon over the last ten days, where it is heading, and the reference value. */
export function CourseChart({ course, shown }: { course: Course; shown: CellarReading }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, foot } = CHART;
  const from = Math.max(0, course.hours - WINDOW_H);
  // Even steps, and the moments something changed, so an hour's airing is a sharp drop.
  const marks = course.legs.flatMap((leg) => [leg.from, leg.from + 0.25, leg.from + 0.5]);
  const hours = Array.from({ length: SAMPLES + 1 }, (_, i) => from + ((course.hours - from) * i) / SAMPLES)
    .concat(marks.filter((h) => h > from && h < course.hours))
    .sort((a, b) => a - b);
  const levels = hours.map((h) => airAt(course, h)[0]);
  const most = roundTop(Math.max(...levels, shown.final, 1.2 * REFERENCE));
  const xOf = (h: number) => left + ((h - from) / WINDOW_H) * (right - left);
  const yOf = (level: number) => foot - (level / most) * (foot - top);
  const first = Math.ceil(from / 48) * 2;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.radon.view_course")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      {[0, 0.5, 1].map((k) => (
        <text key={k} x={left - 5} y={yOf(k * most) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(k * most, 0, locale)}
        </text>
      ))}
      {Array.from({ length: 6 }, (_, i) => first + 2 * i)
        .filter((day) => day * 24 <= from + WINDOW_H)
        .map((day) => (
          <text key={day} x={xOf(day * 24)} y={foot + 13} fontSize={9} textAnchor="middle" className="fill-current">
            {formatNumber(day, 0, locale)}
          </text>
        ))}
      <text x={right} y={height - 5} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.radon.chart.axis")}
      </text>
      <line x1={left} y1={yOf(REFERENCE)} x2={right} y2={yOf(REFERENCE)} stroke={hue(MARK_HUE)} strokeDasharray="5 4" />
      <text x={right - 10} y={yOf(REFERENCE) - 4} fontSize={9} textAnchor="end" fill={hue(MARK_HUE)}>
        {t("experiments.radon.chart.reference")}
      </text>
      <line
        x1={left}
        y1={yOf(shown.final)}
        x2={right}
        y2={yOf(shown.final)}
        stroke="currentColor"
        strokeDasharray="1 4"
      />
      <polyline
        points={hours.map((h, i) => `${xOf(h).toFixed(1)},${yOf(levels[i]).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(GAS_HUE)}
        strokeWidth={2.4}
      />
      <circle cx={xOf(course.hours)} cy={yOf(shown.radon)} r={4} fill={hue(GAS_HUE)} />
    </svg>
  );
}

const PANEL = { width: 360, height: 226, left: 48, right: 346, top: 18, foot: 186 };
const AIRS = { low: 0.001, high: 10 };
const LEVELS = { low: 10, high: 10_000 };

/**
 * The trick: the level the page's cellar ends at over the air changes an hour,
 * both on scales of ten. At the left, sealed, the decay alone holds it; from the
 * dashed line on, where as much is aired out as falls apart, it goes down as the
 * airing goes up. Dotted, what airing alone would leave.
 */
export function TrickView({ cellar }: { cellar: Cellar }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, foot } = PANEL;
  const decades = (value: number, low: number, high: number) => Math.log10(value / low) / Math.log10(high / low);
  const xOf = (v: number) => left + decades(v, AIRS.low, AIRS.high) * (right - left);
  const yOf = (level: number) => foot - decades(level, LEVELS.low, LEVELS.high) * (foot - top);
  const levelAt = (v: number) => steady({ ...cellar, air_per_h: v })[0];
  const airs = Array.from({ length: 81 }, (_, i) => AIRS.low * (AIRS.high / AIRS.low) ** (i / 80));
  const path = (level: (v: number) => number) =>
    airs
      .filter((v) => level(v) <= LEVELS.high && v <= AIR_PER_H[1])
      .map((v) => `${xOf(v).toFixed(1)},${yOf(level(v)).toFixed(1)}`)
      .join(" ");
  const even = Math.log(2) / HALF_LIVES_H[0];
  const tr = (key: string) => t(`experiments.radon.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.radon.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      {[10, 100, 1000, 10_000].map((level) => (
        <text key={level} x={left - 5} y={yOf(level) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(level, 0, locale)}
        </text>
      ))}
      {[0.001, 0.01, 0.1, 1, 10].map((v, i) => (
        <text key={v} x={xOf(v)} y={foot + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(v, Math.max(0, 3 - i), locale)}
        </text>
      ))}
      <text x={left + 4} y={top - 6} fontSize={9} className="fill-current">
        {tr("level")}
      </text>
      <text x={right} y={foot + 28} fontSize={9} textAnchor="end" className="fill-current">
        {tr("axis")}
      </text>
      <line x1={xOf(even)} y1={top} x2={xOf(even)} y2={foot} stroke="currentColor" strokeDasharray="5 4" />
      <text x={xOf(even) + 5} y={foot - 8} fontSize={9} className="fill-current">
        {tr("even")}
      </text>
      <line x1={left} y1={yOf(REFERENCE)} x2={right} y2={yOf(REFERENCE)} stroke={hue(MARK_HUE)} strokeDasharray="5 4" />
      <text x={right} y={yOf(REFERENCE) - 4} fontSize={9} textAnchor="end" fill={hue(MARK_HUE)}>
        {formatNumber(REFERENCE, 0, locale)}
      </text>
      <polyline
        points={path((v) => cellar.inflow_bq_m3_h / v + OUTSIDE_BQ_M3)}
        fill="none"
        stroke={hue(GAS_HUE)}
        strokeDasharray="1.5 4"
        strokeWidth={1.8}
      />
      <polyline points={path(levelAt)} fill="none" stroke={hue(GAS_HUE)} strokeWidth={2.4} />
      {[0.1, 1].map((v) => (
        <g key={v}>
          <circle cx={xOf(v)} cy={yOf(levelAt(v))} r={4} fill={hue(GAS_HUE)} stroke="currentColor" />
          <text x={xOf(v) + 7} y={yOf(levelAt(v)) - 4} fontSize={9} className="fill-current">
            {formatNumber(levelAt(v), 0, locale)}
          </text>
        </g>
      ))}
      <text x={left + 5} y={yOf(levelAt(0)) + 26} fontSize={9} className="fill-current">
        {tr("sealed")}
      </text>
    </svg>
  );
}
