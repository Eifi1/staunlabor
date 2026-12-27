/**
 * The drawings of the page on the wave that does not spread: `CanalView`, `RowsView`, `HeightsView`. The page holds the
 * state and the play, `soliton-sections.tsx` the text below it. Every height drawn is the port's
 * (`simulate/soliton.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { calmSpeed, figures, HEIGHT_M, seen, surface, type Setup, type SolitonFigures } from "./simulate/soliton";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 1;
const LONE_HUE = 4;

type Point = readonly [number, number];

const line = (points: Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The largest of 1, 2 and 5 times a power of ten that is not above `most`. */
function round(most: number): number {
  const ten = 10 ** Math.floor(Math.log10(most));
  return ([5, 2, 1].find((f) => f * ten <= most) ?? 1) * ten;
}

/** The water over the picture's width, `n` pieces, each point metres from the rider and height in m; what has run past
 *  an edge (only the steepening hump moves its points) stays on it. `kind` is what runs, if not the setup's. */
function water(setup: Setup, t: number, n: number, kind = setup.kind): Point[] {
  const [back, ahead] = seen(setup);
  return Array.from({ length: n + 1 }, (_, i): Point => {
    const [x, height] = surface({ ...setup, kind }, -back + ((back + ahead) * i) / n, t);
    // The calm water ahead falls behind the rider too: without the last point kept there the water ended short of the edge.
    return [i === n ? ahead : Math.max(-back, Math.min(ahead, x)), height];
  });
}

/** A time of the ride, and a way along the canal, in the unit that suits it. */
export function timeOf(s: number, locale: string): string {
  if (s >= 600) return `${formatNumber(s / 60, 0, locale)}\u00a0min`;
  return `${formatNumber(s, s < 10 ? 1 : 0, locale)}\u00a0s`;
}
export function wayOf(m: number, locale: string): string {
  if (m >= 1000) return `${formatNumber(m / 1000, 1, locale)}\u00a0km`;
  return `${formatNumber(m, 0, locale)}\u00a0m`;
}

/** The canal: the still water's line, the axis on the left, and how high 1 m is drawn. */
const CANAL = { width: 360, height: 220, left: 40, right: 352, still: 156, tall: 275 };

/**
 * The canal from the side, seen by the rider: the water now, and for a hump with one effect alone the wave in which both
 * act, dashed. Heights in cm on the left, a length to compare with below.
 */
export function CanalView({ setup, shown, clock }: { setup: Setup; shown: SolitonFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, still, tall } = CANAL;
  const [back, ahead] = seen(setup);
  const scale = (right - left) / (back + ahead);
  const place = ([x, up]: Point): Point => [left + (x + back) * scale, still - up * tall];
  const top = line(water(setup, clock, 240).map(place));
  const oneEffect = setup.kind === "spread" || setup.kind === "steep";
  const bar = round((back + ahead) / 4);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t(`experiments.soliton.view_${setup.kind}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 0.2, 0.4].map((up) => (
        <g key={up}>
          <line
            x1={left}
            x2={right}
            y1={still - up * tall}
            y2={still - up * tall}
            stroke="currentColor"
            strokeOpacity={0.35}
            strokeDasharray="2 4"
          />
          <text x={left - 5} y={still - up * tall + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(100 * up, 0, locale)}
          </text>
        </g>
      ))}
      <text x={left - 5} y={20} fontSize={12} textAnchor="end" className="fill-current">
        cm
      </text>
      <polygon points={`${left},${height} ${top} ${right},${height}`} fill={hue(WATER_HUE)} fillOpacity={0.3} />
      <polyline points={top} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2.5} strokeLinejoin="round" />
      {oneEffect && (
        <polyline
          points={line(water(setup, 0, 240, "alone").map(place))}
          fill="none"
          stroke={hue(LONE_HUE)}
          strokeWidth={2}
          strokeDasharray="5 4"
        />
      )}
      <path
        d={`M${left + 10},${height - 16} v6 h${(bar * scale).toFixed(1)} v-6`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={left + 18 + bar * scale} y={height - 8} fontSize={12} className="fill-current">
        {`${formatNumber(bar, 0, locale)}\u00a0m`}
      </text>
      <text x={right} y={20} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.soliton.play.clock", {
          t: timeOf(clock, locale),
          d: wayOf((shown.ride_m * clock) / shown.run_s, locale),
        })}
      </text>
    </svg>
  );
}

const ROWS = { width: 360, height: 268, left: 52, right: 352, top: 46, step: 17, count: 13, tall: 95 };

/** Where each crest would be from the rider without the meeting, at the start and at the end of the ride, m. */
function pathsOf(shown: SolitonFigures): { key: string; from: number; to: number }[] {
  const way = ((shown.speed_m_s - shown.low_speed_m_s) * shown.run_s) / 4;
  return [
    { key: "tall", from: -way - shown.jump_m / 2, to: way - shown.jump_m / 2 },
    { key: "low", from: way + shown.setback_m / 2, to: -way + shown.setback_m / 2 },
  ];
}

/** The same ride at thirteen moments, one row below the other, the one nearest to now in colour. */
export function RowsView({ setup, shown, clock }: { setup: Setup; shown: SolitonFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, step, count, tall } = ROWS;
  const [back, ahead] = seen(setup);
  const across = (x: number) => left + ((x + back) * (right - left)) / (back + ahead);
  const still = (row: number) => top + row * step;
  const rows = useMemo(
    () => Array.from({ length: ROWS.count }, (_, i) => water(setup, (shown.run_s * i) / (ROWS.count - 1), 160)),
    [setup, shown.run_s],
  );
  const now = Math.round((clock / shown.run_s) * (count - 1));
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.soliton.view_rows")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map((points, row) => {
        const drawn = line(points.map(([x, up]): Point => [across(x), still(row) - up * tall]));
        return (
          <g key={row}>
            <polygon
              points={`${left},${still(row) + 2} ${drawn} ${right},${still(row) + 2}`}
              fill="var(--bg-surface-2)"
              fillOpacity={0.8}
            />
            <polyline
              points={drawn}
              fill="none"
              stroke={row === now ? hue(WATER_HUE) : "currentColor"}
              strokeWidth={row === now ? 2.5 : 1.2}
            />
          </g>
        );
      })}
      {setup.kind === "two" &&
        pathsOf(shown).map(({ key, from, to }) => (
          <line
            key={key}
            x1={across(from)}
            x2={across(to)}
            y1={still(0)}
            y2={still(count - 1)}
            stroke={hue(LONE_HUE)}
            strokeWidth={1.5}
            strokeDasharray="5 4"
          />
        ))}
      {[0, 6, 12].map((row) => (
        <text key={row} x={left - 6} y={still(row) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {timeOf((shown.run_s * row) / (count - 1), locale)}
        </text>
      ))}
    </svg>
  );
}

/** Three heights in one canal, a row each: metres from the calm line, and seconds since they started on it. */
const HEIGHTS = { width: 360, height: 212, left: 8, right: 352, back: 14, ahead: 20, after: 20, tall: 140 };

export function HeightsView({ depthM }: { depthM: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, back, ahead, after, tall } = HEIGHTS;
  const across = (x: number) => left + ((x + back) * (right - left)) / (back + ahead);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.soliton.view_heights")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={across(0)} x2={across(0)} y1={8} y2={height - 8} stroke="currentColor" strokeDasharray="5 4" />
      {[HEIGHT_M[1], HEIGHT_M[1] / 2, HEIGHT_M[0]].map((high, row) => {
        const wave: Setup = { depth_m: depthM, height_m: high, share: 0.5, kind: "alone" };
        const f = figures(wave);
        const crestAt = (f.speed_m_s - calmSpeed(wave)) * after;
        const still = 66 + row * 66;
        const points = Array.from({ length: 171 }, (_, i): Point => {
          const x = -back + ((back + ahead) * i) / 170;
          return [across(x), still - surface(wave, x - crestAt, 0)[1] * tall];
        });
        return (
          <g key={high}>
            <polygon
              points={`${left},${still} ${line(points)} ${right},${still}`}
              fill={hue(WATER_HUE)}
              fillOpacity={0.3}
            />
            <polyline points={line(points)} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2} />
            {/* In two lines: in one it ran into the line of the calm speed. */}
            <g fontSize={12} className="fill-current">
              <text x={left + 4} y={still - 42} fontWeight={600}>
                {`${n(100 * high, 0)}\u00a0cm`}
              </text>
              <text x={left + 4} y={still - 27}>
                {`${n(3.6 * f.speed_m_s, 1)}\u00a0km/h, ${n(f.length_m, 1)}\u00a0m`}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
