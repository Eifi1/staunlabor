/**
 * The drawings of the page of the small ball on the big one: `SceneView`, `HitsView`, `RatioChart`.
 *
 * Apart from `stackedballs-page.tsx` (the size limits): the page holds the state and the play, `stackedballs-sections.tsx` the text below
 * it. Every number drawn is the port's (`simulate/stackedballs.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { heights, LOWER_ACROSS_M, rebound, ROOF_M, type Setup, type StackFigures } from "./simulate/stackedballs";
import { STAGE, VIEW_FRAME } from "./stage";

const BIG_HUE = 1;
const SMALL_HUE = 0;
const NBSP = "\u00a0";

/** The scene in its own units: the balls' and the house's middle, the floor, and what is kept free above for the words. */
const SCENE = { width: 400, height: 320, balls: 110, house: 300, floor: 292, top: 50 } as const;
/** The drawn garden house, m: its walls' height and its width. The ridge is the port's `ROOF_M`. */
const HOUSE = { wall: 2.4, across: 3 } as const;
/** A tennis ball's radius, m. */
const SMALL_RADIUS_M = 0.033;
/** Balls are drawn no smaller than this, in the drawing's units. */
const LEAST = { big: 5, small: 3.5 } as const;

/** The round length nearest under `most`: 1, 2 or 5 times a power of ten. */
function roundUnder(most: number): number {
  const power = 10 ** Math.floor(Math.log10(most) + 1e-9);
  const lead = most / power;
  return (lead >= 5 ? 5 : lead >= 2 ? 2 : 1) * power;
}

/** The garden house, its ridge at `ROOF_M`. */
function House({ scale }: { scale: number }) {
  const { house, floor } = SCENE;
  const half = (HOUSE.across / 2) * scale;
  const eaves = floor - HOUSE.wall * scale;
  const ridge = floor - ROOF_M * scale;
  const over = 0.2 * scale;
  return (
    <g data-testid="house" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round">
      <rect x={house - half} y={eaves} width={2 * half} height={floor - eaves} fill="var(--bg-surface)" />
      <path
        d={`M${house - half - over},${eaves} L${house},${ridge} L${house + half + over},${eaves} Z`}
        fill="currentColor"
        fillOpacity={0.35}
      />
    </g>
  );
}

/** A dashed line at a height the small ball had, with its word. */
function Mark({ y, label }: { y: number; label: string }) {
  const { balls } = SCENE;
  return (
    <g>
      <line x1={balls - 22} y1={y} x2={balls + 22} y2={y} stroke="currentColor" strokeDasharray="4 3" />
      <text x={balls + 27} y={y + 4} fontSize={12} className="fill-current">
        {label}
      </text>
    </g>
  );
}

/** The two balls and a garden house to scale, a ruler at the left, and marks where the small ball started and where it turns. */
export function SceneView({
  setup,
  shown,
  seconds,
  slow,
}: {
  setup: Setup;
  shown: StackFigures;
  /** The time since the balls were let go, s. */
  seconds: number;
  /** How many times slower than in truth the fall is shown. */
  slow: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.stackedballs.scene.${key}`, values);
  const highest = Math.max(ROOF_M + 0.4, shown.top_m + 0.2, setup.drop_m + LOWER_ACROSS_M + 0.2);
  const scale = (SCENE.floor - SCENE.top) / highest;
  const big = Math.max(LEAST.big, (LOWER_ACROSS_M / 2) * scale);
  const small = Math.max(LEAST.small, SMALL_RADIUS_M * scale);
  const [lower, upper] = heights(setup, seconds);
  // The small ball's underside: what it is above the big ball lying on the floor, as that ball is drawn.
  const under = (m: number) => SCENE.floor - 2 * big - m * scale;
  const step = roundUnder(60 / scale);
  const ticks = Array.from({ length: Math.floor((highest * 1.0001) / step) + 1 }, (_, i) => i * step);
  const apart = Math.abs(under(setup.drop_m) - under(shown.climb_m)) > 15;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.stackedballs.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <House scale={scale} />
      <path d={`M34,${SCENE.top} V${SCENE.floor} H${SCENE.width}`} fill="none" stroke="currentColor" />
      {ticks.map((m) => (
        <g key={m}>
          <line x1={30} y1={SCENE.floor - m * scale} x2={34} y2={SCENE.floor - m * scale} stroke="currentColor" />
          <text x={27} y={SCENE.floor - m * scale + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(m, 0, locale)}
          </text>
        </g>
      ))}
      <Mark y={under(setup.drop_m)} label={s("start")} />
      {apart && <Mark y={under(shown.climb_m)} label={s("top")} />}
      <circle
        data-testid="big"
        cx={SCENE.balls}
        cy={SCENE.floor - lower * scale - big}
        r={big}
        fill={hue(BIG_HUE)}
        stroke="currentColor"
      />
      <circle
        data-testid="small"
        cx={SCENE.balls}
        cy={under(upper) - small}
        r={small}
        fill={hue(SMALL_HUE)}
        stroke="currentColor"
      />
      <text x={12} y={20} fontSize={13} className="fill-current">
        {s("height")} <tspan fontWeight={600}>{`${formatNumber(upper + LOWER_ACROSS_M, 1, locale)}${NBSP}m`}</tspan>
      </text>
      <text x={SCENE.width - 12} y={20} fontSize={12} textAnchor="end" className="fill-current">
        {s("slow", { slow: formatNumber(slow, 0, locale) })}
      </text>
      <text x={12} y={38} fontSize={12} className="fill-current">
        m
      </text>
      <text x={SCENE.house} y={309} fontSize={12} textAnchor="middle" className="fill-current">
        {s("roof", { roof: `${formatNumber(ROOF_M, 0, locale)}${NBSP}m` })}
      </text>
    </svg>
  );
}

/** The three moments in their own units: each a third of the width, the small ball's arrow above the big ball's. */
const HITS = { width: 400, height: 196, floor: 180, big: 26, small: 9, longest: 60 } as const;
const SMALL_ROW = { from: 34, to: 98 } as const;
const BIG_ROW = { from: 112, to: 176 } as const;
/** Slower than this, m/s, a ball is shown as standing still. */
const RESTS = 0.05;

/** A speed as an arrow upward or downward, with its size; a dot for a ball that stands still. */
function Speed({
  x,
  row,
  value,
  scale,
  ink,
}: {
  x: number;
  row: typeof SMALL_ROW | typeof BIG_ROW;
  value: number;
  scale: number;
  ink: string;
}) {
  const locale = useLocale();
  const middle = (row.from + row.to) / 2;
  const half = (Math.abs(value) * scale) / 2;
  const tip = value > 0 ? middle - half : middle + half;
  const back = value > 0 ? tip + 6 : tip - 6;
  const rests = Math.abs(value) < RESTS;
  return (
    <g>
      {rests ? (
        <circle cx={x} cy={middle} r={3} fill={ink} />
      ) : (
        <path
          d={`M${x},${value > 0 ? middle + half : middle - half} V${tip} M${x - 4},${back} L${x},${tip} L${x + 4},${back}`}
          fill="none"
          stroke={ink}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      <text x={x + 8} y={middle + 4} fontSize={12} className="fill-current">
        {`${formatNumber(rests ? 0 : Math.abs(value), 1, locale)}${NBSP}m/s`}
      </text>
    </g>
  );
}

/** The fall, the floor's hit and the balls' hit, one beside the other: each ball's speed as an arrow. */
export function HitsView({ shown }: { shown: StackFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { impact_m_s: fall } = shown;
  const panels = [
    { key: "fall", small: -fall, big: -fall },
    { key: "floor", small: -fall, big: shown.lower_up_m_s },
    { key: "hit", small: shown.upper_hit_m_s, big: shown.lower_hit_m_s },
  ] as const;
  const scale = HITS.longest / Math.max(...panels.flatMap((p) => [Math.abs(p.small), Math.abs(p.big)]));
  const third = HITS.width / 3;
  return (
    <svg
      viewBox={`0 0 ${HITS.width} ${HITS.height}`}
      role="img"
      aria-label={t("experiments.stackedballs.view_hits")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={0} y1={HITS.floor} x2={HITS.width} y2={HITS.floor} stroke="currentColor" />
      {panels.map(({ key, small, big }, i) => {
        const middle = (i + 0.5) * third;
        const ball = middle - 38;
        const arrow = middle - 4;
        return (
          <g key={key}>
            {i > 0 && (
              <line x1={i * third} y1={8} x2={i * third} y2={HITS.floor} stroke="currentColor" strokeOpacity={0.3} />
            )}
            <text x={middle} y={20} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-current">
              {t(`experiments.stackedballs.hits.${key}`)}
            </text>
            <circle cx={ball} cy={HITS.floor - HITS.big} r={HITS.big} fill={hue(BIG_HUE)} stroke="currentColor" />
            <circle
              cx={ball}
              cy={HITS.floor - 2 * HITS.big - HITS.small}
              r={HITS.small}
              fill={hue(SMALL_HUE)}
              stroke="currentColor"
            />
            <Speed x={arrow} row={SMALL_ROW} value={small} scale={scale} ink={hue(SMALL_HUE)} />
            <Speed x={arrow} row={BIG_ROW} value={big} scale={scale} ink={hue(BIG_HUE)} />
          </g>
        );
      })}
    </svg>
  );
}

/** The chart in its own units: two panels over the same axis, the climb above and the small ball's share of the energy below. */
const CHART = { width: 400, height: 330, left: 44, right: 386 } as const;
const CLIMB = { top: 34, base: 154, most: 9 } as const;
const SHARE = { top: 194, base: 284, most: 100 } as const;
/** How many times heavier the big ball is: the axis's ends, by powers of ten. */
const RATIOS = [0.5, 100] as const;
const RATIO_TICKS = [1, 3, 10, 30, 100] as const;
const CLIMB_TICKS = [0, 1, 4, 9] as const;
const SHARE_TICKS = [0, 50, 100] as const;
const POINTS = 90;

const across = (ratio: number) =>
  CHART.left + (Math.log(ratio / RATIOS[0]) / Math.log(RATIOS[1] / RATIOS[0])) * (CHART.right - CHART.left);
const upIn = (panel: typeof CLIMB | typeof SHARE, v: number) =>
  panel.base - (v / panel.most) * (panel.base - panel.top);

/** Both curves for a pair of bounces. */
function curves(floorE: number, ballE: number): { climb: string; share: string } {
  const at = Array.from({ length: POINTS + 1 }, (_, i) => {
    const ratio = RATIOS[0] * (RATIOS[1] / RATIOS[0]) ** (i / POINTS);
    const times = rebound(ratio, floorE, ballE).upper_off ** 2;
    return { x: across(ratio), climb: upIn(CLIMB, times), share: upIn(SHARE, (100 * times) / (ratio + 1)) };
  });
  const path = (key: "climb" | "share") =>
    at.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p[key].toFixed(1)}`).join(" ");
  return { climb: path("climb"), share: path("share") };
}

/** One panel's frame, its heading and its ticks. */
function Panel({
  panel,
  ticks,
  heading,
}: {
  panel: typeof CLIMB | typeof SHARE;
  ticks: readonly number[];
  heading: string;
}) {
  return (
    <g>
      <text x={8} y={panel.top - 14} fontSize={12} className="fill-current">
        {heading}
      </text>
      <path d={`M${CHART.left},${panel.top} V${panel.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {ticks.map((v) => (
        <g key={v}>
          <line
            x1={CHART.left}
            y1={upIn(panel, v)}
            x2={CHART.right}
            y2={upIn(panel, v)}
            stroke="currentColor"
            strokeOpacity={0.4}
            strokeDasharray={v ? "2 4" : undefined}
          />
          <text x={CHART.left - 6} y={upIn(panel, v) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {v}
          </text>
        </g>
      ))}
    </g>
  );
}

/** How high the small ball climbs and how much of the energy it takes, over how many times heavier the big ball is. */
export function RatioChart({ setup, shown }: { setup: Setup; shown: StackFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.stackedballs.chart.${key}`);
  const { floor_e, ball_e } = setup;
  const own = useMemo(() => curves(floor_e, ball_e), [floor_e, ball_e]);
  const springy = useMemo(() => curves(1, 1), []);
  const x = across(setup.lower_g / setup.upper_g);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.stackedballs.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Panel panel={CLIMB} ticks={CLIMB_TICKS} heading={c("climb")} />
      <Panel panel={SHARE} ticks={SHARE_TICKS} heading={c("share")} />
      {RATIO_TICKS.map((v) => (
        <g key={v}>
          <line x1={across(v)} y1={SHARE.base} x2={across(v)} y2={SHARE.base + 4} stroke="currentColor" />
          <line x1={across(v)} y1={CLIMB.base} x2={across(v)} y2={CLIMB.base + 4} stroke="currentColor" />
          <text x={across(v)} y={SHARE.base + 17} fontSize={12} textAnchor="middle" className="fill-current">
            {v}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={SHARE.base + 35} fontSize={12} textAnchor="end" className="fill-current">
        {c("ratio")}
      </text>
      {(["climb", "share"] as const).map((key) => (
        <g key={key} fill="none" strokeWidth={2} strokeLinejoin="round">
          <path d={springy[key]} stroke="currentColor" strokeDasharray="5 4" />
          <path d={own[key]} stroke={hue(SMALL_HUE)} />
        </g>
      ))}
      <g fill="none" stroke={hue(BIG_HUE)} strokeWidth={2.5}>
        <circle data-testid="own" cx={x} cy={upIn(CLIMB, shown.times)} r={6} />
        <circle cx={x} cy={upIn(SHARE, shown.upper_pct)} r={6} />
      </g>
    </svg>
  );
}
