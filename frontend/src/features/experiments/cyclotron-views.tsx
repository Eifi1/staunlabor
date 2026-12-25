/**
 * The drawings of the page of the particles going round: `MachineView`, `PushChart`, `CirclesView`, and the two amounts the
 * page and the drawings write alike, `energyText` and `lengthText`.
 *
 * Apart from `cyclotron-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `cyclotron-sections.tsx` the text below it. Every number drawn is the port's (`simulate/cyclotron.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { energyAtMev, LIGHT_M_S, place, share, type Machine, type Run } from "./simulate/cyclotron";
import { STAGE, VIEW_FRAME } from "./stage";

const WAY_HUE = 2;
const PLUS_HUE = 4;
const MINUS_HUE = 1;
/** Words that may cross a line of the chart carry the drawing's ground around them. */
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4, strokeLinejoin: "round" } as const;

/** The machine: its middle, the radius it is drawn with, half the gap, how far the dees reach past the last circle. */
const SCENE = { width: 460, height: 400, cx: 230, cy: 184, r: 156, gap: 5, rim: 12 };
/** At most so many rounds are drawn: thousands of circles would be a filled disc. */
const MOST_ROUNDS = 110;

const CHART = { width: 460, height: 230, left: 40, right: 446, top: 34, base: 194 };
/** At most so many points on the chart's line. */
const MOST_POINTS = 400;

const CIRCLES = { width: 460, height: 260, cx: 140, cy: 134, r: 112, angle: 0.4, arrow: 62 };

/** An energy as the page writes it: keV under a million, MeV from there. */
export function energyText(mev: number, locale: string): string {
  if (mev < 1) return `${formatNumber(1000 * mev, mev < 0.1 ? 1 : 0, locale)}\u00a0keV`;
  return `${formatNumber(mev, mev < 100 ? 1 : 0, locale)}\u00a0MeV`;
}

/** A length as the page writes it: cm under a metre, metres from there. */
export function lengthText(m: number, locale: string): string {
  return m < 1 ? `${formatNumber(100 * m, 1, locale)}\u00a0cm` : `${formatNumber(m, 2, locale)}\u00a0m`;
}

/** The half circles up to the crossing `last`, each a stroke of its own; every round, or every so many where there are many. */
function wayOf(run: Run, last: number, x: (m: number) => number, y: (m: number) => number): string {
  const every = 2 * Math.max(1, Math.ceil(run.crossings.length / 2 / MOST_ROUNDS));
  const parts: string[] = [];
  for (let k = 0; k < last; k += 1) {
    if (k % every > 1 && k < last - 2) continue;
    const [from, to] = [run.crossings[k], run.crossings[k + 1]];
    const r = Math.abs(y(to.along_m) - y(from.along_m)) / 2;
    parts.push(
      `M${x(0)},${y(from.along_m).toFixed(1)} A${r.toFixed(1)},${r.toFixed(1)} 0 0 0 ${x(0)},${y(to.along_m).toFixed(1)}`,
    );
  }
  return parts.join(" ");
}

/** One dee: half a disc beside the gap, tinted by the sign it carries, with the sign in the corner. */
function Dee({ right, rim, voltage }: { right: boolean; rim: number; voltage: number | null }) {
  const hue = useChartHue();
  const { cx, cy, gap } = SCENE;
  const x = right ? cx + gap : cx - gap;
  // The particles are positive: the dee they are pushed into is the negative one.
  const sign = voltage === null ? 0 : right ? -voltage : voltage;
  return (
    <g>
      <path
        d={`M${x},${cy - rim} A${rim},${rim} 0 0 ${right ? 1 : 0} ${x},${cy + rim} Z`}
        fill={sign === 0 ? "currentColor" : hue(sign > 0 ? PLUS_HUE : MINUS_HUE)}
        fillOpacity={0.06 + 0.24 * Math.abs(sign)}
        stroke="currentColor"
        strokeWidth={2}
      />
      {voltage !== null && (
        <text
          x={right ? SCENE.width - 34 : 34}
          y={44}
          fontSize={34}
          textAnchor="middle"
          className="fill-current"
          opacity={Math.abs(sign)}
        >
          {sign > 0 ? "+" : "−"}
        </text>
      )}
    </g>
  );
}

/**
 * The machine from above: the two dees with the gap between them, the particle's way so far and the particle. `steady` for a
 * run shown faster than its beat: the circle it is on instead of the particle, and no signs, which would only flicker.
 */
export function MachineView({
  machine,
  run,
  swings,
  steady = false,
}: {
  machine: Machine;
  run: Run;
  swings: number;
  steady?: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { cx, cy } = SCENE;
  const reach = useMemo(
    () => run.crossings.reduce((most, { along_m }) => Math.max(most, Math.abs(along_m)), machine.radius_m),
    [run, machine.radius_m],
  );
  const scale = SCENE.r / reach;
  const x = (m: number) => cx + m * scale;
  const y = (m: number) => cy - m * scale;
  const now = place(run, swings);
  const last = now.pushes - 1;
  const here = run.crossings[last];
  const way = useMemo(
    () =>
      wayOf(
        run,
        last,
        (m) => cx + m * scale,
        (m) => cy - m * scale,
      ),
    [run, last, cx, cy, scale],
  );
  const r = here.radius_m * scale;
  const [px, py] = [x(now.across_m), y(now.along_m)];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.cyclotron.view_machine")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[false, true].map((right) => (
        <Dee
          key={String(right)}
          right={right}
          rim={machine.radius_m * scale + SCENE.rim}
          voltage={steady ? null : Math.cos(2 * Math.PI * swings)}
        />
      ))}
      <path d={way} fill="none" stroke={hue(WAY_HUE)} strokeOpacity={0.75} strokeWidth={1.5} />
      {steady ? (
        <circle cx={cx} cy={cy} r={Math.min(r, SCENE.r)} fill="none" stroke={hue(WAY_HUE)} strokeWidth={4} />
      ) : (
        <>
          {now.across_m !== 0 && (
            <path
              d={`M${x(0)},${y(here.along_m)} A${r},${r} 0 0 0 ${px},${py}`}
              fill="none"
              stroke={hue(WAY_HUE)}
              strokeWidth={3}
            />
          )}
          <circle cx={px} cy={py} r={8} fill={hue(WAY_HUE)} stroke="var(--bg-surface-2)" strokeWidth={2} />
        </>
      )}
      <text x={12} y={388} fontSize={17} className="fill-current">
        {`${t("experiments.cyclotron.scene.pushes")} ${formatNumber(now.pushes, 0, locale)}`}
      </text>
      <text x={SCENE.width - 12} y={388} fontSize={17} textAnchor="end" className="fill-current">
        {energyText(here.energy_mev, locale)}
      </text>
    </svg>
  );
}

/** What every push gave, as a share of the full voltage: along the top in step, under the naught line braking. */
export function PushChart({ run, pushes }: { run: Run; pushes: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const count = run.crossings.length;
  const x = (k: number) => CHART.left + (k / Math.max(1, count - 1)) * (CHART.right - CHART.left);
  const middle = (CHART.top + CHART.base) / 2;
  const y = (push: number) => middle - (push * (CHART.base - CHART.top)) / 2;
  const line = useMemo(() => {
    const every = Math.max(1, Math.ceil(count / MOST_POINTS));
    return run.crossings.map(({ push }, k) => ({ push, k })).filter(({ k }) => k % every === 0 || k === count - 1);
  }, [run, count]);
  const words = (key: string) => t(`experiments.cyclotron.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.cyclotron.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={8} y={18} fontSize={14} className="fill-current">
        {words("push")}
      </text>
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={middle} x2={CHART.right} y2={middle} stroke="currentColor" />
      {[1, 0, -1].map((tick) => (
        <text key={tick} x={CHART.left - 8} y={y(tick) + 5} fontSize={14} textAnchor="end" className="fill-current">
          {formatNumber(tick, 0, locale)}
        </text>
      ))}
      <polyline
        points={line.map(({ push, k }) => `${x(k).toFixed(1)},${y(push).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(WAY_HUE)}
        strokeWidth={3}
      />
      <text x={CHART.left + 8} y={middle - 10} fontSize={14} className="fill-current" {...HALO}>
        {words("drives")}
      </text>
      <text x={CHART.left + 8} y={middle + 22} fontSize={14} className="fill-current" {...HALO}>
        {words("brakes")}
      </text>
      <circle cx={x(pushes - 1)} cy={y(run.crossings[pushes - 1].push)} r={6} fill={hue(WAY_HUE)} />
      <text x={CHART.right} y={CHART.height - 12} fontSize={14} textAnchor="end" className="fill-current">
        {`${words("count")} ${formatNumber(count, 0, locale)}`}
      </text>
    </svg>
  );
}

/** Three particles on circles of one, two and three thirds of the edge's: three speeds, and always side by side. */
export function CirclesView({ machine }: { machine: Machine }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { cx, cy, angle } = CIRCLES;
  const rows = [3, 2, 1].map((third) => {
    const radius = (machine.radius_m * third) / 3;
    const energy = energyAtMev(machine, radius) ?? 0;
    return { third, radius, speed: (share(machine.particle, energy) * LIGHT_M_S) / 1000 };
  });
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return (
    <svg
      viewBox={`0 0 ${CIRCLES.width} ${CIRCLES.height}`}
      role="img"
      aria-label={t("experiments.cyclotron.view_circles")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id="cyclotron-speed" viewBox="0 0 8 8" refX={6} refY={4} markerWidth={4} markerHeight={4} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" className="fill-current" />
        </marker>
      </defs>
      <line
        x1={cx}
        y1={cy}
        x2={cx + CIRCLES.r * cos}
        y2={cy - CIRCLES.r * sin}
        stroke="currentColor"
        strokeDasharray="4 4"
      />
      {rows.map(({ third, radius, speed }, row) => {
        const r = (CIRCLES.r * third) / 3;
        const long = (CIRCLES.arrow * third) / 3;
        const [px, py] = [cx + r * cos, cy - r * sin];
        const at = 74 + 64 * row;
        return (
          <g key={third}>
            <circle cx={cx} cy={cy} r={r} fill="none" stroke={hue(third)} strokeWidth={2} />
            <line
              x1={px}
              y1={py}
              x2={px - long * sin}
              y2={py - long * cos}
              stroke="currentColor"
              strokeWidth={3}
              markerEnd="url(#cyclotron-speed)"
            />
            <circle cx={px} cy={py} r={7} fill={hue(third)} />
            <circle cx={292} cy={at - 5} r={7} fill={hue(third)} />
            <text x={308} y={at} fontSize={16} className="fill-current">
              {lengthText(radius, locale)}
            </text>
            <text x={308} y={at + 20} fontSize={16} className="fill-current">
              {`${formatNumber(speed, 0, locale)}\u00a0km/s`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
