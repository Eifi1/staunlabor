/**
 * The drawings of the page of the lightning in the ground: `GroundView`, `StepChart`, `FunnelView`.
 *
 * Apart from `stepvoltage-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `stepvoltage-sections.tsx` the text below it. Every number drawn is the port's (`simulate/stepvoltage.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  COW_M,
  DISTANCE_M,
  figures,
  potential,
  SPAN_M,
  STRIDE_M,
  TOGETHER_M,
  type Stance,
} from "./simulate/stepvoltage";
import { STAGE, VIEW_FRAME } from "./stage";
import { HOOVES_M, roundVoltsText, voltsText } from "./stepvoltage-volts";

/** The lines of equal voltage, the feet and what stands between them; the three stances of the chart. */
const LINE_HUE = 0;
const FEET_HUE = 2;
const STANCES = [
  { key: "together", span: TOGETHER_M, hue: 1 },
  { key: "stride", span: STRIDE_M, hue: FEET_HUE },
  { key: "cow", span: COW_M, hue: 4 },
] as const;

/** The meadow from above: the frame, the band of words over and under it, pixels to a metre, the middle between the feet. */
const GROUND = { width: 360, height: 280, band: 30, metre: 88, x: 180, y: 140 };
/** Half the width of the ground shown, m, and how many lines about are drawn over it. */
const HALF_M = GROUND.width / 2 / GROUND.metre;
const LINES = 25;
/** Up to this span, m, the feet stand side by side; above it one is before the other. */
const BESIDE_M = 0.25;
/** A sole's half length and half width, a hoof's half width and how far it stands from the middle, m. */
const FOOT = { long: 0.14, wide: 0.043, hoof: 0.06, aside: 0.2 };

/** A round number near `rough`: 1, 2 or 5 times a power of ten. */
function round125(rough: number): number {
  const power = 10 ** Math.floor(Math.log10(rough));
  return power * ([1, 2, 5].find((n) => n * power >= rough) ?? 10);
}

/** The voltage from line to line, and the lines' distances from the strike, as far as the frame shows them. */
function linesOf(stance: Stance): { apart_v: number; radii_m: number[] } {
  const { distance_m } = stance;
  const [top, bottom] = [potential(stance, distance_m - HALF_M), potential(stance, distance_m + HALF_M)];
  const apart_v = round125((top - bottom) / LINES);
  // The corners lie a little farther from the strike than the edge's middle.
  const least = potential(stance, distance_m + HALF_M + 0.3);
  const k = potential(stance, 1);
  const radii_m: number[] = [];
  for (let n = Math.ceil(least / apart_v); n * apart_v <= top; n += 1) radii_m.push(k / (n * apart_v));
  return { apart_v, radii_m };
}

/** The two soles or the four hooves, drawn round their middle with the line from foot to foot lying across. */
function Feet({ span_m, fill }: { span_m: number; fill: string }) {
  const m = GROUND.metre;
  const ends = [-span_m / 2, span_m / 2];
  if (span_m > HOOVES_M) {
    return (
      <>
        <ellipse
          rx={(span_m / 2 + 0.2) * m}
          ry={0.32 * m}
          className="fill-current"
          fillOpacity={0.12}
          stroke="currentColor"
          strokeOpacity={0.5}
        />
        {ends.flatMap((x) =>
          [-FOOT.aside, FOOT.aside].map((y) => (
            <circle key={`${x} ${y}`} cx={x * m} cy={y * m} r={FOOT.hoof * m} fill={fill} />
          )),
        )}
      </>
    );
  }
  const beside = span_m <= BESIDE_M;
  return ends.map((x) => (
    <ellipse
      key={x}
      cx={x * m}
      rx={(beside ? FOOT.wide : FOOT.long) * m}
      ry={(beside ? FOOT.long : FOOT.wide) * m}
      fill={fill}
    />
  ));
}

/** Four metres of ground from above with its lines of equal voltage, the feet on it, and the voltage between them. */
export function GroundView({ stance }: { stance: Stance }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { apart_v, radii_m } = linesOf(stance);
  const { step_v } = figures(stance);
  const half = (stance.span_m / 2) * GROUND.metre;
  const strike = GROUND.x - stance.distance_m * GROUND.metre;
  const word = (key: string, o?: Record<string, string>) => t(`experiments.stepvoltage.scene.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${GROUND.width} ${GROUND.height}`}
      role="img"
      aria-label={t("experiments.stepvoltage.view_ground")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id="stepvoltage-ground">
          <rect x={0} y={GROUND.band} width={GROUND.width} height={GROUND.height - 2 * GROUND.band} />
        </clipPath>
      </defs>
      <g clipPath="url(#stepvoltage-ground)">
        {radii_m.map((r) => (
          <circle
            key={r}
            cx={strike}
            cy={GROUND.y}
            r={r * GROUND.metre}
            fill="none"
            stroke={hue(LINE_HUE)}
            strokeOpacity={0.75}
            strokeWidth={1.5}
          />
        ))}
      </g>
      <g transform={`translate(${GROUND.x},${GROUND.y}) rotate(${-stance.angle_deg})`}>
        <Feet span_m={stance.span_m} fill={hue(FEET_HUE)} />
        <line x1={-half} y1={0} x2={half} y2={0} stroke="currentColor" strokeWidth={2} />
        {[-half, half].map((x) => (
          <circle key={x} cx={x} r={3} className="fill-current" />
        ))}
      </g>
      <text x={8} y={20} fontSize={13} className="fill-current">
        {word("strike", { distance: formatNumber(stance.distance_m, 0, locale) })}
      </text>
      <text x={GROUND.width - 8} y={20} fontSize={15} fontWeight={600} textAnchor="end" className="fill-current">
        {`U = ${voltsText(step_v, locale)}`}
      </text>
      <text x={GROUND.width / 2} y={GROUND.height - 10} fontSize={13} textAnchor="middle" className="fill-current">
        {word("lines", { apart: roundVoltsText(apart_v, locale) })}
      </text>
    </svg>
  );
}

/** The chart of voltage against distance, both by powers of ten: its frame and the distances that carry a number. */
const CHART = { width: 360, height: 240, left: 64, right: 346, top: 34, bottom: 204 };
const TICKS_M = [3, 10, 30, 100];

const chartX = (m: number) =>
  CHART.left + (Math.log(m / DISTANCE_M[0]) / Math.log(DISTANCE_M[1] / DISTANCE_M[0])) * (CHART.right - CHART.left);

/** The voltage between feet together, of a stride and of a cow against the distance, and where the reader stands. */
export function StepChart({ stance }: { stance: Stance }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const at = (distance_m: number, span_m: number) => figures({ ...stance, distance_m, span_m, angle_deg: 0 }).step_v;
  const low = Math.floor(Math.log10(at(DISTANCE_M[1], TOGETHER_M)));
  const high = Math.ceil(Math.log10(at(DISTANCE_M[0], SPAN_M[1])));
  const y = (v: number) => CHART.bottom - ((Math.log10(v) - low) / (high - low)) * (CHART.bottom - CHART.top);
  const decades = Array.from({ length: high - low + 1 }, (_, i) => 10 ** (low + i));
  const { step_v } = figures(stance);
  // On the circle there is no voltage, and naught has no place on such a scale.
  const inside = step_v >= decades[0];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.stepvoltage.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {STANCES.map(({ key, hue: colour }, i) => (
        <g key={key}>
          <rect x={10 + 124 * i} y={9} width={10} height={10} fill={hue(colour)} />
          <text x={24 + 124 * i} y={18} fontSize={11} className="fill-current">
            {t(`experiments.stepvoltage.play.whos.${key}`)}
          </text>
        </g>
      ))}
      {decades.map((v) => (
        <g key={v}>
          <line x1={CHART.left} y1={y(v)} x2={CHART.right} y2={y(v)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={CHART.left - 6} y={y(v) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {roundVoltsText(v, locale)}
          </text>
        </g>
      ))}
      {TICKS_M.map((m) => (
        <g key={m}>
          <line x1={chartX(m)} y1={CHART.bottom} x2={chartX(m)} y2={CHART.bottom + 4} stroke="currentColor" />
          <text x={chartX(m)} y={CHART.bottom + 16} fontSize={11} textAnchor="middle" className="fill-current">
            {formatNumber(m, 0, locale)}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.height - 5} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.stepvoltage.chart.across")}
      </text>
      {STANCES.map(({ key, span, hue: colour }) => (
        <polyline
          key={key}
          points={[3, 4, 6, 10, 20, 40, 100]
            .map((m) => `${chartX(m).toFixed(1)},${y(at(m, span)).toFixed(1)}`)
            .join(" ")}
          fill="none"
          stroke={hue(colour)}
          strokeWidth={2.5}
        />
      ))}
      {inside && (
        <circle
          cx={chartX(stance.distance_m)}
          cy={y(step_v)}
          r={6}
          className="fill-current"
          stroke="var(--bg-surface-2)"
          strokeWidth={2}
        />
      )}
    </svg>
  );
}

/** The funnel from the side: the frame, the distances and the voltage it spans, the ground's line and where the figures stand. */
const FUNNEL = { width: 360, height: 252, left: 20, metre: 82, from: 2, to: 6, zero: 150, most: 240_000, ground: 228 };
const PERSON_M = 3;
const CATTLE_M = 4.6;
const AVERAGE: Stance = {
  current_ka: 30,
  resistivity_ohm_m: 100,
  distance_m: PERSON_M,
  span_m: STRIDE_M,
  angle_deg: 0,
};
const CATTLE: Stance = { ...AVERAGE, distance_m: CATTLE_M, span_m: COW_M };
/** The funnel's points: every tenth of a metre. */
const FUNNEL_M = Array.from({ length: 41 }, (_, i) => FUNNEL.from + i / 10);

const funnelX = (m: number) => FUNNEL.left + (m - FUNNEL.from) * FUNNEL.metre;
const funnelY = (v: number) => FUNNEL.zero - (v / FUNNEL.most) * (FUNNEL.zero - 20);

/** From both feet up to the funnel's curve, and the difference in height that is the voltage between them. */
function Bridge({ stance, colour }: { stance: Stance; colour: string }) {
  const locale = useLocale();
  const { near_m, far_m, near_v, far_v, step_v } = figures(stance);
  const [x1, x2, y1, y2] = [funnelX(near_m), funnelX(far_m), funnelY(near_v), funnelY(far_v)];
  return (
    <g stroke={colour} strokeWidth={1.5}>
      <line x1={x1} y1={FUNNEL.ground} x2={x1} y2={y1} strokeDasharray="4 3" />
      <line x1={x2} y1={FUNNEL.ground} x2={x2} y2={y2} strokeDasharray="4 3" />
      <line x1={x1} y1={y1} x2={x2} y2={y1} />
      <line x1={x2} y1={y1} x2={x2} y2={y2} strokeWidth={5} />
      <text x={x2 + 6} y={y1 + 3} fontSize={13} fontWeight={600} stroke="none" className="fill-current">
        {`${formatNumber(step_v / 1000, 0, locale)}\u00a0kV`}
      </text>
    </g>
  );
}

/** A striding person and a cow as lines, their feet where the model has them. */
function Sketches() {
  const person = figures(AVERAGE);
  const cow = figures(CATTLE);
  const [p1, p2, c1, c2] = [person.near_m, person.far_m, cow.near_m, cow.far_m].map(funnelX);
  const middle = (p1 + p2) / 2;
  const g = FUNNEL.ground;
  return (
    <g stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={`M${p1},${g} L${middle},${g - 26} L${p2},${g} M${middle},${g - 26} V${g - 48}`} />
      <circle cx={middle} cy={g - 54} r={5} className="fill-current" stroke="none" />
      <path d={`M${c1},${g} V${g - 22} M${c2},${g} V${g - 22}`} />
      <rect x={c1 - 5} y={g - 42} width={c2 - c1 + 10} height={22} rx={8} className="fill-current" stroke="none" />
      <path d={`M${c1},${g - 36} L${c1 - 16},${g - 44}`} strokeWidth={9} />
    </g>
  );
}

/** The ground's voltage against the distance as a slope, a striding person and a cow standing under it. */
export function FunnelView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curve = FUNNEL_M.map((m) => `${funnelX(m).toFixed(1)},${funnelY(potential(AVERAGE, m)).toFixed(1)}`);
  return (
    <svg
      viewBox={`0 0 ${FUNNEL.width} ${FUNNEL.height}`}
      role="img"
      aria-label={t("experiments.stepvoltage.view_funnel")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Bridge stance={AVERAGE} colour={hue(FEET_HUE)} />
      <Bridge stance={CATTLE} colour={hue(4)} />
      <polyline points={curve.join(" ")} fill="none" stroke={hue(LINE_HUE)} strokeWidth={3} />
      <line x1={0} y1={FUNNEL.ground} x2={FUNNEL.width} y2={FUNNEL.ground} stroke="currentColor" strokeWidth={2} />
      <Sketches />
      {[PERSON_M, CATTLE_M].map((m) => (
        <text key={m} x={funnelX(m)} y={FUNNEL.height - 7} fontSize={12} textAnchor="middle" className="fill-current">
          {`${formatNumber(m, m === PERSON_M ? 0 : 1, locale)}\u00a0m`}
        </text>
      ))}
    </svg>
  );
}
