/**
 * The drawings of the page of weighing by swinging: `ScaleAndChair`, `SwingChart`.
 *
 * Apart from `weighinorbit-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `weighinorbit-sections.tsx` the text below it. Every place drawn is the port's (`simulate/weighinorbit.ts`); the
 * loose part's lead over the chair is drawn larger than it is, and the caption says so.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  AMPLITUDE_M,
  CALIBRATION,
  CHAIR_KG,
  moment,
  periodS,
  POUND_KG,
  STIFFNESS_N_M,
  TIMED,
  type Setup,
  type WeighFigures,
} from "./simulate/weighinorbit";
import { STAGE, VIEW_FRAME } from "./stage";

/** The person's hue, the loose part's, and the reading's. */
const PERSON = 0;
const LOOSE = 2;

/** The scene: the scale on the left, the chair between its walls on the right, its middle, the rail, the words' lines. */
const SCENE = { width: 360, height: 206, scale: 54, left: 124, right: 348, middle: 236, rail: 154, words: 194 };
/** Half the carriage's width, and how far the chair goes at the start, both in the drawing's units. */
const HALF = 34;
const REACH = 26;
/** How much larger the loose part's lead over the chair is drawn. */
const LEAD = 3;

/** A spring lying between two points, as a zigzag of twelve strokes. */
function Spring({ from, to }: { from: number; to: number }) {
  const y = SCENE.rail - 12;
  const step = (to - from) / 14;
  const bends = Array.from({ length: 12 }, (_, k) => `L${from + (k + 1.5) * step},${y + (k % 2 === 0 ? -6 : 6)}`);
  return (
    <path
      d={`M${from},${y} L${from + step},${y} ${bends.join(" ")} L${to - step},${y} L${to},${y}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinejoin="round"
    />
  );
}

/** The person upright: on the scale where something pulls, a little above it where nothing does. */
function Upright({ feet, fill }: { feet: number; fill: string }) {
  const x = SCENE.scale;
  return (
    <g stroke={fill} strokeLinecap="round">
      <circle cx={x} cy={feet - 74} r={10} fill={fill} />
      <rect x={x - 11} y={feet - 61} width={22} height={32} rx={7} fill={fill} />
      <path d={`M${x - 5},${feet - 30} V${feet - 4} M${x + 5},${feet - 30} V${feet - 4}`} strokeWidth={7} />
      <path
        d={`M${x - 13},${feet - 55} L${x - 19},${feet - 34} M${x + 13},${feet - 55} L${x + 19},${feet - 34}`}
        strokeWidth={5}
        fill="none"
      />
    </g>
  );
}

/** The chair with the person strapped in, `x` its middle; the loose part of the body where it is just now. */
function Chair({ x, fill, loose }: { x: number; fill: string; loose: { x: number; r: number; fill: string } | null }) {
  const y = SCENE.rail;
  return (
    <g strokeLinecap="round" fill="none">
      <rect x={x - HALF} y={y - 16} width={2 * HALF} height={8} rx={2} fill="currentColor" />
      <circle cx={x - 22} cy={y - 4} r={4} fill="currentColor" />
      <circle cx={x + 22} cy={y - 4} r={4} fill="currentColor" />
      <path
        d={`M${x - 22},${y - 16} V${y - 82} M${x - 22},${y - 32} H${x + 8} M${x + 30},${y - 16} V${y - 56}`}
        stroke="currentColor"
        strokeWidth={4}
      />
      <circle cx={x - 6} cy={y - 88} r={10} fill={fill} />
      <rect x={x - 18} y={y - 75} width={23} height={40} rx={7} fill={fill} />
      <path d={`M${x - 6},${y - 40} H${x + 17} L${x + 22},${y - 21}`} stroke={fill} strokeWidth={8} />
      <path d={`M${x - 4},${y - 67} L${x + 28},${y - 54}`} stroke={fill} strokeWidth={5} />
      {loose && (
        <circle cx={loose.x} cy={y - 53} r={loose.r} fill={loose.fill} stroke="var(--bg-surface-2)" strokeWidth={1.5} />
      )}
    </g>
  );
}

/** The same person twice: on a scale, and in the chair between springs, `seconds` after it was let go (null: still held). */
export function ScaleAndChair({
  setup,
  shown,
  seconds,
}: {
  setup: Setup;
  shown: WeighFigures;
  seconds: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const name = (key: string) => t(`experiments.weighinorbit.names.${key}`);
  const at = moment(shown, seconds ?? 0);
  const units = REACH / AMPLITUDE_M;
  const x = SCENE.middle + at.chair_m * units;
  const lead = (at.loose_m - at.chair_m) * units * LEAD;
  const loose = { x: x - 6 + lead, r: 2.5 + Math.sqrt(setup.loose_kg), fill: hue(LOOSE) };
  const clock = `${formatNumber(at.clock_s, 2, locale)} s`;
  const done = seconds !== null && seconds >= shown.run_s;
  const { scale, left, right, middle, rail, words } = SCENE;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.weighinorbit.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={scale} y={18} fontSize={12} textAnchor="middle" className="fill-current">
        {name("scale")}
      </text>
      <text x={middle} y={18} fontSize={12} textAnchor="middle" className="fill-current">
        {name("chair")}
      </text>
      <path d={`M${(scale + left) / 2 + 6},10 V${words + 4}`} stroke="currentColor" strokeWidth={0.5} opacity={0.4} />
      <Upright feet={setup.where === "orbit" ? rail - 28 : rail - 11} fill={hue(PERSON)} />
      <rect x={scale - 34} y={rail - 10} width={68} height={10} rx={3} fill="currentColor" />
      <path
        d={`M${left},${rail} H${right} M${left},${rail} V${rail - 40} M${right},${rail} V${rail - 40}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
      />
      <Spring from={left} to={x - HALF} />
      <Spring from={x + HALF} to={right} />
      <Chair x={x} fill={hue(PERSON)} loose={setup.loose_kg > 0 ? loose : null} />
      <path d={`M${middle},${rail + 4} V${rail + 20}`} stroke="currentColor" strokeDasharray="4 3" />
      <text x={scale} y={words} fontSize={14} fontWeight={600} textAnchor="middle" className="fill-current">
        {`${formatNumber(shown.scale_kg, 1, locale)} kg`}
      </text>
      <text x={middle} y={words} fontSize={14} fontWeight={600} textAnchor="middle" className="fill-current">
        {done ? `${clock} → ${formatNumber(shown.chair_kg, 1, locale)} kg` : clock}
      </text>
    </svg>
  );
}

/** The chart: its frame, and how far its axes go: kg, s. */
const CHART = { width: 340, height: 216, left: 34, right: 326, top: 30, base: 172, kg: 120, s: 2.4 };
/** The chair's curve, a point every 2 kg. */
const CURVE = Array.from({ length: CHART.kg / 2 + 1 }, (_, k) => 2 * k);

/** One swing over the mass: the curve the chair reads from, the prototype's weights, and this person once she is timed. */
export function SwingChart({ setup, shown, done }: { setup: Setup; shown: WeighFigures; done: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const x = (kg: number) => left + (kg / CHART.kg) * (right - left);
  const y = (s: number) => base - (s / CHART.s) * (base - top);
  const line = CURVE.map((kg) => `${x(kg).toFixed(1)},${y(periodS(CHAIR_KG + kg, STIFFNESS_N_M)).toFixed(1)}`).join(
    " ",
  );
  const [person, reads, swing] = [x(setup.person_kg), x(shown.chair_kg), y(shown.swing_s)];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.weighinorbit.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top - 6} V${base} H${right}`} fill="none" stroke="currentColor" />
      <polyline points={line} fill="none" stroke="currentColor" strokeWidth={1.5} />
      {CALIBRATION.map(([pounds, seconds]) => (
        <circle
          key={pounds}
          cx={x(pounds * POUND_KG)}
          cy={y(seconds / TIMED)}
          r={3}
          fill="var(--bg-surface-2)"
          stroke="currentColor"
          strokeWidth={1.5}
        />
      ))}
      {done && (
        <>
          <path
            d={`M${left},${swing} H${reads} V${base}`}
            fill="none"
            stroke={hue(PERSON)}
            strokeWidth={1.5}
            strokeDasharray="5 3"
          />
          <circle cx={person} cy={swing} r={5} fill={hue(PERSON)} />
        </>
      )}
      <text x={6} y={15} fontSize={11} className="fill-current">
        {t("experiments.weighinorbit.chart.swing")}
      </text>
      <text x={right} y={base + 34} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.weighinorbit.chart.mass")}
      </text>
      {[0, 1, 2].map((s) => (
        <text key={s} x={left - 6} y={y(s) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {formatNumber(s, 0, locale)}
        </text>
      ))}
      {[0, 50, 100].map((kg) => (
        <text key={kg} x={x(kg)} y={base + 17} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(kg, 0, locale)}
        </text>
      ))}
    </svg>
  );
}
