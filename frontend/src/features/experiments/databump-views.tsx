/**
 * The drawings of the page of the bump in the data: `CountsView`, `SigmaChart`, `SearchesChart`.
 *
 * Apart from `databump-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `databump-sections.tsx` the text below it. Every number drawn is the port's (`simulate/databump.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  background,
  DATA,
  DISCOVERY,
  HALF_WINDOW_GEV,
  HINT,
  RANGE_GEV,
  SEARCHES,
  type Look,
} from "./simulate/databump";
import { STAGE, VIEW_FRAME } from "./stage";

const HUE = { bump: 2, counts: 0 } as const;

/** The two panels, one over the other: the pairs, and what is left of them without the ground. */
const VIEW = { width: 340, height: 322, left: 42, right: 330, top: 24, base: 176, over: 202, middle: 248, under: 294 };
/** What the panels hold for `data = 1`, pairs per 2 GeV: they grow with the data, so that the ground keeps its shape. */
const FULL = { pairs: 4500, rest: 200 };
/** A dot stands for four of the engine's bins, 2 GeV. */
const PER_DOT = 4;
const DOT_GEV = 2;

const gevX = (gev: number) =>
  VIEW.left + ((gev - RANGE_GEV[0]) / (RANGE_GEV[1] - RANGE_GEV[0])) * (VIEW.right - VIEW.left);

/** The ground's line, once: its shape does not change with the data. */
const GROUND_LINE = Array.from({ length: 30 }, (_, k) => {
  const low = RANGE_GEV[0] + k * DOT_GEV;
  return { gev: low + DOT_GEV / 2, pairs: background(low, low + DOT_GEV) };
});

/** The pairs over the mass, and below them what is left when the ground is taken away, the strongest bump's window marked. */
export function CountsView({ counts, data, best }: { counts: readonly number[]; data: number; best: Look }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (value: number) => formatNumber(value, 0, locale);
  const { left, right, top, base, over, middle, under } = VIEW;
  const y = (pairs: number) => base - (pairs / (FULL.pairs * data)) * (base - top);
  const yRest = (pairs: number) => middle - (pairs / (FULL.rest * data)) * (middle - over);
  const dots = GROUND_LINE.map(({ gev, pairs }, k) => {
    const seen = counts.slice(k * PER_DOT, (k + 1) * PER_DOT).reduce((sum, m) => sum + m, 0);
    return { x: gevX(gev), seen, rest: seen - pairs * data, wobble: Math.sqrt(seen) };
  });
  const band = { x: gevX(best.at_gev - HALF_WINDOW_GEV), width: gevX(RANGE_GEV[0] + 2 * HALF_WINDOW_GEV) - left };
  const label = Math.min(right - 28, Math.max(left + 28, gevX(best.at_gev)));
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.databump.view_counts")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id="databump-rest">
          <rect x={left} y={over} width={right - left} height={under - over} />
        </clipPath>
      </defs>
      {[
        { y: top, height: base - top },
        { y: over, height: under - over },
      ].map((panel) => (
        <g key={panel.y}>
          <rect {...band} {...panel} fill={hue(HUE.bump)} fillOpacity={0.22} />
          <rect x={left} width={right - left} {...panel} fill="none" stroke="currentColor" strokeOpacity={0.5} />
        </g>
      ))}
      <polyline
        points={GROUND_LINE.map((p) => `${gevX(p.gev).toFixed(1)},${y(p.pairs * data).toFixed(1)}`).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <line x1={left} y1={middle} x2={right} y2={middle} stroke="currentColor" strokeWidth={1.2} />
      {dots.map((dot) => (
        <circle key={dot.x} cx={dot.x} cy={y(dot.seen)} r={2.6} fill={hue(HUE.counts)} />
      ))}
      <g clipPath="url(#databump-rest)" fill={hue(HUE.counts)} stroke={hue(HUE.counts)}>
        {dots.map((dot) => (
          <g key={dot.x}>
            <line x1={dot.x} x2={dot.x} y1={yRest(dot.rest - dot.wobble)} y2={yRest(dot.rest + dot.wobble)} />
            <circle cx={dot.x} cy={yRest(dot.rest)} r={2.6} stroke="none" />
          </g>
        ))}
      </g>
      <text x={left} y={top - 9} fontSize={10.5} className="fill-current">
        {t("experiments.databump.counts.pairs")}
      </text>
      <text x={left} y={over - 8} fontSize={10.5} className="fill-current">
        {t("experiments.databump.counts.rest")}
      </text>
      <text x={label} y={top + 12} fontSize={10.5} fontWeight={600} textAnchor="middle" className="fill-current">
        {`${formatNumber(best.at_gev, 1, locale)} GeV`}
      </text>
      {[0, 2000, 4000].map((pairs) => (
        <text
          key={pairs}
          x={left - 5}
          y={y(pairs * data) + 3.5}
          fontSize={10}
          textAnchor="end"
          className="fill-current"
        >
          {n(pairs * data)}
        </text>
      ))}
      {[-100, 0, 100].map((pairs) => (
        <text
          key={pairs}
          x={left - 5}
          y={yRest(pairs * data) + 3.5}
          fontSize={10}
          textAnchor="end"
          className="fill-current"
        >
          {n(pairs * data)}
        </text>
      ))}
      {[100, 110, 120, 130, 140].map((gev) => (
        <text
          key={gev}
          x={gevX(gev)}
          y={under + 14}
          fontSize={10}
          textAnchor={gev === 100 ? "start" : "middle"}
          className="fill-current"
        >
          {gev}
        </text>
      ))}
      <text x={right} y={under + 14} fontSize={10} textAnchor="end" className="fill-current">
        160 GeV
      </text>
    </svg>
  );
}

const CHART = { width: 340, height: 204, left: 26, right: 330, top: 42, base: 176 };

/** The strongest bump's sigma over the data collected so far, and what is expected at the particle's place. */
export function SigmaChart({
  path,
  data,
  expected,
}: {
  path: readonly number[];
  data: number;
  /** The sigma expected at the particle's place with ten times the data; naught without a particle. */
  expected: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const most = Math.max(DISCOVERY + 1, Math.ceil(Math.max(expected, ...path)));
  const x = (amount: number) => left + (amount / DATA[1]) * (right - left);
  const y = (sigma: number) => base - (sigma / most) * (base - top);
  const steps = Math.round((data / DATA[1]) * path.length);
  const so = path.slice(0, steps).map((sigma, i) => ({ x: x(((i + 1) / path.length) * DATA[1]), y: y(sigma) }));
  const here = so[so.length - 1];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.databump.view_sigma")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      {[HINT, DISCOVERY].map((sigma) => (
        <line
          key={sigma}
          x1={left}
          y1={y(sigma)}
          x2={right}
          y2={y(sigma)}
          stroke="currentColor"
          strokeOpacity={0.7}
          strokeDasharray="4 4"
        />
      ))}
      {expected > 0 && (
        <polyline
          points={path
            .map((_, i) => {
              const share = (i + 1) / path.length;
              return `${x(share * DATA[1]).toFixed(1)},${y(expected * Math.sqrt(share)).toFixed(1)}`;
            })
            .join(" ")}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
        />
      )}
      <polyline
        points={so.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(HUE.bump)}
        strokeWidth={2.5}
      />
      <circle cx={here.x} cy={here.y} r={4} fill={hue(HUE.bump)} />
      <line x1={left} y1={12} x2={left + 16} y2={12} stroke={hue(HUE.bump)} strokeWidth={2.5} />
      <text x={left + 21} y={15.5} fontSize={10.5} className="fill-current">
        {t("experiments.databump.sigma.strongest")}
      </text>
      {expected > 0 && (
        <>
          <line x1={left} y1={27} x2={left + 16} y2={27} stroke="currentColor" strokeWidth={1.5} />
          <text x={left + 21} y={30.5} fontSize={10.5} className="fill-current">
            {t("experiments.databump.sigma.expected")}
          </text>
        </>
      )}
      {[0, HINT, DISCOVERY].map((sigma) => (
        <text key={sigma} x={left - 5} y={y(sigma) + 3.5} fontSize={10.5} textAnchor="end" className="fill-current">
          {sigma}
        </text>
      ))}
      {[2, 4, 6, 8, 10].map((amount) => (
        <text
          key={amount}
          x={x(amount)}
          y={base + 16}
          fontSize={10.5}
          textAnchor={amount === DATA[1] ? "end" : "middle"}
          className="fill-current"
        >
          {`${formatNumber(amount, 0, locale)} ×`}
        </text>
      ))}
    </svg>
  );
}

const BARS = { width: 340, height: 196, left: 14, right: 326, top: 52, base: 168, low: 0.5, high: 5.5, step: 0.25 };

/** How strong the strongest bump of each search without a particle is, those of three sigma and more in the bump's colour. */
export function SearchesChart({ empty }: { empty: readonly number[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, base, low, high, step } = BARS;
  const x = (sigma: number) => left + ((sigma - low) / (high - low)) * (right - left);
  const bars = Array.from({ length: Math.round((high - low) / step) }, (_, k) => {
    const from = low + k * step;
    return { from, many: empty.filter((z) => z >= from && z < from + step).length };
  });
  const most = Math.max(...bars.map((bar) => bar.many));
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.databump.view_searches")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {bars.map((bar) => {
        const height = (bar.many / most) * (base - top);
        return (
          <rect
            key={bar.from}
            x={x(bar.from) + 1}
            y={base - height}
            width={x(low + step) - left - 2}
            height={height}
            fill={hue(bar.from >= HINT ? HUE.bump : HUE.counts)}
          />
        );
      })}
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={x(HINT)} y1={28} x2={x(HINT)} y2={base} stroke="currentColor" strokeDasharray="4 4" />
      <line x1={x(DISCOVERY)} y1={60} x2={x(DISCOVERY)} y2={base} stroke="currentColor" strokeDasharray="4 4" />
      <text x={x(HINT) - 4} y={20} fontSize={10.5} className="fill-current">
        {t("experiments.databump.searches.hint", {
          many: String(empty.filter((z) => z >= HINT).length),
          all: String(SEARCHES),
        })}
      </text>
      <text x={x(DISCOVERY)} y={52} fontSize={10.5} textAnchor="middle" className="fill-current">
        {t("experiments.databump.searches.discovery")}
      </text>
      {[1, 2, 3, 4, 5].map((sigma) => (
        <text key={sigma} x={x(sigma)} y={base + 16} fontSize={10.5} textAnchor="middle" className="fill-current">
          {`${sigma} σ`}
        </text>
      ))}
    </svg>
  );
}
