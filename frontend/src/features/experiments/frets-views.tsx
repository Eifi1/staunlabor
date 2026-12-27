/**
 * The drawings of the page "The frets move closer": `NeckView` (the neck from above, the finger on a fret), `MissesView` (by
 * how many cents every fret's note is off) and `RowsView` (the neck from three frets on, each drawn to one width).
 *
 * Apart from `frets-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every place and miss drawn is the
 * port's (`simulate/frets.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { FRETS, figures, misses, placesMm, type Setup } from "./simulate/frets";
import { STAGE, VIEW_FRAME } from "./stage";

const HUE = 2;

/** The neck: `scale` units a millimetre, so a shorter string is drawn shorter; the longest with its saddle fits. */
const NECK = { width: 400, height: 142, left: 18, scale: 0.5, top: 34, foot: 82 } as const;
const STRING_Y = (NECK.top + NECK.foot) / 2;
const neckX = (mm: number) => NECK.left + mm * NECK.scale;
/** The frets a guitar marks with a dot, and those the drawing numbers. */
const DOTS = [3, 5, 7, 9, 12, 15, 17, 19] as const;
const NUMBERED = [3, 5, 7, 9, 12, 15, 19] as const;

/** A measure from `x1` to `x2` at the height `y`, with a stroke at each end. */
function Measure({ x1, x2, y }: { x1: number; x2: number; y: number }) {
  return (
    <path d={`M${x1} ${y - 4}V${y + 4}M${x1} ${y}H${x2}M${x2} ${y - 4}V${y + 4}`} stroke="currentColor" fill="none" />
  );
}

/** The neck from above: the frets, the finger, the gap before the fret and the length that sounds. */
export function NeckView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue()(HUE);
  const s = (key: string, mm: number) =>
    t(`experiments.frets.scene.${key}`, { mm: formatNumber(mm, key === "gap" ? 1 : 0, locale) });
  const shown = figures(setup);
  const places = placesMm(setup.rule, setup.scale_mm);
  const right = placesMm("root", setup.scale_mm);
  const [before, fret] = [neckX(places[setup.fret - 1]), neckX(places[setup.fret])];
  const saddle = neckX(setup.scale_mm + setup.setback_mm);
  return (
    <svg
      viewBox={`0 0 ${NECK.width} ${NECK.height}`}
      role="img"
      aria-label={t("experiments.frets.view_neck")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={Math.max(36, (before + fret) / 2)} y={15} fontSize={12} textAnchor="middle" className="fill-current">
        {s("gap", shown.gap_mm)}
      </text>
      <Measure x1={before} x2={fret} y={25} />
      <rect
        x={neckX(0)}
        y={NECK.top}
        width={neckX(places[FRETS]) + 6 - neckX(0)}
        height={NECK.foot - NECK.top}
        fill="currentColor"
        opacity={0.15}
      />
      {DOTS.map((n) => (
        <circle key={n} cx={neckX((places[n - 1] + places[n]) / 2)} cy={72} r={2} fill="currentColor" opacity={0.6} />
      ))}
      {places.map((place, n) => (
        <line
          key={n}
          data-testid="fret"
          x1={neckX(place)}
          y1={NECK.top}
          x2={neckX(place)}
          y2={NECK.foot}
          stroke={n === setup.fret ? hue : "currentColor"}
          strokeWidth={n === 0 ? 4 : n === setup.fret ? 2.5 : 1.3}
        />
      ))}
      {setup.rule !== "root" &&
        right
          .slice(1)
          .map((place, k) => <path key={k} data-testid="right-place" d={`M${neckX(place)} 83l-2.5 6h5z`} fill={hue} />)}
      <line x1={neckX(0)} y1={STRING_Y} x2={fret} y2={STRING_Y} stroke="currentColor" opacity={0.6} />
      <line x1={fret} y1={STRING_Y} x2={saddle} y2={STRING_Y} stroke={hue} strokeWidth={2.5} />
      <line x1={saddle} y1={40} x2={saddle} y2={76} stroke="currentColor" strokeWidth={4} />
      <circle data-testid="finger" cx={(before + fret) / 2} cy={STRING_Y} r={6} fill={hue} />
      {NUMBERED.map((n) => (
        <text key={n} x={neckX(places[n])} y={102} fontSize={12} textAnchor="middle" className="fill-current">
          {String(n)}
        </text>
      ))}
      <Measure x1={fret} x2={neckX(setup.scale_mm)} y={113} />
      <text x={(fret + neckX(setup.scale_mm)) / 2} y={133} fontSize={12} textAnchor="middle" className="fill-current">
        {s("left", shown.left_mm)}
      </text>
    </svg>
  );
}

/** The chart of the misses: its frame, and the ranges it takes the smallest fitting one of, in cents. */
const PLOT = { width: 400, height: 214, left: 50, right: 388, top: 26, foot: 176 } as const;
const RANGES = [10, 20, 50, 200, 1600] as const;
const plotX = (n: number) => PLOT.left + ((n - 0.4) / FRETS) * (PLOT.right - PLOT.left);

/** By how many cents every fret's note is off: a stem up is too high, down too low. */
export function MissesView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue()(HUE);
  const cents = misses(setup);
  const most = Math.max(...cents.map(Math.abs));
  const range = RANGES.find((r) => r >= most) ?? RANGES[RANGES.length - 1];
  const middle = (PLOT.top + PLOT.foot) / 2;
  const y = (value: number) => middle - (value / range) * (middle - PLOT.top);
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.frets.view_misses")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={6} y={14} fontSize={12} className="fill-current">
        {t("experiments.frets.chart.axis_cents")}
      </text>
      {[-1, -0.5, 0, 0.5, 1].map((share) => (
        <g key={share}>
          <line
            x1={PLOT.left}
            y1={y(share * range)}
            x2={PLOT.right}
            y2={y(share * range)}
            stroke="currentColor"
            opacity={share === 0 ? 1 : 0.2}
          />
          <text x={PLOT.left - 6} y={y(share * range) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(share * range, 0, locale)}
          </text>
        </g>
      ))}
      {cents.map((miss, k) => {
        const chosen = k + 1 === setup.fret;
        return (
          <g key={k} data-testid="miss" opacity={chosen ? 1 : 0.6}>
            <line
              x1={plotX(k + 1)}
              y1={y(0)}
              x2={plotX(k + 1)}
              y2={y(miss)}
              stroke={hue}
              strokeWidth={chosen ? 4 : 2}
            />
            <circle cx={plotX(k + 1)} cy={y(miss)} r={chosen ? 6 : 3.5} fill={hue} />
          </g>
        );
      })}
      {[1, 5, 12, 20].map((n) => (
        <text key={n} x={plotX(n)} y={PLOT.foot + 16} fontSize={12} textAnchor="middle" className="fill-current">
          {String(n)}
        </text>
      ))}
      <text x={PLOT.right} y={PLOT.foot + 32} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.frets.chart.axis_fret")}
      </text>
    </svg>
  );
}

/** The rows of the trick: from which fret on, a row's height, and the frets marked in each, counted from its start. */
const ROWS = { width: 400, left: 12, right: 388, tall: 58, from: [0, 5, 12], marked: [5, 12] } as const;

/** The neck from the nut, the fifth and the twelfth fret on, what is left of the string drawn to one width each time. */
export function RowsView({ scale }: { scale: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue()(HUE);
  const places = placesMm("root", scale);
  return (
    <svg
      viewBox={`0 0 ${ROWS.width} ${ROWS.from.length * ROWS.tall + 4}`}
      role="img"
      aria-label={t("experiments.frets.view_rows")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ROWS.from.map((start, row) => {
        const left = scale - places[start];
        const x = (n: number) => ROWS.left + ((places[n] - places[start]) / left) * (ROWS.right - ROWS.left);
        const frets = Array.from({ length: FRETS - start + 1 }, (_, k) => start + k);
        const says = { fret: String(start), times: formatNumber(scale / left, 2, locale) };
        return (
          <g key={start} transform={`translate(0,${row * ROWS.tall})`}>
            <text x={ROWS.left} y={14} fontSize={12} className="fill-current">
              {t(`experiments.frets.rows.${start === 0 ? "whole" : "from"}`, says)}
            </text>
            <line x1={ROWS.left} y1={30} x2={ROWS.right} y2={30} stroke="currentColor" opacity={0.6} />
            {frets.map((n) => {
              const marked = ROWS.marked.some((step) => step === n - start);
              return (
                <g key={n}>
                  <line
                    x1={x(n)}
                    y1={20}
                    x2={x(n)}
                    y2={40}
                    stroke={marked ? hue : "currentColor"}
                    strokeWidth={marked ? 3 : 1.3}
                  />
                  {marked && (
                    <text x={x(n)} y={53} fontSize={12} textAnchor="middle" className="fill-current">
                      {String(n)}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}
