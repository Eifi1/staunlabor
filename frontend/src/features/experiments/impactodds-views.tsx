/**
 * The drawings of the page on impacts: `HistoryView`, `HundredView`, `LawChart`, and how a size, a chance and a wait are written.
 *
 * Apart from `impactodds-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `impactodds-sections.tsx` the text below it. Every number drawn is the port's (`simulate/impactodds.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  JOIN_M,
  SIZE_M,
  TABLE,
  YEARS,
  countsYears,
  flashesYears,
  meanYears,
  sizeFor,
  type Hit,
  type Odds,
  type Watch,
} from "./simulate/impactodds";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** The frame's own ground around words that a line may cross. */
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 7, strokeLinejoin: "round" } as const;

/** A body's size to two digits, in metres or kilometres. */
export function sizeText(metres: number, locale: string): string {
  return metres < 999.5 ? `${formatSig(metres, locale, 2)}${NBSP}m` : `${formatSig(metres / 1000, locale, 2)}${NBSP}km`;
}

/** Years to three digits. */
export const yearsText = (years: number, locale: string) => formatSig(years, locale, 3);

/** A chance in per cent; one under a tenth of a per cent as "1 : 1,300,000". */
export function chanceText(chance: number, locale: string): string {
  if (chance < 0.001) return `1${NBSP}:${NBSP}${formatSig(1 / chance, locale, 2)}`;
  if (chance > 0.999) return `>${NBSP}${formatSig(99.9, locale, 3)}${NBSP}%`;
  return `${formatSig(100 * chance, locale, 2)}${NBSP}%`;
}

/** The marks of the axis of years, far enough apart for the longest words; the last is one of them. */
const YEAR_MARKS = [
  { tens: 0, key: null },
  { tens: 2, key: null },
  { tens: 5, key: null },
  { tens: 8, key: "hundred_million" },
] as const;
const SIZE_MARKS = [1, 10, 100, 1000, 10_000, 100_000] as const;

/** The history in its own units: years along, sizes up, both in tens. */
const PLOT = { width: 400, height: 322, left: 58, right: 384, top: 32, base: 272, sizes: 5, years: 8 } as const;
const xOf = (years: number) => PLOT.left + (Math.log10(years) / PLOT.years) * (PLOT.right - PLOT.left);
const yOf = (metres: number) => PLOT.base - (Math.log10(metres) / PLOT.sizes) * (PLOT.base - PLOT.top);

/** Three that came: where they stand at the edge, and their size, m (Tunguska's in the middle of its 50 to 60 m). */
const KNOWN = [
  { key: "chelyabinsk", metres: 20, left: false },
  { key: "tunguska", metres: 55, left: false },
  { key: "chicxulub", metres: 10_000, left: true },
] as const;

function Axes() {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <>
      <text x={8} y={18} fontSize={12} className="fill-current">
        {t("experiments.impactodds.view.size")}
      </text>
      <path d={`M${PLOT.left},${PLOT.top} V${PLOT.base} H${PLOT.right}`} stroke="currentColor" fill="none" />
      {SIZE_MARKS.map((metres) => (
        <text
          key={metres}
          x={PLOT.left - 6}
          y={yOf(metres) + 4}
          fontSize={12}
          textAnchor="end"
          className="fill-current"
        >
          {sizeText(metres, locale)}
        </text>
      ))}
      {YEAR_MARKS.map(({ tens, key }) => (
        <text
          key={tens}
          x={xOf(10 ** tens)}
          y={PLOT.base + 18}
          fontSize={12}
          textAnchor={tens === PLOT.years ? "end" : "middle"}
          className="fill-current"
        >
          {key ? t(`experiments.impactodds.view.${key}`) : yearsText(10 ** tens, locale)}
        </text>
      ))}
      <text x={PLOT.right} y={PLOT.base + 38} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.impactodds.view.years")}
      </text>
    </>
  );
}

/** The largest hit so far as stairs over the years, the size of each year's mean wait as a dashed line, and the body one asks about. */
export function HistoryView({ watch, hits }: { watch: Watch; hits: readonly Hit[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const seen = hits.filter((hit) => hit.year <= watch.years);
  const last = seen[seen.length - 1];
  const stairs = seen.map((hit, i) => `${i ? "H" : "M"}${xOf(hit.year)}${i ? " V" : ","}${yOf(hit.size_m)}`);
  const curve = [YEARS[0], meanYears(JOIN_M), YEARS[1]].map((years) => `${xOf(years)},${yOf(sizeFor(years))}`);
  const wait = Math.max(YEARS[0], meanYears(watch.size_m));
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.impactodds.view_history")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes />
      <path d={`M${curve.join(" L")}`} stroke="currentColor" strokeWidth={1.5} strokeDasharray="5 4" fill="none" />
      <path
        d={`M${PLOT.left},${yOf(watch.size_m)} H${xOf(Math.min(wait, YEARS[1]))} V${PLOT.base}`}
        stroke={hue(1)}
        strokeWidth={2}
        fill="none"
      />
      {KNOWN.map(({ key, metres, left }) => (
        <g key={key}>
          <path
            d={left ? `M${PLOT.left},${yOf(metres)} h8` : `M${PLOT.right},${yOf(metres)} h-8`}
            stroke="currentColor"
            strokeWidth={3}
          />
          <text
            x={left ? PLOT.left + 13 : PLOT.right - 13}
            y={yOf(metres) + 4}
            fontSize={12}
            textAnchor={left ? "start" : "end"}
            className="fill-current"
            {...HALO}
          >
            {t(`experiments.impactodds.view.${key}`)}
          </text>
        </g>
      ))}
      <path d={`${stairs.join(" ")} H${xOf(watch.years)}`} stroke={hue(0)} strokeWidth={3} fill="none" />
      {seen.map((hit) => (
        <circle key={hit.year} cx={xOf(hit.year)} cy={yOf(hit.size_m)} r={3.5} fill={hue(0)} />
      ))}
      <circle cx={xOf(watch.years)} cy={yOf(last.size_m)} r={6} fill={hue(0)} stroke="currentColor" data-testid="now" />
    </svg>
  );
}

/** A hundred earths in five rows, in their own units. */
const FIELD = { width: 400, height: 112, columns: 20, apart: 19, left: 19.5, top: 18, r: 7 } as const;

/** A hundred earths that wait as long: as many filled as are hit on average, rounded. */
export function HundredView({ odds }: { odds: Odds }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${FIELD.width} ${FIELD.height}`}
      role="img"
      aria-label={t("experiments.impactodds.view_hundred")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {Array.from({ length: 100 }, (_, i) => (
        <circle
          key={i}
          cx={FIELD.left + (i % FIELD.columns) * FIELD.apart}
          cy={FIELD.top + Math.floor(i / FIELD.columns) * FIELD.apart}
          r={FIELD.r}
          fill={i < odds.of_hundred ? hue(1) : "none"}
          stroke="currentColor"
          data-testid={i < odds.of_hundred ? "hit" : "spared"}
        />
      ))}
    </svg>
  );
}

/** The laws' chart in its own units: sizes along from 1 m to 10 km, years up from a hundredth to a thousand million. */
const LAW = { width: 400, height: 322, left: 90, right: 384, top: 32, base: 272, sizes: 4, from: -2, to: 9 } as const;
const LAW_YEARS = [
  { tens: 0, key: null },
  { tens: 3, key: null },
  { tens: 6, key: "million" },
  { tens: 8, key: "hundred_million" },
] as const;

/** Both laws over the size, each solid where the page uses it and dashed beyond, and Wikipedia's table as dots. */
export function LawChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (metres: number) => LAW.left + (Math.log10(metres) / LAW.sizes) * (LAW.right - LAW.left);
  const y = (years: number) => LAW.base - ((Math.log10(years) - LAW.from) / (LAW.to - LAW.from)) * (LAW.base - LAW.top);
  // Both laws are straight on this paper: two points a piece.
  const line = (law: (metres: number) => number, from: number, to: number) =>
    `M${x(from)},${y(law(from))} L${x(to)},${y(law(to))}`;
  const [least, most] = SIZE_M;
  return (
    <svg
      viewBox={`0 0 ${LAW.width} ${LAW.height}`}
      role="img"
      aria-label={t("experiments.impactodds.view_laws")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={18} fontSize={12} className="fill-current">
        {t("experiments.impactodds.view.mean")}
      </text>
      <path d={`M${LAW.left},${LAW.top} V${LAW.base} H${LAW.right}`} stroke="currentColor" fill="none" />
      {LAW_YEARS.map(({ tens, key }) => (
        <text key={tens} x={LAW.left - 6} y={y(10 ** tens) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {key ? t(`experiments.impactodds.view.${key}`) : yearsText(10 ** tens, locale)}
        </text>
      ))}
      {SIZE_MARKS.slice(0, 5).map((metres) => (
        <text
          key={metres}
          x={x(metres)}
          y={LAW.base + 18}
          fontSize={12}
          textAnchor={metres === most ? "end" : "middle"}
          className="fill-current"
        >
          {sizeText(metres, locale)}
        </text>
      ))}
      <text x={LAW.right} y={LAW.base + 38} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.impactodds.view.size")}
      </text>
      <path d={line(flashesYears, JOIN_M, most)} stroke={hue(0)} strokeWidth={1.5} strokeDasharray="5 4" />
      <path d={line(countsYears, least, JOIN_M)} stroke={hue(1)} strokeWidth={1.5} strokeDasharray="5 4" />
      <path d={line(flashesYears, least, JOIN_M)} stroke={hue(0)} strokeWidth={3} />
      <path d={line(countsYears, JOIN_M, most)} stroke={hue(1)} strokeWidth={3} />
      {TABLE.map(([metres, years]) => (
        <circle key={metres} cx={x(metres)} cy={y(years)} r={3.5} className="fill-current" />
      ))}
    </svg>
  );
}
