/**
 * The drawings of the stone on a film of water: `SceneView` (the column from
 * above beside its section on the plinth, the film and the pressure under it),
 * `SpeedChart` (how fast it turns since the last push) and `TrickView` (the
 * force at the rim that holds it back, on water and on stone), with the motion
 * they draw (`Segment`, `motionOf`).
 *
 * Apart from `stone-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `stone-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/stone.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { course, holdN, pressurePa, type Stone, type StoneFigures } from "./simulate/stone";
import { STAGE, VIEW_FRAME } from "./stage";

/**
 * The stone's motion since its last change, on the page's clock: from `t0`,
 * turning at `omega0` and turned `angle0`, the hand pushing for `push` seconds
 * from then (naught: let go). A push, the pump switched, a slider moved: each
 * starts a new segment from where the stone is.
 */
export interface Segment {
  t0: number;
  omega0: number;
  angle0: number;
  push: number;
}

export const AT_REST: Segment = { t0: 0, omega0: 0, angle0: 0, push: 0 };

export interface Motion {
  omega: number;
  angle: number;
  pushing: boolean;
}

/** Where the stone is at `clock`: the segment's course from its start. */
export function motionOf(stone: Stone, seg: Segment, clock: number): Motion {
  const t = Math.max(0, clock - seg.t0);
  const now = course(stone, seg.omega0, seg.push, t);
  return { omega: now.omega_rad_s, angle: seg.angle0 + now.angle_rad, pushing: t < seg.push };
}

/** Turns a minute from rad/s. */
export const rpm = (omega: number) => (omega * 60) / (2 * Math.PI);

/** Where a segment's chart and clock end: a hundredth of its speed on water, ten seconds on stone. */
export function segmentEnd(seg: Segment, shown: StoneFigures): number {
  return seg.t0 + seg.push + (shown.tau_s === null ? 10 : shown.tau_s * Math.log(100));
}

const WATER_HUE = 0;
const HAND_HUE = 1;
const STONE_HUE = 2;
const WATER = "#7fb8e0";

/** The column from above: its foot, the pocket under it dashed, speckles and a mark turning with it, the hand. */
function TopView({ stone, motion, floats }: { stone: Stone; motion: Motion; floats: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [cx, cy, r] = [100, 110, 76];
  const deg = (-motion.angle * 180) / Math.PI;
  const specks = Array.from({ length: 46 }, (_, i) => {
    const a = i * 2.39996;
    const d = r * 0.94 * Math.sqrt((i + 0.5) / 46);
    return { x: cx + d * Math.cos(a), y: cy + d * Math.sin(a), s: 1.2 + (i % 3) * 0.5, i };
  });
  return (
    <g>
      <text x={cx} y={16} fontSize={10} textAnchor="middle" className="fill-current">
        {t("experiments.stone.scene.above")}
      </text>
      {floats && <circle cx={cx} cy={cy} r={r + 5} fill="none" stroke={WATER} strokeWidth={3} strokeOpacity={0.6} />}
      <circle cx={cx} cy={cy} r={r} className="fill-current" fillOpacity={0.16} stroke="currentColor" />
      <circle cx={cx} cy={cy} r={r * stone.pocket} fill="none" stroke="currentColor" strokeDasharray="3 3" />
      <g transform={`rotate(${deg.toFixed(2)} ${cx} ${cy})`}>
        {specks.map((p) => (
          <circle key={p.i} cx={p.x} cy={p.y} r={p.s} className="fill-current" fillOpacity={0.45} />
        ))}
        <line x1={cx} y1={cy} x2={cx + r} y2={cy} stroke={hue(STONE_HUE)} strokeWidth={3} strokeLinecap="round" />
      </g>
      {motion.pushing && (
        <g stroke={hue(HAND_HUE)} fill={hue(HAND_HUE)}>
          <line x1={cx - 34} y1={cy + r + 11} x2={cx + 18} y2={cy + r + 11} strokeWidth={3} />
          <path d={`M${cx + 26},${cy + r + 11} l-10,-6 l0,12 Z`} stroke="none" />
          <text x={cx - 38} y={cy + r + 15} fontSize={10} textAnchor="end" stroke="none">
            {`${formatNumber(stone.force_n, 0, locale)} N`}
          </text>
        </g>
      )}
      <text x={cx} y={cy + r + 34} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.stone.scene.rpm", { n: formatNumber(rpm(motion.omega), 2, locale) })}
      </text>
    </g>
  );
}

/** The column on its plinth in section: the film (far thicker than it is), the pocket, the inlet, the pressure. */
function SectionView({ stone, shown }: { stone: Stone; shown: StoneFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [x0, half, top, foot] = [300, 66, 30, 146];
  const gap = shown.film_m === null ? 0 : 2 + 40 * shown.film_m * 1000;
  const plinth = foot + gap;
  const pocket = half * stone.pocket;
  const [base, rise] = [244, 32];
  const profile = Array.from({ length: 81 }, (_, i) => {
    const r = ((i - 40) / 40) * stone.radius_m;
    const p = pressurePa(stone, Math.min(Math.abs(r), stone.radius_m)) / shown.carry_pa;
    return `${(x0 + (r / stone.radius_m) * half).toFixed(1)},${(base - rise * p).toFixed(1)}`;
  });
  return (
    <g>
      <path
        d={`M${x0 - half},${foot} V${top + 6} l12,-6 l12,6 l12,-6 l12,6 l12,-6 l12,6 l12,-6 l12,6 l12,-6 l12,6 l12,-6 V${foot} Z`}
        className="fill-current"
        fillOpacity={0.16}
        stroke="currentColor"
      />
      <text x={x0} y={92} fontSize={10} textAnchor="middle" className="fill-current">
        {`${formatNumber(shown.height_m, 2, locale)} m`}
      </text>
      <rect
        x={x0 - half - 16}
        y={plinth}
        width={2 * half + 32}
        height={30}
        className="fill-current"
        fillOpacity={0.3}
      />
      {shown.floats && (
        <g fill={WATER}>
          <rect x={x0 - half} y={foot} width={2 * half} height={gap} />
          <rect x={x0 - pocket} y={plinth} width={2 * pocket} height={6} />
          <path d={`M${x0 - half},${plinth} q-10,0 -14,8 v16 h3 v-14 q4,-6 11,-6 Z`} />
          <path d={`M${x0 + half},${plinth} q10,0 14,8 v16 h-3 v-14 q-4,-6 -11,-6 Z`} />
          <rect x={x0 - 1.5} y={plinth + 6} width={3} height={24} />
        </g>
      )}
      <text x={x0} y={foot - 6} fontSize={9} textAnchor="middle" className="fill-current">
        {shown.film_m === null
          ? t("experiments.stone.scene.dry")
          : t("experiments.stone.scene.film", { mm: formatNumber(shown.film_m * 1000, 3, locale) })}
      </text>
      {shown.floats && (
        <>
          <text x={x0 + 5} y={plinth + 24} fontSize={9} className="fill-current">
            {`${formatNumber(stone.flow_l_min, 0, locale)} L/min`}
          </text>
          <polygon
            points={`${x0 - half},${base} ${profile.join(" ")} ${x0 + half},${base}`}
            fill={WATER}
            fillOpacity={0.45}
          />
          <polyline points={profile.join(" ")} fill="none" stroke={WATER} strokeWidth={1.5} />
          <text x={x0} y={base - rise - 4} fontSize={10} textAnchor="middle" className="fill-current">
            {`${formatNumber(shown.carry_pa / 1e5, 2, locale)} bar`}
          </text>
        </>
      )}
      <line x1={x0 - half - 16} y1={base} x2={x0 + half + 16} y2={base} stroke="currentColor" strokeOpacity={0.5} />
    </g>
  );
}

/**
 * The column from above, its pocket dashed, its speckles and its mark turning
 * with it and the hand's arrow while it pushes, the turns a minute under it;
 * beside it the column in section on its plinth: the film between them, drawn
 * far thicker than it is, the pocket and the inlet, the water spilling over the
 * edge, and under it the pressure across the foot, flat in the pocket and
 * falling to the edge.
 */
export function SceneView({ stone, shown, motion }: { stone: Stone; shown: StoneFigures; motion: Motion }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox="0 0 400 250"
      role="img"
      aria-label={t("experiments.stone.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <TopView stone={stone} motion={motion} floats={shown.floats} />
      <SectionView stone={stone} shown={shown} />
    </svg>
  );
}

/** About five round ticks up to `top`. */
function ticks(top: number) {
  const raw = Math.max(top, 1e-9) / 5;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 5, 10].find((m) => m * power >= raw) ?? 10) * power;
  const end = Math.ceil(top / step) * step;
  // As many decimals as the step needs, so no two ticks read alike (0.05 min as "0.1" twice).
  const digits = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  return { end, digits, marks: Array.from({ length: Math.round(end / step) + 1 }, (_, i) => i * step) };
}

const CHART = { width: 400, height: 190, left: 40, right: 384, top: 16, foot: 156 };

/**
 * How fast the stone turns, in turns a minute, over the minutes since the last
 * push or change: pushed, then let go and slowing; a dot now. Before any push
 * the course a push now would start, dashed.
 */
export function SpeedChart({
  stone,
  seg,
  clock,
  shown,
  planned,
}: {
  stone: Stone;
  seg: Segment;
  clock: number;
  shown: StoneFigures;
  /** Nothing pushed yet: `seg` is the push a press would start. */
  planned: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const span = segmentEnd(seg, shown) - seg.t0;
  const samples = Array.from({ length: 121 }, (_, i) => (span * i) / 120);
  const speeds = samples.map((s) => rpm(course(stone, seg.omega0, seg.push, s).omega_rad_s));
  const xAxis = ticks(span / 60);
  // A stone that does not move still gets an axis: up to a turn a minute.
  const yAxis = ticks((Math.max(...speeds) || 1) * 1.1);
  const xOf = (s: number) => CHART.left + (s / 60 / xAxis.end) * (CHART.right - CHART.left);
  const yOf = (v: number) => CHART.foot - (v / yAxis.end) * (CHART.foot - CHART.top);
  const line = samples.map((s, i) => `${xOf(s).toFixed(1)},${yOf(speeds[i]).toFixed(1)}`).join(" ");
  const nowS = Math.min(Math.max(0, clock - seg.t0), span);
  const nowRpm = rpm(course(stone, seg.omega0, seg.push, nowS).omega_rad_s);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.stone.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      // A chart, not a picture: on a phone it stays in the column, its axes in
      // their width, never docked beside the stuck column (\`phone-stage.ts\`).
      data-no-dock
    >
      <line x1={CHART.left} y1={CHART.foot} x2={CHART.right} y2={CHART.foot} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.foot} stroke="currentColor" />
      {xAxis.marks.map((m) => (
        <text key={m} x={xOf(m * 60)} y={CHART.foot + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(m, xAxis.digits, locale)}
        </text>
      ))}
      {yAxis.marks.map((m) => (
        <text key={m} x={CHART.left - 4} y={yOf(m) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(m, yAxis.digits, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.stone.chart.axis_t")}
      </text>
      <text x={CHART.left + 4} y={CHART.top - 4} fontSize={9} className="fill-current">
        {t("experiments.stone.chart.axis_rpm")}
      </text>
      <polyline
        points={line}
        fill="none"
        stroke={hue(STONE_HUE)}
        strokeWidth={2}
        strokeDasharray={planned ? "5 4" : undefined}
      />
      {!planned && <circle cx={xOf(nowS)} cy={yOf(nowRpm)} r={4} fill={hue(STONE_HUE)} />}
    </svg>
  );
}

const TRICK = { width: 320, height: 220, left: 50, right: 304, top: 14, foot: 186 };
/** The trick's axes: the rim's speed, m/s; the force, as powers of ten of newtons. */
const RIM_TOP = 0.5;
const [LOG_LOW, LOG_HIGH] = [-2, 5];

/**
 * The trick: the force at the rim that holds the stone back, over how fast the
 * rim moves, on a scale of powers of ten. Stone on stone, the same at every
 * speed; on water, growing with the speed from naught; the hand's push between
 * them; the dot where the page's push leaves the stone.
 */
export function TrickView({ stone, shown }: { stone: Stone; shown: StoneFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const xOf = (v: number) => TRICK.left + (v / RIM_TOP) * (TRICK.right - TRICK.left);
  const yOf = (n: number) => TRICK.foot - ((Math.log10(n) - LOG_LOW) / (LOG_HIGH - LOG_LOW)) * (TRICK.foot - TRICK.top);
  const water = Array.from({ length: 100 }, (_, i) => (RIM_TOP * (i + 1)) / 100)
    .map((v) => `${xOf(v).toFixed(1)},${yOf(holdN(stone, v) ?? 1).toFixed(1)}`)
    .join(" ");
  const dryN = shown.dry_push_n;
  const hold = shown.hold_n ?? 1;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.stone.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.foot} x2={TRICK.right} y2={TRICK.foot} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.foot} stroke="currentColor" />
      {[-2, 0, 2, 4].map((p) => (
        <text key={p} x={TRICK.left - 4} y={yOf(10 ** p) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(10 ** p, p < 0 ? 2 : 0, locale)}
        </text>
      ))}
      {[0, 0.1, 0.2, 0.3, 0.4, 0.5].map((v) => (
        <text key={v} x={xOf(v)} y={TRICK.foot + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(v, 1, locale)}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.height - 3} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.stone.trick.axis_v")}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {t("experiments.stone.trick.axis_f")}
      </text>
      <line x1={TRICK.left} y1={yOf(dryN)} x2={TRICK.right} y2={yOf(dryN)} stroke={hue(STONE_HUE)} strokeWidth={2} />
      <text x={TRICK.right - 2} y={yOf(dryN) - 5} fontSize={9} textAnchor="end" fill={hue(STONE_HUE)}>
        {t("experiments.stone.trick.dry", { kn: formatNumber(dryN / 1000, 1, locale) })}
      </text>
      <line
        x1={TRICK.left}
        y1={yOf(stone.force_n)}
        x2={TRICK.right}
        y2={yOf(stone.force_n)}
        stroke={hue(HAND_HUE)}
        strokeDasharray="5 4"
      />
      <text x={TRICK.right - 2} y={yOf(stone.force_n) - 5} fontSize={9} textAnchor="end" fill={hue(HAND_HUE)}>
        {t("experiments.stone.trick.hand", { n: formatNumber(stone.force_n, 0, locale) })}
      </text>
      <polyline points={water} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2} />
      <circle cx={xOf(shown.rim_m_s)} cy={yOf(hold)} r={4} fill={hue(WATER_HUE)} />
      <text x={xOf(shown.rim_m_s) + 7} y={yOf(hold) + 14} fontSize={9} fill={hue(WATER_HUE)}>
        {t("experiments.stone.trick.water", { n: formatNumber(hold, 2, locale) })}
      </text>
    </svg>
  );
}
