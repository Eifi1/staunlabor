/**
 * The drawings of the bottle organ's page: `OrganView`, `ToneChart`, `TrickView`.
 *
 * Apart from `bottles-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `bottles-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/bottles.ts`); each view's own comment says what it shows.
 */

import { useId, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { bodyHM, failsShare, formulaHz, neckHz, note, toneHz, type Bottle } from "./simulate/bottles";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 0;
const TONE_HUE = 1;
const FORMULA_HUE = 3;

/** The row of eight in its own units: the slots across, the bottles' foot, the labels under it. */
const ORGAN = { width: 640, height: 304, side: 16, top: 22, base: 234, note: 258, share: 282 };
/** How wide a bottle may be drawn, as a share of its slot. */
const FILL_SLOT = 0.8;
const SLOTS = 8;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The twelve notes' names, as the reader's language writes them (the organ pipes' list). */
export function useNoteNames(): (hz: number) => string {
  const { t } = useTranslation();
  const names = t("experiments.pipes.notes")
    .split(",")
    .map((name) => name.trim());
  return (hz: number) => {
    const n = note(hz);
    return `${names[n.key]}${n.octave}`;
  };
}

/** A whole number of cents with its sign, the site's minus. */
export function signedCents(cents: number, locale: string): string {
  const rounded = Math.round(cents);
  return rounded > 0 ? `+${formatNumber(rounded, 0, locale)}` : formatNumber(rounded === 0 ? 0 : rounded, 0, locale);
}

/** The bottles' scale in the row: px a metre, the same both ways, so the bottle is drawn to scale. */
function organScale(b: Bottle): number {
  const slot = (ORGAN.width - 2 * ORGAN.side) / SLOTS;
  const tall = bodyHM(b) + b.neck_l_m;
  return Math.min((slot * FILL_SLOT) / b.body_d_m, (ORGAN.base - ORGAN.top - 14) / tall);
}

/** One bottle's outline: a cylinder body, rounded at its foot and shoulder (drawn only), and its neck. */
function outline(cx: number, b: Bottle, s: number): string {
  const half = (b.body_d_m * s) / 2;
  const neck = Math.max(1.5, (b.neck_d_m * s) / 2);
  const body = bodyHM(b) * s;
  const top = ORGAN.base - body;
  const mouth = top - b.neck_l_m * s;
  const r = Math.min(half - neck, body / 3, 12);
  const foot = Math.min(6, half / 2);
  return [
    `M ${cx - neck} ${mouth}`,
    `L ${cx - neck} ${top}`,
    `L ${cx - half + r} ${top}`,
    `Q ${cx - half} ${top} ${cx - half} ${top + r}`,
    `L ${cx - half} ${ORGAN.base - foot}`,
    `Q ${cx - half} ${ORGAN.base} ${cx - half + foot} ${ORGAN.base}`,
    `L ${cx + half - foot} ${ORGAN.base}`,
    `Q ${cx + half} ${ORGAN.base} ${cx + half} ${ORGAN.base - foot}`,
    `L ${cx + half} ${top + r}`,
    `Q ${cx + half} ${top} ${cx + half - r} ${top}`,
    `L ${cx + neck} ${top}`,
    `L ${cx + neck} ${mouth}`,
  ].join(" ");
}

/** The breath across the mouth of the bottle being blown: three short strokes. */
function Breath({ cx, mouth, hue }: { cx: number; mouth: number; hue: string }) {
  return (
    <g stroke={hue} strokeWidth={2} fill="none" strokeLinecap="round">
      {[0, 5, 10].map((dy) => (
        <path key={dy} d={`M ${cx - 26} ${mouth - 4 - dy} q 13 -5 26 0 t 22 0`} strokeOpacity={1 - dy / 16} />
      ))}
    </g>
  );
}

/**
 * The eight bottles in a row, to scale, each filled to its share with water;
 * under each its tone's note and how far the water fills it. The chosen
 * bottle's outline in colour, the one being blown with the breath across its
 * mouth. Given `onBlow`, each bottle is a button that blows it.
 */
export function OrganView({
  bottle: b,
  shares,
  slot,
  sounding,
  onBlow,
}: {
  bottle: Bottle;
  shares: readonly number[];
  slot: number;
  sounding: number | null;
  onBlow?: (slot: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const named = useNoteNames();
  const clip = useId();
  const s = organScale(b);
  const width = (ORGAN.width - 2 * ORGAN.side) / SLOTS;
  const body = bodyHM(b) * s;
  const mouth = ORGAN.base - body - b.neck_l_m * s;
  const key = (k: number) => (e: KeyboardEvent<SVGGElement>) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onBlow?.(k);
  };
  return (
    <svg
      viewBox={`0 0 ${ORGAN.width} ${ORGAN.height}`}
      role={onBlow ? "group" : "img"}
      aria-label={t("experiments.bottles.view_organ")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <line x1={8} y1={ORGAN.base + 0.5} x2={ORGAN.width - 8} y2={ORGAN.base + 0.5} stroke="currentColor" />
      {shares.map((share, k) => {
        const cx = ORGAN.side + width * (k + 0.5);
        const path = outline(cx, b, s);
        const hz = toneHz(b, share);
        const chosen = k === slot;
        const level = ORGAN.base - share * body;
        return (
          <g
            key={k}
            role={onBlow ? "button" : undefined}
            tabIndex={onBlow ? 0 : undefined}
            aria-label={onBlow ? t("experiments.bottles.play.blow", { n: String(k + 1) }) : undefined}
            className={onBlow ? "cursor-pointer" : undefined}
            onClick={onBlow ? () => onBlow(k) : undefined}
            onKeyDown={onBlow ? key(k) : undefined}
          >
            <rect x={cx - width / 2} y={ORGAN.top - 16} width={width} height={ORGAN.height} fill="transparent" />
            <clipPath id={`${clip}-${k}`}>
              <path d={path} />
            </clipPath>
            <rect
              x={cx - width / 2}
              y={level}
              width={width}
              height={ORGAN.base - level}
              fill={hue(WATER_HUE)}
              fillOpacity={0.45}
              clipPath={`url(#${clip}-${k})`}
            />
            <path
              d={path}
              fill="none"
              stroke={chosen ? hue(TONE_HUE) : "currentColor"}
              strokeWidth={chosen ? 3 : 1.6}
              strokeLinejoin="round"
            />
            {sounding === k && <Breath cx={cx} mouth={mouth} hue={hue(TONE_HUE)} />}
            <text x={cx} y={ORGAN.note} fontSize={19} textAnchor="middle" className="fill-current">
              {named(hz)}
            </text>
            <text x={cx} y={ORGAN.share} fontSize={15} textAnchor="middle" className="fill-current" opacity={0.75}>
              {`${formatNumber(100 * share, share > 0 && share < 0.995 ? 1 : 0, locale)} %`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The chart's frame: the water's share across, the tone up on a log scale. */
const CHART = { width: 320, height: 200, left: 38, right: 304, top: 12, base: 168 };
const POINTS = 120;

/** Round tones for the chart's ticks between `low` and `high`. */
function ticksHz(low: number, high: number): number[] {
  const all = [50, 100, 200, 500, 1000, 2000, 5000];
  return all.filter((hz) => hz >= low && hz <= high);
}

/**
 * The tone over how full the bottle is: the page's (solid), Helmholtz's
 * formula (dashed, running off the top as the air runs out), the neck alone
 * as a pipe closed by the water (dotted); a line where the formula turns 5 %
 * high; the eight bottles as dots, the chosen one ringed.
 */
export function ToneChart({ bottle: b, shares, slot }: { bottle: Bottle; shares: readonly number[]; slot: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.bottles.chart.${key}`);
  const low = toneHz(b, 0) / 1.25;
  const high = neckHz(b) * 1.3;
  const x = (share: number) => CHART.left + share * (CHART.right - CHART.left);
  const y = (hz: number) =>
    CHART.base - (Math.log(clamp(hz, low, high) / low) / Math.log(high / low)) * (CHART.base - CHART.top);
  const along = Array.from({ length: POINTS + 1 }, (_, i) => 1 - (1 - i / POINTS) ** 2);
  const model = along.map((s) => `${x(s).toFixed(1)},${y(toneHz(b, s)).toFixed(1)}`).join(" ");
  const formula = along
    .filter((s) => s < 1 && formulaHz(b, s) <= high)
    .map((s) => `${x(s).toFixed(1)},${y(formulaHz(b, s)).toFixed(1)}`)
    .join(" ");
  const fails = failsShare(b);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.bottles.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line
        x1={CHART.left}
        y1={y(neckHz(b))}
        x2={CHART.right}
        y2={y(neckHz(b))}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="1 3"
      />
      <text x={CHART.left + 4} y={y(neckHz(b)) - 4} fontSize={9} className="fill-current">
        {c("neck_line")}
      </text>
      {fails > 0 && (
        <>
          <line
            x1={x(fails)}
            y1={CHART.top}
            x2={x(fails)}
            y2={CHART.base}
            stroke={hue(FORMULA_HUE)}
            strokeOpacity={0.5}
            strokeDasharray="2 3"
          />
          <text x={x(fails) - 3} y={CHART.base - 6} fontSize={9} textAnchor="end" fill={hue(FORMULA_HUE)}>
            {c("fails_line")}
          </text>
        </>
      )}
      <polyline points={formula} fill="none" stroke={hue(FORMULA_HUE)} strokeWidth={1.6} strokeDasharray="5 3" />
      <polyline points={model} fill="none" stroke={hue(TONE_HUE)} strokeWidth={2} />
      {shares.map((share, k) => (
        <circle
          key={k}
          cx={x(share)}
          cy={y(toneHz(b, share))}
          r={k === slot ? 5 : 3}
          fill={k === slot ? "none" : hue(TONE_HUE)}
          stroke={hue(TONE_HUE)}
          strokeWidth={k === slot ? 2 : 0}
        />
      ))}
      {[0, 0.25, 0.5, 0.75, 1].map((s) => (
        <text key={s} x={x(s)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {`${100 * s}`}
        </text>
      ))}
      {ticksHz(low, high).map((hz) => (
        <text key={hz} x={CHART.left - 4} y={y(hz) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {hz}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_share")}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {c("axis_hz")}
      </text>
      <text x={CHART.left + 6} y={y(neckHz(b)) + 14} fontSize={9} fill={hue(FORMULA_HUE)}>
        {`- - ${c("formula_line")}`}
      </text>
      <text x={CHART.left + 6} y={y(neckHz(b)) + 26} fontSize={9} fill={hue(TONE_HUE)}>
        {`— ${c("tone_line")}`}
      </text>
    </svg>
  );
}

/** The trick's frame: two bottles side by side. */
const TRICK = { width: 320, height: 190, base: 168, scale: 600 };

/** A spring as a zigzag from `top` down to `bottom` at `cx`, ten coils whatever its length. */
function spring(cx: number, top: number, bottom: number): string {
  const coils = 10;
  const step = (bottom - top) / (2 * coils);
  const points = [`${cx},${top}`];
  for (let i = 1; i < 2 * coils; i++) points.push(`${cx + (i % 2 ? 7 : -7)},${top + i * step}`);
  points.push(`${cx},${bottom}`);
  return points.join(" ");
}

/**
 * Mass and spring: the empty bottle and the same three quarters full, the
 * air in each neck a plug (the mass), the air in each body a spring, a
 * quarter as long and four times as stiff with the water in: the formula's
 * tone twice as high. Drawn to scale, with the formula's two tones.
 */
export function TrickView({ bottle: b }: { bottle: Bottle }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const k = (key: string, o?: Record<string, string>) => t(`experiments.bottles.trick.${key}`, o);
  const s = Math.min(TRICK.scale, 130 / (bodyHM(b) + b.neck_l_m), 90 / b.body_d_m);
  const body = bodyHM(b) * s;
  const half = (b.body_d_m * s) / 2;
  const neck = Math.max(2, (b.neck_d_m * s) / 2);
  const top = TRICK.base - body;
  const mouth = top - b.neck_l_m * s;
  const sides = [
    { cx: 90, share: 0, label: k("empty", { hz: formatNumber(formulaHz(b, 0), 1, locale) }) },
    { cx: 230, share: 0.75, label: k("quarter", { hz: formatNumber(formulaHz(b, 0.75), 1, locale) }) },
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.bottles.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {sides.map(({ cx, share, label }) => {
        const level = TRICK.base - share * body;
        return (
          <g key={cx}>
            <rect
              x={cx - half}
              y={level}
              width={2 * half}
              height={TRICK.base - level}
              fill={hue(WATER_HUE)}
              fillOpacity={0.45}
            />
            <rect x={cx - neck} y={mouth} width={2 * neck} height={b.neck_l_m * s} fill={hue(TONE_HUE)} opacity={0.6} />
            <path
              d={`M ${cx - neck} ${mouth} V ${top} H ${cx - half} V ${TRICK.base} H ${cx + half} V ${top} H ${cx + neck} V ${mouth}`}
              fill="none"
              stroke="currentColor"
              strokeWidth={1.6}
            />
            <polyline points={spring(cx, top + 2, level - 2)} fill="none" stroke="currentColor" strokeWidth={1.4} />
            <text x={cx} y={TRICK.height - 6} fontSize={11} textAnchor="middle" className="fill-current">
              {label}
            </text>
          </g>
        );
      })}
      <text x={TRICK.width / 2} y={16} fontSize={10} textAnchor="middle" fill={hue(TONE_HUE)}>
        {k("mass")}
      </text>
    </svg>
  );
}
