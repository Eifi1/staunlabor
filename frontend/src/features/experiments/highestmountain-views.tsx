/**
 * The drawings of the page on the highest possible mountain: `MountainView`, `LimitChart` and `RoundView`.
 *
 * Apart from `highestmountain-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `highestmountain-sections.tsx` the text below it, and this file the drawings. Every height drawn is the port's
 * (`simulate/highestmountain.ts`); a mountain's outline and width are drawn freely, only its height is to scale.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { GRAVITY, limitKm, reliefShare, type MountainFigures, type Setup } from "./simulate/highestmountain";
import { STAGE, VIEW_FRAME } from "./stage";

const ROCK = "rgb(176,112,66)";
const STRESSED = "rgb(208,60,48)";
/** The drawing's ground behind a word that stands on a line or a colour. */
const ON_GROUND = {
  stroke: "var(--bg-surface-2)",
  strokeWidth: 4,
  strokeLinejoin: "round",
  paintOrder: "stroke",
} as const;

const VIEW = { width: 360, height: 296, axis: 48, right: 350, top: 40, ground: 208, middle: 205 } as const;
/** The mountain's outline: how far from its middle, in half widths, and how high, as a share of its top. */
const LEFT_FLANK = [
  [-1, 0],
  [-0.72, 0.22],
  [-0.5, 0.5],
  [-0.3, 0.62],
  [-0.1, 0.95],
  [0, 1],
] as const;
const RIGHT_FLANK = [
  [0, 1],
  [0.14, 0.86],
  [0.33, 0.6],
  [0.55, 0.42],
  [0.8, 0.15],
  [1, 0],
] as const;
/** Half the mountain's width at its limit, the most its flanks move apart, and the least half width that still shows, in the drawing's units. */
const WIDE = { half: 80, apart: 55, least: 10 } as const;
/** How high the axis goes, km. */
const SPANS = [3, 12, 30, 60] as const;

/** The mountain as it stands, the stressed rock below it, and the height at which that rock gives way. */
export function MountainView({ setup, now }: { setup: Setup; now: MountainFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const clip = useId();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const span = SPANS.find((most) => most >= 1.2 * now.limit_km) ?? SPANS[SPANS.length - 1];
  const y = (km: number) => VIEW.ground - ((VIEW.ground - VIEW.top) * km) / span;
  const piled = setup.height / now.limit_km;
  const gives = piled > 1;
  const half = Math.max(WIDE.least, WIDE.half * Math.min(1, piled));
  const apart = gives ? Math.min(WIDE.apart, WIDE.half * (piled - 1)) : 0;
  const flank = (points: readonly (readonly [number, number])[], shift: number) =>
    points.map(([x, share]) => `${(VIEW.middle + shift + x * half).toFixed(1)},${y(share * now.stands_km).toFixed(1)}`);
  const outline = [...flank(LEFT_FLANK, -apart), ...flank(RIGHT_FLANK, apart)].join(" ");
  const words: Record<string, string> = { limit: n(now.limit_km, 1), strength: n(setup.strength, 0) };
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.highestmountain.view_mountain")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect x={0} y={VIEW.ground} width={VIEW.width} height={VIEW.height - VIEW.ground} />
      </clipPath>
      <rect
        x={0}
        y={VIEW.ground}
        width={VIEW.width}
        height={VIEW.height - VIEW.ground}
        fill="currentColor"
        fillOpacity={0.12}
      />
      <ellipse
        clipPath={`url(#${clip})`}
        cx={VIEW.middle}
        cy={VIEW.ground}
        rx={half + apart}
        ry={Math.min(76, half + apart)}
        fill={STRESSED}
        fillOpacity={0.1 + 0.6 * Math.min(1, piled)}
      />
      <polygon points={outline} fill={ROCK} stroke="currentColor" strokeLinejoin="round" />
      <line x1={0} y1={VIEW.ground} x2={VIEW.width} y2={VIEW.ground} stroke="currentColor" />
      <line x1={VIEW.axis} y1={VIEW.top} x2={VIEW.axis} y2={VIEW.ground} stroke="currentColor" />
      {[0, span / 2, span].map((km) => (
        <g key={km}>
          <line x1={VIEW.axis - 5} y1={y(km)} x2={VIEW.axis} y2={y(km)} stroke="currentColor" />
          {/* The 0 stands on the ground, or the ground's line would run through it. */}
          <text x={VIEW.axis - 9} y={y(km) + (km ? 4.5 : -5)} fontSize={13} textAnchor="end" className="fill-current">
            {n(km, Number.isInteger(km) ? 0 : 1)}
          </text>
        </g>
      ))}
      <text x={10} y={22} fontSize={13} className="fill-current">
        {t("experiments.highestmountain.scene.axis")}
      </text>
      {now.limit_km <= span && (
        <g>
          <line
            x1={VIEW.axis}
            y1={y(now.limit_km)}
            x2={VIEW.right}
            y2={y(now.limit_km)}
            stroke={STRESSED}
            strokeWidth={2}
            strokeDasharray="7 5"
          />
          <text
            x={VIEW.right}
            y={y(now.limit_km) - 7}
            fontSize={14}
            fontWeight={600}
            textAnchor="end"
            className="fill-current"
          >
            {t("experiments.highestmountain.scene.limit", words)}
          </text>
        </g>
      )}
      <text
        x={VIEW.middle}
        y={VIEW.ground + 30}
        fontSize={15}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
        {...ON_GROUND}
      >
        {`${n(Math.min(now.stress_mpa, setup.strength), 0)}\u00a0MPa`}
      </text>
      <text
        x={VIEW.width / 2}
        y={VIEW.height - 6}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
        {...ON_GROUND}
      >
        {t("experiments.highestmountain.scene.strength", words)}
      </text>
    </svg>
  );
}

const CHART = { width: 360, height: 288, left: 44, right: 346, top: 62, foot: 236, most: 60 } as const;
/** The highest mountains from foot to top, km, and gravity there, m/s²; where the name stands beside the dot. */
const MEASURED = [
  { key: "moon", gravity: 1.62, km: 7, dx: 9, dy: 5, end: false },
  { key: "io", gravity: 1.8, km: 17.5, dx: 9, dy: 5, end: false },
  { key: "mars", gravity: 3.73, km: 21.9, dx: 9, dy: -3, end: false },
  { key: "venus", gravity: 8.87, km: 6.4, dx: -9, dy: 14, end: true },
  { key: "earth", gravity: 9.82, km: 10.2, dx: 9, dy: -2, end: false },
] as const;
const CURVE = Array.from({ length: 111 }, (_, i) => GRAVITY[0] + i / 10);
const chartX = (gravity: number) =>
  CHART.left + ((CHART.right - CHART.left) * (gravity - GRAVITY[0])) / (GRAVITY[1] - GRAVITY[0]);
const chartY = (km: number) => CHART.foot - ((CHART.foot - CHART.top) * km) / CHART.most;

/** The limit over gravity for the rock chosen, and the highest mountains of five worlds. */
export function LimitChart({ setup, now }: { setup: Setup; now: MountainFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.highestmountain.chart.${key}`);
  const curve = CURVE.filter((gravity) => limitKm(setup.strength, gravity) <= CHART.most);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.highestmountain.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={12} y1={14} x2={34} y2={14} stroke={STRESSED} strokeWidth={3} />
      <text x={40} y={18} fontSize={13} className="fill-current">
        {w("limit")}
      </text>
      <circle cx={196} cy={14} r={5} fill={hue(2)} stroke="currentColor" />
      <text x={207} y={18} fontSize={13} className="fill-current">
        {w("measured")}
      </text>
      <text x={12} y={44} fontSize={13} className="fill-current">
        {w("axis_y")}
      </text>
      {[0, 20, 40, 60].map((km) => (
        <g key={km}>
          <line
            x1={CHART.left}
            y1={chartY(km)}
            x2={CHART.right}
            y2={chartY(km)}
            stroke="currentColor"
            strokeOpacity={km === 0 ? 0.8 : 0.25}
          />
          <text x={CHART.left - 6} y={chartY(km) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {formatNumber(km, 0, locale)}
          </text>
        </g>
      ))}
      <line
        x1={chartX(setup.gravity)}
        y1={CHART.top}
        x2={chartX(setup.gravity)}
        y2={CHART.foot}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <polyline
        points={curve
          .map((gravity) => `${chartX(gravity).toFixed(1)},${chartY(limitKm(setup.strength, gravity)).toFixed(1)}`)
          .join(" ")}
        fill="none"
        stroke={STRESSED}
        strokeWidth={3}
      />
      {now.limit_km <= CHART.most && (
        <circle
          cx={chartX(setup.gravity)}
          cy={chartY(now.limit_km)}
          r={4}
          fill="var(--bg-surface-2)"
          stroke={STRESSED}
          strokeWidth={2.5}
        />
      )}
      {MEASURED.map(({ key, gravity, km, dx, dy, end }) => (
        <g key={key}>
          <circle cx={chartX(gravity)} cy={chartY(km)} r={5} fill={hue(2)} stroke="currentColor" />
          <text
            x={chartX(gravity) + dx}
            y={chartY(km) + dy}
            fontSize={13}
            textAnchor={end ? "end" : "start"}
            className="fill-current"
            {...ON_GROUND}
          >
            {w(key)}
          </text>
        </g>
      ))}
      {[2, 4, 6, 8, 10, 12].map((gravity) => (
        <text
          key={gravity}
          x={chartX(gravity)}
          y={CHART.foot + 17}
          fontSize={13}
          textAnchor="middle"
          className="fill-current"
        >
          {formatNumber(gravity, 0, locale)}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 12}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {w("axis_x")}
      </text>
    </svg>
  );
}

const ROUND = { width: 360, height: 196, y: 82, r: 44, first: 62, step: 118 } as const;
/** Three bodies' radii, km, and the strength of their rock when they took shape, MPa. */
const RADII = [150, 300, 1000] as const;
const WARM_MPA = 10;

/** Three bodies drawn equally large, each with the highest bump its rock can carry. */
export function RoundView() {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${ROUND.width} ${ROUND.height}`}
      role="img"
      aria-label={t("experiments.highestmountain.view_round")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {RADII.map((radius, i) => {
        const x = ROUND.first + ROUND.step * i;
        const share = reliefShare(radius, WARM_MPA);
        const top = ROUND.y - ROUND.r * (1 + share);
        const words: Record<string, string> = {
          radius: formatNumber(radius, 0, locale),
          bump: formatNumber(share * radius, 0, locale),
        };
        // The bump leaves the ball 30° to each side of its top.
        const [side, shoulder] = [ROUND.r / 2, ROUND.y - (ROUND.r * Math.sqrt(3)) / 2];
        return (
          <g key={radius}>
            <circle cx={x} cy={ROUND.y} r={ROUND.r} fill={ROCK} />
            <path
              d={`M${x - side},${shoulder} Q${x - side / 2},${top} ${x},${top} Q${x + side / 2},${top} ${x + side},${shoulder} z`}
              fill={ROCK}
            />
            <circle
              cx={x}
              cy={ROUND.y}
              r={ROUND.r}
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
            <text x={x} y={154} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
              {t("experiments.highestmountain.round.radius", words)}
            </text>
            <text x={x} y={176} fontSize={13} textAnchor="middle" className="fill-current">
              {t("experiments.highestmountain.round.bump", words)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
