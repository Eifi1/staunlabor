/**
 * The drawings of the hearing page: `ListenersView` (six people from 20 to 70, below them the highest tone each age hears and
 * the tone that climbs) and `NeededChart` (how strong a tone must be, over its pitch, at 20, 40 and 60). The page
 * (`hearingage-page.tsx`) holds the state and the play, `hearingage-sections.tsx` the text below it. Every number drawn is the
 * port's (`simulate/hearingage.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  AGES,
  edgeHz,
  FIRST_AGE,
  LAST_AGE,
  neededDb,
  PITCHES_HZ,
  type HearingFigures,
  type Tone,
} from "./simulate/hearingage";
import { STAGE, VIEW_FRAME } from "./stage";

const TONE_HUE = 1;
const HEARD_HUE = 2;
const LOWEST_HZ = PITCHES_HZ[0];
const HIGHEST_HZ = PITCHES_HZ[PITCHES_HZ.length - 1];
/** An octave from one to the next, both drawings' ticks. */
const OCTAVES = [1000, 2000, 4000, 8000, 16000];
/** How far up from 1000 to 16 000 Hz a pitch is, 0 to 1, by its logarithm. */
const climbed = (hz: number) => Math.log(hz / LOWEST_HZ) / Math.log(HIGHEST_HZ / LOWEST_HZ);

const SCENE = { width: 360, height: 300, left: 54, right: 344, top: 76, base: 260, heads: 26 };
const ageX = (age: number) =>
  SCENE.left + ((age - FIRST_AGE) / (LAST_AGE + 2 - FIRST_AGE)) * (SCENE.right - SCENE.left);
const pitchY = (hz: number) => SCENE.base - climbed(hz) * (SCENE.base - SCENE.top);
const YEARS = Array.from({ length: LAST_AGE - FIRST_AGE + 1 }, (_, k) => FIRST_AGE + k);

/** One of the six: with waves at the ear while the tone is heard, pale and without once it is not. */
function Listener({ age, hears }: { age: number; hears: boolean }) {
  const hue = useChartHue();
  const locale = useLocale();
  const x = ageX(age);
  return (
    <g>
      <g fill="currentColor" fillOpacity={hears ? 0.85 : 0.15} stroke="currentColor" strokeWidth={1}>
        <circle cx={x} cy={SCENE.heads - 8} r={7.5} />
        <path d={`M${x - 12},${SCENE.heads + 15} a12,12 0 0 1 24,0 Z`} />
      </g>
      {hears && (
        <g fill="none" stroke={hue(TONE_HUE)} strokeWidth={1.8} strokeLinecap="round">
          <path d={`M${x + 11},${SCENE.heads - 13} a7,7 0 0 1 0,10`} />
          <path d={`M${x + 15},${SCENE.heads - 17} a12,12 0 0 1 0,18`} />
        </g>
      )}
      <text x={x} y={SCENE.heads + 31} fontSize={12} textAnchor="middle" className="fill-current">
        {formatNumber(age, 0, locale)}
      </text>
    </g>
  );
}

/** The pitch's axis on the left, an octave a line. */
function PitchAxis() {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <g fontSize={11} className="fill-current">
      {OCTAVES.map((hz) => (
        <g key={hz}>
          <line
            x1={SCENE.left}
            y1={pitchY(hz)}
            x2={SCENE.right}
            y2={pitchY(hz)}
            stroke="currentColor"
            strokeOpacity={hz === LOWEST_HZ ? 1 : 0.25}
          />
          <text x={SCENE.left - 6} y={pitchY(hz) + 4} textAnchor="end">
            {formatNumber(hz, 0, locale)}
          </text>
        </g>
      ))}
      <text x={SCENE.left - 6} y={SCENE.base + 18} textAnchor="end">
        Hz
      </text>
      <text x={SCENE.right} y={SCENE.base + 18} textAnchor="end">
        {t("experiments.hearingage.scene.age")}
      </text>
    </g>
  );
}

/** Six listeners, the ages' upper end of hearing as a filled edge, and the tone at its height, broken where it is not heard. */
export function ListenersView({ tone, shown }: { tone: Tone; shown: HearingFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const edge = YEARS.map(
    (age) => `${ageX(age).toFixed(1)},${pitchY(edgeHz(tone.level_db, age, tone.ears)).toFixed(1)}`,
  ).join(" ");
  const y = pitchY(tone.hz);
  const until = ageX(shown.last_age ?? FIRST_AGE);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.hearingage.view")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={`${ageX(FIRST_AGE)},${SCENE.base} ${edge} ${ageX(LAST_AGE)},${SCENE.base}`}
        fill={hue(HEARD_HUE)}
        fillOpacity={0.2}
      />
      <PitchAxis />
      <polyline points={edge} fill="none" stroke={hue(HEARD_HUE)} strokeWidth={2.4} />
      <line x1={until} y1={y} x2={SCENE.right} y2={y} stroke={hue(TONE_HUE)} strokeWidth={1.4} strokeDasharray="2 5" />
      {shown.last_age !== null && (
        <>
          <line x1={SCENE.left} y1={y} x2={until} y2={y} stroke={hue(TONE_HUE)} strokeWidth={3} />
          <circle cx={until} cy={y} r={4.5} fill={hue(TONE_HUE)} />
        </>
      )}
      {AGES.map((age, k) => (
        <Listener key={age} age={age} hears={shown.hears[k]} />
      ))}
    </svg>
  );
}

const CHART = { width: 360, height: 236, left: 42, right: 300, top: 38, base: 188, lowest: -10, highest: 100 };
/** The strength the trick's sentences speak of, dB. */
const TRICK_DB = 60;
const CURVES = [
  { age: 20, dash: undefined, hue: 2 },
  { age: 40, dash: "8 4", hue: 0 },
  { age: 60, dash: "2 4", hue: 4 },
] as const;
const SAMPLES = Array.from({ length: 161 }, (_, k) =>
  // The last one is the end itself, not a rounding beyond it.
  k === 160 ? HIGHEST_HZ : LOWEST_HZ * (HIGHEST_HZ / LOWEST_HZ) ** (k / 160),
);
const chartX = (hz: number) => CHART.left + climbed(hz) * (CHART.right - CHART.left);
const chartY = (db: number) =>
  CHART.base - ((db - CHART.lowest) / (CHART.highest - CHART.lowest)) * (CHART.base - CHART.top);

/** One age's threshold over the pitch, as far as the drawing reaches, its age at the end and a dot where it meets 60 dB. */
function Threshold({ age, dash, hue: number }: (typeof CURVES)[number]) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const points = SAMPLES.map((hz) => [hz, neededDb(hz, age, "men")] as const).filter(([, db]) => db <= CHART.highest);
  const [lastHz, lastDb] = points[points.length - 1];
  const leaves = lastHz < HIGHEST_HZ;
  const meets = edgeHz(TRICK_DB, age, "men");
  return (
    <>
      <polyline
        points={points.map(([hz, db]) => `${chartX(hz).toFixed(1)},${chartY(db).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(number)}
        strokeWidth={2.2}
        strokeDasharray={dash}
      />
      {meets < HIGHEST_HZ && <circle cx={chartX(meets)} cy={chartY(TRICK_DB)} r={4} fill={hue(number)} />}
      <text
        x={leaves ? chartX(lastHz) : chartX(lastHz) + 5}
        y={leaves ? CHART.top - 6 : chartY(lastDb) + 4}
        fontSize={11}
        textAnchor={leaves ? "middle" : "start"}
        className="fill-current"
      >
        {t("experiments.hearingage.chart.age", { age: formatNumber(age, 0, locale) })}
      </text>
    </>
  );
}

/** How strong a tone must be to be heard, over its pitch, at three ages, and the page's 60 dB across. */
export function NeededChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.hearingage.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={11} className="fill-current">
        {[0, 20, 40, 60, 80, 100].map((db) => (
          <g key={db}>
            <line
              x1={CHART.left}
              y1={chartY(db)}
              x2={CHART.right}
              y2={chartY(db)}
              stroke="currentColor"
              strokeOpacity={db === TRICK_DB ? 0.9 : 0.2}
              strokeWidth={db === TRICK_DB ? 1.6 : 1}
            />
            <text x={CHART.left - 6} y={chartY(db) + 4} textAnchor="end">
              {formatNumber(db, 0, locale)}
            </text>
          </g>
        ))}
        <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
        {OCTAVES.map((hz) => (
          <g key={hz}>
            <line x1={chartX(hz)} y1={CHART.base} x2={chartX(hz)} y2={CHART.base + 4} stroke="currentColor" />
            <text x={chartX(hz)} y={CHART.base + 16} textAnchor="middle">
              {formatNumber(hz, 0, locale)}
            </text>
          </g>
        ))}
        <text x={6} y={14}>
          {t("experiments.hearingage.chart.needed")}
        </text>
        <text x={CHART.right + 18} y={CHART.height - 8} textAnchor="end">
          {t("experiments.hearingage.chart.pitch")}
        </text>
      </g>
      {CURVES.map((curve) => (
        <Threshold key={curve.age} {...curve} />
      ))}
    </svg>
  );
}
