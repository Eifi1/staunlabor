/**
 * Beside the maze (`experiments.maze`): `ShareChart`, in how many mazes the hand gets there the
 * more islands there are, and `TrickView`, once round an island and once round the outer wall
 * with the counter's end. Every share drawn is the port's (`simulate/maze.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ISLAND_HUE } from "./maze-views";
import { STAGE, VIEW_FRAME } from "./stage";

const CHART = { width: 320, height: 166, left: 40, right: 308, base: 132, top: 32 };

/** For every number of islands the share of mazes in which the hand gets there; the chosen one full. */
export function ShareChart({ shares, islands }: { shares: readonly number[]; islands: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, base, top } = CHART;
  const slot = (right - left) / shares.length;
  const y = (share: number) => base - share * (base - top);
  const percent = (share: number) => `${formatNumber(100 * share, 0, locale)}%`;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.maze.view_share")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      {shares.map((share, k) => (
        <rect
          key={k}
          x={left + (k + 0.18) * slot}
          y={y(share)}
          width={0.64 * slot}
          height={base - y(share)}
          fill={hue(0)}
          fillOpacity={k === islands ? 1 : 0.35}
        />
      ))}
      <g fontSize={9} className="fill-current" textAnchor="middle">
        {shares.map((share, k) => (
          <g key={k}>
            <text x={left + (k + 0.5) * slot} y={base + 12}>
              {k}
            </text>
            <text x={left + (k + 0.5) * slot} y={y(share) - 4} fontWeight={k === islands ? 700 : 400}>
              {percent(share)}
            </text>
          </g>
        ))}
        {[0, 0.5].map((share) => (
          <text key={share} x={left - 5} y={y(share) + 3} textAnchor="end">
            {percent(share)}
          </text>
        ))}
        <text x={4} y={11} textAnchor="start">
          {t("experiments.maze.chart.axis_share")}
        </text>
        <text x={right} y={CHART.height - 6} textAnchor="end">
          {t("experiments.maze.chart.axis_islands")}
        </text>
      </g>
    </svg>
  );
}

const TRICK = { width: 400, height: 190 };

/** An arrow's head at a place, pointing that way (0 up, then clockwise in quarters). */
function Head({ x, y, way, fill }: { x: number; y: number; way: number; fill: string }) {
  return <path d="M-6,5L0,-6L6,5z" transform={`translate(${x},${y}) rotate(${90 * way})`} fill={fill} />;
}

/**
 * Left once round an island, the hand at the right on it: four quarter turns to the right. Right
 * once round inside the outer wall: four to the left. In the middle of each the counter's end.
 */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.maze.scene.${key}`);
  const way = hue(0);
  const round = { fill: "none", stroke: way, strokeWidth: 3, strokeDasharray: "7 5" };
  const words = { textAnchor: "middle" as const, fill: "var(--text-primary)" };
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.maze.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={52} y={54} width={96} height={76} fill="none" stroke={hue(ISLAND_HUE)} strokeWidth={5} />
      <rect x={34} y={36} width={132} height={112} rx={10} {...round} />
      <Head x={100} y={36} way={1} fill={way} />
      <Head x={166} y={92} way={2} fill={way} />
      <Head x={100} y={148} way={3} fill={way} />
      <Head x={34} y={92} way={0} fill={way} />
      <rect x={226} y={18} width={148} height={148} fill="none" stroke="var(--text-primary)" strokeWidth={5} />
      <rect x={244} y={36} width={112} height={112} rx={10} {...round} />
      <Head x={300} y={36} way={3} fill={way} />
      <Head x={244} y={92} way={2} fill={way} />
      <Head x={300} y={148} way={1} fill={way} />
      <Head x={356} y={92} way={0} fill={way} />
      <g {...words} fontSize={30} fontWeight={700}>
        <text x={100} y={103}>
          −4
        </text>
        <text x={300} y={103}>
          +4
        </text>
      </g>
      <g {...words} fontSize={13}>
        <text x={100} y={184}>
          {s("island")}
        </text>
        <text x={300} y={184}>
          {s("outer")}
        </text>
      </g>
    </svg>
  );
}
