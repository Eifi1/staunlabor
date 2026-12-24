/**
 * The drawings of the page of the wind that makes the day longer: `SceneView`,
 * `YearChart`, `CausesChart`.
 *
 * Apart from `daylength-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `daylength-sections.tsx` the text below it, and this file the drawings.
 * Every number drawn is the port's (`simulate/daylength.ts`); that the globe
 * turns at a pace of its own and the air's lead is drawn far too large, the
 * caption says.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CAUSES, YEAR_D, figures, type DaylengthFigures, type Setup } from "./simulate/daylength";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's blue for the ground, orange for the air, red for the place and the day set. */
const GROUND_HUE = 2;
const AIR_HUE = 3;
const PLACE_HUE = 4;
/** An ordinary year's shortest and longest day, 7 August and 24 November. */
const SHORTEST_DAY = 219;
const LONGEST_DAY = 328;

/** The day of the year as a date, in the reader's language. */
export function dateText(day: number, locale: string): string {
  const at = Date.UTC(2026, 0, Math.floor(day));
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" }).format(at);
}

/** A number with its sign, a minus as long as the plus; naught bare. */
function signed(value: number, digits: number, locale: string): string {
  const size = formatNumber(Math.abs(value), digits, locale);
  if (Number(Math.abs(value).toFixed(digits)) === 0) return size;
  return `${value < 0 ? "−" : "+"}${size}`;
}

/** The scene in its own units: the globe's middle, its radius and the air's. */
const SCENE = { width: 560, height: 236, cx: 122, cy: 118, r: 66, air: 90 };
/** The two bars: where air at rest stands, and how long 10²⁶ kg·m²/s are drawn; the text's left edge. */
const BARS = { x: 402, per: 42, left: 242, height: 18 };
/** Days to one drawn turn of the globe, and to one turn the air gains on it in an ordinary year. */
const DAYS_A_TURN = 24;
const DAYS_A_LEAD = 60;
/** The streaks of air, and how far round one reaches for each metre a second, degrees. */
const STREAKS = 8;
const DEG_A_M_S = 2.4;

const at = (angle: number, r: number) =>
  `${(SCENE.cx + r * Math.cos(angle)).toFixed(1)},${(SCENE.cy - r * Math.sin(angle)).toFixed(1)}`;

/** The ground from above the north pole, turned by `turned` radians, with one place marked. */
function Ground({ turned }: { turned: number }) {
  const hue = useChartHue();
  const { cx, cy, r } = SCENE;
  const [placeX, placeY] = [cx + 0.8 * r * Math.cos(turned), cy - 0.8 * r * Math.sin(turned)];
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={hue(GROUND_HUE)} fillOpacity={0.5} stroke="currentColor" />
      {[0, 1, 2, 3, 4, 5].map((k) => {
        const angle = turned + (k * Math.PI) / 3;
        return (
          <line
            key={k}
            x1={cx}
            y1={cy}
            x2={cx + r * Math.cos(angle)}
            y2={cy - r * Math.sin(angle)}
            stroke="currentColor"
            strokeOpacity={0.4}
          />
        );
      })}
      <circle cx={placeX} cy={placeY} r={5} fill={hue(PLACE_HUE)} stroke="currentColor" />
    </g>
  );
}

/** The air over it: streaks that lead the ground, as long as the wind is strong; dots where it is still. */
function Air({ turned, wind }: { turned: number; wind: number }) {
  const hue = useChartHue();
  const reach = (wind * DEG_A_M_S * Math.PI) / 180;
  return (
    <g>
      <circle
        cx={SCENE.cx}
        cy={SCENE.cy}
        r={SCENE.air}
        fill="none"
        stroke={hue(AIR_HUE)}
        strokeOpacity={0.18}
        strokeWidth={22}
      />
      {Array.from({ length: STREAKS }, (_, k) => {
        const from = turned + (2 * Math.PI * k) / STREAKS;
        const r = SCENE.air + (k % 2 === 0 ? 4 : -4);
        if (reach < 0.03) {
          const [x, y] = at(from, r).split(",");
          return <circle key={k} cx={x} cy={y} r={3} fill={hue(AIR_HUE)} />;
        }
        return (
          <path
            key={k}
            d={`M${at(from, r)} A${r},${r} 0 0 0 ${at(from + reach, r)}`}
            fill="none"
            stroke={hue(AIR_HUE)}
            strokeWidth={3}
            markerEnd="url(#daylength-head)"
          />
        );
      })}
    </g>
  );
}

/** What the air has more of the common spin than at rest, and what the ground has less: always as long. */
function Balance({ momentum }: { momentum: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const width = momentum * BARS.per;
  const s = (key: string, sign: number) =>
    t(`experiments.daylength.scene.${key}`, { value: signed(sign * momentum, 2, locale) });
  return (
    <g>
      <text x={BARS.left} y={58} fontSize={13.5} className="fill-current">
        {s("air", 1)}
      </text>
      <rect x={BARS.x} y={66} width={width} height={BARS.height} fill={hue(AIR_HUE)} fillOpacity={0.8} />
      <text x={BARS.left} y={108} fontSize={13.5} className="fill-current">
        {s("ground", -1)}
      </text>
      <rect x={BARS.x - width} y={116} width={width} height={BARS.height} fill={hue(GROUND_HUE)} fillOpacity={0.8} />
      {[64, 114].map((y) => (
        <line key={y} x1={BARS.x} y1={y} x2={BARS.x} y2={y + 22} stroke="currentColor" strokeWidth={1.5} />
      ))}
      <text x={BARS.x} y={152} fontSize={12.5} textAnchor="middle" className="fill-current">
        {t("experiments.daylength.scene.rest")}
      </text>
    </g>
  );
}

/**
 * The earth from above its north pole with the air running ahead of it, and
 * beside it the one store of spin: what the air has more, the ground has less,
 * and how much longer that makes the day.
 */
export function SceneView({ setup, shown }: { setup: Setup; shown: DaylengthFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const turned = (2 * Math.PI * setup.day) / DAYS_A_TURN;
  // The air's lead since 1 January, in days of an ordinary year's mean wind: smooth while the year runs.
  const usual = shown.day_ms - shown.longer_ms;
  const lead = shown.clock_ms / usual + setup.day - 1;
  const s = (key: string, ms: number) => t(`experiments.daylength.scene.${key}`, { ms: signed(ms, 2, locale) });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.daylength.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id="daylength-head" viewBox="0 0 8 8" refX={4} refY={4} markerWidth={4} markerHeight={4} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill={hue(AIR_HUE)} />
        </marker>
      </defs>
      <Air turned={turned + (2 * Math.PI * lead) / DAYS_A_LEAD} wind={shown.wind_m_s} />
      <Ground turned={turned} />
      <text x={BARS.left} y={28} fontSize={16} fontWeight={700} className="fill-current">
        {dateText(setup.day, locale)}
      </text>
      <Balance momentum={shown.momentum_e26} />
      <text x={BARS.left} y={188} fontSize={13.5} fontWeight={700} className="fill-current">
        {s("over_mean", shown.longer_ms)}
      </text>
      <text x={BARS.left} y={210} fontSize={13.5} className="fill-current">
        {s("over_calm", shown.day_ms)}
      </text>
    </svg>
  );
}

/** The year's chart in its own units. */
const CHART = { width: 320, height: 176, left: 30, right: 312, top: 22, base: 152 };

/**
 * How much longer than an ordinary year's mean the day is, over the year, at
 * the winds set; dashed the ordinary year where another is set, and the day
 * set as a dot.
 */
export function YearChart({ setup, shown }: { setup: Setup; shown: DaylengthFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const days = Array.from({ length: 74 }, (_, k) => 1 + (k * (YEAR_D - 1)) / 73);
  const course = (strength: number) => days.map((day) => figures({ day, strength }).longer_ms);
  const values = course(setup.strength);
  const low = Math.floor(Math.min(-1, ...values));
  const high = Math.ceil(Math.max(1, ...values));
  const x = (day: number) => CHART.left + ((day - 1) / YEAR_D) * (CHART.right - CHART.left);
  const y = (ms: number) => CHART.base - ((ms - low) / (high - low)) * (CHART.base - CHART.top);
  const line = (points: number[]) => points.map((ms, k) => `${x(days[k]).toFixed(1)},${y(ms).toFixed(1)}`).join(" ");
  const month = new Intl.DateTimeFormat(locale, { month: "narrow", timeZone: "UTC" });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.daylength.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {Array.from({ length: high - low + 1 }, (_, k) => low + k).map((ms) => (
        <g key={ms}>
          <line
            x1={CHART.left}
            y1={y(ms)}
            x2={CHART.right}
            y2={y(ms)}
            stroke="currentColor"
            strokeOpacity={ms === 0 ? 0.9 : 0.2}
          />
          <text x={CHART.left - 4} y={y(ms) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {signed(ms, 0, locale)}
          </text>
        </g>
      ))}
      {setup.strength !== 1 && (
        <polyline
          points={line(course(1))}
          fill="none"
          stroke={hue(GROUND_HUE)}
          strokeOpacity={0.7}
          strokeDasharray="4 3"
          strokeWidth={1.5}
        />
      )}
      <polyline points={line(values)} fill="none" stroke={hue(GROUND_HUE)} strokeWidth={2.2} />
      <circle cx={x(setup.day)} cy={y(shown.longer_ms)} r={4.5} fill={hue(PLACE_HUE)} stroke="currentColor" />
      {Array.from({ length: 12 }, (_, k) => (
        <text
          key={k}
          x={CHART.left + ((k + 0.5) / 12) * (CHART.right - CHART.left)}
          y={CHART.height - 9}
          fontSize={9}
          textAnchor="middle"
          className="fill-current"
        >
          {month.format(Date.UTC(2026, k, 15))}
        </text>
      ))}
      <text x={6} y={12} fontSize={9} className="fill-current">
        {t("experiments.daylength.chart.axis")}
      </text>
    </svg>
  );
}

/** The trick's chart in its own units: the bars from a hundredth of a microsecond, `decade` for each tenfold. */
const SPAN = { width: 320, height: 194, left: 14, decade: 58, top: 16, row: 26, decades: 5 };

/**
 * What makes the day longer or shorter, each tenfold as wide as the last: the
 * wind over the year, worked out here, and the other causes, their sources'
 * figures.
 */
export function CausesChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const season = figures({ day: LONGEST_DAY, strength: 1 }).day_ms - figures({ day: SHORTEST_DAY, strength: 1 }).day_ms;
  const rows: (readonly [string, number])[] = [["season", 1000 * season], ...CAUSES];
  const base = SPAN.top + rows.length * SPAN.row;
  const width = (us: number) => (Math.log10(Math.abs(us)) + 2) * SPAN.decade;
  return (
    <svg
      viewBox={`0 0 ${SPAN.width} ${SPAN.height}`}
      role="img"
      aria-label={t("experiments.daylength.view_causes")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {rows.map(([key, us], k) => {
        const y = SPAN.top + k * SPAN.row;
        const digits = Math.abs(us) < 10 ? 2 : 0;
        return (
          <g key={key}>
            <text x={SPAN.left} y={y} fontSize={9} className="fill-current">
              {t(`experiments.daylength.trick.${key}`, { value: signed(us, digits, locale) })}
            </text>
            <rect
              x={SPAN.left}
              y={y + 4}
              width={width(us)}
              height={9}
              fill={hue(key === "season" || key === "nino" ? AIR_HUE : GROUND_HUE)}
              fillOpacity={0.8}
            />
          </g>
        );
      })}
      <line x1={SPAN.left} y1={base} x2={SPAN.left + SPAN.decades * SPAN.decade} y2={base} stroke="currentColor" />
      {Array.from({ length: SPAN.decades + 1 }, (_, k) => {
        const x = SPAN.left + k * SPAN.decade;
        return (
          <g key={k}>
            <line x1={x} y1={base - 3} x2={x} y2={base + 3} stroke="currentColor" />
            <text x={x} y={base + 13} fontSize={8} textAnchor="middle" className="fill-current">
              {formatNumber(10 ** (k - 2), Math.max(0, 2 - k), locale)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
