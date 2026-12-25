/**
 * The drawings of the page of the warm water that sloshes back: `OceanView`, `StateView`, `RecordChart`, `GapChart`.
 *
 * Apart from `elnino-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `elnino-sections.tsx` the text below it. The warmth drawn is the port's (`simulate/elnino.ts`); how far the warm
 * layer, the wind and the rain follow it in the section is drawn, not computed, and the caption says so.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { KELVIN_M_S, LONG_YEARS, MARK_C, ROSSBY_M_S, warmthAt, type ElninoFigures, type Sea } from "./simulate/elnino";
import { STAGE, VIEW_FRAME } from "./stage";

const COOL_HUE = 0;
const WARM_HUE = 1;

/** The section in its own units: the shores' x, the sea's top and floor; the measured stretch, 170° to 120° west. */
const OCEAN = { width: 560, west: 40, east: 520, top: 104, floor: 232, from: 264, to: 424 };
/** The strip with the two waves under it, on the section's scale: 150 degrees of longitude, 16 740 km. */
const STRIP = { height: 346, out: 282, back: 302, tall: 16, cells: 40, px_km: 480 / 16740 };
const DAY_S = 86400;
const YEAR_DAYS = 365.24;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** A number with its sign, a real minus. */
const signed = (v: number, locale: string) => {
  const text = formatNumber(Math.abs(v), 1, locale);
  if (Number(Math.abs(v).toFixed(1)) === 0) return text;
  return `${v < 0 ? "−" : "+"}${text}`;
};

/** A whole tick of the axis with its sign. */
const formatSigned = (c: number) => (c === 0 ? "0" : `${c < 0 ? "−" : "+"}${Math.abs(c)}`);

const LAND = { className: "fill-current", opacity: 0.45 } as const;

/** How thick the warm layer is drawn at the western and the eastern shore for a middle `warmth` °C too warm. */
const layer = (warmth: number) => ({ west: 84 - 11 * warmth, east: 18 * 2 ** (0.55 * warmth) });

/** The sea between its shores, the warm layer, the wind and the rain cloud over the warm water. */
function Ocean({ warmth, marker }: { warmth: number; marker: string }) {
  const hue = useChartHue();
  const { west, east, top, floor, width } = OCEAN;
  const thick = layer(warmth);
  const middle = (west + east) / 2;
  const [left, right] = [top + thick.west, top + thick.east];
  const bend = `C ${middle - 60} ${left}, ${middle + 60} ${right}, ${east} ${right}`;
  // Weaker over a warm middle, but still an arrow at the trick's El Niño of 2.4 °C.
  const wind = 40 * (1 - 0.3 * warmth);
  const cloud = clamp(130 + 55 * warmth, 84, 300);
  return (
    <g>
      <defs>
        <marker
          id={marker}
          viewBox="0 0 8 8"
          refX={5}
          refY={4}
          markerWidth={9}
          markerHeight={9}
          markerUnits="userSpaceOnUse"
          orient="auto"
        >
          <path d="M0,0 L8,4 L0,8 Z" className="fill-current" />
        </marker>
      </defs>
      <rect x={west} y={top} width={east - west} height={floor - top} fill={hue(COOL_HUE)} fillOpacity={0.28} />
      <path
        d={`M ${west} ${top} L ${west} ${left} ${bend} L ${east} ${top} Z`}
        style={{ fill: "var(--bg-surface-2)" }}
      />
      <path
        d={`M ${west} ${top} L ${west} ${left} ${bend} L ${east} ${top} Z`}
        fill={hue(WARM_HUE)}
        fillOpacity={0.45}
      />
      <path d={`M ${west} ${left} ${bend}`} fill="none" stroke={hue(WARM_HUE)} strokeWidth={2.5} />
      <path
        d={`M 0 ${top - 10} L ${west - 8} ${top - 10} L ${west} ${top} L ${west} ${floor} L 0 ${floor} Z`}
        {...LAND}
      />
      <path
        d={`M ${width} ${top - 14} L ${east + 8} ${top - 14} L ${east} ${top} L ${east} ${floor} L ${width} ${floor} Z`}
        {...LAND}
      />
      {[200, 330, 460].map((x) =>
        Math.abs(wind) < 6 ? (
          <circle key={x} cx={x} cy={74} r={2} className="fill-current" />
        ) : (
          <line
            key={x}
            x1={x + wind / 2}
            y1={74}
            x2={x - wind / 2}
            y2={74}
            stroke="currentColor"
            strokeWidth={2.5}
            markerEnd={`url(#${marker})`}
          />
        ),
      )}
      <g stroke="currentColor" strokeWidth={1.5}>
        {[-18, -6, 6, 18].map((dx) => (
          <line key={dx} x1={cloud + dx} y1={44} x2={cloud + dx - 5} y2={58} />
        ))}
        <path
          d={`M ${cloud - 26} 40 a 11 11 0 0 1 4 -21 a 16 16 0 0 1 30 -4 a 13 13 0 0 1 16 25 Z`}
          style={{ fill: "var(--bg-surface)" }}
        />
      </g>
    </g>
  );
}

/** One wave's way as cells: each holds what it brings home, sent when that part of it left the middle. */
function WaveLane({ y, end, sent, cells }: { y: number; end: number; sent: (share: number) => number; cells: number }) {
  const hue = useChartHue();
  const wide = (end - OCEAN.west) / cells;
  return (
    <g>
      {Array.from({ length: cells }, (_, i) => {
        const strength = sent((i + 0.5) / cells);
        return (
          <rect
            key={i}
            x={OCEAN.west + i * wide}
            y={y}
            width={wide + 0.4}
            height={STRIP.tall}
            // The echo works against what sent it: a warm middle sends a wave that comes home cooling.
            fill={hue(strength > 0 ? COOL_HUE : WARM_HUE)}
            fillOpacity={clamp(Math.abs(strength) / 1.75, 0, 0.95)}
          />
        );
      })}
      <rect
        x={OCEAN.west}
        y={y}
        width={end - OCEAN.west}
        height={STRIP.tall}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
      />
    </g>
  );
}

/**
 * The Pacific cut along the equator, Asia at the left: the warm layer on the cold, the trade wind, the rain; and under
 * it the two waves under way, west and back, coloured by what they bring home.
 */
export function OceanView({ sea, temps, year }: { sea: Sea; temps: readonly number[]; year: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string, values?: Record<string, string>) => t(`experiments.elnino.view.${key}`, values);
  const warmth = warmthAt(temps, year);
  const end = OCEAN.west + sea.shore_km * STRIP.px_km;
  const days = (speed: number) => (sea.shore_km * 1000) / speed / DAY_S;
  const [out, back] = [days(ROSSBY_M_S), days(KELVIN_M_S)];
  // What the middle sent `d` days ago, as strong as it will come home.
  const ago = (d: number) => sea.echo * warmthAt(temps, year - d / YEAR_DAYS);
  const text = { fontSize: 15, className: "fill-current" };
  return (
    <svg
      viewBox={`0 0 ${OCEAN.width} ${STRIP.height}`}
      role="img"
      aria-label={t("experiments.elnino.view_ocean")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ocean warmth={warmth} marker="elnino-wind" />
      <path
        d={`M ${OCEAN.from} ${OCEAN.top - 7} v 7 H ${OCEAN.to} v -7`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
      />
      <text x={(OCEAN.from + OCEAN.to) / 2} y={OCEAN.top - 5} fontWeight={600} textAnchor="middle" {...text}>
        {`${signed(warmth, locale)} °C`}
      </text>
      <text x={552} y={22} textAnchor="end" {...text}>
        {w("wind")}
      </text>
      <text x={52} y={OCEAN.top + 24} {...text}>
        {w("warm")}
      </text>
      <text x={280} y={OCEAN.floor - 10} textAnchor="middle" {...text}>
        {w("cold")}
      </text>
      <text x={6} y={OCEAN.floor + 18} {...text}>
        {w("asia")}
      </text>
      <text x={OCEAN.width - 6} y={OCEAN.floor + 18} textAnchor="end" {...text}>
        {w("america")}
      </text>
      <text x={OCEAN.west} y={STRIP.out - 7} {...text}>
        {`← ${w("out", { days: formatNumber(out, 0, locale) })}`}
      </text>
      <WaveLane y={STRIP.out} end={end} cells={STRIP.cells} sent={(share) => ago((1 - share) * out)} />
      <WaveLane y={STRIP.back} end={end} cells={STRIP.cells} sent={(share) => ago(out + share * back)} />
      <text x={OCEAN.west} y={STRIP.back + STRIP.tall + 17} {...text}>
        {`→ ${w("back", { days: formatNumber(back, 0, locale) })}`}
      </text>
    </svg>
  );
}

/** One state of the sea without words, for the three pictures side by side. */
export function StateView({ warmth, label }: { warmth: number; label: string }) {
  return (
    <svg
      viewBox={`0 0 ${OCEAN.width} ${OCEAN.floor + 8}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ocean warmth={warmth} marker={`elnino-wind-${String(warmth).replace(/\W/g, "_")}`} />
    </svg>
  );
}

const CHART = { width: 320, height: 172, left: 34, right: 310, top: 24, base: 150, most: 3.6 };

/** The warmth over the years the page looks at: warm stretches above the upper mark, cold ones below the lower. */
export function RecordChart({ temps, year, years }: { temps: readonly number[]; year: number; years: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (a: number) => CHART.left + (a / years) * (CHART.right - CHART.left);
  const y = (c: number) => CHART.top + ((CHART.most - c) / (2 * CHART.most)) * (CHART.base - CHART.top);
  const line = useMemo(() => {
    const at = (a: number) => CHART.left + (a / years) * (CHART.right - CHART.left);
    const height = (c: number) => CHART.top + ((CHART.most - c) / (2 * CHART.most)) * (CHART.base - CHART.top);
    return Array.from({ length: years * 24 + 1 }, (_, i) => {
      const warmth = clamp(warmthAt(temps, i / 24), -CHART.most, CHART.most);
      return `${at(i / 24).toFixed(1)},${height(warmth).toFixed(1)}`;
    }).join(" ");
  }, [temps, years]);
  const area = `${x(0)},${y(0)} ${line} ${x(years)},${y(0)}`;
  const parts = [
    { key: "nino", hue: WARM_HUE, y: CHART.top, tall: y(MARK_C) - CHART.top, at: CHART.left },
    { key: "nina", hue: COOL_HUE, y: y(-MARK_C), tall: CHART.base - y(-MARK_C), at: CHART.left + 90 },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.elnino.view_record")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {parts.map((part) => (
        <g key={part.key}>
          <clipPath id={`elnino-${part.key}`}>
            <rect x={CHART.left} y={part.y} width={CHART.right - CHART.left} height={part.tall} />
          </clipPath>
          <polygon points={area} fill={hue(part.hue)} fillOpacity={0.6} clipPath={`url(#elnino-${part.key})`} />
          <rect x={part.at} y={7} width={9} height={9} fill={hue(part.hue)} fillOpacity={0.6} />
          <text x={part.at + 13} y={15} fontSize={10} className="fill-current">
            {t(`experiments.elnino.view.${part.key}`)}
          </text>
        </g>
      ))}
      {[MARK_C, -MARK_C].map((c) => (
        <line
          key={c}
          x1={CHART.left}
          y1={y(c)}
          x2={CHART.right}
          y2={y(c)}
          stroke="currentColor"
          strokeDasharray="3 3"
          strokeWidth={0.8}
        />
      ))}
      <polyline points={line} fill="none" stroke="currentColor" strokeWidth={1.2} />
      <line x1={x(year)} y1={CHART.top} x2={x(year)} y2={CHART.base} stroke="currentColor" strokeWidth={1.6} />
      <circle cx={x(year)} cy={y(warmthAt(temps, year))} r={3.5} className="fill-current" />
      {[2, 0, -2].map((c) => (
        <text key={c} x={CHART.left - 5} y={y(c) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
          {`${formatSigned(c)}${c > 0 ? " °C" : ""}`}
        </text>
      ))}
      {[0, 10, 20, 30, 40].map((a) => (
        <text
          key={a}
          x={x(a)}
          y={CHART.base + 14}
          fontSize={10}
          textAnchor={a === years ? "end" : "middle"}
          className="fill-current"
        >
          {a === years ? t("experiments.elnino.view.years", { n: formatNumber(a, 0, locale) }) : a}
        </text>
      ))}
    </svg>
  );
}

const GAPS = { width: 320, height: 136, left: 10, right: 310, top: 26, base: 112 };

/** How long it takes from one El Niño to the next: of a hundred gaps, how many last how many whole years. */
export function GapChart({ shown }: { shown: ElninoFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const most = Math.max(1, ...shown.by_year);
  const wide = (GAPS.right - GAPS.left) / shown.by_year.length;
  return (
    <svg
      viewBox={`0 0 ${GAPS.width} ${GAPS.height}`}
      role="img"
      aria-label={t("experiments.elnino.view_gaps")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {shown.by_year.map((count, i) => {
        const tall = (count / most) * (GAPS.base - GAPS.top);
        const [left, middle] = [GAPS.left + i * wide, GAPS.left + (i + 0.5) * wide];
        const percent = (100 * count) / Math.max(1, shown.gaps);
        return (
          <g key={i}>
            <rect
              x={left + 2}
              y={GAPS.base - tall}
              width={wide - 4}
              height={tall}
              fill={i >= 2 && i < 7 ? hue(WARM_HUE) : "currentColor"}
              fillOpacity={0.6}
            />
            {count > 0 && (
              <text x={middle} y={GAPS.base - tall - 4} fontSize={9} textAnchor="middle" className="fill-current">
                {percent < 1 ? "<1" : formatNumber(percent, 0, locale)}
              </text>
            )}
            <text x={middle} y={GAPS.base + 14} fontSize={9.5} textAnchor="middle" className="fill-current">
              {i === LONG_YEARS ? `${i}+` : `${i}–${i + 1}`}
            </text>
          </g>
        );
      })}
      <line x1={GAPS.left} y1={GAPS.base} x2={GAPS.right} y2={GAPS.base} stroke="currentColor" />
      <text x={GAPS.right} y={13} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.elnino.view.percent")}
      </text>
      {shown.gaps === 0 && (
        <text x={GAPS.width / 2} y={70} fontSize={12} textAnchor="middle" className="fill-current">
          {t("experiments.elnino.view.no_gaps")}
        </text>
      )}
    </svg>
  );
}
