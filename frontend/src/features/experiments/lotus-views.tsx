/**
 * The drawings of the page of the leaf that washes itself: `LeafView`, `ContactView`, `TiltChart`.
 *
 * Apart from `lotus-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `lotus-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/lotus.ts`): the drop
 * has its reckoned shape and size against the leaf; the grains, the bumps and how fast it runs are a sketch, and the captions say so.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, outline, SHARE_PCT, type LotusFigures, type Setup, type Surface } from "./simulate/lotus";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 0;
const LEAF_HUE = 2;
const DIRT_HUE = 1;
const HUES: Readonly<Record<Surface, number>> = { air: LEAF_HUE, wet: WATER_HUE, smooth: DIRT_HUE };

/** How far the drop runs down the leaf that is drawn, mm. */
export const WAY_MM = 16;

/** The leaf turned about its middle; units to a millimetre; half its length; a grain every so many mm. */
const LEAF = { width: 360, height: 296, x: 180, y: 148, mm: 11.5, half: 134, grain: 0.42 } as const;

const point = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** The drop's side from its rear edge over the top to the front, mm, with the way along it to each point. */
function sideOf(setup: Setup) {
  const right = outline(setup);
  const line = [...right.map(([x, height]): [number, number] => [-x, height]).reverse(), ...right.slice(1)];
  const ways = [0];
  for (let k = 1; k < line.length; k += 1) {
    ways.push(ways[k - 1] + Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]));
  }
  return { line, ways, foot: right[right.length - 1][0] };
}

type Side = ReturnType<typeof sideOf>;

/** Where on the leaf a grain is that lay at `at` once the drop's middle has come to `middle`: untouched, under the drop, or lifted at
 *  its rear and carried round with its skin as it rolls. */
function carried(side: Side, at: number, middle: number): [number, number] {
  const since = middle + side.foot - at;
  const round = side.ways[side.ways.length - 1];
  if (since <= 2 * side.foot) return [at, 0];
  const way = (since - 2 * side.foot) % (round + 2 * side.foot);
  if (way > round) return [middle + side.foot - (way - round), 0];
  const k = Math.max(
    1,
    side.ways.findIndex((w) => w >= way),
  );
  const part = (way - side.ways[k - 1]) / (side.ways[k] - side.ways[k - 1] || 1);
  const [a, b] = [side.line[k - 1], side.line[k]];
  return [middle + a[0] + part * (b[0] - a[0]), a[1] + part * (b[1] - a[1])];
}

const GRAINS = Array.from({ length: 53 }, (_, k) => (k - 26) * LEAF.grain);

/** The leaf from the side at its tilt, the drop on it `way` mm from its start, and the grains: in its way, on it, or left behind. */
export function LeafView({ setup, shown, way }: { setup: Setup; shown: LotusFigures; way: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const side = useMemo(() => sideOf(setup), [setup]);
  const middle = way - WAY_MM / 2;
  const start = -WAY_MM / 2 - side.foot;
  const takes = shown.lifts && shown.rolls;
  const grains = GRAINS.map((at): [number, number, boolean] => {
    const lifted = takes && at > start && at < middle + side.foot;
    return lifted ? [...carried(side, at, middle), true] : [at, 0, false];
  });
  const s = (key: string, values?: Record<string, string>) => t(`experiments.lotus.scene.${key}`, values);
  return (
    <svg
      viewBox={`0 0 ${LEAF.width} ${LEAF.height}`}
      role="img"
      aria-label={t("experiments.lotus.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g transform={`translate(${LEAF.x} ${LEAF.y}) rotate(${setup.tilt_deg.toFixed(1)})`}>
        <rect x={-LEAF.half} y={0} width={2 * LEAF.half} height={7} rx={3.5} fill={hue(LEAF_HUE)} />
        <polygon
          points={side.line
            .map(([x, height]) => point((middle + x) * LEAF.mm, -Math.max(0, height) * LEAF.mm))
            .join(" ")}
          fill={hue(WATER_HUE)}
          fillOpacity={0.35}
          stroke={hue(WATER_HUE)}
          strokeWidth={1.8}
          data-testid="drop"
        />
        {setup.dirty &&
          grains.map(([x, height, lifted], k) => (
            <circle
              key={GRAINS[k]}
              cx={x * LEAF.mm}
              cy={-height * LEAF.mm - (height > 0 ? 0 : 1.8)}
              r={1.8}
              fill={hue(DIRT_HUE)}
              data-testid={lifted ? "lifted" : "lying"}
            />
          ))}
      </g>
      <g fontSize={12} className="fill-current">
        <text x={8} y={LEAF.height - 26}>
          {s("tilt", { tilt: formatNumber(setup.tilt_deg, 1, locale) })}
        </text>
        <text x={8} y={LEAF.height - 9}>
          {shown.roll_deg === null ? s("never") : s("from", { roll: formatNumber(shown.roll_deg, 1, locale) })}
        </text>
      </g>
    </svg>
  );
}

/** Under the drop: five bumps, their pitch, their height, where their tops stand, how wide a gap must be for its word. */
const UNDER = { width: 360, height: 132, pitch: 72, bump: 36, top: 60, word: 52 } as const;

/** What is under the drop, far enlarged: tips with air between them, the same with water down to the ground, or smooth wax. As much of
 *  the ground is drawn as tops as counts in the reckoning, seen from above; so a bump's side is the root of the share. */
export function ContactView({ setup, shown }: { setup: Setup; shown: LotusFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { width, height, pitch, bump, top } = UNDER;
  const wide = pitch * Math.sqrt(setup.share_pct / 100);
  const floor = top + bump;
  const middles = [0, 1, 2, 3, 4].map((k) => (k + 0.5) * pitch);
  const rough = shown.state !== "smooth";
  const word = (key: string) => t(`experiments.lotus.contact.${key}`);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.lotus.view_contact")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-testid={`under-${shown.state}`}
    >
      <rect width={width} height={shown.state === "wet" ? floor : top} fill={hue(WATER_HUE)} fillOpacity={0.35} />
      <g fill={hue(LEAF_HUE)}>
        <rect y={rough ? floor : top} width={width} height={height} />
        {rough &&
          middles.map((x) => (
            <path
              key={x}
              d={`M${point(x - wide / 2 - 3, floor + 1)} L${point(x - wide / 2, top + 2)} Q${point(x, top - 2)} ${point(x + wide / 2, top + 2)} L${point(x + wide / 2 + 3, floor + 1)} Z`}
            />
          ))}
      </g>
      <g fontSize={12} className="fill-current">
        <text x={8} y={20}>
          {word("water")}
        </text>
        {shown.state === "air" && pitch - wide >= UNDER.word && (
          <text x={pitch * 2} y={top + bump / 2 + 6} textAnchor="middle">
            {word("air")}
          </text>
        )}
      </g>
      <text x={8} y={height - 12} fontSize={12} fontWeight={600} style={{ fill: "var(--bg-surface)" }}>
        {word(rough ? "leaf" : "wax")}
      </text>
    </svg>
  );
}

/** The chart's frame: shares on a track of equal ratios, tilts from level to upright. */
const CHART = { width: 360, height: 256, left: 36, right: 346, top: 68, base: 212, points: 17 } as const;
const TICKS_PCT = [0.5, 2, 10, 40];
const TICKS_DEG = [0, 30, 60, 90];

const chartX = (share: number) =>
  CHART.left + (Math.log(share / SHARE_PCT[0]) / Math.log(SHARE_PCT[1] / SHARE_PCT[0])) * (CHART.right - CHART.left);
const chartY = (tilt: number) => CHART.base - (tilt / 90) * (CHART.base - CHART.top);

/** At which tilt this drop runs, over the share of tops: with air under it (it ends where the drop stays on an upright leaf), and level
 *  lines for the skin with the water pressed in and for smooth wax, to which the share is nothing. */
export function TiltChart({ setup, shown }: { setup: Setup; shown: LotusFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { curve, rolls } = useMemo(() => {
    const steps = Array.from({ length: CHART.points }, (_, k) => k / (CHART.points - 1));
    const shares = steps.map((k) => Math.min(SHARE_PCT[1], SHARE_PCT[0] * (SHARE_PCT[1] / SHARE_PCT[0]) ** k));
    const at = (surface: Surface) => figures({ ...setup, surface });
    const air = at("air");
    return {
      curve:
        air.state === "air"
          ? shares.map((share): [number, number | null] => [
              share,
              figures({ ...setup, surface: "air", share_pct: share }).roll_deg,
            ])
          : [],
      rolls: {
        air: air.state === "air" ? air.roll_deg : undefined,
        wet: at("wet").roll_deg,
        smooth: at("smooth").roll_deg,
      },
    };
  }, [setup]);
  const c = (key: string) => t(`experiments.lotus.chart.${key}`);
  const says = (roll: number | null | undefined) =>
    roll === undefined ? c("no_air") : roll === null ? c("stays") : `${formatNumber(roll, 1, locale)}°`;
  const line = curve.filter((p): p is [number, number] => p[1] !== null);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.lotus.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {(["air", "wet", "smooth"] as const).map((surface, row) => (
        <g key={surface}>
          <line
            x1={8}
            y1={14 + row * 16}
            x2={26}
            y2={14 + row * 16}
            stroke={hue(HUES[surface])}
            strokeWidth={3}
            strokeDasharray={surface === "air" ? undefined : surface === "wet" ? "6 3" : "2 3"}
          />
          <text x={32} y={18 + row * 16} fontSize={11.5} className="fill-current">
            {`${c(surface)}: ${says(rolls[surface])}`}
          </text>
        </g>
      ))}
      <g stroke="currentColor" strokeOpacity={0.25}>
        {TICKS_DEG.map((deg) => (
          <line key={deg} x1={CHART.left} y1={chartY(deg)} x2={CHART.right} y2={chartY(deg)} />
        ))}
      </g>
      {(["wet", "smooth"] as const).map((surface) => {
        const roll = rolls[surface];
        return (
          roll !== null && (
            <line
              key={surface}
              x1={CHART.left}
              y1={chartY(roll)}
              x2={CHART.right}
              y2={chartY(roll)}
              stroke={hue(HUES[surface])}
              strokeWidth={2.2}
              strokeDasharray={surface === "wet" ? "6 3" : "2 3"}
            />
          )
        );
      })}
      {line.length > 1 && (
        <polyline
          points={line.map(([share, roll]) => point(chartX(share), chartY(roll))).join(" ")}
          fill="none"
          stroke={hue(HUES.air)}
          strokeWidth={2.6}
        />
      )}
      {shown.roll_deg !== null && (
        <circle
          cx={chartX(setup.share_pct)}
          cy={chartY(shown.roll_deg)}
          r={5}
          fill={hue(HUES[shown.state])}
          stroke="currentColor"
          data-testid="now"
        />
      )}
      <g fontSize={11} className="fill-current">
        {TICKS_DEG.map((deg) => (
          <text key={deg} x={CHART.left - 6} y={chartY(deg) + 4} textAnchor="end">
            {`${deg}°`}
          </text>
        ))}
        {TICKS_PCT.map((share) => (
          <text key={share} x={chartX(share)} y={CHART.base + 16} textAnchor={share === 40 ? "end" : "middle"}>
            {`${formatNumber(share, share < 1 ? 1 : 0, locale)}\u00a0%`}
          </text>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 9} textAnchor="middle">
          {c("axis")}
        </text>
      </g>
    </svg>
  );
}
