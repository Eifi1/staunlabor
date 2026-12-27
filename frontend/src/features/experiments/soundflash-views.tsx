/**
 * The drawings of the page "One flash, two beeps": `StageView` (the dark field with the cross and the disc, under it
 * what was really shown), `BellsView` (how blurred eye and ear count, and what comes out together), `CountView` (the
 * reader's answers beside the model's) and `DelayView` (the trick: the sound must come in time).
 *
 * Apart from `soundflash-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every number drawn is
 * the port's (`simulate/soundflash.ts`), a measured one it keeps, or the reader's own answer.
 */

import { useDeferredValue, useMemo, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BLUR_MIN,
  DELAYS_MS,
  MEASURED,
  TWO,
  miscounted,
  onsets,
  type SoundflashFigures,
  type Trial,
} from "./simulate/soundflash";
import type { Shown } from "./soundflash-show";
import { STAGE, VIEW_FRAME } from "./stage";

const EYE_HUE = 0;
const EAR_HUE = 1;
/** The screen of the experiment: a dark field, a grey cross, a white disc, in both appearances. */
const FIELD = { ground: "#16181d", cross: "#9aa0ac", disc: "#ffffff" } as const;

const SCREEN = { width: 400, height: 234, left: 64, right: 388, from_ms: -20, to_ms: 600 } as const;
const ROWS = [
  { key: "light", y: 176, hue: EYE_HUE },
  { key: "sound", y: 198, hue: EAR_HUE },
] as const;
/** How long a flash and a beep are, ms: drawn as long as the study's. */
const LONG_MS = 10;
const msX = (ms: number) =>
  SCREEN.left + ((ms - SCREEN.from_ms) / (SCREEN.to_ms - SCREEN.from_ms)) * (SCREEN.right - SCREEN.left);

/** What a showing holds, on a line of time; `at_ms` draws where the preview is. */
function TimeLine({ shown, at_ms }: { shown: Shown | null; at_ms?: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.soundflash.stage.${key}`);
  const begins = { light: onsets(shown?.flashes ?? 0, 0), sound: onsets(shown?.beeps ?? 0, shown?.delay_ms ?? 0) };
  return (
    <g fontSize={11}>
      {ROWS.map(({ key, y, hue: k }) => (
        <g key={key}>
          <text x={10} y={y + 4} className="fill-current">
            {s(key)}
          </text>
          <line x1={SCREEN.left} y1={y + 8} x2={SCREEN.right} y2={y + 8} stroke="currentColor" opacity={0.3} />
          {begins[key].map((ms) => (
            <rect
              key={ms}
              data-testid={key}
              x={msX(ms)}
              y={y - 8}
              width={msX(ms + LONG_MS) - msX(ms)}
              height={16}
              fill={hue(k)}
            />
          ))}
        </g>
      ))}
      {[0, 200, 400].map((ms) => (
        <text key={ms} x={msX(ms)} y={224} textAnchor="middle" className="fill-current">
          {formatNumber(ms, 0, locale) + (ms === 0 ? "" : " ms")}
        </text>
      ))}
      {shown === null && (
        <text x={(SCREEN.left + SCREEN.right) / 2} y={190} textAnchor="middle" className="fill-current">
          {s("hidden")}
        </text>
      )}
      {at_ms !== undefined && (
        <line x1={msX(at_ms)} y1={164} x2={msX(at_ms)} y2={208} stroke="currentColor" strokeWidth={1.5} />
      )}
    </g>
  );
}

/**
 * The dark field with the cross to look at and the disc under it. `disc` lets a showing switch the disc itself;
 * `lit` draws it lit, for the preview. Without `shown` the line of time says that it is hidden.
 */
export function StageView({
  disc,
  lit = false,
  shown,
  at_ms,
}: {
  disc?: RefObject<SVGCircleElement | null>;
  lit?: boolean;
  shown: Shown | null;
  at_ms?: number;
}) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCREEN.width} ${SCREEN.height}`}
      role="img"
      aria-label={t("experiments.soundflash.view_stage")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={8} y={8} width={384} height={150} rx={6} fill={FIELD.ground} />
      <path d="M192 38H208M200 30V46" stroke={FIELD.cross} strokeWidth={2} />
      <circle ref={disc} data-testid="disc" cx={200} cy={120} r={14} fill={FIELD.disc} opacity={lit ? 1 : 0} />
      <TimeLine shown={shown} at_ms={at_ms} />
    </svg>
  );
}

const BELLS = { width: 400, height: 236, left: 20, right: 380, top: 64, bottom: 190, from: -1, to: 4 } as const;
const numberX = (n: number) => BELLS.left + ((n - BELLS.from) / (BELLS.to - BELLS.from)) * (BELLS.right - BELLS.left);

/** A bell curve over the numbers, its area the same whatever its width; the narrowest allowed fills the height. */
function bell(middle: number, blur: number): string {
  const high = (BELLS.bottom - BELLS.top) * (BLUR_MIN / blur);
  return Array.from({ length: 121 }, (_, k) => {
    const n = BELLS.from + ((BELLS.to - BELLS.from) * k) / 120;
    const y = BELLS.bottom - high * Math.exp(-(((n - middle) / blur) ** 2) / 2);
    return `${numberX(n).toFixed(2)},${y.toFixed(2)}`;
  }).join(" ");
}

/** What eye and ear may read, and the number seen if both read rightly and belong to one event. */
export function BellsView({ trial, fused }: { trial: Trial; fused: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const b = (key: string, values?: Record<string, string>) => t(`experiments.soundflash.bells.${key}`, values);
  const curves = [
    { key: "eye", hue: EYE_HUE, middle: trial.flashes, blur: trial.eye },
    ...(trial.beeps > 0 ? [{ key: "ear", hue: EAR_HUE, middle: trial.beeps, blur: trial.ear }] : []),
  ];
  const mark = numberX(fused);
  return (
    <svg
      viewBox={`0 0 ${BELLS.width} ${BELLS.height}`}
      role="img"
      aria-label={t("experiments.soundflash.view_bells")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {curves.map((curve, k) => (
        <g key={curve.key}>
          <polyline
            data-testid="bell"
            points={bell(curve.middle, curve.blur)}
            fill={hue(curve.hue)}
            fillOpacity={0.15}
            stroke={hue(curve.hue)}
            strokeWidth={2.5}
          />
          <line x1={10} y1={14 + 17 * k} x2={30} y2={14 + 17 * k} stroke={hue(curve.hue)} strokeWidth={3} />
          <text x={37} y={18 + 17 * k} fontSize={12} className="fill-current">
            {b(curve.key)}
          </text>
        </g>
      ))}
      <path d="M20 43l6 6-6 6-6-6z" fill="currentColor" />
      <text x={37} y={53} fontSize={12} className="fill-current">
        {b(trial.beeps > 0 ? "together" : "only_eye", { n: formatNumber(fused, 2, locale) })}
      </text>
      <line
        x1={numberX(TWO)}
        y1={BELLS.top}
        x2={numberX(TWO)}
        y2={BELLS.bottom}
        stroke="currentColor"
        strokeDasharray="4 4"
        opacity={0.7}
      />
      <line x1={BELLS.left} y1={BELLS.bottom} x2={BELLS.right} y2={BELLS.bottom} stroke="currentColor" />
      <path
        data-testid="fused"
        d={`M${mark.toFixed(2)} ${BELLS.bottom - 8}l8 8-8 8-8-8z`}
        fill="currentColor"
        stroke="var(--bg-surface-2)"
      />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        {[0, 1, 2, 3].map((n) => (
          <text key={n} x={numberX(n)} y={BELLS.bottom + 21}>
            {n}
          </text>
        ))}
        <text x={(BELLS.left + numberX(TWO)) / 2} y={BELLS.bottom + 38}>
          {b("one")}
        </text>
        <text x={(BELLS.right + numberX(TWO)) / 2} y={BELLS.bottom + 38}>
          {b("two")}
        </text>
      </g>
    </svg>
  );
}

/** One kind of showing in the reader's run: how often "two" was answered, and how often the model sees two. */
export interface Count {
  key: string;
  yours: number;
  of: number;
  model: number;
}

const COUNTS = { width: 400, left: 150, right: 372, top: 44, row: 34 } as const;

/** The reader's answers beside the model's, one row for each kind of showing. */
export function CountView({ counts }: { counts: readonly Count[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const wide = COUNTS.right - COUNTS.left;
  const foot = COUNTS.top + counts.length * COUNTS.row;
  return (
    <svg
      viewBox={`0 0 ${COUNTS.width} ${foot + 24}`}
      role="img"
      aria-label={t("experiments.soundflash.view_counts")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g fontSize={11} className="fill-current">
        {(["yours", "model"] as const).map((key, k) => (
          <g key={key}>
            <rect
              x={10}
              y={8 + 16 * k}
              width={18}
              height={8}
              fill={hue(k === 0 ? EYE_HUE : EAR_HUE)}
              fillOpacity={k === 0 ? 1 : 0.5}
            />
            <text x={35} y={16 + 16 * k}>
              {t(`experiments.soundflash.counts.${key}`)}
            </text>
          </g>
        ))}
        {counts.map(({ key, yours, of, model }, k) => {
          const y = COUNTS.top + k * COUNTS.row;
          return (
            <g key={key}>
              <text x={COUNTS.left - 8} y={y + 16} textAnchor="end">
                {t(`experiments.soundflash.kinds.${key}`)}
              </text>
              <rect
                data-testid="yours"
                x={COUNTS.left}
                y={y + 1}
                width={(wide * yours) / of}
                height={11}
                fill={hue(EYE_HUE)}
              />
              <rect x={COUNTS.left} y={y + 13} width={wide * model} height={8} fill={hue(EAR_HUE)} fillOpacity={0.5} />
            </g>
          );
        })}
        {[0, 50, 100].map((share) => (
          <g key={share}>
            <line
              x1={COUNTS.left + (wide * share) / 100}
              y1={COUNTS.top - 4}
              x2={COUNTS.left + (wide * share) / 100}
              y2={foot}
              stroke="currentColor"
              opacity={0.3}
            />
            <text x={COUNTS.left + (wide * share) / 100} y={foot + 15} textAnchor="middle">
              {formatNumber(share, 0, locale) + " %"}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

const DELAY = { width: 400, height: 262, left: 50, right: 380, top: 72, bottom: 220 } as const;
const delayX = (ms: number) => DELAY.left + (ms / DELAYS_MS[DELAYS_MS.length - 1]) * (DELAY.right - DELAY.left);
const shareY = (share: number) => DELAY.bottom - share * (DELAY.bottom - DELAY.top);

/** How often the flashes are miscounted when the sound comes later: the model's two illusions, and as measured. */
export function DelayView({ trial, figures }: { trial: Trial; figures: SoundflashFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // The two courses are the page's one heavy sum (tens of milliseconds): they follow a slider when there is time.
  const { eye, ear, common } = useDeferredValue(trial);
  const lines = useMemo(() => {
    const kind = { flashes: 1, beeps: 2, delay_ms: 0, eye, ear, common };
    return ([1, 2] as const).map((flashes) => ({ flashes, shares: miscounted(kind, flashes) }));
  }, [eye, ear, common]);
  const known = trial.beeps + trial.flashes === 3;
  return (
    <svg
      viewBox={`0 0 ${DELAY.width} ${DELAY.height}`}
      role="img"
      aria-label={t("experiments.soundflash.view_delay")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g fontSize={11} className="fill-current">
        {[0, 0.5, 1].map((share) => (
          <g key={share}>
            <line
              x1={DELAY.left}
              y1={shareY(share)}
              x2={DELAY.right}
              y2={shareY(share)}
              stroke="currentColor"
              opacity={0.25}
            />
            <text x={DELAY.left - 7} y={shareY(share) + 4} textAnchor="end">
              {formatNumber(100 * share, 0, locale) + " %"}
            </text>
          </g>
        ))}
        {[0, 100, 200, 300, 400, 500].map((ms) => (
          <text key={ms} x={delayX(ms)} y={DELAY.bottom + 17} textAnchor="middle">
            {ms}
          </text>
        ))}
        <text x={(DELAY.left + DELAY.right) / 2} y={DELAY.bottom + 34} textAnchor="middle">
          {t("experiments.soundflash.delay.axis")}
        </text>
        <circle cx={20} cy={48} r={4.5} fill="none" stroke="currentColor" strokeWidth={2} />
        <text x={37} y={52}>
          {t("experiments.soundflash.delay.measured")}
        </text>
      </g>
      {lines.map(({ flashes, shares }, k) => (
        <g key={flashes}>
          <line
            x1={10}
            y1={14 + 17 * k}
            x2={30}
            y2={14 + 17 * k}
            stroke={hue(k)}
            strokeWidth={3}
            strokeDasharray={k === 0 ? undefined : "6 4"}
          />
          <text x={37} y={18 + 17 * k} fontSize={11} className="fill-current">
            {t(`experiments.soundflash.delay.from_${flashes}`)}
          </text>
          <polyline
            data-testid="shares"
            points={shares
              .map((share, i) => `${delayX(DELAYS_MS[i]).toFixed(2)},${shareY(share).toFixed(2)}`)
              .join(" ")}
            fill="none"
            stroke={hue(k)}
            strokeWidth={2.5}
            strokeDasharray={k === 0 ? undefined : "6 4"}
          />
          {MEASURED[flashes].map((share, i) => (
            <circle
              key={i}
              data-testid="measured"
              cx={delayX(i * DELAYS_MS[DELAYS_MS.length - 1])}
              cy={shareY(share)}
              r={5}
              fill="var(--bg-surface-2)"
              stroke={hue(k)}
              strokeWidth={2.5}
            />
          ))}
        </g>
      ))}
      {known && (
        <circle
          data-testid="now"
          cx={delayX(trial.delay_ms)}
          cy={shareY(trial.flashes === 1 ? figures.two : 1 - figures.two)}
          r={4}
          fill="currentColor"
        />
      )}
    </svg>
  );
}
