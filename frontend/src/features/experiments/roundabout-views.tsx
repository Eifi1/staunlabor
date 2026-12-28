/**
 * The drawings of the roundabout's page: `SceneView`, `MomentumBars`, `RateChart`.
 *
 * Apart from `roundabout-page.tsx` (the size limits): the page holds the state and the play, `roundabout-sections.tsx` the text
 * below it. Every number drawn is the port's (`simulate/roundabout.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, type Ride, type RideFigures } from "./simulate/roundabout";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the axle's place, 36 units a metre, 12 units for a metre a second, no arrow over 10 m/s long. */
const SCENE = { width: 400, height: 270, cx: 280, cy: 135, perM: 36, perMs: 12, longest: 10, child: 8 };
const CHILD_HUE = 1;
const DISC_HUE = 0;
/** The bars one holds on to, one of them marked so that the turning is seen. */
const SPOKES = [0, 1, 2, 3, 4, 5].map((k) => (k * Math.PI) / 3);
/** The way the child comes: down the left side with the turn (seen from above, against the clock), from the left, or up. */
const HEADING = { with: [0, 1], in: [1, 0], against: [0, -1] } as const;

/** Where the child is: still `ahead` metres before the rim, or riding at `place` of the radius, `seat` round from the marked bar. */
export type Child = { ahead: number } | { place: number; seat: number };

/** An arrow from (x, y), `dx`, `dy` long; none where it would be shorter than its head. */
function Arrow({ x, y, dx, dy, colour }: { x: number; y: number; dx: number; dy: number; colour: string }) {
  const long = Math.hypot(dx, dy);
  if (long < 6) return null;
  const [ux, uy] = [dx / long, dy / long];
  const [ex, ey] = [x + dx, y + dy];
  const head = `${ex},${ey} ${ex - 7 * ux - 4 * uy},${ey - 7 * uy + 4 * ux} ${ex - 7 * ux + 4 * uy},${ey - 7 * uy - 4 * ux}`;
  return (
    <g>
      <line x1={x} y1={y} x2={ex - 5 * ux} y2={ey - 5 * uy} stroke={colour} strokeWidth={3} />
      <polygon points={head} fill={colour} />
    </g>
  );
}

/** The child from above: shoulders and head. */
function ChildDot({ x, y, colour }: { x: number; y: number; colour: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={SCENE.child} fill={colour} stroke="var(--bg-surface-2)" strokeWidth={2} />
      <circle cx={x} cy={y} r={3} fill="var(--bg-surface-2)" />
    </g>
  );
}

/**
 * The roundabout from above, to scale: the disc with its bars, the child on its way to the rim or riding, an arrow for the rim's
 * speed where the child gets on and one for the child's; the turns a second now, and both speeds in words.
 */
export function SceneView({
  ride,
  shown,
  angle,
  child,
}: {
  ride: Ride;
  shown: RideFigures;
  angle: number;
  child: Child;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { cx, cy, perM, perMs, longest } = SCENE;
  const s = (key: string) => t(`experiments.roundabout.scene.${key}`);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const r = ride.radius_m * perM;
  const riding = "place" in child;
  const turns = riding ? shown.now_turns_s : ride.turns_s;
  const rim = 2 * Math.PI * turns * ride.radius_m;
  const [hx, hy] = HEADING[ride.way];
  const seat = riding ? angle + child.seat : 0;
  const ahead = riding ? 0 : child.ahead * perM;
  const at = riding
    ? [cx + child.place * (r - 11) * Math.cos(seat), cy - child.place * (r - 11) * Math.sin(seat)]
    : [cx - r - 11 - hx * ahead, cy - hy * ahead];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.roundabout.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={cx} cy={cy} r={r} fill={hue(DISC_HUE)} fillOpacity={0.18} stroke="currentColor" strokeWidth={2} />
      {SPOKES.map((spoke, k) => {
        const [c, d] = [Math.cos(angle + spoke), Math.sin(angle + spoke)];
        return (
          <line
            key={spoke}
            x1={cx + 8 * c}
            y1={cy - 8 * d}
            x2={cx + (r - 3) * c}
            y2={cy - (r - 3) * d}
            stroke={k === 0 ? hue(DISC_HUE) : "currentColor"}
            strokeOpacity={k === 0 ? 1 : 0.4}
            strokeWidth={k === 0 ? 5 : 2}
          />
        );
      })}
      <circle cx={cx} cy={cy} r={8} className="fill-current" />
      <Arrow x={cx - r} y={cy} dx={0} dy={Math.max(-longest, Math.min(longest, rim)) * perMs} colour={hue(DISC_HUE)} />
      {!riding && (
        <Arrow
          x={at[0]}
          y={at[1]}
          dx={hx * ride.run_m_s * perMs}
          dy={hy * ride.run_m_s * perMs}
          colour={hue(CHILD_HUE)}
        />
      )}
      <ChildDot x={at[0]} y={at[1]} colour={hue(CHILD_HUE)} />
      <text x={10} y={22} fontSize={16} fontWeight={600} className="fill-current">
        {n(turns, 2)}
      </text>
      <text x={10} y={38} fontSize={12} className="fill-current">
        {s("turns")}
      </text>
      {!riding && <circle cx={15} cy={236} r={5} fill={hue(CHILD_HUE)} />}
      {!riding && (
        <text x={26} y={240} fontSize={12} className="fill-current">
          {`${s("child")} ${n(ride.run_m_s, 1)} m/s`}
        </text>
      )}
      <circle cx={15} cy={254} r={5} fill={hue(DISC_HUE)} />
      <text x={26} y={258} fontSize={12} className="fill-current">
        {`${s("rim")} ${n(Math.abs(rim), 1)} m/s`}
      </text>
    </svg>
  );
}

/** The bars' frame: three rows, a line of words over each bar. */
const BARS = { width: 400, height: 142, left: 12, right: 388, row: 44, top: 18, thick: 14 };

/**
 * The angular momentum as bars from one zero line: what the roundabout has before, what the child brings (to the left against the
 * turn), and after the jump the two together, shared out between them. As the child walks, only the share moves.
 */
export function MomentumBars({ shown, riding }: { shown: RideFigures; riding: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const b = (key: string, o?: Record<string, string>) => t(`experiments.roundabout.bars.${key}`, o);
  const n = (v: number) => formatNumber(v, 0, locale);
  const { disc_kg_m2_s: disc, child_kg_m2_s: child, total_kg_m2_s: total, carried_kg_m2_s: carried } = shown;
  const least = Math.min(0, disc, total);
  const most = Math.max(1, disc, total);
  const x = (v: number) => BARS.left + ((v - least) / (most - least)) * (BARS.right - BARS.left);
  const bar = (from: number, to: number, row: number, colour: string) => (
    <rect
      x={Math.min(x(from), x(to))}
      y={BARS.top + 6 + row * BARS.row}
      width={Math.abs(x(to) - x(from))}
      height={BARS.thick}
      fill={colour}
    />
  );
  const words = (row: number, text: string) => (
    <text x={BARS.left} y={BARS.top + row * BARS.row} fontSize={12} className="fill-current">
      {text}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.roundabout.view_bars")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {words(0, b("disc", { disc: n(disc) }))}
      {bar(0, disc, 0, hue(DISC_HUE))}
      {words(1, b("child", { child: n(child) }))}
      {bar(disc, total, 1, hue(CHILD_HUE))}
      {words(2, riding ? b("both", { total: n(total), child: n(carried) }) : b("waiting"))}
      {riding && bar(0, total - carried, 2, hue(DISC_HUE))}
      {riding && bar(total - carried, total, 2, hue(CHILD_HUE))}
      {[0, 1, 2].map((row) => (
        <line
          key={row}
          x1={x(0)}
          y1={BARS.top + 3 + row * BARS.row}
          x2={x(0)}
          y2={BARS.top + 9 + BARS.thick + row * BARS.row}
          stroke="currentColor"
          strokeWidth={2}
        />
      ))}
    </svg>
  );
}

/** The trick's chart: the child's speed along the rim from −6 to 6 m/s, the turns after it from naught to 0.4. */
const CHART = { width: 400, height: 240, left: 40, right: 388, top: 34, base: 188, span: 6, most: 0.4 };
const MARKED = [-2, 0, 2, 5] as const;

/**
 * The turns a second after the jump over the child's speed along the rim: a straight line that meets the old rate just where the child
 * is as fast as the rim; the page's three ways at 2 m/s and a run of 5 m/s as dots.
 */
export function RateChart({ ride }: { ride: Ride }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.roundabout.chart.${key}`);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const after = (along: number) =>
    figures({ ...ride, run_m_s: Math.abs(along), way: along < 0 ? "against" : "with" }).landed_turns_s;
  const x = (along: number) => CHART.left + ((along + CHART.span) / (2 * CHART.span)) * (CHART.right - CHART.left);
  const y = (turns: number) => CHART.base - (turns / CHART.most) * (CHART.base - CHART.top);
  const rim = figures(ride).rim_m_s;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.roundabout.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[-6, -3, 0, 3, 6].map((v) => (
        <text key={v} x={x(v)} y={CHART.base + 16} fontSize={12} textAnchor="middle" className="fill-current">
          {n(v, 0)}
        </text>
      ))}
      {[0, 0.2, 0.4].map((v) => (
        <text key={v} x={CHART.left - 6} y={y(v) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {n(v, 1)}
        </text>
      ))}
      <text x={8} y={16} fontSize={12} className="fill-current">
        {c("turns")}
      </text>
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 12}
        fontSize={12}
        textAnchor="middle"
        className="fill-current"
      >
        {c("speed")}
      </text>
      <line
        x1={CHART.left}
        y1={y(ride.turns_s)}
        x2={CHART.right}
        y2={y(ride.turns_s)}
        stroke="currentColor"
        strokeDasharray="5 4"
      />
      <text x={CHART.left + 8} y={y(ride.turns_s) - 6} fontSize={12} className="fill-current">
        {`${c("before")} ${n(ride.turns_s, 2)}`}
      </text>
      <line x1={x(rim)} y1={y(ride.turns_s)} x2={x(rim)} y2={CHART.base} stroke="currentColor" strokeDasharray="2 3" />
      <text x={x(rim) - 5} y={CHART.base - 8} fontSize={12} textAnchor="end" className="fill-current">
        {`${c("rim")} ${n(rim, 1)} m/s`}
      </text>
      <line
        x1={x(-CHART.span)}
        y1={y(after(-CHART.span))}
        x2={x(CHART.span)}
        y2={y(after(CHART.span))}
        stroke={hue(DISC_HUE)}
        strokeWidth={2.5}
      />
      {MARKED.map((v) => (
        <g key={v}>
          <circle cx={x(v)} cy={y(after(v))} r={5} fill={hue(CHILD_HUE)} />
          <text
            x={x(v)}
            y={y(after(v)) + (v > rim ? -10 : 20)}
            fontSize={12}
            textAnchor="middle"
            className="fill-current"
          >
            {n(after(v), 2)}
          </text>
        </g>
      ))}
    </svg>
  );
}
