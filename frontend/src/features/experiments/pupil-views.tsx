/**
 * The drawings of the pupil's page: `EyesView`, `CurveView`, `TrickView`.
 *
 * Apart from `pupil-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `pupil-sections.tsx` the
 * text below it, and this file the drawings. Every width and every curve is the
 * port's (`simulate/pupil.ts`); what the drawings add of their own is the eye
 * around the pupil, drawn to one scale with it.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BRIGHTEST, DARKEST, diameterMm, trolands, type Observer, type PupilFit } from "./simulate/pupil";
import { STAGE, VIEW_FRAME } from "./stage";

/** The two eyes from the front, in their own units: the iris `IRIS_MM` across
 *  at `IRIS_R`, so the pupil is drawn to the iris's scale. The iris's 12 mm is
 *  the drawing's choice, not the model's. */
const EYES = { width: 320, height: 160, left: 88, right: 232, y: 86 };
const IRIS_MM = 12;
const IRIS_R = 27;
const MM = IRIS_R / (IRIS_MM / 2);
const IRIS_HUE = 2;
const LIGHT_HUE = 3;
const ONE_HUE = 4;

const LOW = Math.log10(DARKEST);
const HIGH = Math.log10(BRIGHTEST);
/** How bright the light is drawn: naught at the darkest, one at the brightest. */
const brightness = (luminance: number) => (Math.log10(luminance) - LOW) / (HIGH - LOW);

/** One eye: the white, the iris and the pupil, `d` mm across. */
function Eye({ x, d, iris }: { x: number; d: number; iris: string }) {
  const y = EYES.y;
  const almond = `M${x - 62},${y} Q${x},${y - 46} ${x + 62},${y} Q${x},${y + 46} ${x - 62},${y}Z`;
  return (
    <g>
      <path d={almond} fill="#ffffff" fillOpacity={0.92} stroke="currentColor" strokeWidth={1.5} />
      <circle cx={x} cy={y} r={IRIS_R} fill={iris} />
      <circle cx={x} cy={y} r={IRIS_R} fill="none" stroke="#000000" strokeOpacity={0.35} />
      <circle cx={x} cy={y} r={(d / 2) * MM} fill="#000000" />
      <circle cx={x - 7} cy={y - 8} r={3} fill="#ffffff" fillOpacity={0.8} />
    </g>
  );
}

/** The lamp's light falling on an eye from above: a wash and three rays, as
 *  strong as the luminance is far up its decades. */
function Light({ x, strength, hue }: { x: number; strength: number; hue: string }) {
  const top = 6;
  return (
    <g aria-hidden>
      <ellipse cx={x} cy={EYES.y} rx={70} ry={44} fill={hue} fillOpacity={0.08 + 0.32 * strength} />
      {[-34, 0, 34].map((dx) => (
        <line
          key={dx}
          x1={x + dx * 0.4}
          y1={top}
          x2={x + dx}
          y2={EYES.y - 30}
          stroke={hue}
          strokeWidth={3}
          strokeOpacity={0.25 + 0.75 * strength}
          strokeLinecap="round"
        />
      ))}
    </g>
  );
}

/** Both eyes from the front, the pupils as wide as the port says; with one eye
 *  lit, the right one in the shade, its pupil as wide as the lit one's; a
 *  5 mm bar at the iris's scale. */
export function EyesView({ d, luminance, eyes }: { d: number; luminance: number; eyes: 1 | 2 }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const strength = Math.max(0, Math.min(1, brightness(luminance)));
  const v = (key: string) => t(`experiments.pupil.view.${key}`);
  return (
    <svg
      viewBox={`0 0 ${EYES.width} ${EYES.height}`}
      role="img"
      aria-label={t("experiments.pupil.view_eyes")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Light x={EYES.left} strength={strength} hue={hue(LIGHT_HUE)} />
      {eyes === 2 && <Light x={EYES.right} strength={strength} hue={hue(LIGHT_HUE)} />}
      <Eye x={EYES.left} d={d} iris={hue(IRIS_HUE)} />
      <Eye x={EYES.right} d={d} iris={hue(IRIS_HUE)} />
      {eyes === 1 && (
        <g>
          <rect
            x={EYES.right - 72}
            y={EYES.y - 52}
            width={144}
            height={104}
            rx={10}
            fill="#000000"
            fillOpacity={0.45}
          />
          <text x={EYES.right} y={EYES.y - 56} fontSize={10} textAnchor="middle" className="fill-current">
            {v("shade")}
          </text>
        </g>
      )}
      <text x={EYES.width / 2} y={EYES.height - 8} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.pupil.view.width", { d: formatNumber(d, 2, locale) })}
      </text>
      <line
        x1={12}
        y1={EYES.height - 22}
        x2={12 + 5 * MM}
        y2={EYES.height - 22}
        stroke="currentColor"
        strokeWidth={2}
      />
      <text x={12} y={EYES.height - 8} fontSize={9} className="fill-current">
        {v("scale")}
      </text>
    </svg>
  );
}

/** A chart's frame, in its own units, and its x: the luminance's decades. */
const CHART = { width: 320, height: 170, left: 30, right: 308, top: 14, base: 140 };
const xOf = (lg: number) => CHART.left + ((lg - LOW) / (HIGH - LOW)) * (CHART.right - CHART.left);
const DECADES = Array.from({ length: HIGH - LOW + 1 }, (_, i) => LOW + i);
/** Points along a curve: a tenth of a decade apart. */
const STEPS = Array.from({ length: (HIGH - LOW) * 10 + 1 }, (_, i) => LOW + i / 10);

function decadeLabel(lg: number): string {
  return lg === 0 ? "1" : `10${lg < 0 ? "⁻" : ""}${"⁰¹²³⁴⁵⁶⁷⁸⁹"[Math.abs(lg)]}`;
}

/** The decades along the foot, every other one named. */
function DecadeAxis({ label }: { label: string }) {
  return (
    <g>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {DECADES.map((lg) => (
        <g key={lg}>
          <line x1={xOf(lg)} y1={CHART.base} x2={xOf(lg)} y2={CHART.base + 3} stroke="currentColor" />
          {lg % 2 === 0 && (
            <text x={xOf(lg)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
              {decadeLabel(lg)}
            </text>
          )}
        </g>
      ))}
      <text x={CHART.right} y={CHART.height - 3} fontSize={9} textAnchor="end" className="fill-current">
        {label}
      </text>
    </g>
  );
}

const MOST_MM = 9;
const yMm = (d: number) => CHART.base - (d / MOST_MM) * (CHART.base - CHART.top);

/** The pupil's width over the luminance's decades, for the reader's age and
 *  field: with both eyes lit (solid) and one (dashed), the setting marked. */
export function CurveView({ observer, luminance }: { observer: Observer; luminance: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.pupil.curve.${key}`);
  const line = (eyes: 1 | 2) =>
    STEPS.map((lg) => `${xOf(lg).toFixed(1)},${yMm(diameterMm({ ...observer, eyes }, 10 ** lg)).toFixed(1)}`).join(" ");
  const d = diameterMm(observer, luminance);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.pupil.view_curve")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[2, 4, 6, 8].map((mm) => (
        <g key={mm}>
          <line x1={CHART.left} y1={yMm(mm)} x2={CHART.right} y2={yMm(mm)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={CHART.left - 4} y={yMm(mm) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {mm}
          </text>
        </g>
      ))}
      <polyline points={line(2)} fill="none" stroke={hue(IRIS_HUE)} strokeWidth={2.2} />
      <polyline points={line(1)} fill="none" stroke={hue(ONE_HUE)} strokeWidth={2} strokeDasharray="5 3" />
      <circle cx={xOf(Math.log10(luminance))} cy={yMm(d)} r={5} fill={hue(observer.eyes === 2 ? IRIS_HUE : ONE_HUE)} />
      <DecadeAxis label={c("axis_l")} />
      <text x={CHART.left} y={CHART.top - 4} fontSize={9} className="fill-current">
        {c("axis_d")}
      </text>
      <text x={CHART.right} y={CHART.top + 8} fontSize={9} textAnchor="end" fill={hue(IRIS_HUE)}>
        {c("both")}
      </text>
      <text x={CHART.right} y={CHART.top + 20} fontSize={9} textAnchor="end" fill={hue(ONE_HUE)}>
        {c("one")}
      </text>
    </svg>
  );
}

/** The trick's eye: Figure 19's, 30 years, a 60° field, both eyes lit. */
export const TRICK_OBSERVER: Observer = { age_years: 30, field_deg: 60, eyes: 2 };
const LG_T = { low: -3, high: 6 };
const yLg = (lg: number) => CHART.base - ((lg - LG_T.low) / (LG_T.high - LG_T.low)) * (CHART.base - CHART.top);

/** The trick: the retina's light (trolands) over the luminance, both in
 *  decades, for the trick's eye; dotted, the port's straight line through it
 *  (Figure 19's), its slope named; dashed, a pupil that stayed as wide as at
 *  night; between them at noon, what the pupil takes away. */
export function TrickView({ span, line }: { span: number; line: PupilFit }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.pupil.trick.${key}`);
  const widest = diameterMm(TRICK_OBSERVER, DARKEST);
  const lgT = (lg: number, d: number) => Math.log10(trolands(10 ** lg, d));
  const curve = STEPS.map(
    (lg) => `${xOf(lg).toFixed(1)},${yLg(lgT(lg, diameterMm(TRICK_OBSERVER, 10 ** lg))).toFixed(1)}`,
  ).join(" ");
  const top = { fixed: yLg(lgT(HIGH, widest)), real: yLg(lgT(HIGH, diameterMm(TRICK_OBSERVER, BRIGHTEST))) };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.pupil.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[-2, 0, 2, 4, 6].map((lg) => (
        <g key={lg}>
          <line x1={CHART.left} y1={yLg(lg)} x2={CHART.right} y2={yLg(lg)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={CHART.left - 4} y={yLg(lg) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {decadeLabel(lg)}
          </text>
        </g>
      ))}
      <line
        x1={xOf(LOW)}
        y1={yLg(lgT(LOW, widest))}
        x2={xOf(HIGH)}
        y2={top.fixed}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <polyline points={curve} fill="none" stroke={hue(IRIS_HUE)} strokeWidth={2.2} />
      <line
        x1={xOf(LOW)}
        y1={yLg(line.intercept + line.slope * LOW)}
        x2={xOf(HIGH)}
        y2={yLg(line.intercept + line.slope * HIGH)}
        stroke={hue(LIGHT_HUE)}
        strokeWidth={1.6}
        strokeDasharray="1.5 3"
      />
      <text x={xOf(0.6)} y={yLg(line.intercept + line.slope * 0.6) + 16} fontSize={9} fill={hue(LIGHT_HUE)}>
        {t("experiments.pupil.trick.line", { s: formatNumber(line.slope, 3, locale) })}
      </text>
      <line x1={xOf(HIGH) - 6} y1={top.fixed} x2={xOf(HIGH) - 6} y2={top.real} stroke={hue(ONE_HUE)} strokeWidth={3} />
      <text x={xOf(HIGH) - 12} y={top.fixed - 3} fontSize={9} textAnchor="end" fill={hue(ONE_HUE)}>
        {t("experiments.pupil.trick.gap", { k: formatNumber(span, 1, locale) })}
      </text>
      <DecadeAxis label={c("axis_l")} />
      <text x={CHART.left} y={CHART.top - 4} fontSize={9} className="fill-current">
        {c("axis_t")}
      </text>
    </svg>
  );
}
