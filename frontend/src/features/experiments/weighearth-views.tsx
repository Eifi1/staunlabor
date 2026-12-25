/**
 * The drawings of the page that weighs the Earth: `SceneView`, `TraceChart`, `AsideChart`.
 *
 * Apart from `weighearth-page.tsx` (the state and the play) and `weighearth-sections.tsx` (the text) from the first line.
 * Every number drawn is the port's (`simulate/weighearth.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ARM_M,
  CASE_MM,
  RUN_SWINGS,
  asideMm,
  hisPoints,
  type Balance,
  type Run,
  type Side,
} from "./simulate/weighearth";
import { STAGE, VIEW_FRAME } from "./stage";

const LEAD_HUE = 4;
const BALL_HUE = 1;
const READ_HUE = 2;

/** The scene in its own units: the balance from above to one scale, under it the ball's way some 1700 times larger. */
const SCENE = { width: 560, height: 404, cx: 280, cy: 160, perM: 129, scaleY: 356, left: 40, right: 520 };
const LEAD_KG_M3 = 11_340;
/** The small balls are drawn a little larger than they are, to be seen at all. */
const BALL_R = 5;
const TICKS_MM = [-15, -10, -5, 0, 5, 10, 15];

const leadRadiusM = (kg: number) => Math.cbrt((3 * kg) / (4 * Math.PI * LEAD_KG_M3));
const onScale = (mm: number) => SCENE.cx + (mm / CASE_MM) * (SCENE.right - SCENE.cx);

/** The two lead balls and the bar they hang on: beside the small balls, or crosswise. */
function Leads({ balance, side }: { balance: Balance; side: Side }) {
  const hue = useChartHue();
  const { cx, cy, perM } = SCENE;
  const half = (ARM_M / 2) * perM;
  const gap = (balance.gap_cm / 100) * perM;
  const [dx, dy] = side === 0 ? [0, Math.hypot(half, gap)] : [half, side * gap];
  const r = leadRadiusM(balance.lead_kg) * perM;
  return (
    <g>
      <line
        x1={cx - dx}
        y1={cy + dy}
        x2={cx + dx}
        y2={cy - dy}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="5 4"
      />
      {[-1, 1].map((end) => (
        <circle
          key={end}
          cx={cx + end * dx}
          cy={cy - end * dy}
          r={r}
          fill={hue(LEAD_HUE)}
          fillOpacity={0.45}
          stroke={hue(LEAD_HUE)}
          strokeWidth={2}
        />
      ))}
    </g>
  );
}

/** The arm with its two small balls in the narrow case, turned as far as it is. */
function Arm({ place }: { place: number }) {
  const hue = useChartHue();
  const { cx, cy, perM } = SCENE;
  const half = (ARM_M / 2) * perM;
  const turn = (-place / 1000 / (ARM_M / 2)) * (180 / Math.PI);
  return (
    <g>
      <rect
        x={cx - half - 12}
        y={cy - 9}
        width={2 * half + 24}
        height={18}
        rx={3}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <g transform={`rotate(${turn.toFixed(4)} ${cx} ${cy})`}>
        <line x1={cx - half} y1={cy} x2={cx + half} y2={cy} stroke="currentColor" strokeWidth={2.5} />
        <circle cx={cx - half} cy={cy} r={BALL_R} fill={hue(BALL_HUE)} />
        <circle cx={cx + half} cy={cy} r={BALL_R} fill={hue(BALL_HUE)} />
      </g>
      <circle cx={cx} cy={cy} r={3.5} className="fill-current" />
    </g>
  );
}

/** The scale at the right-hand ball: its place now, the places read on both sides, and the case at both ends. */
function Scale({ place, below, above }: { place: number; below: number | null; above: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const y = SCENE.scaleY;
  const read = [below, above].filter((mm): mm is number => mm !== null);
  return (
    <g>
      <line x1={SCENE.left} y1={y} x2={SCENE.right} y2={y} stroke="currentColor" />
      <rect x={SCENE.left - 18} y={y - 24} width={10} height={36} className="fill-current" fillOpacity={0.5} />
      <rect x={SCENE.right + 8} y={y - 24} width={10} height={36} className="fill-current" fillOpacity={0.5} />
      {TICKS_MM.map((mm) => (
        <g key={mm}>
          <line x1={onScale(mm)} y1={y} x2={onScale(mm)} y2={y + 7} stroke="currentColor" />
          <text x={onScale(mm)} y={y + 24} fontSize={15} textAnchor="middle" className="fill-current">
            {formatNumber(mm, 0, locale)}
          </text>
        </g>
      ))}
      <text x={SCENE.right + 18} y={y + 42} fontSize={15} textAnchor="end" className="fill-current">
        {t("experiments.weighearth.scene.scale")}
      </text>
      {read.map((mm, k) => (
        <path
          key={k}
          d={`M${onScale(mm)},${y} l-6,-30 l12,0 Z`}
          fill="none"
          stroke={hue(READ_HUE)}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      ))}
      <circle cx={onScale(place)} cy={y - 9} r={8} fill={hue(BALL_HUE)} />
    </g>
  );
}

/**
 * The balance from above: the arm in its case, the two lead balls beside the small ones or crosswise, and under it the
 * way of the right-hand ball on a scale in millimetres, with the places read so far. A ball's way to side B (side 1, up in
 * the drawing) counts to the right on the scale.
 */
export function SceneView({
  balance,
  side,
  place,
  minutes,
  below,
  above,
}: {
  balance: Balance;
  side: Side;
  place: number;
  minutes: number;
  below: number | null;
  above: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.weighearth.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Leads balance={balance} side={side} />
      <Arm place={place} />
      <text x={12} y={24} fontSize={16} className="fill-current">
        {t("experiments.weighearth.scene.above")}
      </text>
      <text x={SCENE.width - 12} y={24} fontSize={16} textAnchor="end" className="fill-current">
        {`${formatNumber(minutes, 0, locale)} min`}
      </text>
      <Scale place={place} below={below} above={above} />
    </svg>
  );
}

/** The chart of the swing, in its own units. */
const TRACE = { width: 320, height: 170, left: 34, right: 310, top: 22, base: 140 };

/**
 * The ball's place in the run so far, the first three turning points as dots and, once they are there, the place of rest
 * read from them as a dashed line. The scale of millimetres follows the run.
 */
export function TraceChart({
  balance,
  run,
  moment,
  rest,
}: {
  balance: Balance;
  run: Run | null;
  /** How many of the run's kept moments have passed. */
  moment: number;
  /** Where the arm stands while no run is on (mm). */
  rest: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const most = 1.08 * Math.max(0.005, Math.abs(rest), ...(run?.s_mm ?? []).map(Math.abs));
  const span = RUN_SWINGS * balance.swing_min;
  const middle = (TRACE.top + TRACE.base) / 2;
  const x = (minutes: number) => TRACE.left + (minutes / span) * (TRACE.right - TRACE.left);
  const y = (mm: number) => middle - (mm / most) * ((TRACE.base - TRACE.top) / 2);
  const places = run?.s_mm ?? [];
  const last = Math.max(1, places.length - 1);
  const passed = places.slice(0, Math.floor(moment) + 1);
  const now = (moment / last) * span;
  const turns = (run?.turns ?? []).slice(0, 3).filter(([seconds]) => seconds / 60 <= now);
  const read = turns.length === 3 ? run?.reading_mm : null;
  const digits = most < 0.1 ? 3 : 1;
  const text = "fill-current";
  return (
    <svg
      viewBox={`0 0 ${TRACE.width} ${TRACE.height}`}
      role="img"
      aria-label={t("experiments.weighearth.view_trace")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRACE.left} y1={TRACE.top} x2={TRACE.left} y2={TRACE.base} stroke="currentColor" />
      <line x1={TRACE.left} y1={middle} x2={TRACE.right} y2={middle} stroke="currentColor" strokeOpacity={0.5} />
      {run ? (
        <polyline
          points={passed.map((mm, k) => `${x((k / last) * span).toFixed(1)},${y(mm).toFixed(1)}`).join(" ")}
          fill="none"
          stroke={hue(BALL_HUE)}
          strokeWidth={2}
        />
      ) : (
        <line x1={TRACE.left} y1={y(rest)} x2={TRACE.right} y2={y(rest)} stroke={hue(BALL_HUE)} strokeWidth={2} />
      )}
      {turns.map(([seconds, mm]) => (
        <circle key={seconds} cx={x(seconds / 60)} cy={y(mm)} r={4} fill={hue(READ_HUE)} />
      ))}
      {typeof read === "number" && (
        <line
          x1={TRACE.left}
          y1={y(read)}
          x2={TRACE.right}
          y2={y(read)}
          stroke={hue(READ_HUE)}
          strokeWidth={1.5}
          strokeDasharray="5 3"
        />
      )}
      <text x={4} y={12} fontSize={10} className={text}>
        {t("experiments.weighearth.trace.axis_place")}
      </text>
      {[most, 0, -most].map((mm, k) => (
        <text key={k} x={TRACE.left - 3} y={y(mm) + 3} fontSize={9} textAnchor="end" className={text}>
          {formatNumber(mm, mm === 0 ? 0 : digits, locale)}
        </text>
      ))}
      <text x={TRACE.left} y={TRACE.base + 13} fontSize={9} className={text}>
        0
      </text>
      <text x={TRACE.right} y={TRACE.base + 13} fontSize={9} textAnchor="end" className={text}>
        {`${formatNumber(span, 0, locale)} min`}
      </text>
    </svg>
  );
}

/** The trick's chart, in its own units: a whole swing up to 32 minutes, a way aside up to 20 mm. */
const ASIDE = { width: 320, height: 190, left: 30, right: 310, top: 24, base: 156, minutes: 32, mm: 20 };
const CURVE = Array.from({ length: 61 }, (_, k) => 5 + (k * 25) / 60);

/** How far the lead draws the ball aside for a wire of each swing time, and what Cavendish read with his two wires. */
export function AsideChart({ balance }: { balance: Balance }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (minutes: number) => ASIDE.left + (minutes / ASIDE.minutes) * (ASIDE.right - ASIDE.left);
  const y = (mm: number) => ASIDE.base - (mm / ASIDE.mm) * (ASIDE.base - ASIDE.top);
  const curve = CURVE.map((minutes) => {
    const mm = asideMm({ ...balance, swing_min: minutes });
    return `${x(minutes).toFixed(1)},${y(mm).toFixed(1)}`;
  });
  const text = "fill-current";
  return (
    <svg
      viewBox={`0 0 ${ASIDE.width} ${ASIDE.height}`}
      role="img"
      aria-label={t("experiments.weighearth.view_aside")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={ASIDE.left} y1={ASIDE.top} x2={ASIDE.left} y2={ASIDE.base} stroke="currentColor" />
      <line x1={ASIDE.left} y1={ASIDE.base} x2={ASIDE.right} y2={ASIDE.base} stroke="currentColor" />
      <polyline points={curve.join(" ")} fill="none" stroke={hue(BALL_HUE)} strokeWidth={2} />
      {hisPoints().map(([minutes, mm]) => (
        <circle
          key={`${minutes} ${mm}`}
          cx={x(minutes)}
          cy={y(mm)}
          r={3.5}
          fill="none"
          stroke={hue(READ_HUE)}
          strokeWidth={1.8}
        />
      ))}
      <text x={x(13.9) + 4} y={y(3.6) - 9} fontSize={10} textAnchor="end" className={text}>
        {t("experiments.weighearth.aside.stiff")}
      </text>
      <text x={x(28)} y={y(17)} fontSize={10} textAnchor="end" className={text}>
        {t("experiments.weighearth.aside.first")}
      </text>
      <text x={4} y={13} fontSize={10} className={text}>
        {t("experiments.weighearth.aside.axis_mm")}
      </text>
      {[0, 10, 20].map((mm) => (
        <text key={mm} x={ASIDE.left - 4} y={y(mm) + 3} fontSize={9} textAnchor="end" className={text}>
          {formatNumber(mm, 0, locale)}
        </text>
      ))}
      {[10, 20, 30].map((minutes) => (
        <text key={minutes} x={x(minutes)} y={ASIDE.base + 12} fontSize={9} textAnchor="middle" className={text}>
          {formatNumber(minutes, 0, locale)}
        </text>
      ))}
      <text x={ASIDE.right} y={ASIDE.base + 27} fontSize={10} textAnchor="end" className={text}>
        {t("experiments.weighearth.aside.axis_minutes")}
      </text>
    </svg>
  );
}
