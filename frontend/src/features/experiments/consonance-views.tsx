/**
 * The drawings of the page of the octave that melts together: `PartialsView`, `ToneCurves`.
 *
 * Apart from `consonance-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `consonance-sections.tsx` the text below it. Every number
 * drawn is the port's (`simulate/consonance.ts`).
 */

import { useMemo, useRef, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CENTS,
  curve as curveOf,
  roughness,
  STEP_CENTS,
  strengths,
  TONES,
  type ConsonanceFigures,
  type Curve,
  type Dip,
  type Setup,
  type Tone,
} from "./simulate/consonance";
import { STAGE, VIEW_FRAME } from "./stage";

const LOWER_HUE = 0;
const UPPER_HUE = 2;
const CURVE_HUE = 1;

/** The two combs, an octave `octave` units wide: the higher note's teeth hang, the lower one's stand, and
 *  between their tips lies the band where two partials are seen to grate or to meet. */
const COMB = { left: 16, octave: 88, tooth: 36, upper: 31, lower: 117, band: 69, bandHeight: 10 } as const;
/** The curve under them: naught at `base`, the roughest place at `top`. */
const PLOT = { left: 16, right: 406, top: 170, base: 274 } as const;
const VIEW = { width: 420, height: 326 } as const;
/** A pair is drawn at full strength from this share of the curve's roughest place on. */
const FULL = 0.2;
/** Two partials are drawn as met if they are this close, in units: less than a line's width. */
const MET = 0.1;

const SPAN = CENTS[1] - CENTS[0];
const TICKS = [0, 200, 400, 600, 800, 1000, 1200] as const;

const combX = (multiple: number) => COMB.left + COMB.octave * Math.log2(multiple);
const plotX = (cents: number) => PLOT.left + ((PLOT.right - PLOT.left) * (cents - CENTS[0])) / SPAN;

/** The curve's points, the dips' own places among the even steps: their tips would be cut off otherwise. */
function linePoints(c: Curve, top: number, base: number): string {
  const even = c.values.map((value, i) => ({ cents: i * STEP_CENTS, share: value / c.worst }));
  return [...even, ...c.dips]
    .sort((a, b) => a.cents - b.cents)
    .map(({ cents, share }) => `${plotX(cents).toFixed(1)},${(base - share * (base - top)).toFixed(1)}`)
    .join(" ");
}

/** How a dip is written: as a ratio where the partials are whole multiples, else in cents. */
const dipName = (tone: Tone, dip: Dip) =>
  tone === "harmonic" ? `${dip.lower}:${dip.upper}` : String(Math.round(dip.cents));

/** Each dip where partials meet: a line down from it and its name under the axis. */
function DipMarks({ tone, dips, top, base }: { tone: Tone; dips: readonly Dip[]; top: number; base: number }) {
  return (
    <>
      {dips
        .filter((dip) => dip.lower > 0)
        .map((dip) => {
          const x = plotX(dip.cents);
          return (
            <g key={dip.cents}>
              <line
                x1={x}
                x2={x}
                y1={base - dip.share * (base - top)}
                y2={base + 4}
                stroke="currentColor"
                strokeOpacity={0.6}
                strokeDasharray="2 2"
              />
              <text x={x} y={base + 14} fontSize={10} textAnchor="middle" className="fill-current font-medium">
                {dipName(tone, dip)}
              </text>
            </g>
          );
        })}
    </>
  );
}

/** One note's partials, numbered, each as long as it is strong. */
function Comb({ tone, ratio, hangs }: { tone: Tone; ratio: number; hangs: boolean }) {
  const hue = useChartHue();
  const base = hangs ? COMB.upper : COMB.lower;
  const levels = strengths(tone);
  return (
    <g>
      <line x1={COMB.left} x2={PLOT.right} y1={base} y2={base} stroke="currentColor" strokeOpacity={0.3} />
      {TONES[tone].map((multiple, i) => {
        const x = combX(multiple * ratio);
        return (
          <g key={multiple}>
            <line
              x1={x}
              x2={x}
              y1={base}
              y2={base + (hangs ? 1 : -1) * COMB.tooth * levels[i]}
              stroke={hue(hangs ? UPPER_HUE : LOWER_HUE)}
              strokeWidth={3}
            />
            <text x={x} y={hangs ? base - 4 : base + 12} fontSize={10} textAnchor="middle" className="fill-current">
              {i + 1}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** Between the combs: a bar across two partials that grate, the darker the more; a ring where two meet. */
function Between({ tone, shown }: { tone: Tone; shown: ConsonanceFigures }) {
  const hue = useChartHue();
  const parts = TONES[tone];
  const pairs = shown.across.flatMap((row, i) =>
    row.map((rough, j) => ({ key: `${i}-${j}`, rough, a: combX(parts[i]), b: combX(parts[j] * shown.ratio) })),
  );
  return (
    <g>
      {pairs
        .filter(({ rough }) => rough > 0.01)
        .map(({ key, rough, a, b }) => (
          <rect
            key={key}
            x={Math.min(a, b)}
            y={COMB.band}
            width={Math.max(1.5, Math.abs(b - a))}
            height={COMB.bandHeight}
            fill={hue(CURVE_HUE)}
            fillOpacity={Math.min(1, rough / FULL)}
          />
        ))}
      {pairs
        .filter(({ a, b }) => Math.abs(b - a) < MET)
        .map(({ key, a }) => (
          <circle
            key={key}
            cx={a}
            cy={COMB.band + COMB.bandHeight / 2}
            r={4.5}
            fill="var(--bg-surface-2)"
            stroke="currentColor"
            strokeWidth={2}
          />
        ))}
    </g>
  );
}

/** The roughness over the interval, its dips named, and where the reader stands. */
function CurvePanel({ setup, curve, shown }: { setup: Setup; curve: Curve; shown: ConsonanceFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const points = useMemo(() => linePoints(curve, PLOT.top, PLOT.base), [curve]);
  const x = plotX(setup.cents);
  return (
    <g>
      <text x={PLOT.left} y={PLOT.top - 10} fontSize={10.5} className="fill-current">
        {t("experiments.consonance.view.rough")}
      </text>
      <text x={PLOT.right} y={PLOT.top - 10} fontSize={10.5} textAnchor="end" className="fill-current">
        100 %
      </text>
      <line x1={PLOT.left} x2={PLOT.right} y1={PLOT.top} y2={PLOT.top} stroke="currentColor" strokeOpacity={0.2} />
      <line x1={PLOT.left} x2={PLOT.right} y1={PLOT.base} y2={PLOT.base} stroke="currentColor" />
      <polyline points={points} fill="none" stroke={hue(CURVE_HUE)} strokeWidth={2} strokeLinejoin="round" />
      <DipMarks tone={setup.tone} dips={curve.dips} top={PLOT.top} base={PLOT.base} />
      {TICKS.map((cents) => (
        <text
          key={cents}
          x={plotX(cents)}
          y={PLOT.base + 28}
          fontSize={9.5}
          textAnchor="middle"
          className="fill-current opacity-70"
        >
          {cents}
        </text>
      ))}
      <text x={VIEW.width / 2} y={PLOT.base + 43} fontSize={10.5} textAnchor="middle" className="fill-current">
        {t("experiments.consonance.view.axis")}
      </text>
      <line x1={x} x2={x} y1={PLOT.top - 6} y2={PLOT.base} stroke="currentColor" strokeWidth={1.5} />
      <circle
        cx={x}
        cy={PLOT.base - shown.share * (PLOT.base - PLOT.top)}
        r={5}
        fill={hue(UPPER_HUE)}
        stroke="currentColor"
      />
    </g>
  );
}

/**
 * The partials of both notes above, the roughness over the interval below. Given
 * `onCents`, a finger on the curve sets the interval.
 */
export function PartialsView({
  setup,
  curve,
  shown,
  onCents,
}: {
  setup: Setup;
  curve: Curve;
  shown: ConsonanceFigures;
  onCents?: (cents: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const svg = useRef<SVGSVGElement>(null);
  const held = useRef(false);
  const set = (e: PointerEvent<SVGElement>) => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    if (!p || !onCents) return;
    const cents = CENTS[0] + (SPAN * (p[0] - PLOT.left)) / (PLOT.right - PLOT.left);
    onCents(Math.min(CENTS[1], Math.max(CENTS[0], Math.round(cents))));
  };
  const name = (key: "higher" | "lower", hz: number) =>
    t(`experiments.consonance.view.${key}`, { hz: formatNumber(hz, 0, locale) });
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role={onCents ? "group" : "img"}
      aria-label={t("experiments.consonance.view_partials")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
      onPointerMove={(e) => held.current && set(e)}
      onPointerUp={() => (held.current = false)}
      onPointerCancel={() => (held.current = false)}
    >
      <text x={COMB.left} y={13} fontSize={10.5} className="fill-current">
        {name("higher", shown.upper_hz)}
      </text>
      <Comb tone={setup.tone} ratio={shown.ratio} hangs />
      <Between tone={setup.tone} shown={shown} />
      <Comb tone={setup.tone} ratio={1} hangs={false} />
      <text x={COMB.left} y={143} fontSize={10.5} className="fill-current">
        {name("lower", setup.lower_hz)}
      </text>
      <g
        ref={onCents ? holdTouch : undefined}
        className={onCents ? "cursor-ew-resize" : undefined}
        onPointerDown={(e) => {
          if (!onCents) return;
          svg.current?.setPointerCapture?.(e.pointerId);
          held.current = true;
          set(e);
        }}
      >
        <rect x={0} y={150} width={VIEW.width} height={VIEW.height - 150} fill="transparent" />
        <CurvePanel setup={setup} curve={curve} shown={shown} />
      </g>
    </svg>
  );
}

/** The trick's rows: three tones on the same lower note, each with its own curve. */
const ROWS = { tones: ["harmonic", "stretched", "bar"], top: 18, step: 104, plot: 10, base: 74, height: 322 } as const;
const OCTAVE = 1200;

/** Three kinds of tone over the same intervals: the calm places move with the partials. */
export function ToneCurves({ lowerHz }: { lowerHz: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      ROWS.tones.map((tone, i) => {
        const curve = curveOf(tone, lowerHz);
        const y = ROWS.top + i * ROWS.step;
        const octave = roughness(tone, OCTAVE, lowerHz) / curve.worst;
        return { tone, curve, y, octave, points: linePoints(curve, y + ROWS.plot, y + ROWS.base) };
      }),
    [lowerHz],
  );
  const x = plotX(OCTAVE);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${ROWS.height}`}
      role="img"
      aria-label={t("experiments.consonance.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ tone, curve, y, octave, points }) => (
        <g key={tone}>
          <text x={PLOT.left} y={y} fontSize={11.5} className="fill-current">
            {t(`experiments.consonance.play.tone_${tone}`)}
          </text>
          <text x={PLOT.right} y={y} fontSize={11.5} textAnchor="end" className="fill-current">
            {t("experiments.consonance.trick.octave", { n: formatNumber(100 * octave, 1, locale) })}
          </text>
          <line x1={x} x2={x} y1={y + ROWS.plot - 4} y2={y + ROWS.base} stroke="currentColor" strokeWidth={1.5} />
          <line x1={PLOT.left} x2={PLOT.right} y1={y + ROWS.base} y2={y + ROWS.base} stroke="currentColor" />
          <polyline points={points} fill="none" stroke={hue(CURVE_HUE)} strokeWidth={2} strokeLinejoin="round" />
          <DipMarks tone={tone} dips={curve.dips} top={y + ROWS.plot} base={y + ROWS.base} />
        </g>
      ))}
    </svg>
  );
}
