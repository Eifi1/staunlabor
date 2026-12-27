/**
 * The drawings of the page of the coffee stain's rim: `DropView`, `RimChart`, `BalanceView`, and a time as they write it.
 *
 * Apart from `coffeering-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `coffeering-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/coffeering.ts`).
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  evaporation,
  flow,
  place,
  ringShare,
  type Air,
  type CoffeeringFigures,
  type Drop,
} from "./simulate/coffeering";
import { STAGE, VIEW_FRAME } from "./stage";

export const AIRS: readonly Air[] = ["open", "bath", "hole"];
/** Each air's hue in the chart; what evaporates and what flows in the section. */
const AIR_HUE: Record<Air, number> = { open: 0, bath: 2, hole: 1 };
const VAPOUR_HUE = 2;
const FLOW_HUE = 4;

/** Coffee on a white tablecloth: the things' own colours, alike in light and dark, and the ink written on the cloth. */
const CLOTH = "#f6f1e7";
const COFFEE = "#4b2a12";
const WATER = "#b07a45";
const INK = "#3a2a1c";

/** A time in the unit that suits it: seconds, minutes from two minutes on, hours from two hours on. */
export function timeParts(seconds: number): { value: number; unit: string; digits: number } {
  if (seconds < 120) return { value: seconds, unit: "s", digits: 0 };
  if (seconds < 7200) return { value: seconds / 60, unit: "min", digits: 0 };
  return { value: seconds / 3600, unit: "h", digits: 1 };
}

export function timeText(seconds: number, locale: string): string {
  const { value, unit, digits } = timeParts(seconds);
  return `${formatNumber(value, digits, locale)}\u00a0${unit}`;
}

/** The drop from the side over the drop from above, on one middle and one scale; the section's heights stretched. */
const SCENE = { width: 360, height: 398, cx: 180, r: 100, base: 144, top: 172, cy: 284, stretch: 3 };
const GRAINS = 320;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** The grains: as many over each spot as the drop is deep there, by the golden angle; and how far out each comes to lie, so
 *  that the rim has a width to be seen. The model's rim has none. */
const PLACES = Array.from({ length: GRAINS }, (_, k) => {
  const start = Math.sqrt(1 - Math.sqrt(1 - (k + 0.5) / GRAINS));
  return { start, angle: k * GOLDEN, end: Math.max(start, 1 - 0.07 * ((k * 0.754877666) % 1)) };
});

/** The section's arrows stand at these shares of the radius. */
const LEAVES = [0, 0.3, 0.55, 0.75, 0.9, 0.98];
const FLOWS = [0.3, 0.58, 0.82];
const LONGEST = 26;

function Arrow({ x, y, dx, dy, hue }: { x: number; y: number; dx: number; dy: number; hue: string }) {
  const long = Math.hypot(dx, dy);
  if (long < 3) return null;
  const [ux, uy] = [dx / long, dy / long];
  const [ex, ey] = [x + dx, y + dy];
  const wing = (s: number) => `${(ex - 5 * ux + s * 3 * uy).toFixed(1)},${(ey - 5 * uy - s * 3 * ux).toFixed(1)}`;
  return (
    <g stroke={hue} strokeWidth={2} fill={hue} strokeLinejoin="round">
      <line x1={x} y1={y} x2={ex - 3 * ux} y2={ey - 3 * uy} />
      <polygon points={`${ex.toFixed(1)},${ey.toFixed(1)} ${wing(1)} ${wing(-1)}`} strokeWidth={0.5} />
    </g>
  );
}

/** The cap's outline, `deep` high in the middle, from edge to edge and back along the table. */
function capPath(deep: number): string {
  const steps = Array.from({ length: 41 }, (_, i) => i / 20 - 1);
  const surface = steps.map(
    (x) => `${(SCENE.cx + SCENE.r * x).toFixed(1)},${(SCENE.base - deep * (1 - x * x)).toFixed(1)}`,
  );
  return `M ${surface.join(" L ")} Z`;
}

/** The drop from the side: what evaporates where, what flows after it, and the coffee that already lies at the edge. */
function Section({ drop, done, shown }: { drop: Drop; done: number; shown: CoffeeringFigures }) {
  const hue = useChartHue();
  const { cx, r, base, stretch } = SCENE;
  const deep = (stretch * r * shown.height_mm) / drop.radius_mm;
  const surface = (x: number) => base - deep * (1 - x * x);
  const heap = 6 * Math.sqrt(shown.ring);
  const sides = [-1, 1] as const;
  return (
    <g>
      <line x1={cx - r - 40} y1={base} x2={cx + r + 40} y2={base} stroke="currentColor" strokeWidth={2} />
      {/* On the cloth's own light ground, as from above: on the dark page's the arrows inside were lost. */}
      <path d={capPath(deep)} fill={CLOTH} />
      <path d={capPath(deep)} fill={WATER} fillOpacity={0.55} stroke="currentColor" />
      {drop.air === "hole" && <path d={capPath(5 * done)} fill={COFFEE} />}
      {sides.map((side) => (
        <ellipse key={side} cx={cx + side * (r - 3)} cy={base - heap / 2} rx={5} ry={heap / 2} fill={COFFEE} />
      ))}
      {done < 1 &&
        sides.map((side) => (
          <g key={side}>
            {LEAVES.filter((x) => x > 0 || side > 0).map((x) => (
              <Arrow
                key={x}
                x={cx + side * r * x}
                y={surface(x) - 3}
                dx={0}
                dy={-16 * evaporation(drop.air, x)}
                hue={hue(VAPOUR_HUE)}
              />
            ))}
            {FLOWS.map((x) => (
              <Arrow
                key={x}
                x={cx + side * r * x - side * 8}
                y={(surface(x) + base) / 2}
                dx={side * Math.min(LONGEST, 60 * flow(drop.air, x, done))}
                dy={0}
                hue={hue(FLOW_HUE)}
              />
            ))}
          </g>
        ))}
    </g>
  );
}

/** The drop from the side and from above, so much of its drying time on. */
export function DropView({ drop, done, shown }: { drop: Drop; done: number; shown: CoffeeringFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.coffeering.${key}`);
  const { width, height, cx, cy, r, top } = SCENE;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={p("view_drop")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={10} y={18} fontSize={12} className="fill-current">
        {p("scene.side")}
      </text>
      <Section drop={drop} done={done} shown={shown} />
      <rect x={6} y={top} width={width - 12} height={height - top - 6} rx={8} fill={CLOTH} />
      <circle cx={cx} cy={cy} r={r} fill={WATER} fillOpacity={0.55 * (1 - done)} stroke={INK} strokeOpacity={0.35} />
      <g fill={COFFEE}>
        {PLACES.map(({ start, angle, end }, k) => {
          const at = r * Math.min(end, place(drop.air, done, start));
          return (
            <circle
              key={k}
              cx={(cx + at * Math.cos(angle)).toFixed(1)}
              cy={(cy + at * Math.sin(angle)).toFixed(1)}
              r={2}
            />
          );
        })}
      </g>
      <g fontSize={12} fill={INK}>
        <text x={14} y={top + 18}>
          {p("scene.above")}
        </text>
        <text x={14} y={height - 14} fontWeight={600} data-testid="clock">
          {timeText(done * shown.dry_s, locale)}
        </text>
        <text x={width - 14} y={height - 14} textAnchor="end">
          {`⌀ ${formatNumber(2 * drop.radius_mm, 1, locale)}\u00a0mm`}
        </text>
      </g>
    </svg>
  );
}

const CHART = { width: 360, height: 244, left: 46, right: 336, top: 24, base: 200 };
const SPAN = CHART.right - CHART.left;
const RISE = CHART.base - CHART.top;

interface Mark {
  at: number;
  says: string;
}

/** A chart's axes with their marks and titles. */
function ChartFrame({
  label,
  across,
  up,
  acrossTitle,
  upTitle,
  children,
}: {
  label: string;
  across: Mark[];
  up: Mark[];
  acrossTitle: string;
  upTitle: string;
  children: ReactNode;
}) {
  const { left, right, top, base } = CHART;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={11} className="fill-current">
        {up.map(({ at, says }) => (
          <g key={says}>
            <line x1={left} y1={at} x2={right} y2={at} stroke="currentColor" strokeOpacity={0.15} />
            <text x={left - 5} y={at + 4} textAnchor="end">
              {says}
            </text>
          </g>
        ))}
        {across.map(({ at, says }) => (
          <g key={says}>
            <line x1={at} y1={base} x2={at} y2={base + 4} stroke="currentColor" />
            <text x={at} y={base + 16} textAnchor="middle">
              {says}
            </text>
          </g>
        ))}
        <text x={6} y={14}>
          {upTitle}
        </text>
        <text x={right} y={CHART.height - 8} textAnchor="end">
          {acrossTitle}
        </text>
      </g>
      {children}
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
    </svg>
  );
}

/** Closer together towards the end, where the curves climb steeply. */
const TIMES = Array.from({ length: 81 }, (_, i) => 1 - (1 - i / 80) ** 2);
const doneX = (done: number) => CHART.left + SPAN * done;
const ringY = (ring: number) => CHART.base - RISE * ring;

/** How much of the coffee lies at the edge as the drop dries, in each of the three airs, and where the reader's drop is. */
export function RimChart({ air, done }: { air: Air; done: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.coffeering.${key}`);
  const lines = useMemo(() => {
    const line = (of: Air) =>
      TIMES.map((d) => `${doneX(d).toFixed(1)},${ringY(ringShare(of, d)).toFixed(1)}`).join(" ");
    return AIRS.map((of) => ({ of, points: line(of) }));
  }, []);
  const percent = (v: number) => `${formatNumber(100 * v, 0, locale)}\u00a0%`;
  return (
    <ChartFrame
      label={p("view_rim")}
      across={[0, 0.25, 0.5, 0.75, 1].map((v) => ({ at: doneX(v), says: percent(v) }))}
      up={[0, 0.5, 1].map((v) => ({ at: ringY(v), says: percent(v) }))}
      acrossTitle={p("rim.done")}
      upTitle={p("rim.ring")}
    >
      {lines.map(({ of, points }) => (
        <polyline
          key={of}
          points={points}
          fill="none"
          stroke={hue(AIR_HUE[of])}
          strokeWidth={of === air ? 3.4 : 1.8}
          strokeOpacity={of === air ? 1 : 0.7}
        />
      ))}
      {AIRS.map((of, i) => (
        <g key={of}>
          <line x1={56} y1={42 + 18 * i} x2={74} y2={42 + 18 * i} stroke={hue(AIR_HUE[of])} strokeWidth={3} />
          <text x={80} y={46 + 18 * i} fontSize={12} fontWeight={of === air ? 600 : 400} className="fill-current">
            {p(`play.airs.${of}`)}
          </text>
        </g>
      ))}
      <circle cx={doneX(done)} cy={ringY(ringShare(air, done))} r={5} fill={hue(AIR_HUE[air])} stroke="currentColor" />
    </ChartFrame>
  );
}

/** The balance runs from the middle to the edge, up to this many times the drop's average. */
const MOST = 2.4;
const ACROSS = Array.from({ length: 98 }, (_, i) => i / 100);
const acrossX = (x: number) => CHART.left + SPAN * x;
const amountY = (v: number) => CHART.base - RISE * (v / MOST);

/** Why it flows: how fast the surface sinks and how much evaporates, from the middle to the edge, in open air. */
export function BalanceView({ balance }: { balance: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.coffeering.balance.${key}`);
  const line = (of: (x: number) => number) =>
    ACROSS.map((x) => `${acrossX(x).toFixed(1)},${amountY(of(x)).toFixed(1)}`).join(" ");
  const sinks = (x: number) => evaporation("hole", x);
  const leaves = (x: number) => evaporation("open", x);
  return (
    <ChartFrame
      label={t("experiments.coffeering.view_balance")}
      across={[
        { at: acrossX(0.07), says: p("middle") },
        { at: acrossX(balance), says: `${formatNumber(100 * balance, 0, locale)}\u00a0%` },
        { at: acrossX(0.97), says: p("edge") },
      ]}
      up={[0, 1, 2].map((v) => ({ at: amountY(v), says: formatNumber(v, 0, locale) }))}
      acrossTitle={p("across")}
      upTitle={p("amount")}
    >
      <line
        x1={acrossX(balance)}
        y1={CHART.top}
        x2={acrossX(balance)}
        y2={CHART.base}
        stroke="currentColor"
        strokeDasharray="4 4"
      />
      <polyline points={line(sinks)} fill="none" stroke={hue(AIR_HUE.hole)} strokeWidth={2.6} />
      <polyline points={line(leaves)} fill="none" stroke={hue(VAPOUR_HUE)} strokeWidth={2.6} />
      <g fontSize={12} fontWeight={600} className="fill-current">
        <text x={acrossX(0.03)} y={amountY(2.13)}>
          {p("sinks")}
        </text>
        <text x={acrossX(0.03)} y={amountY(0.22)}>
          {p("leaves")}
        </text>
      </g>
    </ChartFrame>
  );
}
