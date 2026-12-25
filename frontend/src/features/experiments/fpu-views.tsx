/**
 * The drawings of the page of the vibration that comes back: `ChainView`, `SharesChart`, `ReturnView`.
 *
 * Apart from `fpu-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `fpu-sections.tsx` the text below it. Every row and every share drawn is the port's (`simulate/fpu.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { exposures, MOST_SWINGS, run, type Chain, type Track } from "./simulate/fpu";
import { STAGE, VIEW_FRAME } from "./stage";

/** How many moments of a swing stand in one picture, as in a photograph with a flash that fires so often. */
const FLASHES = 16;

/** The row in its frame: the walls' places, the height of the line of rest and how far up a displacement of 1 goes. */
interface Place {
  left: number;
  right: number;
  rest: number;
  scale: number;
}

const pointsOf = (row: readonly number[], { left, right, rest, scale }: Place): (readonly [number, number])[] =>
  row.map((up, i) => [left + (i / (row.length - 1)) * (right - left), rest - scale * up]);

const lineOf = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** All the moments of one swing in one picture, between the two walls. */
function Flashes({ all, place, faint }: { all: readonly number[][]; place: Place; faint: number }) {
  const hue = useChartHue();
  const { left, right, rest, scale } = place;
  return (
    <g>
      <line x1={left} y1={rest} x2={right} y2={rest} stroke="currentColor" strokeOpacity={0.35} strokeDasharray="4 4" />
      {all.map((row, k) => (
        <polyline
          key={k}
          points={lineOf(pointsOf(row, place))}
          fill="none"
          stroke={hue(0)}
          strokeOpacity={faint}
          strokeWidth={1.8}
        />
      ))}
      {[left, right].map((x) => (
        <line key={x} x1={x} y1={rest - scale} x2={x} y2={rest + scale} stroke="currentColor" strokeWidth={4} />
      ))}
    </g>
  );
}

const SCENE = { width: 460, height: 262 };
const SCENE_PLACE: Place = { left: 16, right: 444, rest: 148, scale: 100 };

/** The row between two of the swing's moments. */
function between(all: readonly number[][], part: number): number[] {
  const at = Math.min(part * FLASHES, FLASHES - 1e-9);
  const k = Math.floor(at);
  return all[k].map((up, i) => up + (at - k) * (all[k + 1][i] - up));
}

/**
 * The masses between the walls, their displacement drawn upwards: every sixteenth of the present swing in one picture and, in slow
 * motion, the row itself moving through it; above, the swing's number and what the first vibration holds.
 */
export function ChainView({ chain, track, clock, slow }: { chain: Chain; track: Track; clock: number; slow: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const swing = Math.min(track.rows.length - 1, Math.floor(clock));
  const all = useMemo(() => exposures(chain, track.rows[swing], FLASHES), [chain, track, swing]);
  const masses = slow ? pointsOf(between(all, clock - swing), SCENE_PLACE) : [];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.fpu.view_chain")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Flashes all={all} place={SCENE_PLACE} faint={slow ? 0.25 : 0.6} />
      {slow && (
        <g>
          <polyline points={lineOf(masses)} fill="none" stroke="currentColor" strokeWidth={2} />
          {masses.slice(1, -1).map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={4.5} fill={hue(0)} stroke="currentColor" />
          ))}
        </g>
      )}
      <text x={14} y={26} fontSize={15} className="fill-current">
        {t("experiments.fpu.scene.swing", { value: formatNumber(swing, 0, locale) })}
      </text>
      <text x={SCENE.width - 14} y={26} fontSize={15} textAnchor="end" className="fill-current">
        {t("experiments.fpu.scene.first", { value: formatNumber(100 * track.shares[swing][0], 0, locale) })}
      </text>
    </svg>
  );
}

/** The chart's frame and the box of its curves; how many vibrations have a curve of their own. */
const CHART = { width: 360, height: 206, left: 46, right: 348, top: 40, low: 164 };
const OWN = 5;

const chartX = (swing: number) => CHART.left + (swing / MOST_SWINGS) * (CHART.right - CHART.left);
const chartY = (share: number) => CHART.low - share * (CHART.low - CHART.top);

const others = (now: readonly number[]) => now.slice(OWN).reduce((sum, share) => sum + share, 0);

/** Who holds how much of the energy, swing by swing up to the present one: the first five vibrations, and all others together. */
export function SharesChart({ track, swing }: { track: Track; swing: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curves = useMemo(() => {
    const seen = track.shares.slice(0, swing + 1);
    const curve = (of: (now: readonly number[]) => number) =>
      seen.map((now, n) => `${chartX(n).toFixed(1)},${chartY(of(now)).toFixed(1)}`).join(" ");
    return [...Array.from({ length: OWN }, (_, k) => curve((now) => now[k])), curve(others)];
  }, [track, swing]);
  const styles = curves.map((_, k) =>
    k < OWN
      ? { stroke: hue(k), strokeWidth: k === 0 ? 3 : 1.8 }
      : { stroke: "currentColor", strokeWidth: 1.8, strokeDasharray: "4 3" },
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.fpu.view_shares")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {styles.map((style, k) => (
        <g key={k}>
          <line x1={10 + 36 * k} y1={16} x2={24 + 36 * k} y2={16} {...style} />
          <text x={28 + 36 * k} y={20} fontSize={12} className="fill-current">
            {k < OWN ? formatNumber(k + 1, 0, locale) : t("experiments.fpu.shares.others")}
          </text>
        </g>
      ))}
      {[0, 0.5, 1].map((share) => (
        <g key={share}>
          <line
            x1={CHART.left}
            y1={chartY(share)}
            x2={CHART.right}
            y2={chartY(share)}
            stroke="currentColor"
            strokeOpacity={0.3}
          />
          <text x={CHART.left - 5} y={chartY(share) + 4} fontSize={11.5} textAnchor="end" className="fill-current">
            {`${formatNumber(100 * share, 0, locale)}\u00a0%`}
          </text>
        </g>
      ))}
      {[0, 100, 200, 300, 400].map((n) => (
        <text key={n} x={chartX(n)} y={CHART.low + 16} fontSize={11.5} textAnchor="middle" className="fill-current">
          {formatNumber(n, 0, locale)}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 7}
        fontSize={12}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.fpu.shares.swings")}
      </text>
      <line
        x1={chartX(swing)}
        y1={CHART.top}
        x2={chartX(swing)}
        y2={CHART.low}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      {/* The first vibration last, over the others. */}
      {[5, 4, 3, 2, 1, 0].map((k) => (
        <polyline key={k} points={curves[k]} fill="none" strokeLinejoin="round" {...styles[k]} />
      ))}
    </svg>
  );
}

/** The chain of the report's first run and three of its swings: let go, wholly gone over, back. */
const REPORT: Chain = { springs: 32, strength: 0.25, method: "fine" };
const MOMENTS = [0, 73, 146] as const;
const PANEL = { width: 360, height: 104, left: 14, right: 346, scale: 36 };

/** One arc, two arcs, one arc: a whole swing at the start, when the second vibration holds most, and at the return. */
export function ReturnView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const pictures = useMemo(() => {
    const track = run(REPORT, 146);
    return MOMENTS.map((swing) => ({ swing, all: exposures(REPORT, track.rows[swing], FLASHES) }));
  }, []);
  return (
    <svg
      viewBox={`0 0 ${PANEL.width} ${PANEL.height * MOMENTS.length + 6}`}
      role="img"
      aria-label={t("experiments.fpu.view_return")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {pictures.map(({ swing, all }, k) => (
        <g key={swing}>
          <text x={PANEL.left} y={PANEL.height * k + 18} fontSize={13} className="fill-current">
            {t("experiments.fpu.scene.swing", { value: formatNumber(swing, 0, locale) })}
          </text>
          <Flashes
            all={all}
            place={{
              left: PANEL.left,
              right: PANEL.right,
              rest: PANEL.height * k + 66,
              scale: PANEL.scale,
            }}
            faint={0.6}
          />
        </g>
      ))}
    </svg>
  );
}
