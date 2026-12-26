/**
 * The drawings of the page "Protected without a jab": `TownView`, the town's 1600 people and who infected whom in the round shown,
 * `HundredView`, how far a hundred outbreaks came, and `ThresholdView`, the share that has to be immune over R₀.
 *
 * Apart from `herdimmunity-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `herdimmunity-sections.tsx` the text below it.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { HerdimmunityRequest } from "@/shared/types/experiments";
import { FLU_RANGE, MEASLES_RANGE, PEOPLE, R0, SIDE, threshold, type Outbreak } from "./simulate/herdimmunity";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: the vaccinated green, the unprotected blue, the ill red, as on the flu's page. */
const HUE = { vaccinated: 0, unprotected: 2, ill: 4 } as const;

const CELL = 10;
const WIDTH = SIDE * CELL;
const middle = (place: number) => ({
  x: (place % SIDE) * CELL + CELL / 2,
  y: Math.floor(place / SIDE) * CELL + CELL / 2,
});

/** Many discs as one path: 1600 elements of their own would be slow to draw. */
const discs = (places: readonly number[], r: number) =>
  places
    .map((place) => {
      const { x, y } = middle(place);
      return `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
    })
    .join("");

const squares = (places: readonly number[], half: number) =>
  places
    .map((place) => {
      const { x, y } = middle(place);
      return `M${x - half} ${y - half}h${2 * half}v${2 * half}h${-2 * half}z`;
    })
    .join("");

/** The shorter way round from one column or row to another, in places. */
const step = (from: number, to: number) => {
  const gap = to - from;
  return Math.abs(gap) <= SIDE / 2 ? gap : gap - Math.sign(gap) * SIDE;
};

/** From one person to the one infected, the shorter way: over an edge the line goes on at the other side. */
function link(from: number, to: number): string {
  const [a, b] = [middle(from), middle(to)];
  const dx = CELL * step(from % SIDE, to % SIDE);
  const dy = CELL * step(Math.floor(from / SIDE), Math.floor(to / SIDE));
  const there = `M${a.x} ${a.y}l${dx} ${dy}`;
  return a.x + dx === b.x && a.y + dy === b.y ? there : `${there}M${b.x} ${b.y}l${-dx} ${-dy}`;
}

/**
 * The town: small green squares the vaccinated, blue discs the unprotected, large red discs who is ill in this round, rings who has had
 * it; lines from who infected them.
 */
export function TownView({
  unprotected,
  wave,
  round,
}: {
  unprotected: readonly number[];
  wave: Outbreak;
  round: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const vaccinated = useMemo(() => {
    const open = new Set(unprotected);
    return squares(
      Array.from({ length: PEOPLE }, (_, place) => place).filter((place) => !open.has(place)),
      2,
    );
  }, [unprotected]);
  const before = round > 0 ? wave.rounds[round - 1] : 0;
  const now = wave.rounds[Math.min(round, wave.rounds.length - 1)];
  const had = wave.ill.slice(0, before);
  const ill = wave.ill.slice(before, now);
  const caught = new Set(wave.ill.slice(0, now));
  const lines = ill.map((place, i) => (wave.by[before + i] < 0 ? "" : link(wave.by[before + i], place))).join("");
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${WIDTH}`}
      role="img"
      aria-label={t("experiments.herdimmunity.view", {
        people: String(PEOPLE),
        open: String(unprotected.length),
        ill: String(ill.length),
        had: String(had.length),
      })}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={vaccinated} fill={hue(HUE.vaccinated)} fillOpacity={0.55} />
      <path d={lines} fill="none" stroke={hue(HUE.ill)} strokeWidth={1.2} strokeOpacity={0.45} />
      <path
        d={discs(
          unprotected.filter((place) => !caught.has(place)),
          3.8,
        )}
        fill={hue(HUE.unprotected)}
      />
      <path d={discs(had, 3.4)} fill="none" stroke="var(--text-primary)" strokeOpacity={0.7} strokeWidth={1.4} />
      <path d={discs(ill, 4.8)} fill={hue(HUE.ill)} />
    </svg>
  );
}

/** The bars' foot, the first one's left side, their pitch and width, and the height of a hundred outbreaks. */
const BARS = { foot: 150, first: 30, pitch: 30, wide: 26, full: 120 } as const;

/** How many of the hundred outbreaks reached which tenth of the unprotected; the tenth of the outbreak shown is outlined. */
export function HundredView({ bars, marked }: { bars: readonly number[]; marked: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  return (
    <svg
      viewBox="0 0 360 204"
      role="img"
      aria-label={t("experiments.herdimmunity.view_hundred")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {bars.map((count, i) => {
        const x = BARS.first + BARS.pitch * i + (BARS.pitch - BARS.wide) / 2;
        const height = (BARS.full * count) / 100;
        return (
          <g key={i}>
            <rect
              x={x}
              y={BARS.foot - height}
              width={BARS.wide}
              height={height}
              fill={hue(HUE.ill)}
              fillOpacity={0.75}
              stroke={marked === i ? "var(--text-primary)" : "none"}
              strokeWidth={3}
            />
            {count > 0 && (
              <text
                x={x + BARS.wide / 2}
                y={BARS.foot - height - 6}
                textAnchor="middle"
                fontSize={13}
                fill="var(--text-primary)"
                className="tabular-nums"
              >
                {formatNumber(count, 0, locale)}
              </text>
            )}
          </g>
        );
      })}
      <line x1={BARS.first} x2={BARS.first + 10 * BARS.pitch} y1={BARS.foot} y2={BARS.foot} stroke="currentColor" />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        {[0, 20, 40, 60, 80, 100].map((percent) => (
          <text key={percent} x={BARS.first + (BARS.pitch * percent) / 10} y={BARS.foot + 17}>
            {formatNumber(percent, 0, locale)}
          </text>
        ))}
        <text x={180} y={BARS.foot + 38}>
          {t("experiments.herdimmunity.hundred_axis")}
        </text>
      </g>
    </svg>
  );
}

const CHART = { left: 40, right: 346, top: 30, foot: 196 } as const;
const chartX = (r0: number) => CHART.left + ((r0 - 1) / (R0[1] - 1)) * (CHART.right - CHART.left);
const chartY = (share: number) => CHART.foot - share * (CHART.foot - CHART.top);
/** The curve from one R₀ to another. */
const curve = (from: number, to: number) =>
  Array.from({ length: 61 }, (_, i) => {
    const r0 = from + ((to - from) * i) / 60;
    return `${i === 0 ? "M" : "L"}${chartX(r0).toFixed(1)} ${chartY(threshold(r0)).toFixed(1)}`;
  }).join("");

/** The share that has to be immune over R₀, the flu's and the measles' stretch of it thick, and the reader's town as a dot. */
export function ThresholdView({ setup }: { setup?: HerdimmunityRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.herdimmunity.chart.${key}`);
  return (
    <svg
      viewBox="0 0 360 236"
      role="img"
      aria-label={w("view")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path d={`M${CHART.left} ${CHART.top}V${CHART.foot}H${CHART.right}`} fill="none" stroke="currentColor" />
      <g fontSize={12} className="fill-current">
        {[0, 0.5, 1].map((share) => (
          <text key={share} x={CHART.left - 6} y={chartY(share) + 4} textAnchor="end">
            {formatNumber(100 * share, 0, locale)}
          </text>
        ))}
        {[1, 5, 10, 15].map((r0) => (
          <text key={r0} x={chartX(r0)} y={CHART.foot + 16} textAnchor="middle">
            {formatNumber(r0, 0, locale)}
          </text>
        ))}
        <text x={8} y={16}>
          {w("axis_share")}
        </text>
        <text x={CHART.right} y={CHART.foot + 33} textAnchor="end">
          {w("axis_r0")}
        </text>
      </g>
      <path d={curve(1, R0[1])} fill="none" stroke="currentColor" strokeWidth={1.8} />
      {[FLU_RANGE, MEASLES_RANGE].map(([from, to]) => (
        <path key={from} d={curve(from, to)} fill="none" stroke={hue(HUE.ill)} strokeWidth={6} />
      ))}
      <g fontSize={13} fill="var(--text-primary)">
        <text x={chartX(FLU_RANGE[1]) + 12} y={chartY(threshold(FLU_RANGE[0])) + 4}>
          {w("flu")}
        </text>
        <text x={chartX(15)} y={22} textAnchor="middle">
          {w("measles")}
        </text>
      </g>
      {setup && (
        <circle
          cx={chartX(setup.r0)}
          cy={chartY(setup.vaccinated)}
          r={6}
          fill={hue(HUE.vaccinated)}
          stroke="var(--text-primary)"
          strokeWidth={2}
        />
      )}
    </svg>
  );
}
