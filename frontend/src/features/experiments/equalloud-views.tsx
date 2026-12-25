/**
 * The drawings of "Equally loud is not equally strong": `ContoursView`, the lines of equal
 * loudness with the two tones on them, and `KnobChart`, how loud three tones stay as the knob is
 * turned down.
 */

import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  aWeightDb,
  contour,
  figures,
  HZ,
  PHON,
  REFERENCE_HZ,
  THRESHOLD_DB,
  type EqualloudFigures,
  type Knob,
} from "./simulate/equalloud";
import { STAGE, VIEW_FRAME } from "./stage";

const REFERENCE_HUE = 0;
const TONE_HUE = 1;
const WEIGHT_HUE = 2;

type Point = readonly [number, number];

/** The chart's frame: pitches across on a scale of equal ratios, decibels up. */
const VIEW = { width: 440, height: 336, left: 40, right: 406, top: 28, base: 288, low: -10, high: 120 } as const;
const TICKS_HZ = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000] as const;
const TICKS_DB = [0, 20, 40, 60, 80, 100, 120] as const;
const LINES_PHON = [20, 40, 60, 80] as const;

const [LOWEST, HIGHEST] = [HZ[0], HZ[HZ.length - 1]];
const hzX = (hz: number) => VIEW.left + (Math.log(hz / LOWEST) / Math.log(HIGHEST / LOWEST)) * (VIEW.right - VIEW.left);
const dbY = (db: number) => VIEW.base - ((db - VIEW.low) / (VIEW.high - VIEW.low)) * (VIEW.base - VIEW.top);

/** A smooth line through every point (Catmull and Rom's, as Bézier curves): between two of the
 *  standard's pitches only the drawing goes on, no number is read there. */
function smooth(points: readonly Point[]): string {
  const at = (i: number) => points[Math.min(points.length - 1, Math.max(0, i))];
  const spot = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  return points
    .map((p, i) => {
      if (i === 0) return `M${spot(p[0], p[1])}`;
      const [before, from, after] = [at(i - 2), at(i - 1), at(i + 1)];
      const first = spot(from[0] + (p[0] - before[0]) / 6, from[1] + (p[1] - before[1]) / 6);
      const second = spot(p[0] - (after[0] - from[0]) / 6, p[1] - (after[1] - from[1]) / 6);
      return `C${first} ${second} ${spot(p[0], p[1])}`;
    })
    .join("");
}

const lineOf = (levels: readonly Point[]) => smooth(levels.map(([hz, db]) => [hzX(hz), dbY(db)]));

const CONTOURS = LINES_PHON.map((phon) => ({ phon, levels: contour(phon) }));
const THRESHOLD_LINE = lineOf(HZ.map((hz, i) => [hz, THRESHOLD_DB[i]]));

/** The pitches, the decibels, and the area under the threshold of hearing. */
function Grid() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, top, base } = VIEW;
  return (
    <g fontSize={12} className="fill-current">
      <path d={`${THRESHOLD_LINE}V${base}H${left}Z`} opacity={0.1} />
      {TICKS_DB.map((db) => (
        <Fragment key={db}>
          <line x1={left} y1={dbY(db)} x2={right} y2={dbY(db)} stroke="currentColor" opacity={0.14} />
          <text x={left - 10} y={dbY(db) + 4} textAnchor="end">
            {formatNumber(db, 0, locale)}
          </text>
        </Fragment>
      ))}
      <text x={left - 10} y={top - 12} textAnchor="end">
        dB
      </text>
      {TICKS_HZ.map((hz) => (
        <Fragment key={hz}>
          <line x1={hzX(hz)} y1={base} x2={hzX(hz)} y2={base + 5} stroke="currentColor" />
          <text x={hzX(hz)} y={base + 19} textAnchor="middle">
            {hz}
          </text>
        </Fragment>
      ))}
      <text x={right} y={base + 38} textAnchor="end">
        {t("experiments.equalloud.chart.pitch")}
      </text>
      <text x={left + 6} y={dbY(-6)}>
        {t("experiments.equalloud.chart.unheard")}
      </text>
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
    </g>
  );
}

/** The standard's lines, 20 phon apart, and the threshold, dashed. */
function Contours() {
  const { right } = VIEW;
  const last = CONTOURS[CONTOURS.length - 1].levels;
  return (
    <g fill="none" stroke="currentColor" fontSize={11}>
      <path d={THRESHOLD_LINE} strokeWidth={1.4} strokeDasharray="4 4" />
      {CONTOURS.map(({ phon, levels }) => (
        <Fragment key={phon}>
          <path d={lineOf(levels)} strokeWidth={1.2} opacity={0.55} />
          <text
            x={436}
            y={dbY(levels[levels.length - 1][1]) + 4}
            textAnchor="end"
            className="fill-current"
            stroke="none"
          >
            {phon}
          </text>
        </Fragment>
      ))}
      <text x={438} y={dbY(last[last.length - 1][1]) - 14} textAnchor="end" className="fill-current" stroke="none">
        phon
      </text>
      <line x1={right} y1={VIEW.top} x2={right} y2={VIEW.base} strokeWidth={0.6} opacity={0.4} />
    </g>
  );
}

/** Both tones: hollow where they were, filled where they are; the bar is what the other one lacks. */
function Tones({ knob, shown }: { knob: Knob; shown: EqualloudFigures }) {
  const hue = useChartHue();
  const [x, reference] = [hzX(knob.hz), hzX(REFERENCE_HZ)];
  const [loud, quiet] = [dbY(knob.loud_phon), dbY(shown.quiet_phon)];
  const [mixed, now, needed] = [dbY(shown.mixed_db), dbY(shown.now_db), dbY(shown.needed_db)];
  return (
    <>
      <g stroke={hue(REFERENCE_HUE)} fill="none" strokeWidth={2}>
        <line x1={reference} y1={loud} x2={reference} y2={quiet} strokeWidth={1.6} />
        <circle cx={reference} cy={loud} r={5} />
        <circle cx={reference} cy={quiet} r={5.5} fill={hue(REFERENCE_HUE)} />
      </g>
      {knob.hz !== REFERENCE_HZ && (
        <g stroke={hue(TONE_HUE)} fill="none" strokeWidth={2}>
          <line x1={x} y1={needed} x2={x} y2={now} strokeWidth={9} opacity={0.4} />
          <line x1={x} y1={mixed} x2={x} y2={now} strokeWidth={1.6} />
          <rect x={x - 5} y={mixed - 5} width={10} height={10} />
          <rect x={x - 5.5} y={now - 5.5} width={11} height={11} fill={hue(TONE_HUE)} />
        </g>
      )}
    </>
  );
}

/**
 * The lines of equal loudness: pitch across, sound pressure level up. The line both tones would
 * have to stand on now to sound equally loud is drawn strong; on request the A-weighting,
 * turned over, through the 1000 Hz tone.
 */
export function ContoursView({
  knob,
  shown,
  weighting = false,
}: {
  knob: Knob;
  shown: EqualloudFigures;
  weighting?: boolean;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.equalloud.view")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Grid />
      <Contours />
      <path d={lineOf(contour(shown.quiet_phon))} fill="none" stroke={hue(REFERENCE_HUE)} strokeWidth={2.6} />
      {weighting && (
        <path
          d={lineOf(HZ.map((hz) => [hz, shown.quiet_phon - aWeightDb(hz)]))}
          fill="none"
          stroke={hue(WEIGHT_HUE)}
          strokeWidth={2}
          strokeDasharray="7 4"
        />
      )}
      <Tones knob={knob} shown={shown} />
    </svg>
  );
}

/** The trick's frame: how far the knob is turned down across, how loud the tone stays up. */
const KNOB = { width: 440, height: 250, left: 40, right: 420, top: 28, base: 200, loud: 80, most: 60 } as const;
/** Three tones, and where each one's name stands: beside its line, `dx` off it, at 30 phon. */
const KNOB_TONES = [
  { hz: 50, down: 30.5, dx: -20, anchor: "end" },
  { hz: 100, down: 35.7, dx: 8, anchor: "start" },
  { hz: REFERENCE_HZ, down: 50, dx: 8, anchor: "start" },
] as const;
const TICKS_DOWN = [0, 10, 20, 30, 40, 50, 60] as const;
const downX = (down: number) => KNOB.left + (down / KNOB.most) * (KNOB.right - KNOB.left);
const phonY = (phon: number) => KNOB.base - ((phon - PHON[0]) / (PHON[1] - PHON[0])) * (KNOB.base - KNOB.top);

/** Every whole decibel at which the tone still has a loudness level. */
const KNOB_LINES = KNOB_TONES.map((tone) => ({
  ...tone,
  points: Array.from({ length: KNOB.most + 1 }, (_, down) => ({
    down,
    now: figures({ hz: tone.hz, loud_phon: KNOB.loud, down_db: down }),
  }))
    .filter(({ now }) => now.heard === "heard")
    .map(({ down, now }) => `${downX(down).toFixed(1)},${phonY(now.phon).toFixed(1)}`)
    .join(" "),
}));

/** The same turn of the knob for all three, and the bass gone long before the middle. */
export function KnobChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, base } = KNOB;
  return (
    <svg
      viewBox={`0 0 ${KNOB.width} ${KNOB.height}`}
      role="img"
      aria-label={t("experiments.equalloud.view_knob")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} className="fill-current">
        {[20, 40, 60, 80].map((phon) => (
          <Fragment key={phon}>
            <line x1={left} y1={phonY(phon)} x2={right} y2={phonY(phon)} stroke="currentColor" opacity={0.14} />
            <text x={left - 10} y={phonY(phon) + 4} textAnchor="end">
              {phon}
            </text>
          </Fragment>
        ))}
        <text x={6} y={top - 12}>
          phon
        </text>
        {TICKS_DOWN.map((down) => (
          <text key={down} x={downX(down)} y={base + 18} textAnchor="middle">
            {down}
          </text>
        ))}
        <text x={right} y={base + 38} textAnchor="end">
          {t("experiments.equalloud.chart.down")}
        </text>
        <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
        {KNOB_LINES.map(({ hz, down, dx, anchor, points }) => (
          <Fragment key={hz}>
            <polyline
              points={points}
              fill="none"
              stroke={hue(hz === REFERENCE_HZ ? REFERENCE_HUE : TONE_HUE)}
              strokeWidth={hz === 100 ? 1.6 : 2.6}
            />
            <text x={downX(down) + dx} y={phonY(30)} textAnchor={anchor} fontWeight={600}>
              {`${hz} Hz`}
            </text>
          </Fragment>
        ))}
      </g>
    </svg>
  );
}
