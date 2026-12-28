/**
 * The drawings of the page of random parking: `StreetView`, `GapsChart`, `FillingChart`.
 *
 * Apart from `randomparking-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `randomparking-sections.tsx` the text below it. Every number drawn is the port's (`simulate/randomparking.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { covered, type Car, type Setup, type StreetFigures } from "./simulate/randomparking";
import { STAGE, VIEW_FRAME } from "./stage";

const HUE = { car: 0, open: 1, newest: 2 } as const;

/** The kerb cut into up to four rows, read on like lines of text; `share` is a car's height by its length. */
const STREET_VIEW = { width: 340, height: 176, left: 8, rows: 4, row: 42, top: 6, kerb: 32, share: 0.45, tall: 22 };

/** The piece of the row `row` that something from `from` to `to` (car lengths from the kerb's start) covers, or null. */
function piece(row: number, long: number, from: number, to: number) {
  const start = Math.max(0, from - row * long);
  const end = Math.min(long, to - row * long);
  return end - start > 1e-6 ? { start, long: end - start, whole: end - start > to - from - 1e-6 } : null;
}

/** The spans that still take a car, from their start to their end: gaps long enough, or the free ones of `bays` painted bays. */
function openSpans({ street, way, bay }: Setup, cars: readonly Car[], bays: number): [number, number][] {
  if (way === "bays") {
    const taken = new Set(cars.map((car) => Math.floor((car.at + 0.5) / bay)));
    return Array.from({ length: bays }, (_, i) => i)
      .filter((i) => !taken.has(i))
      .map((i) => [i * bay, (i + 1) * bay]);
  }
  const rears = cars.map((car) => car.at).sort((a, b) => a - b);
  return [...rears, street]
    .map((next, i): [number, number] => [i === 0 ? 0 : rears[i - 1] + 1, next])
    .filter(([from, to]) => to - from >= 1);
}

/** The street from above with `parked` cars: the one that came last and the gaps that still take one stand out until it is full. */
export function StreetView({ setup, cars, parked }: { setup: Setup; cars: readonly Car[]; parked: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { width, height, left, top, row: pitch, kerb, share, tall } = STREET_VIEW;
  const { street, way, bay } = setup;
  const rows = Math.min(STREET_VIEW.rows, Math.ceil(street / 10));
  const long = street / rows;
  const unit = (width - 2 * left) / long;
  const high = Math.min(tall, unit * share);
  const here = cars.slice(0, parked);
  const full = parked >= cars.length;
  const open = openSpans(setup, here, cars.length);
  // Fewer rows stand in the middle of the picture.
  const line = (row: number) => top + ((STREET_VIEW.rows - rows) / 2 + row) * pitch + kerb;
  const marks = way === "bays" ? Array.from({ length: cars.length + 1 }, (_, i) => i * bay) : [];
  const rowsOf = Array.from({ length: rows }, (_, row) => row);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.randomparking.view_street")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rowsOf.map((row) => (
        <g key={row}>
          {open.map(([from, to]) => {
            const part = piece(row, long, from, to);
            return (
              part && (
                <rect
                  key={from}
                  x={left + part.start * unit}
                  y={line(row) - high - 4}
                  width={part.long * unit}
                  height={high + 4}
                  fill={hue(HUE.open)}
                  fillOpacity={0.25}
                />
              )
            );
          })}
          {marks
            .filter((at) => at >= row * long - 1e-6 && at <= (row + 1) * long + 1e-6)
            .map((at) => {
              const x = left + (at - row * long) * unit;
              return (
                <line
                  key={at}
                  x1={x}
                  x2={x}
                  y1={line(row) - high - 4}
                  y2={line(row)}
                  stroke="currentColor"
                  strokeWidth={1.2}
                />
              );
            })}
          {here.map((car, i) => {
            const part = piece(row, long, car.at, car.at + 1);
            if (!part) return null;
            const x = left + part.start * unit;
            const y = line(row) - high - 2;
            return (
              <g key={i}>
                <rect
                  x={x}
                  y={y}
                  width={part.long * unit}
                  height={high}
                  rx={Math.min(high * 0.28, (part.long * unit) / 2)}
                  fill={hue(!full && i === parked - 1 ? HUE.newest : HUE.car)}
                  stroke="var(--bg-surface-2)"
                  strokeWidth={1}
                />
                {part.whole && (
                  <rect
                    x={x + 0.27 * unit}
                    y={y + 0.17 * high}
                    width={0.46 * unit}
                    height={0.66 * high}
                    rx={high * 0.12}
                    fill="var(--bg-surface-2)"
                    fillOpacity={0.55}
                  />
                )}
              </g>
            );
          })}
          <line x1={left} x2={width - left} y1={line(row)} y2={line(row)} stroke="currentColor" strokeWidth={1.6} />
        </g>
      ))}
    </svg>
  );
}

/** The gaps' chart: up to two car lengths tall; a bar is at most `widest` wide, so that a few do not become blocks. */
const GAPS = { width: 340, height: 214, left: 26, right: 330, top: 62, base: 186, most: 2, widest: 24 };

/** Every gap as a bar, the longest first, against the length of a car. */
export function GapsChart({ gaps }: { gaps: readonly number[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, base, most, widest } = GAPS;
  const step = Math.min(widest, (right - left) / gaps.length);
  const y = (long: number) => base - (Math.min(long, most) / most) * (base - top);
  const g = (key: string) => t(`experiments.randomparking.gaps.${key}`);
  return (
    <svg
      viewBox={`0 0 ${GAPS.width} ${GAPS.height}`}
      role="img"
      aria-label={t("experiments.randomparking.view_gaps")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {(["open", "car"] as const).map((key, i) => (
        <g key={key}>
          <rect x={10} y={7 + i * 15} width={14} height={9} fill={hue(HUE[key])} fillOpacity={0.75} />
          <text x={30} y={15.5 + i * 15} fontSize={10.5} className="fill-current">
            {g(key === "open" ? "open" : "short")}
          </text>
        </g>
      ))}
      <line x1={10} x2={24} y1={42} y2={42} stroke="currentColor" strokeWidth={2} strokeDasharray="5 3" />
      <text x={30} y={45.5} fontSize={10.5} className="fill-current">
        {g("car")}
      </text>
      {gaps.map((gap, i) => (
        <rect
          key={i}
          x={left + i * step}
          y={y(gap)}
          width={step * 0.8}
          height={base - y(gap)}
          fill={hue(gap >= 1 ? HUE.open : HUE.car)}
          fillOpacity={0.75}
        />
      ))}
      {[0, 1, 2].map((tick) => (
        <text key={tick} x={left - 6} y={y(tick) + 3.5} fontSize={10.5} textAnchor="end" className="fill-current">
          {tick}
        </text>
      ))}
      <line x1={left} x2={right} y1={y(1)} y2={y(1)} stroke="currentColor" strokeWidth={2} strokeDasharray="5 3" />
      <line x1={left} x2={right} y1={base} y2={base} stroke="currentColor" />
      <text x={(left + right) / 2} y={base + 18} fontSize={10.5} textAnchor="middle" className="fill-current">
        {g("axis")}
      </text>
    </svg>
  );
}

/** The filling: arrivals per car length from 0.1 to 1000, ten times as many every quarter of the width. */
const FILL = { width: 340, height: 220, left: 40, right: 320, top: 14, base: 176, low: -1, high: 3 };
const DECADES = [-1, 0, 1, 2, 3];
/** The points named in the picture, by their arrivals per car length. */
const NAMED = [1, 10, 100];

/** How much of a long street is covered, the more cars have come by; the dashed line is where it ends. */
export function FillingChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, low, high } = FILL;
  const x = (decade: number) => left + ((decade - low) / (high - low)) * (right - left);
  const y = (share: number) => base - share * (base - top);
  const percent = (share: number, digits: number) =>
    t("experiments.randomparking.filling.percent", { value: formatNumber(100 * share, digits, locale) });
  const curve = Array.from({ length: 81 }, (_, i) => low + (i / 80) * (high - low));
  const limit = covered(Infinity);
  return (
    <svg
      viewBox={`0 0 ${FILL.width} ${FILL.height}`}
      role="img"
      aria-label={t("experiments.randomparking.view_filling")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 0.5, 1].map((share) => (
        <g key={share}>
          <line
            x1={left}
            x2={right}
            y1={y(share)}
            y2={y(share)}
            stroke="currentColor"
            strokeOpacity={share ? 0.2 : 1}
          />
          <text x={left - 5} y={y(share) + 3.5} fontSize={10.5} textAnchor="end" className="fill-current">
            {percent(share, 0)}
          </text>
        </g>
      ))}
      {DECADES.map((decade) => (
        <g key={decade}>
          <line x1={x(decade)} x2={x(decade)} y1={base} y2={base + 4} stroke="currentColor" />
          <text x={x(decade)} y={base + 16} fontSize={10.5} textAnchor="middle" className="fill-current">
            {formatNumber(10 ** decade, decade < 0 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      <text x={(left + right) / 2} y={base + 33} fontSize={10.5} textAnchor="middle" className="fill-current">
        {t("experiments.randomparking.filling.axis")}
      </text>
      <line
        x1={left}
        x2={right}
        y1={y(limit)}
        y2={y(limit)}
        stroke="currentColor"
        strokeWidth={1.4}
        strokeDasharray="5 3"
      />
      <text x={left + 6} y={y(limit) - 6} fontSize={10.5} className="fill-current">
        {percent(limit, 2)}
      </text>
      <polyline
        points={curve.map((decade) => `${x(decade).toFixed(2)},${y(covered(10 ** decade)).toFixed(2)}`).join(" ")}
        fill="none"
        stroke={hue(HUE.car)}
        strokeWidth={2.4}
      />
      {NAMED.map((arrivals) => {
        const share = covered(arrivals);
        return (
          <g key={arrivals}>
            <circle cx={x(Math.log10(arrivals))} cy={y(share)} r={3.4} fill={hue(HUE.car)} />
            <text x={x(Math.log10(arrivals)) + 7} y={y(share) + 16} fontSize={10.5} className="fill-current">
              {percent(share, 1)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
