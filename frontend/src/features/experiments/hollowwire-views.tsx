/**
 * The drawings of the drilled bar's page: `BarsView` and `HoleChart`.
 *
 * Apart from `hollowwire-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `hollowwire-sections.tsx` the text below it, and this file the drawings. The colour in the metal is the port's current density
 * (`simulate/hollowwire.ts`) at this moment of the cycle; the cycle itself is slowed to a few seconds, whatever the frequency.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { HOLE_PCT, steadyShare, type HollowwireFigures, type Layer, type Setup } from "./simulate/hollowwire";
import { STAGE, VIEW_FRAME } from "./stage";

const THERE_HUE = 0;
const BACK_HUE = 1;
const METAL = "rgb(150,158,168)";

const VIEW = { width: 360, height: 250 } as const;
/** The bars' middles, their height and radius, all in the drawing's units: every bar is drawn as large. */
const BARS = { solid: 92, hollow: 268, y: 106, r: 72 } as const;
/** The dashed line one skin depth down is left out where it would lie on the edge or in the very middle. */
const CLEAR = 4;

/** A share as whole per cent. */
const pct = (share: number, locale: string) => `${formatNumber(100 * share, 0, locale)}\u00a0%`;

/** A ring from `inner` to `BARS.r`, or the whole disc, as a path with the hole left out. */
function ringPath(cx: number, inner: number): string {
  const circle = (r: number) => `M${cx - r},${BARS.y} a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0 Z`;
  return inner > 0 ? `${circle(BARS.r)} ${circle(inner)}` : circle(BARS.r);
}

/** One bar's cross-section: grey metal, and over it the current, one colour a way, the denser the stronger. */
function Bar({ cx, hole, skin, layers, phase }: BarProps) {
  const id = useId();
  const hue = useChartHue();
  const path = ringPath(cx, hole * BARS.r);
  const flows = layers.map(([share, along, across]) => ({
    share,
    now: along * Math.cos(phase) - across * Math.sin(phase),
  }));
  const surface = flows[flows.length - 1].now;
  const colour = (now: number) => hue(now >= 0 ? THERE_HUE : BACK_HUE);
  const deep = BARS.r * (1 - skin);
  return (
    <g>
      <defs>
        <radialGradient id={id} gradientUnits="userSpaceOnUse" cx={cx} cy={BARS.y} r={BARS.r}>
          {flows.map(({ share, now }) => (
            <stop key={share} offset={share} stopColor={colour(now)} stopOpacity={Math.min(1, Math.abs(now))} />
          ))}
        </radialGradient>
      </defs>
      <path d={path} fill={METAL} fillOpacity={0.25} fillRule="evenodd" />
      <path d={path} fill={`url(#${id})`} fillRule="evenodd" />
      {hole > 0 && <circle cx={cx} cy={BARS.y} r={hole * BARS.r} fill="none" stroke={METAL} />}
      {/* At high frequencies the whole current is thinner than a pixel: the edge itself shows it. */}
      <circle cx={cx} cy={BARS.y} r={BARS.r} fill="none" stroke={METAL} strokeWidth={2} />
      <circle
        cx={cx}
        cy={BARS.y}
        r={BARS.r}
        fill="none"
        stroke={colour(surface)}
        strokeOpacity={Math.min(1, Math.abs(surface))}
        strokeWidth={2}
      />
      {deep > hole * BARS.r + CLEAR && deep < BARS.r - CLEAR && (
        <circle
          cx={cx}
          cy={BARS.y}
          r={deep}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeDasharray="4 4"
        />
      )}
    </g>
  );
}

interface BarProps {
  cx: number;
  /** The hole's radius and the skin depth, as shares of the bar's radius. */
  hole: number;
  skin: number;
  layers: readonly Layer[];
  phase: number;
}

/** The solid bar and the drilled one side by side, with the metal and the resistance of each. */
export function BarsView({
  setup,
  shown,
  solid,
  hollow,
  phase,
}: {
  setup: Setup;
  shown: HollowwireFigures;
  solid: readonly Layer[];
  hollow: readonly Layer[];
  phase: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string, value?: string) => t(`experiments.hollowwire.scene.${key}`, { value });
  const skin = (2 * shown.skin_mm) / setup.diameter_mm;
  const bars = [
    { key: "solid", cx: BARS.solid, resistance: 1, metal: 1 },
    { key: "hollow", cx: BARS.hollow, resistance: shown.hollow_share, metal: 1 - shown.saved },
  ];
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.hollowwire.view_bars")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Bar cx={BARS.solid} hole={0} skin={skin} layers={solid} phase={phase} />
      <Bar cx={BARS.hollow} hole={setup.hole_pct / 100} skin={skin} layers={hollow} phase={phase} />
      <g textAnchor="middle" fontSize={13} className="fill-current">
        {bars.map(({ key, cx, resistance, metal }) => (
          <g key={key}>
            <text x={cx} y={21}>
              {w(key)}
            </text>
            <text x={cx} y={205} fontWeight={700}>
              {w("resistance", pct(resistance, locale))}
            </text>
            <text x={cx} y={229}>
              {w("metal", pct(metal, locale))}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

const CHART = { width: 360, height: 262, left: 58, right: 346, top: 58, foot: 212 } as const;
/** The axis: the drilled bar's resistance over the solid one's. */
const SHARES = [0.8, 2] as const;
const SHARE_TICKS = [0.8, 1, 1.2, 1.4, 1.6, 1.8, 2] as const;
const HOLE_TICKS = [0, 20, 40, 60, 80] as const;
const STEADY_DASH = "7 4";
/** Where the two curves are named: one above the other. */
const LEGEND = [20, 41] as const;

const holeX = (hole: number) => CHART.left + ((CHART.right - CHART.left) * hole) / HOLE_PCT[1];
const shareY = (share: number) =>
  CHART.foot - ((CHART.foot - CHART.top) * (share - SHARES[0])) / (SHARES[1] - SHARES[0]);

/** The drilled bar's resistance against the solid one's, the wider the hole: at the reader's frequency and with direct current. */
export function HoleChart({
  setup,
  shown,
  curve,
}: {
  setup: Setup;
  shown: HollowwireFigures;
  curve: readonly number[];
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.hollowwire.chart.${key}`);
  const points = (values: readonly number[]) =>
    values
      .flatMap((share, hole) => (share <= SHARES[1] ? [`${holeX(hole).toFixed(1)},${shareY(share).toFixed(1)}`] : []))
      .join(" ");
  const curves = [
    { key: "now", values: curve, stroke: hue(THERE_HUE), dash: undefined },
    { key: "steady", values: curve.map((_, hole) => steadyShare(hole)), stroke: hue(BACK_HUE), dash: STEADY_DASH },
  ];
  const at = holeX(setup.hole_pct);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.hollowwire.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {SHARE_TICKS.map((share) => (
        <g key={share}>
          <line
            x1={CHART.left}
            y1={shareY(share)}
            x2={CHART.right}
            y2={shareY(share)}
            stroke="currentColor"
            strokeOpacity={share === 1 ? 0.8 : 0.2}
          />
          <text x={CHART.left - 11} y={shareY(share) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {pct(share, locale)}
          </text>
        </g>
      ))}
      {HOLE_TICKS.map((hole) => (
        <g key={hole}>
          <line x1={holeX(hole)} y1={CHART.foot} x2={holeX(hole)} y2={CHART.foot + 5} stroke="currentColor" />
          <text x={holeX(hole)} y={CHART.foot + 19} fontSize={13} textAnchor="middle" className="fill-current">
            {hole}
          </text>
        </g>
      ))}
      {curves.map(({ key, values, stroke, dash }, i) => (
        <g key={key}>
          <polyline points={points(values)} fill="none" stroke={stroke} strokeWidth={3} strokeDasharray={dash} />
          <line
            x1={12}
            y1={LEGEND[i] - 4}
            x2={36}
            y2={LEGEND[i] - 4}
            stroke={stroke}
            strokeWidth={3}
            strokeDasharray={dash}
          />
          <text x={43} y={LEGEND[i]} fontSize={13} className="fill-current">
            {w(key)}
          </text>
        </g>
      ))}
      {shown.hollow_share <= SHARES[1] ? (
        <circle cx={at} cy={shareY(shown.hollow_share)} r={6} className="fill-current" />
      ) : (
        <path d={`M${at - 7},${CHART.top + 9} h14 L${at},${CHART.top - 3} Z`} className="fill-current" />
      )}
      <text x={CHART.width / 2} y={CHART.height - 10} fontSize={13} textAnchor="middle" className="fill-current">
        {w("axis")}
      </text>
    </svg>
  );
}
