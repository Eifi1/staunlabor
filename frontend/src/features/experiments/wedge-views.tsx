/**
 * The drawings of the page of the wedge that splits: `LogView`, `SideChart` and `WorkView`.
 *
 * Apart from `wedge-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `wedge-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/wedge.ts`); the log, its grain
 * and how far the crack runs ahead of the edge are drawn freely.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ANGLE, figures, MAUL_DEG, sideShare, THIN_DEG, type Setup, type WedgeFigures } from "./simulate/wedge";
import { STAGE, VIEW_FRAME } from "./stage";

const PUSH_HUE = 1;
const SIDE_HUE = 2;

/** The log seen from the side, a unit a millimetre; the wedge's body, longer than it is ever deep. */
const LOG = { width: 360, height: 320, middle: 180, half: 84, top: 134, foot: 284 } as const;
const WEDGE = { length: 90, back: 10 } as const;
/** The push's arrow, and how many times as long another arrow is drawn at most. */
const ARROW = { long: 30, most: 2.3, head: 7 } as const;

const halfTan = (angleDeg: number) => Math.tan((angleDeg * Math.PI) / 360);

/** An arrow from (x, y), `along` units to the side or down. */
function Arrow({ x, y, dx = 0, dy = 0, colour }: { x: number; y: number; dx?: number; dy?: number; colour: string }) {
  const long = Math.hypot(dx, dy);
  if (long < 1) return null;
  const [ux, uy] = [dx / long, dy / long];
  const head = Math.min(ARROW.head, long);
  const [bx, by] = [x + dx - ux * head, y + dy - uy * head];
  const wing = head * 0.75;
  return (
    <g>
      <line x1={x} y1={y} x2={bx} y2={by} stroke={colour} strokeWidth={4} />
      <path
        d={`M${x + dx},${y + dy} L${bx - uy * wing},${by + ux * wing} L${bx + uy * wing},${by - ux * wing} Z`}
        fill={colour}
      />
    </g>
  );
}

/** One half of the log: its inner side lies on the wedge's face down to the edge, and it leans outwards from its foot. */
function Half({ side, open, depth }: { side: 1 | -1; open: number; depth: number }) {
  const { middle, half, top, foot } = LOG;
  const x = (from: number, up: number) => middle + side * (from + up);
  const lean = (y: number) => (open * (foot - y)) / (foot - top);
  const grain = [22, 43, 64].map((from) => `M${x(from, open)},${top} L${x(from, 0)},${foot}`).join(" ");
  return (
    <g>
      <path
        d={`M${x(0, open)},${top} L${middle},${top + depth} V${foot} H${x(half, 0)} L${x(half, lean(top))},${top} Z`}
        className="fill-current"
        fillOpacity={0.18}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <path d={grain} fill="none" stroke="currentColor" strokeOpacity={0.3} />
    </g>
  );
}

/** Two short lines in one of the drawing's upper corners. */
function Corner({ right = false, word, value }: { right?: boolean; word: string; value?: string }) {
  const x = right ? LOG.width - 10 : 10;
  return (
    <text fontSize={13} textAnchor={right ? "end" : "start"} className="fill-current">
      <tspan x={x} y={22}>
        {word}
      </tspan>
      {value && (
        <tspan x={x} y={40} fontWeight={600}>
          {value}
        </tspan>
      )}
    </text>
  );
}

/**
 * The log with the wedge in its end, angle and depth true to scale; `share` of the depth it has gone in. `pushed`: the blow is on, its push and the
 * two pushes sideways are drawn as arrows to one scale. Else the wedge is let go, and stays or is on its way out.
 */
export function LogView({
  setup,
  shown,
  share,
  pushed,
}: {
  setup: Setup;
  shown: WedgeFigures;
  share: number;
  pushed: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.wedge.scene.${key}`, values);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const slope = halfTan(setup.angle_deg);
  const depth = setup.depth_mm * share;
  const edge = LOG.top + depth;
  const back = edge - WEDGE.length;
  const broad = WEDGE.length * slope;
  const open = depth * slope;
  const mid = depth / 2;
  const side = ARROW.long * Math.min(ARROW.most, shown.side_n / setup.push_n);
  return (
    <svg
      viewBox={`0 0 ${LOG.width} ${LOG.height}`}
      role="img"
      aria-label={t("experiments.wedge.view_log")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Half side={-1} open={open} depth={depth} />
      <Half side={1} open={open} depth={depth} />
      <line x1={0} y1={LOG.foot} x2={LOG.width} y2={LOG.foot} stroke="currentColor" strokeWidth={2} />
      <path
        d={`M${LOG.middle},${edge} L${LOG.middle - broad},${back} v${-WEDGE.back} h${2 * broad} v${WEDGE.back} Z`}
        fill="var(--bg-surface-2)"
      />
      <path
        d={`M${LOG.middle},${edge} L${LOG.middle - broad},${back} v${-WEDGE.back} h${2 * broad} v${WEDGE.back} Z`}
        className="fill-current"
        fillOpacity={0.55}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {pushed && (
        <g data-testid="pushes">
          <Arrow x={LOG.middle} y={back - WEDGE.back - ARROW.long - 2} dy={ARROW.long} colour={hue(PUSH_HUE)} />
          {([-1, 1] as const).map((way) => (
            <Arrow
              key={way}
              x={LOG.middle + way * mid * slope}
              y={LOG.top + mid}
              dx={way * side}
              colour={hue(SIDE_HUE)}
            />
          ))}
        </g>
      )}
      {pushed ? (
        <>
          <Corner word={s("down")} value={`${n(setup.push_n / 1000, 1)}\u00a0kN`} />
          <Corner right word={s("sideways")} value={`${n(shown.side_n / 1000, 1)}\u00a0kN`} />
        </>
      ) : (
        <>
          <Corner word={s("let_go")} />
          {shown.holds && <Corner right word={s("pull")} value={`${n(shown.pull_n, 0)}\u00a0N`} />}
        </>
      )}
      <text x={LOG.middle} y={LOG.height - 14} fontSize={13} textAnchor="middle" className="fill-current">
        {s("gap", { gap: n(2 * open, 1) })}
      </text>
    </svg>
  );
}

const CHART = { width: 360, height: 262, left: 40, right: 344, top: 34, foot: 212, most: 4 } as const;
const chartX = (deg: number) => CHART.left + ((CHART.right - CHART.left) * (deg - ANGLE[0])) / (ANGLE[1] - ANGLE[0]);
const chartY = (share: number) => CHART.foot - ((CHART.foot - CHART.top) * share) / CHART.most;

/** The push sideways, as a multiple of the push down, by the wedge's angle: only where it is under the chart's top. */
function curve(friction: number): string {
  // The angle at which the curve meets the chart's top, and from there on in steps of half a degree.
  const top = (360 / Math.PI) * (Math.atan(1 / (2 * CHART.most)) - Math.atan(friction));
  const from = Math.max(ANGLE[0], top);
  const steps = 110;
  return Array.from({ length: steps + 1 }, (_, i) => from + ((ANGLE[1] - from) * i) / steps)
    .map((deg) => `${chartX(deg).toFixed(1)},${chartY(sideShare(deg, friction)).toFixed(1)}`)
    .join(" ");
}

/** The push sideways by the wedge's angle, with the friction set and without any; shaded where a wedge stays in by itself. */
export function SideChart({ setup, shown }: { setup: Setup; shown: WedgeFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.wedge.chart.${key}`);
  const sticks = chartX(Math.min(ANGLE[1], Math.max(ANGLE[0], shown.stick_deg)));
  const here = Math.min(CHART.most, shown.side_n / setup.push_n);
  const word = { fontSize: 13, className: "fill-current" } as const;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.wedge.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={CHART.left}
        y={CHART.top}
        width={sticks - CHART.left}
        height={CHART.foot - CHART.top}
        className="fill-current"
        fillOpacity={0.12}
      />
      <path
        d={`M${CHART.left},${CHART.top} V${CHART.foot} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <polyline points={curve(0)} fill="none" stroke="currentColor" strokeWidth={2} strokeDasharray="6 5" />
      <polyline points={curve(setup.friction)} fill="none" stroke={hue(SIDE_HUE)} strokeWidth={3} />
      <circle cx={chartX(setup.angle_deg)} cy={chartY(here)} r={5.5} fill={hue(SIDE_HUE)} stroke="currentColor" />
      <text x={8} y={20} {...word}>
        {w("axis_y")}
      </text>
      <line x1={186} y1={48} x2={212} y2={48} stroke="currentColor" strokeWidth={2} strokeDasharray="6 5" />
      <text x={218} y={52} {...word}>
        {w("smooth")}
      </text>
      <line x1={186} y1={68} x2={212} y2={68} stroke={hue(SIDE_HUE)} strokeWidth={3} />
      <text x={218} y={72} {...word}>
        {w("rough")}
      </text>
      {[0, 1, 2, 3, 4].map((share) => (
        <text key={share} x={CHART.left - 8} y={chartY(share) + 4} textAnchor="end" {...word}>
          {share}
        </text>
      ))}
      {[10, 20, 30, 40, 50, 60].map((deg) => (
        <text key={deg} x={chartX(deg)} y={CHART.foot + 18} textAnchor="middle" {...word}>
          {deg}
        </text>
      ))}
      <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 10} textAnchor="middle" {...word}>
        {w("axis_x")}
      </text>
    </svg>
  );
}

const BARS = { width: 360, height: 158, left: 12, long: 336, thick: 16, apart: 74 } as const;

/** Where the work of the push goes, for the slender wedge and the maul: opening the crack, or rubbing. */
export function WorkView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const tools = [
    { key: "thin", deg: THIN_DEG },
    { key: "maul", deg: MAUL_DEG },
  ];
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.wedge.view_work")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {tools.map(({ key, deg }, i) => {
        const { opens } = figures({ ...start, angle_deg: deg });
        const y = 22 + i * BARS.apart;
        const percent = Math.round(100 * opens);
        const n = (value: number) => formatNumber(value, 0, locale);
        return (
          <g key={key} fontSize={13}>
            <text x={BARS.left} y={y} fontWeight={600} className="fill-current">
              {t(`experiments.wedge.work.${key}`, { deg: n(deg) })}
            </text>
            <rect
              x={BARS.left}
              y={y + 8}
              width={BARS.long}
              height={BARS.thick}
              className="fill-current"
              fillOpacity={0.2}
            />
            <rect x={BARS.left} y={y + 8} width={BARS.long * opens} height={BARS.thick} fill={hue(SIDE_HUE)} />
            <text x={BARS.left} y={y + 40} className="fill-current">
              {t("experiments.wedge.work.shares", { opens: n(percent), rubs: n(100 - percent) })}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
