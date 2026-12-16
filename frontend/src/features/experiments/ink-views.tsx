/**
 * The drawings of the branching ink's page: `InkView`, the cluster from above,
 * and `FingerView`, Saffman and Taylor's finger in a channel.
 *
 * Apart from `ink-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `ink-sections.tsx` the
 * text below it, and this file the drawings.
 */

import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { fingerHalfWidth } from "./simulate/ink";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours: the ink, and its newest tenth, as Halsey's figure marks the
 *  particles that stuck last. */
export const INK_HUE = 1;
export const NEWEST_HUE = 4;
/** The finger's channel: this far behind the tip and ahead of it, in half-widths. */
const BEHIND = 4;
const AHEAD = 1.6;
/** Points along the finger's edge. */
const EDGE_POINTS = 80;

/** The particles from `from` to `to` as unit squares, y up. */
function squares(xs: readonly number[], ys: readonly number[], from: number, to: number): string {
  const parts: string[] = [];
  for (let i = from; i < to; i++) parts.push(`M${xs[i] - 0.5} ${-ys[i] - 0.5}h1v1h-1z`);
  return parts.join("");
}

/**
 * The cluster from above, as the ink lies between the plates: each particle a
 * lattice square, the newest tenth in a colour of its own; the ring the
 * walkers start from, dashed, while it grows.
 */
export function InkView({
  xs,
  ys,
  count,
  frame,
  launch,
}: {
  xs: readonly number[];
  ys: readonly number[];
  /** The particles stuck so far. */
  count: number;
  /** Half the drawing's width, in lattice steps. */
  frame: number;
  /** The launch ring's radius while walkers are out; null once grown. */
  launch: number | null;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const newest = count - Math.max(count > 1 ? 1 : 0, Math.floor(count / 10));
  return (
    <svg
      viewBox={`${-frame} ${-frame} ${2 * frame} ${2 * frame}`}
      role="img"
      aria-label={t("experiments.ink.view")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
      shapeRendering="crispEdges"
    >
      {launch !== null && (
        <circle
          r={launch}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.4}
          strokeWidth={frame / 150}
          strokeDasharray={`${frame / 40} ${frame / 40}`}
          shapeRendering="geometricPrecision"
        />
      )}
      <path d={squares(xs, ys, 0, newest)} fill={hue(INK_HUE)} />
      <path d={squares(xs, ys, newest, count)} fill={hue(NEWEST_HUE)} />
    </svg>
  );
}

/** The finger's edge, from far behind the tip to the tip and back, as a closed path. */
function fingerPath(): string {
  const top: string[] = [];
  for (let k = 0; k <= EDGE_POINTS; k++) {
    const x = -BEHIND + (BEHIND * k) / EDGE_POINTS;
    top.push(`${x.toFixed(3)} ${(-fingerHalfWidth(x)).toFixed(4)}`);
  }
  const bottom = [...top].reverse().map((p) => {
    const [x, y] = p.split(" ");
    return `${x} ${(-Number(y)).toFixed(4)}`;
  });
  return `M${top.join("L")}L${bottom.join("L")}Z`;
}

/**
 * Saffman and Taylor's finger: air (the page's ground) pushing into the ink
 * along a channel of half-width 1, the finger filling half of it far behind
 * its tip; the walls as lines, the half-width marked at the left.
 */
export function FingerView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const width = BEHIND + AHEAD;
  return (
    <svg
      viewBox={`${-BEHIND - 0.15} -1.3 ${width + 0.3} 2.6`}
      role="img"
      aria-label={t("experiments.ink.model.finger_view")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={-BEHIND} y={-1} width={width} height={2} fill={hue(INK_HUE)} fillOpacity={0.85} />
      <path d={fingerPath()} className="fill-surface" />
      <path d={`M${-BEHIND} -1H${AHEAD}M${-BEHIND} 1H${AHEAD}`} stroke="currentColor" strokeWidth={0.04} fill="none" />
      <path
        d={`M${-BEHIND + 0.25} -0.5V0.5M${-BEHIND + 0.15} -0.5H${-BEHIND + 0.35}M${-BEHIND + 0.15} 0.5H${-BEHIND + 0.35}`}
        stroke="currentColor"
        strokeWidth={0.03}
        fill="none"
      />
      <text x={-BEHIND + 0.4} y={0.08} fontSize={0.22} fill="currentColor">
        λ = ½
      </text>
    </svg>
  );
}
