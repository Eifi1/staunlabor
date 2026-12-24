/**
 * The drawings of the trick behind the bridges: `PairsView` (a place with four
 * bridges, used up in and out by pairs, and one with three, where one is left
 * over) and `AttemptsView` (how far the 372 routes through old Königsberg get).
 *
 * Apart from `bridges-map.tsx`, the net itself, for the size limits (Marcel,
 * 2026-12-11). The routes are the port's (`simulate/bridges.ts`).
 */

import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { Count, ODD_HUE } from "./bridges-map";
import { attempts, netOf } from "./simulate/bridges";
import { STAGE, VIEW_FRAME } from "./stage";

const PAIRS = { width: 480, height: 210, y: 92, near: 24, far: 74 } as const;
/** A pair's two bridges, by their angle in degrees; the odd one out alone. */
const EVEN = {
  x: 125,
  visits: [
    [-145, -35],
    [145, 35],
  ],
  over: [],
} as const;
const ODD = { x: 355, visits: [[-145, -35]], over: [90] } as const;
const VISIT_HUES = [2, 0] as const;

/** An arrow along a bridge, towards the place or away from it, and its word beside it. */
function Arrow({
  x,
  angle,
  inward,
  word,
  hue,
}: {
  x: number;
  angle: number;
  inward: boolean;
  word: string;
  hue: string;
}) {
  const { near, far, y } = PAIRS;
  const turn = (angle * Math.PI) / 180;
  const at = (r: number) => [x + r * Math.cos(turn), y + r * Math.sin(turn)] as const;
  const [[x1, y1], [x2, y2]] = inward ? [at(far), at(near + 2)] : [at(near), at(far)];
  const [dx, dy] = [(x2 - x1) / (far - near), (y2 - y1) / (far - near)];
  const [wx, wy] = at(far + 12);
  return (
    <g>
      <path d={`M${x1} ${y1}L${x2 - 8 * dx} ${y2 - 8 * dy}`} stroke={hue} strokeWidth={5} />
      <path
        d={`M${x2} ${y2}L${x2 - 14 * dx - 8 * dy} ${y2 - 14 * dy + 8 * dx}L${x2 - 14 * dx + 8 * dy} ${y2 - 14 * dy - 8 * dx}z`}
        fill={hue}
      />
      <text
        x={wx}
        y={wy + 4.5}
        fontSize={13}
        textAnchor={Math.cos(turn) < 0 ? "end" : "start"}
        className="fill-current"
      >
        {word}
      </text>
    </g>
  );
}

export function PairsView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.bridges.pairs.${key}`);
  const { near, far, y } = PAIRS;
  return (
    <svg
      viewBox={`0 0 ${PAIRS.width} ${PAIRS.height}`}
      role="img"
      aria-label={t("experiments.bridges.view_pairs")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[EVEN, ODD].map(({ x, visits, over }) => (
        <g key={x}>
          {visits.map(([into, out], k) => (
            <g key={into}>
              <Arrow x={x} angle={into} inward word={w("in")} hue={hue(VISIT_HUES[k])} />
              <Arrow x={x} angle={out} inward={false} word={w("out")} hue={hue(VISIT_HUES[k])} />
            </g>
          ))}
          {over.map((angle) => (
            <path
              key={angle}
              d={`M${x} ${y + near}V${y + far}`}
              stroke={hue(ODD_HUE)}
              strokeWidth={5}
              strokeDasharray="7 5"
            />
          ))}
          <Count at={[x, y]} count={2 * visits.length + over.length} />
          <text
            x={x}
            y={PAIRS.height - 14}
            fontSize={14}
            fontWeight={600}
            textAnchor="middle"
            fill="var(--text-primary)"
          >
            {w(over.length ? "odd" : "even")}
          </text>
        </g>
      ))}
    </svg>
  );
}

const BARS = { width: 480, height: 190, left: 30, right: 466, foot: 140, tall: 104 } as const;
/** No route ends before the third bridge. */
const ENDS = attempts(netOf("old"))
  .map((count, bridges) => ({ bridges, count }))
  .slice(3);
const MOST = Math.max(...ENDS.map(({ count }) => count));

export function AttemptsView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, foot, tall } = BARS;
  const slot = (right - left) / ENDS.length;
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.bridges.view_attempts")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ENDS.map(({ bridges, count }, k) => {
        const x = left + (k + 0.5) * slot;
        const high = (count / MOST) * tall;
        return (
          <g key={bridges}>
            <rect x={x - 24} y={foot - high} width={48} height={high} fill={hue(VISIT_HUES[0])} />
            <text
              x={x}
              y={foot - high - 7}
              fontSize={15}
              fontWeight={600}
              textAnchor="middle"
              fill="var(--text-primary)"
            >
              {count}
            </text>
            <text x={x} y={foot + 18} fontSize={14} textAnchor="middle" className="fill-current">
              {bridges}
            </text>
          </g>
        );
      })}
      <path d={`M${left} ${foot}H${right}`} stroke="currentColor" strokeWidth={1.5} />
      <text x={(left + right) / 2} y={foot + 38} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.bridges.attempts_axis")}
      </text>
    </svg>
  );
}
