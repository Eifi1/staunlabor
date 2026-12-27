/**
 * The drawings of the page `gammaspec`: `SpectrumView`, `CloseView`, `TwinChart`.
 *
 * Apart from `gammaspec-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `gammaspec-sections.tsx` the text below it, `gammaspec-guess.tsx` the unknown sample, and this file the drawings. Every
 * pulse counted here is the port's (`simulate/gammaspec.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CRYSTALS, lines, MOST_COUNTS, NUCLEI, spectrum, widthKev, type Look } from "./simulate/gammaspec";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's blue for the counts, its orange for the mark. */
const COUNTS = 0;
const MARK = 3;

/** The whole spectrum in its own units. */
const VIEW = { width: 360, height: 218, left: 12, right: 346, top: 16, foot: 172 } as const;
const BINS = 130;
/** A peak never fills the picture before so many pulses stand in one bin: the first few lie low. */
const LEAST_TOP = 9;

/** The scale's end: a tenth past the sample's highest line, and never closer than 100 keV. */
const endKev = (look: Look) => Math.max(100, 1.1 * Math.max(...lines(look.sample).map((line) => line.kev)));

/** Round steps that give four to seven ticks. */
function ticksTo(end: number): number[] {
  const step = [20, 50, 100, 200, 250, 500].find((s) => end / s <= 7) ?? 500;
  return Array.from({ length: Math.floor(end / step) }, (_, k) => (k + 1) * step);
}

/** The counts as one stepped outline from the foot; `tall` gives a count's height. */
function outline(counted: number[], x: (bin: number) => number, foot: number, tall: (count: number) => number): string {
  const steps = counted.map((count, k) => `V${(foot - tall(count)).toFixed(1)}H${x(k + 1).toFixed(1)}`).join("");
  return `M${x(0).toFixed(1)},${foot}${steps}V${foot}Z`;
}

/**
 * All pulses sorted by energy. The heights go with the root of the number, as the caption says: the flat stretch below a peak
 * would not be seen beside it otherwise. The band is what the blur makes one with the mark.
 */
export function SpectrumView({
  look,
  marked = true,
  edge = null,
  label,
}: {
  look: Look;
  marked?: boolean;
  /** The marked line's edge in keV, where it has one: drawn dashed. */
  edge?: number | null;
  label: string;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const end = endKev(look);
  const { left, right, top, foot } = VIEW;
  const x = (kev: number) => left + (kev / end) * (right - left);
  const path = useMemo(() => {
    const counted = spectrum(look, 0, end / BINS, BINS);
    const most = Math.sqrt(Math.max(LEAST_TOP, ...counted));
    return outline(
      counted,
      (k) => left + (k / BINS) * (right - left),
      foot,
      (count) => (Math.sqrt(count) / most) * (foot - top),
    );
  }, [look, end, left, right, top, foot]);
  const half = widthKev(look.mark_kev, look.blur_pct) / 2;
  const from = Math.min(right, x(Math.max(0, look.mark_kev - half)));
  const to = Math.min(right, x(look.mark_kev + half));
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {marked && look.mark_kev <= end && (
        <g data-testid="mark">
          <rect
            x={from}
            y={top - 8}
            width={Math.max(0, to - from)}
            height={foot - top + 8}
            fill={hue(MARK)}
            fillOpacity={0.25}
          />
          <line
            x1={x(look.mark_kev)}
            y1={top - 8}
            x2={x(look.mark_kev)}
            y2={foot}
            stroke={hue(MARK)}
            strokeWidth={1.5}
          />
        </g>
      )}
      <path
        d={path}
        fill={hue(COUNTS)}
        fillOpacity={0.35}
        stroke={hue(COUNTS)}
        strokeWidth={1.2}
        data-testid="counts"
      />
      {edge !== null && (
        <line
          data-testid="edge"
          x1={x(edge)}
          y1={top}
          x2={x(edge)}
          y2={foot}
          stroke="currentColor"
          strokeWidth={1.2}
          strokeDasharray="4 3"
        />
      )}
      <line x1={left} y1={foot} x2={right} y2={foot} stroke="currentColor" />
      {ticksTo(end).map((kev) => (
        <g key={kev} className="fill-current">
          <line x1={x(kev)} y1={foot} x2={x(kev)} y2={foot + 4} stroke="currentColor" />
          <text x={x(kev)} y={foot + 17} fontSize={11} textAnchor="middle">
            {formatNumber(kev, 0, locale)}
          </text>
        </g>
      ))}
      <text x={right} y={foot + 36} fontSize={11.5} textAnchor="end" className="fill-current">
        {t("experiments.gammaspec.view.axis")}
      </text>
    </svg>
  );
}

/** The close view in its own units: the counts above, the table's lines below in rows. */
const CLOSE = { width: 360, height: 214, left: 12, right: 350, top: 12, foot: 112, rows: 146, step: 15 } as const;
const REACH_KEV = 100;
const CLOSE_BINS = 50;
/** A name's width with its gap, in the drawing's units. */
const NAME = 46;

interface Sign {
  nucleus: string;
  kev: number;
  x: number;
  row: number;
  /** Where the name is written: over its line, or shifted in from the edge. */
  at: number;
}

/** The table's lines within the close view, each name in the first row where it has room. */
function signs(middle: number): Sign[] {
  const x = (kev: number) => CLOSE.left + ((kev - middle + REACH_KEV) / (2 * REACH_KEV)) * (CLOSE.right - CLOSE.left);
  const near = Object.entries(NUCLEI)
    .flatMap(([nucleus, its]) => its.map(([kev]) => ({ nucleus, kev })))
    .filter(({ kev }) => Math.abs(kev - middle) <= REACH_KEV)
    .sort((a, b) => a.kev - b.kev);
  const ends: number[] = [];
  return near.map(({ nucleus, kev }) => {
    const at = Math.min(CLOSE.right - NAME / 2, Math.max(CLOSE.left + NAME / 2, x(kev)));
    const free = ends.findIndex((end) => at - NAME / 2 >= end);
    const row = free < 0 ? ends.length : free;
    ends[row] = at + NAME / 2;
    return { nucleus, kev, x: x(kev), row, at };
  });
}

/** The spectrum 100 keV to either side of the mark, and under it whose lines the table has there. */
export function CloseView({ look }: { look: Look }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, foot } = CLOSE;
  const low = look.mark_kev - REACH_KEV;
  const path = useMemo(() => {
    const counted = spectrum(look, low, (2 * REACH_KEV) / CLOSE_BINS, CLOSE_BINS);
    const most = Math.max(LEAST_TOP, ...counted);
    return outline(
      counted,
      (k) => left + (k / CLOSE_BINS) * (right - left),
      foot,
      (count) => (count / most) * (foot - top),
    );
  }, [look, low, left, right, top, foot]);
  const middle = (left + right) / 2;
  const perKev = (right - left) / (2 * REACH_KEV);
  const half = Math.min(REACH_KEV, widthKev(look.mark_kev, look.blur_pct) / 2) * perKev;
  return (
    <svg
      viewBox={`0 0 ${CLOSE.width} ${CLOSE.height}`}
      role="img"
      aria-label={t("experiments.gammaspec.view_close")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={middle - half}
        y={top - 6}
        width={2 * half}
        height={foot - top + 6}
        fill={hue(MARK)}
        fillOpacity={0.25}
      />
      <path d={path} fill={hue(COUNTS)} fillOpacity={0.35} stroke={hue(COUNTS)} strokeWidth={1.2} />
      <line x1={middle} y1={top - 6} x2={middle} y2={foot} stroke={hue(MARK)} strokeWidth={1.5} />
      <line x1={left} y1={foot} x2={right} y2={foot} stroke="currentColor" />
      <g fontSize={11} className="fill-current">
        {low >= 0 && (
          <text x={left} y={foot + 14}>
            {formatNumber(low, 0, locale)}
          </text>
        )}
        <text x={middle} y={foot + 14} textAnchor="middle" fontWeight={700}>
          {`${formatNumber(look.mark_kev, 1, locale)}\u00a0keV`}
        </text>
        <text x={right} y={foot + 14} textAnchor="end">
          {formatNumber(look.mark_kev + REACH_KEV, 0, locale)}
        </text>
      </g>
      {signs(look.mark_kev).map((sign) => {
        const fits = Math.abs(sign.kev - look.mark_kev) * perKev <= half;
        const y = CLOSE.rows + sign.row * CLOSE.step;
        return (
          <g key={`${sign.nucleus} ${sign.kev}`} data-testid={fits ? "fits" : "near"}>
            <line
              x1={sign.x}
              y1={foot + 19}
              x2={sign.x}
              y2={foot + 25}
              stroke={fits ? hue(MARK) : "currentColor"}
              strokeWidth={2}
            />
            <text
              x={sign.at}
              y={y}
              fontSize={11}
              fontWeight={fits ? 700 : 400}
              textAnchor="middle"
              className="fill-current"
            >
              {sign.nucleus}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The trick's chart in its own units: one stretch of the granite's spectrum, twice. */
const TWIN = { width: 360, height: 236, left: 12, right: 350, tall: 72, feet: [94, 194] } as const;
const TWIN_KEV = { from: 540, bin: 4, bins: 28 } as const;
const TWIN_LINES = [583.187, 609.312];

/** Granite between 540 and 652 keV, in sodium iodide and in germanium, each against its own highest. */
export function TwinChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const paths = useMemo(
    () =>
      (["nai", "germanium"] as const).map((crystal, k) => {
        const look: Look = {
          sample: "granite",
          crystal,
          blur_pct: CRYSTALS[crystal].blur_pct,
          counts: MOST_COUNTS,
          mark_kev: 596,
        };
        const counted = spectrum(look, TWIN_KEV.from, TWIN_KEV.bin, TWIN_KEV.bins);
        const most = Math.max(...counted);
        const x = (bin: number) => TWIN.left + (bin / TWIN_KEV.bins) * (TWIN.right - TWIN.left);
        return { crystal, foot: TWIN.feet[k], path: outline(counted, x, TWIN.feet[k], (c) => (c / most) * TWIN.tall) };
      }),
    [],
  );
  const x = (kev: number) =>
    TWIN.left + ((kev - TWIN_KEV.from) / (TWIN_KEV.bin * TWIN_KEV.bins)) * (TWIN.right - TWIN.left);
  return (
    <svg
      viewBox={`0 0 ${TWIN.width} ${TWIN.height}`}
      role="img"
      aria-label={t("experiments.gammaspec.view_twin")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {paths.map(({ crystal, foot, path }) => (
        <g key={crystal}>
          <path d={path} fill={hue(COUNTS)} fillOpacity={0.35} stroke={hue(COUNTS)} strokeWidth={1.2} />
          <line x1={TWIN.left} y1={foot} x2={TWIN.right} y2={foot} stroke="currentColor" />
          <text x={TWIN.right} y={foot - TWIN.tall + 2} fontSize={11.5} textAnchor="end" className="fill-current">
            {t(`experiments.gammaspec.play.${crystal}`)}
          </text>
        </g>
      ))}
      <g fontSize={11} className="fill-current">
        {TWIN_LINES.map((kev) => (
          <text key={kev} x={x(kev)} y={TWIN.feet[1] + 15} textAnchor="middle">
            {formatNumber(kev, 1, locale)}
          </text>
        ))}
        <text x={TWIN.right} y={TWIN.feet[1] + 33} textAnchor="end">
          {t("experiments.gammaspec.view.axis")}
        </text>
      </g>
    </svg>
  );
}
