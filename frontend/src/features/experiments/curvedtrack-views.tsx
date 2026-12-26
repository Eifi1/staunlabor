/**
 * The drawings of the bent track's page: `ChamberView`, `DropsChart`, `TwinView`, and how its lengths are written.
 *
 * Apart from `curvedtrack-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `curvedtrack-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/curvedtrack.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  HALF_CM,
  MASS_MEV,
  figures,
  stateOf,
  type CurvedtrackFigures,
  type Particle,
  type Point,
  type Setup,
} from "./simulate/curvedtrack";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
export const PARTICLES: readonly Particle[] = ["electron", "muon", "proton"];
/** The hue of each particle in every drawing. */
const HUES: Record<Particle, number> = { electron: 0, muon: 1, proton: 2 };

/** A radius as the page writes it: two decimals under a centimetre, one above. */
export const radiusText = (cm: number, locale: string) => `${formatNumber(cm, cm < 1 ? 2 : 1, locale)}${NBSP}cm`;

/** The chamber in the drawing's units: its middle and a centimetre's length. */
interface Frame {
  cx: number;
  cy: number;
  scale: number;
}

const MAIN = { width: 340, height: 340, frame: { cx: 170, cy: 170, scale: 18 } } as const;
/** The crosses that show the field, cm from the middle. */
const CROSSES = [-5.1, -1.7, 1.7, 5.1];

/** The line's width for a droplet count: it grows with the fourth root, seven at most. */
const widthOf = (drops: number) => Math.min(7, Math.round(16 * drops ** 0.25) / 10);

/** Points joined to runs of one width, each beginning where the last ended. */
function runsOf(points: Point[]): { width: number; points: Point[] }[] {
  const runs: { width: number; points: Point[] }[] = [];
  points.slice(1).forEach((point, k) => {
    const width = widthOf(point[2]);
    const last = runs[runs.length - 1];
    if (last && last.width === width) last.points.push(point);
    else runs.push({ width, points: [points[k], point] });
  });
  return runs;
}

/** One part of a track, as thick as its droplets are many. */
function Track({ points, frame, colour }: { points: Point[]; frame: Frame; colour: string }) {
  const at = ([x, y]: Point) => `${(frame.cx + frame.scale * x).toFixed(1)},${(frame.cy - frame.scale * y).toFixed(1)}`;
  return (
    <g fill="none" stroke={colour} strokeLinecap="round" strokeLinejoin="round">
      {runsOf(points).map((run, k) => (
        <polyline key={k} points={run.points.map(at).join(" ")} strokeWidth={run.width} />
      ))}
    </g>
  );
}

/** An arrowhead on the track at the point `k`, the way the particle flies, or against it. */
function Arrow({
  points,
  k,
  frame,
  colour,
  back = false,
}: {
  points: Point[];
  k: number;
  frame: Frame;
  colour: string;
  back?: boolean;
}) {
  const [from, to] = [points[k], points[k + 1]];
  if (!from || !to) return null;
  const angle = (Math.atan2(from[1] - to[1], to[0] - from[0]) * 180) / Math.PI + (back ? 180 : 0);
  const [x, y] = [frame.cx + frame.scale * from[0], frame.cy - frame.scale * from[1]];
  return (
    <path d="M8,0 L-6,-6 L-3,0 L-6,6 Z" fill={colour} transform={`translate(${x},${y}) rotate(${angle.toFixed(1)})`} />
  );
}

/** The chamber's walls, and the lead across it. */
function Chamber({ frame, plate_mm }: { frame: Frame; plate_mm: number }) {
  const side = 2 * HALF_CM * frame.scale;
  const [left, top] = [frame.cx - side / 2, frame.cy - side / 2];
  const thick = (plate_mm / 10) * frame.scale;
  return (
    <>
      <rect x={left} y={top} width={side} height={side} fill="none" stroke="currentColor" />
      {plate_mm > 0 && (
        <rect
          x={left}
          y={frame.cy - thick / 2}
          width={side}
          height={thick}
          className="fill-current"
          fillOpacity={0.45}
        />
      )}
    </>
  );
}

/** The chamber with one track, drawn as far as `share` of it has been flown. */
export function ChamberView({ setup, shown, share }: { setup: Setup; shown: CurvedtrackFigures; share: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { frame } = MAIN;
  const colour = hue(HUES[setup.particle]);
  const points = shown.before_cm.length + shown.after_cm.length;
  const upTo = Math.max(2, Math.round(share * points));
  const before = shown.before_cm.slice(0, upTo);
  const after = shown.after_cm.slice(0, Math.max(0, upTo - shown.before_cm.length));
  const head = after[after.length - 1] ?? before[before.length - 1];
  // The words stand on the side the track bends away from.
  const free = -shown.side;
  const up = setup.from_below ? 1 : -1;
  const words = (y_cm: number, cm: number) => (
    <text x={frame.cx + 14 * free} y={frame.cy - frame.scale * y_cm + 5} textAnchor={free > 0 ? "start" : "end"}>
      r = {radiusText(cm, locale)}
    </text>
  );
  const leadY = frame.cy + 0.9 * setup.plate_mm + 15;
  return (
    <svg
      viewBox={`0 0 ${MAIN.width} ${MAIN.height}`}
      role="img"
      aria-label={t("experiments.curvedtrack.view_chamber")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g stroke="currentColor" strokeOpacity={0.4}>
        {CROSSES.flatMap((y) =>
          CROSSES.filter((x) => !(setup.plate_mm > 0 && y === -1.7 && x === 5.1 * free)).map((x) => {
            const [px, py] = [frame.cx + frame.scale * x, frame.cy - frame.scale * y];
            return <path key={`${x},${y}`} d={`M${px - 4},${py - 4} l8,8 M${px + 4},${py - 4} l-8,8`} />;
          }),
        )}
      </g>
      <Chamber frame={frame} plate_mm={setup.plate_mm} />
      <Track points={before} frame={frame} colour={colour} />
      <Track points={after} frame={frame} colour={colour} />
      <Arrow points={before} k={Math.floor(shown.before_cm.length / 2)} frame={frame} colour={colour} />
      {share < 1 && (
        <circle
          data-testid="curvedtrack-flying"
          cx={frame.cx + frame.scale * head[0]}
          cy={frame.cy - frame.scale * head[1]}
          r={5}
          fill={colour}
          stroke="currentColor"
        />
      )}
      <g fontSize={14} className="fill-current">
        {words(-3.4 * up, shown.before.radius_cm)}
        {setup.plate_mm > 0 && shown.after && share >= 1 && words(3.4 * up, shown.after.radius_cm)}
        {setup.plate_mm > 0 && (
          <text x={frame.cx + 147 * free} y={leadY} textAnchor={free > 0 ? "end" : "start"}>
            {t("experiments.curvedtrack.scene.lead")}
          </text>
        )}
      </g>
    </svg>
  );
}

const CHART = { width: 340, height: 256, left: 54, right: 326, top: 32, base: 204 } as const;
const P_ENDS = [10, 500] as const;
const DECADES = 4;

/** The droplets over the momentum for the three particles, with the page's particle before and behind the plate. */
export function DropsChart({ setup, shown }: { setup: Setup; shown: CurvedtrackFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (p: number) =>
    CHART.left + (Math.log(p / P_ENDS[0]) / Math.log(P_ENDS[1] / P_ENDS[0])) * (CHART.right - CHART.left);
  const y = (drops: number) => CHART.base - (Math.log10(drops) / DECADES) * (CHART.base - CHART.top);
  const curve = (particle: Particle) =>
    Array.from({ length: 61 }, (_, k) => {
      const p = P_ENDS[0] * (P_ENDS[1] / P_ENDS[0]) ** (k / 60);
      return `${k ? "L" : "M"}${x(p).toFixed(1)},${y(stateOf(MASS_MEV[particle], p, 1).drops).toFixed(1)}`;
    }).join(" ");
  const behind = setup.plate_mm > 0 && shown.after && shown.after.momentum_mev >= P_ENDS[0] ? shown.after : null;
  const colour = hue(HUES[setup.particle]);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.curvedtrack.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} className="fill-current">
        <text x={10} y={16}>
          {t("experiments.curvedtrack.chart.drops")}
        </text>
        <text x={CHART.right} y={CHART.base + 38} textAnchor="end">
          {t("experiments.curvedtrack.chart.momentum")}
        </text>
        {[1, 10, 100, 1000, 10_000].map((value) => (
          <text key={value} x={CHART.left - 7} y={y(value) + 4} textAnchor="end">
            {formatNumber(value, 0, locale)}
          </text>
        ))}
        {[10, 30, 100, 300].map((p) => (
          <text key={p} x={x(p)} y={CHART.base + 18} textAnchor="middle">
            {formatNumber(p, 0, locale)}
          </text>
        ))}
        {PARTICLES.map((particle, k) => (
          <g key={particle}>
            <line x1={222} x2={242} y1={44 + 18 * k} y2={44 + 18 * k} stroke={hue(HUES[particle])} strokeWidth={3} />
            <text x={248} y={48 + 18 * k}>
              {t(`experiments.curvedtrack.chart.${particle}`)}
            </text>
          </g>
        ))}
      </g>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {PARTICLES.map((particle) => (
        <path key={particle} d={curve(particle)} fill="none" stroke={hue(HUES[particle])} strokeWidth={2.5} />
      ))}
      {behind && (
        <circle cx={x(behind.momentum_mev)} cy={y(behind.drops)} r={5} fill="none" stroke={colour} strokeWidth={2.5} />
      )}
      <circle cx={x(shown.before.momentum_mev)} cy={y(shown.before.drops)} r={5} fill={colour} stroke="currentColor" />
    </svg>
  );
}

const TWIN = { width: 345, height: 234, scale: 9, cy: 110, left: 88, right: 257 } as const;
/** The trick's particle: Anderson's positron on its way to the plate, without the lead and with it. */
const POSITRON: Setup = {
  particle: "electron",
  charge: 1,
  from_below: true,
  momentum_mev: 63,
  field_t: 1.5,
  plate_mm: 0,
};

/** The same positron without the lead, where its track reads both ways, and with it, where it reads one way. */
export function TwinView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [bare, lead] = [figures(POSITRON), figures({ ...POSITRON, plate_mm: 6 })];
  const [plus, minus] = [hue(0), hue(3)];
  const frames = [TWIN.left, TWIN.right].map((cx): Frame => ({ cx, cy: TWIN.cy, scale: TWIN.scale }));
  const w = (key: string) => t(`experiments.curvedtrack.twin.${key}`);
  return (
    <svg
      viewBox={`0 0 ${TWIN.width} ${TWIN.height}`}
      role="img"
      aria-label={t("experiments.curvedtrack.view_twin")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Chamber frame={frames[0]} plate_mm={0} />
      <Track points={bare.before_cm} frame={frames[0]} colour="currentColor" />
      <Track points={bare.after_cm} frame={frames[0]} colour="currentColor" />
      <Arrow points={bare.before_cm} k={35} frame={frames[0]} colour={plus} />
      <Arrow points={bare.after_cm} k={bare.after_cm.length - 36} frame={frames[0]} colour={minus} back />
      <Chamber frame={frames[1]} plate_mm={6} />
      <Track points={lead.before_cm} frame={frames[1]} colour={plus} />
      <Track points={lead.after_cm} frame={frames[1]} colour={plus} />
      <Arrow points={lead.before_cm} k={35} frame={frames[1]} colour={plus} />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={TWIN.left} y={22} fontWeight={600}>
          {w("without")}
        </text>
        <text x={TWIN.right} y={22} fontWeight={600}>
          {w("with")}
        </text>
        <text x={TWIN.left} y={206}>
          {w("plus")}
        </text>
        <text x={TWIN.left} y={223}>
          {w("minus")}
        </text>
        <text x={TWIN.right} y={206}>
          {w("only")}
        </text>
      </g>
    </svg>
  );
}
