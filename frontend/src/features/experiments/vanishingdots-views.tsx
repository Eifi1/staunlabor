/**
 * The drawings of the vanishing dots: `SceneView` (the dots in front of the pattern), `TimesView` (when the reader told a dot
 * was gone, and a run by lot), `ShareChart` (the share of the time over the brightness, for the four patterns) and `RateChart`
 * (how often a minute, with and without the turning pattern).
 *
 * Apart from `vanishingdots-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state,
 * `vanishingdots-run.tsx` the reader's run, `vanishingdots-sections.tsx` the text below. Every number drawn is the port's
 * (`simulate/vanishingdots.ts`).
 *
 * The scene has colours of its own, the same in light and dark. The crosses are a dark blue on near black, less than a tenth
 * of the screen's white brighter than it: nothing in the picture flashes, however fast it turns.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css, onScreen } from "./simulate/colour";
import {
  CLEAR_DEG,
  CROSS_DEG,
  LENGTH_S,
  OUT_DEG,
  PATTERNS,
  PICTURE_DEG,
  SPACING_DEG,
  STEPS,
  STEP_DECADES,
  figures,
  study,
  together,
  type Pattern,
  type Setup,
  type Span,
} from "./simulate/vanishingdots";
import { STAGE, VIEW_FRAME } from "./stage";
import type { Done } from "./vanishingdots-run";

/** The scene: units a degree; crosses only so far out that the turning pattern stays inside the picture, degrees. */
const UNIT = 20;
const SIZE = PICTURE_DEG * UNIT;
const FARTHEST_DEG = 7;
/** The scene's light, as shares of the screen's white: the ground, the crosses, and what the brightest dot adds. */
const GROUND = [0.012, 0.012, 0.016] as const;
const CROSSES = css(onScreen([0.02, 0.09, 0.5]));
const DOT = [0.93, 0.74, 0.04] as const;
const MIDDLE = "#d8dee8";
/** Where the dots stand, degrees anticlockwise from the right: upper left as in the study, upper right, below. */
const PLACES = [135, 45, 270] as const;

/** Every cross of the grid that stays in the picture, as one path round the middle. */
const GRID = (() => {
  const arm = (CROSS_DEG / 2) * UNIT;
  const out: string[] = [];
  for (let i = -6; i <= 6; i += 1) {
    for (let k = -6; k <= 6; k += 1) {
      const [x, y] = [i * SPACING_DEG, k * SPACING_DEG];
      if (Math.hypot(x, y) + CROSS_DEG / 2 > FARTHEST_DEG) continue;
      out.push(`M${x * UNIT - arm},${y * UNIT}h${2 * arm}M${x * UNIT},${y * UNIT - arm}v${2 * arm}`);
    }
  }
  return out.join("");
})();

/** A dot's colour: each step of brightness adds the same factor of light to the ground. */
function dotColour(step: number): string {
  const lift = 10 ** (STEP_DECADES * (step - STEPS[1]));
  return css(onScreen(GROUND.map((ground, i) => ground + lift * DOT[i])));
}

/** The still dots and the point to look at, each on its own empty disc, in front of the turned pattern. */
export function SceneView({ setup, angle_deg }: { setup: Setup; angle_deg: number }) {
  const { t } = useTranslation();
  const ground = css(onScreen(GROUND));
  const clear = (CLEAR_DEG / 2) * UNIT;
  const dots = PLACES.slice(0, setup.dots).map((deg) => {
    const at = (deg * Math.PI) / 180;
    return [OUT_DEG * UNIT * Math.cos(at), -OUT_DEG * UNIT * Math.sin(at)] as const;
  });
  return (
    <svg
      viewBox={`${-SIZE / 2} ${-SIZE / 2} ${SIZE} ${SIZE}`}
      role="img"
      aria-label={t("experiments.vanishingdots.view.scene")}
      className={`mx-auto w-full rounded-lg border border-subtle ${STAGE.wide}`}
      // The frame is wider than the square picture on a wide screen: the ground goes on to its edges.
      style={{ backgroundColor: ground }}
    >
      <rect x={-SIZE / 2} y={-SIZE / 2} width={SIZE} height={SIZE} fill={ground} />
      {setup.pattern !== "none" && (
        <path
          d={GRID}
          transform={`rotate(${(angle_deg % 360).toFixed(2)})`}
          stroke={CROSSES}
          strokeWidth={3}
          data-testid="pattern"
        />
      )}
      <circle r={clear} fill={ground} />
      <circle r={2.7} fill={MIDDLE} />
      {dots.map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r={clear} fill={ground} />
          <circle cx={x} cy={y} r={(setup.dot_deg / 2) * UNIT} fill={dotColour(setup.step)} data-testid="dot" />
        </g>
      ))}
    </svg>
  );
}

const OWN_HUE = 4;
const LOT_HUE = 0;
const TIMES = { width: 380, left: 16, right: 364, bar: 12, own: 26, lots: 66, row: 17 };

/** Half a minute as bars: where one is filled, a dot is gone. The reader's last run, then one by lot, dot by dot and together. */
export function TimesView({ own, lots }: { own: Done | null; lots: readonly (readonly Span[])[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.vanishingdots.times.${key}`);
  const x = (s: number) => TIMES.left + (s / LENGTH_S) * (TIMES.right - TIMES.left);
  // Three dots have a row each and one for "at least one"; a single dot needs only its own.
  const rows = lots.length > 1 ? [...lots, together(lots)] : lots;
  const foot = TIMES.lots + rows.length * TIMES.row + 8;
  const bar = (spans: readonly Span[], y: number, colour: string, length_s: number, id: string) => (
    <g>
      <rect x={x(0)} y={y} width={x(length_s) - x(0)} height={TIMES.bar} fill="currentColor" fillOpacity={0.14} />
      {spans.map(([start, end], i) => (
        <rect
          key={i}
          x={x(start)}
          y={y}
          width={Math.max(0.8, x(end) - x(start))}
          height={TIMES.bar}
          fill={colour}
          data-testid={id}
        />
      ))}
    </g>
  );
  return (
    <svg
      viewBox={`0 0 ${TIMES.width} ${foot + 22}`}
      role="img"
      aria-label={t("experiments.vanishingdots.view.times")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g className="fill-current" fontSize={12}>
        <text x={TIMES.left} y={TIMES.own - 8}>
          {c(own ? "own" : "own_none")}
        </text>
        <text x={TIMES.left} y={TIMES.lots - 8}>
          {c(lots.length > 1 ? "lot_three" : "lot_one")}
        </text>
        {[0, 10, 20, 30].map((s) => (
          <text
            key={s}
            x={x(s)}
            y={foot + 12}
            textAnchor={s === 0 ? "start" : s === LENGTH_S ? "end" : "middle"}
          >{`${formatNumber(s, 0, locale)}\u00a0s`}</text>
        ))}
      </g>
      {bar(own?.spans ?? [], TIMES.own, hue(OWN_HUE), own?.length_s ?? LENGTH_S, "own-span")}
      {rows.map((spans, i) => (
        <g key={i} opacity={rows.length > 1 && i < rows.length - 1 ? 0.55 : 1}>
          {bar(spans, TIMES.lots + i * TIMES.row, hue(LOT_HUE), LENGTH_S, "lot-span")}
        </g>
      ))}
    </svg>
  );
}

const CHART = { width: 380, left: 40, right: 366, top: 62, foot: 236, low: 276 };

/** The chart's mark of a pattern: a shape of its own, so that no line is told by its colour alone. */
function Mark({ pattern, x, y, colour }: { pattern: Pattern; x: number; y: number; colour: string }) {
  if (pattern === "fast") return <circle cx={x} cy={y} r={4} fill={colour} />;
  if (pattern === "slow") return <rect x={x - 3.6} y={y - 3.6} width={7.2} height={7.2} fill={colour} />;
  if (pattern === "static") return <path d={`M${x},${y - 4.6}l4.6,8h-9.2z`} fill={colour} />;
  return <circle cx={x} cy={y} r={3.4} fill="none" stroke={colour} strokeWidth={1.8} />;
}

/** One line for each pattern over the seven steps of brightness, with a legend above. */
function StepsChart({
  name,
  axis,
  most,
  ticks,
  patterns,
  value,
  here,
  own = [],
}: {
  name: string;
  axis: string;
  most: number;
  ticks: readonly number[];
  patterns: readonly Pattern[];
  value: (pattern: Pattern, step: number) => number;
  /** The setting's own point, ringed. */
  here?: Setup;
  own?: readonly { pattern: Pattern; step: number; value: number }[];
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const colour = (pattern: Pattern) => hue(PATTERNS.indexOf(pattern));
  const x = (step: number) =>
    CHART.left + 14 + ((step - STEPS[0]) / (STEPS[1] - STEPS[0])) * (CHART.right - CHART.left - 28);
  const y = (v: number) => CHART.foot - (v / most) * (CHART.foot - CHART.top);
  const steps = Array.from({ length: STEPS[1] - STEPS[0] + 1 }, (_, i) => STEPS[0] + i);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.low}`}
      role="img"
      aria-label={name}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g className="fill-current" fontSize={12}>
        {patterns.map((pattern, i) => {
          const [left, top] = [14 + (i % 2) * 186, 14 + Math.floor(i / 2) * 18];
          return (
            <g key={pattern}>
              <Mark pattern={pattern} x={left} y={top} colour={colour(pattern)} />
              <text x={left + 10} y={top + 4}>
                {t(`experiments.vanishingdots.chart.patterns.${pattern}`)}
              </text>
            </g>
          );
        })}
        <text x={8} y={CHART.top - 10}>
          {axis}
        </text>
        {ticks.map((v) => (
          <g key={v}>
            <line
              x1={CHART.left}
              y1={y(v)}
              x2={CHART.right}
              y2={y(v)}
              stroke="currentColor"
              strokeOpacity={v === 0 ? 1 : 0.18}
            />
            <text x={CHART.left - 5} y={y(v) + 4} textAnchor="end">
              {formatNumber(v, 0, locale)}
            </text>
          </g>
        ))}
        {steps.map((step) => (
          <text key={step} x={x(step)} y={CHART.foot + 16} textAnchor="middle">
            {formatNumber(step, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.foot + 32} textAnchor="end">
          {t("experiments.vanishingdots.chart.step")}
        </text>
      </g>
      {patterns.map((pattern) => (
        <g key={pattern}>
          <polyline
            points={steps.map((step) => `${x(step).toFixed(1)},${y(value(pattern, step)).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={colour(pattern)}
            strokeWidth={1.8}
          />
          {steps.map((step) => (
            <Mark key={step} pattern={pattern} x={x(step)} y={y(value(pattern, step))} colour={colour(pattern)} />
          ))}
        </g>
      ))}
      {here && (
        <circle
          cx={x(here.step)}
          cy={y(value(here.pattern, here.step))}
          r={8.5}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
        />
      )}
      {own.map((o, i) => (
        <path
          key={i}
          d={`M${x(o.step)},${y(o.value) - 7}l7,7l-7,7l-7,-7z`}
          fill={hue(OWN_HUE)}
          fillOpacity={0.8}
          stroke={colour(o.pattern)}
          strokeWidth={2}
          data-testid="own"
        />
      ))}
    </svg>
  );
}

/** The share of the time without a dot, for as many dots as are shown, and the reader's runs with that many. */
export function ShareChart({ setup, own }: { setup: Setup; own: readonly Done[] }) {
  const { t } = useTranslation();
  return (
    <StepsChart
      name={t("experiments.vanishingdots.view.chart")}
      axis={t(`experiments.vanishingdots.chart.${setup.dots === 1 ? "share_one" : "share_three"}`)}
      most={100}
      ticks={[0, 25, 50, 75, 100]}
      patterns={PATTERNS}
      value={(pattern, step) => 100 * figures({ ...setup, pattern, step }).share}
      here={setup}
      own={own.map((d) => ({ pattern: d.setup.pattern, step: d.setup.step, value: 100 * d.reading.share }))}
    />
  );
}

/** How often a minute the study's one dot went, in front of the fast pattern and without any. */
export function RateChart() {
  const { t } = useTranslation();
  return (
    <StepsChart
      name={t("experiments.vanishingdots.view.rate")}
      axis={t("experiments.vanishingdots.chart.rate")}
      most={12}
      ticks={[0, 4, 8, 12]}
      patterns={["fast", "none"]}
      value={(pattern, step) => study(pattern)[step - 1].per_min}
    />
  );
}
