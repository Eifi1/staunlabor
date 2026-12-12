/**
 * The drawings of the lasso exhibit's page: `LassoView`.
 *
 * Apart from `lasso-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `lasso-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { AXLE_M, BEADS, WHEEL_M, centreM } from "./simulate/lasso";
import { STAGE, VIEW_FRAME } from "./stage";

/** Every this many beads a mark on the chain, so its run is seen. */
const MARK_EVERY = 8;

/** The drawing, in centimetres, `y` down. Hanging, the wheel and the loop
 *  fill it, so a kink of a few centimetres shows on a phone; thrown, it
 *  widens to the floor, the axle's height below, and follows the loop. */
const VIEW = {
  hanging: { half: 55, top: -40, height: 120 },
  flying: { half: 90, top: -45, height: 200 },
  tick: 25,
} as const;

export const HUE = { marks: 0, model: 0, formula: 4, pull: 2, tap: 6 } as const;

/** A closed Catmull–Rom curve through the points, as cubic Béziers. */
function smoothLoop(points: readonly [number, number][]): string {
  const n = points.length;
  const p = (i: number) => points[((i % n) + n) % n];
  const parts = [`M${p(0)[0].toFixed(1)},${p(0)[1].toFixed(1)}`];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    const c1 = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6];
    const c2 = [c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6];
    parts.push(
      `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${c[0].toFixed(1)},${c[1].toFixed(1)}`,
    );
  }
  return `${parts.join(" ")}Z`;
}

/**
 * The wheel on its stand and the chain from the front, the floor below,
 * following the loop once it is thrown. `x` is the chain, m, `y` up from the
 * axle; `wheel` the wheel's turn, rad; `mark` a spot just struck.
 */
export function LassoView({
  x,
  wheel,
  flying,
  clock,
  mark,
  onTap,
}: {
  x: readonly number[];
  wheel: number;
  flying: boolean;
  clock: number | null;
  mark: [number, number] | null;
  onTap?: (px: number, py: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const cm = (v: number) => v * 100;
  const frame = flying ? VIEW.flying : VIEW.hanging;
  const camera = flying ? Math.max(0, cm(centreM(x)[0])) : 0;
  const left = camera - frame.half;
  const floor = cm(AXLE_M);
  const beads = Array.from({ length: BEADS }, (_, i): [number, number] => [cm(x[2 * i]), -cm(x[2 * i + 1])]);
  const ticks = [];
  for (let k = Math.ceil(left / VIEW.tick); k * VIEW.tick <= left + 2 * frame.half; k++) ticks.push(k * VIEW.tick);
  const spokes = Array.from({ length: 6 }, (_, k) => wheel + (k * Math.PI) / 3);
  const tapped = (e: MouseEvent<SVGSVGElement>) => {
    const p = svgPoint(e.currentTarget, e.clientX, e.clientY);
    if (p && onTap) onTap(p[0] / 100, -p[1] / 100);
  };
  return (
    <svg
      viewBox={`${left} ${frame.top} ${2 * frame.half} ${frame.height}`}
      role="img"
      aria-label={t("experiments.lasso.view")}
      className={`${STAGE.wide} ${VIEW_FRAME} ${onTap ? "cursor-crosshair" : ""}`}
      onClick={onTap ? tapped : undefined}
    >
      <line
        x1={left}
        y1={floor}
        x2={left + 2 * frame.half}
        y2={floor}
        stroke="currentColor"
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
      {ticks.map((at) => (
        <g key={at}>
          <line
            x1={at}
            y1={floor}
            x2={at}
            y2={floor + (at % 100 === 0 ? 6 : 3)}
            stroke="currentColor"
            vectorEffect="non-scaling-stroke"
          />
          {at % 100 === 0 && (
            <text x={at} y={floor + 15} fontSize={8} textAnchor="middle" fill="currentColor">
              {`${formatNumber(at / 100, 0, locale)} m`}
            </text>
          )}
        </g>
      ))}
      {/* The stand, the wheel and its spokes, turning clockwise. */}
      <line x1={0} y1={0} x2={0} y2={floor} stroke="currentColor" strokeWidth={3} vectorEffect="non-scaling-stroke" />
      <line
        x1={-20}
        y1={floor}
        x2={20}
        y2={floor}
        stroke="currentColor"
        strokeWidth={4}
        vectorEffect="non-scaling-stroke"
      />
      <circle
        cx={0}
        cy={0}
        r={cm(WHEEL_M)}
        fill="currentColor"
        fillOpacity={0.06}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
      {spokes.map((angle, k) => (
        <line
          key={k}
          x1={0}
          y1={0}
          x2={cm(WHEEL_M) * Math.cos(angle)}
          y2={-cm(WHEEL_M) * Math.sin(angle)}
          stroke="currentColor"
          strokeOpacity={0.5}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      <circle cx={0} cy={0} r={3} fill="currentColor" />
      <path
        d={smoothLoop(beads)}
        fill="none"
        stroke="currentColor"
        className="text-primary"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
      {beads
        .filter((_, i) => i % MARK_EVERY === 0)
        .map(([bx, by], k) => (
          <circle key={k} cx={bx} cy={by} r={1.8} fill={hue(HUE.marks)} />
        ))}
      {mark && (
        <circle
          cx={cm(mark[0])}
          cy={-cm(mark[1])}
          r={6}
          fill="none"
          stroke={hue(HUE.tap)}
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
        />
      )}
      {clock !== null && (
        <text x={left + 4} y={frame.top + 10} fontSize={frame.height / 25} fill="currentColor">
          {t("experiments.lasso.play.clock", { t: formatNumber(clock, 2, locale) })}
        </text>
      )}
    </svg>
  );
}
