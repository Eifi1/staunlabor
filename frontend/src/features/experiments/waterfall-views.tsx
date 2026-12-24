/**
 * The drawings of the rock that seems to climb: `SceneView` (the falling water, then the rock
 * in its place, with the point to look at), `CellsChart` (how tired the two crowds of cells
 * are, second by second), `DurationChart` (how long the illusion lasts after how long a look:
 * the model, Wohlgemuth's averages, the reader's own times) and `TrickView` (the balance,
 * rested and tipped).
 *
 * Apart from `waterfall-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `waterfall-sections.tsx` the text below it. Every
 * number drawn is the port's (`simulate/waterfall.ts`).
 */

import { memo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  FLECKS,
  LEAST_FLECK,
  PERIOD,
  WOHLGEMUTH,
  fallen,
  figures,
  tiredness,
  type Look,
  type LookFigures,
} from "./simulate/waterfall";
import { STAGE, VIEW_FRAME } from "./stage";

const DOWN_HUE = 0;
const UP_HUE = 1;

/** The scene: rock from edge to edge, the water between `left` and `right`; as high as the pattern repeats. */
const SCENE = { width: 400, height: PERIOD, left: 92, right: 308 };
const COLUMN = 12;
/** Water and stone in their own colours, the same in light and dark: a scene, not a chart. */
const WATER = { ground: "#24506b", fleck: "#d5ebf5" };
const ROCK = { ground: "#5b554e", fleck: "#aaa196" };
const POINT = "#dc2626";
/** Steps that never fall into a rhythm (the inverses of the golden and the plastic ratio), so no rows appear. */
const SCATTER = [0.6180339887, 0.7548776662] as const;

const part = (x: number) => x - Math.floor(x);

/** The flecks of the columns from `from` to `to`, one period high: each somewhere in a quarter
 *  of its own, so a place meets `FLECKS` of them a period and no more, and every column pushed
 *  down by an amount of its own. One may hang over the period's foot: the copy below it goes on.
 *  `test_experiment_waterfall.py` counts how often this very pattern brightens a place: change both. */
const Flecks = memo(function Flecks({ from, to, fill }: { from: number; to: number; fill: string }) {
  const room = PERIOD / FLECKS;
  const columns = Math.ceil((to - from) / COLUMN);
  return (
    <g fill={fill}>
      {Array.from({ length: columns * FLECKS }, (_, i) => {
        const column = Math.floor(i / FLECKS);
        const quarter = i % FLECKS;
        const chance = part(column * SCATTER[0] + quarter * SCATTER[1]);
        const high = LEAST_FLECK + 16 * chance;
        const inside = (room - high) * chance;
        const y = (room * quarter + inside + room * part((from + column) * SCATTER[1])) % PERIOD;
        return (
          <rect
            key={i}
            x={from + column * COLUMN + 1}
            y={y.toFixed(1)}
            width={COLUMN - 2}
            height={high.toFixed(1)}
            rx={4}
          />
        );
      })}
    </g>
  );
});

/** Still flecks over the whole height: a period and the one above it, whose last ones hang into the picture. */
function Stone({ from, to }: { from: number; to: number }) {
  return (
    <>
      <Flecks from={from} to={to} fill={ROCK.fleck} />
      <g transform={`translate(0 ${-PERIOD})`}>
        <Flecks from={from} to={to} fill={ROCK.fleck} />
      </g>
    </>
  );
}

/**
 * The picture itself: rock at both sides, between them the water while it runs, moved by the
 * port's `fallen`, and rock in its place before and after. The red point is where to look.
 */
export function SceneView({ look, at }: { look: Look; at: number | null }) {
  const { t } = useTranslation();
  const flows = at !== null && at < look.down_s + look.up_s;
  const offset = flows ? ((fallen(look, at) % PERIOD) + PERIOD) % PERIOD : 0;
  const width = SCENE.right - SCENE.left;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.waterfall.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={SCENE.width} height={SCENE.height} fill={ROCK.ground} />
      {/* Clipped here too: the link preview's card shows what a drawing has past its edge. */}
      <svg width={SCENE.width} height={SCENE.height} overflow="hidden">
        <Stone from={-4} to={SCENE.left} />
        <Stone from={SCENE.right} to={SCENE.width} />
      </svg>
      <svg x={SCENE.left} y={0} width={width} height={SCENE.height} overflow="hidden">
        {flows ? (
          <g data-testid="water">
            <rect width={width} height={SCENE.height} fill={WATER.ground} />
            {[offset, offset - PERIOD, offset - 2 * PERIOD].map((y, i) => (
              <g key={i} transform={`translate(0 ${y.toFixed(2)})`}>
                <Flecks from={0} to={width} fill={WATER.fleck} />
              </g>
            ))}
          </g>
        ) : (
          <Stone from={0} to={width} />
        )}
      </svg>
      <circle
        cx={(SCENE.left + SCENE.right) / 2}
        cy={SCENE.height / 2}
        r={6}
        fill={POINT}
        stroke="#ffffff"
        strokeWidth={2.5}
      />
    </svg>
  );
}

/** Both charts' frame. */
const CHART = { width: 400, height: 220, left: 40, right: 388, top: 40, foot: 178 };
const POINTS = 240;
/** The ground behind words a curve may run through. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 4, paintOrder: "stroke" } as const;
/** A phase's name stands over it only where it has this much room. */
const NAME_ROOM = 56;

/** Round steps for a track of `end` seconds, six marks at the most. */
function marks(end: number): number[] {
  const step = [5, 10, 20, 30, 60].find((s) => end / s <= 6) ?? 120;
  return Array.from({ length: Math.floor(end / step) + 1 }, (_, i) => i * step);
}

/** The frame's lines and numbers: `ys` with their height and words, the seconds along the foot. */
function Axes({ ys, end, words }: { ys: { y: number; label: string }[]; end: number; words: string }) {
  const locale = useLocale();
  const x = (s: number) => CHART.left + (s / end) * (CHART.right - CHART.left);
  return (
    <g className="fill-current">
      {ys.map(({ y, label }) => (
        <g key={label}>
          <line x1={CHART.left} y1={y} x2={CHART.right} y2={y} stroke="currentColor" strokeOpacity={0.18} />
          <text x={CHART.left - 6} y={y + 3.5} fontSize={10} textAnchor="end">
            {label}
          </text>
        </g>
      ))}
      {marks(end).map((s) => (
        <g key={s}>
          <line x1={x(s)} y1={CHART.foot} x2={x(s)} y2={CHART.foot + 4} stroke="currentColor" />
          <text x={x(s)} y={CHART.foot + 15} fontSize={10} textAnchor="middle">
            {formatNumber(s, 0, locale)}
          </text>
        </g>
      ))}
      <line x1={CHART.left} y1={CHART.foot} x2={CHART.right} y2={CHART.foot} stroke="currentColor" />
      <text x={CHART.right} y={CHART.foot + 32} fontSize={10} textAnchor="end">
        {words}
      </text>
    </g>
  );
}

/** How tired the cells for down and for up are, from the water's start; the stretch in which the rock seems to move. */
export function CellsChart({ look, shown, at }: { look: Look; shown: LookFigures; at: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.waterfall.cells.${key}`, o);
  const stands = look.down_s + look.up_s;
  const end = stands + 1.15 * Math.max(10, shown.most_s);
  const x = (s: number) => CHART.left + (s / end) * (CHART.right - CHART.left);
  const y = (a: number) => CHART.foot - a * (CHART.foot - CHART.top);
  const curve = (key: "down" | "up") =>
    Array.from({ length: POINTS + 1 }, (_, i) => {
      const s = (end * i) / POINTS;
      return `${x(s).toFixed(1)},${y(tiredness(look, s)[key]).toFixed(1)}`;
    }).join(" ");
  const phases = [
    { key: "falls", from: 0, to: look.down_s },
    { key: "climbs", from: look.down_s, to: stands },
    { key: "stands", from: stands, to: end },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.waterfall.view_cells")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Axes
        ys={[0, 0.5, 1].map((a) => ({ y: y(a), label: `${formatNumber(100 * a, 0, locale)} %` }))}
        end={end}
        words={c("axis")}
      />
      {shown.lasts_s > 0 && (
        <rect
          x={x(stands)}
          y={CHART.top}
          width={x(stands + shown.lasts_s) - x(stands)}
          height={CHART.foot - CHART.top}
          fill={hue(shown.way === "up" ? UP_HUE : DOWN_HUE)}
          fillOpacity={0.18}
          data-testid="lasts"
        />
      )}
      {phases.map(({ key, from, to }) => (
        <g key={key} className="fill-current">
          {from > 0 && (
            <line
              x1={x(from)}
              y1={CHART.top - 14}
              x2={x(from)}
              y2={CHART.foot}
              stroke="currentColor"
              strokeDasharray="3 3"
            />
          )}
          {x(to) - x(from) >= NAME_ROOM && (
            <text x={(x(from) + x(to)) / 2} y={CHART.top - 6} fontSize={10} textAnchor="middle">
              {c(key)}
            </text>
          )}
        </g>
      ))}
      <polyline points={curve("down")} fill="none" stroke={hue(DOWN_HUE)} strokeWidth={2.4} strokeLinejoin="round" />
      <polyline points={curve("up")} fill="none" stroke={hue(UP_HUE)} strokeWidth={2.4} strokeLinejoin="round" />
      {(["down", "up"] as const).map((key, i) => (
        <g key={key}>
          <rect x={CHART.left + 176 * i} y={8} width={10} height={10} rx={2} fill={hue(i ? UP_HUE : DOWN_HUE)} />
          <text x={CHART.left + 176 * i + 15} y={17} fontSize={11} className="fill-current">
            {c(key)}
          </text>
        </g>
      ))}
      {at !== null && at <= end && (
        <line x1={x(at)} y1={CHART.top} x2={x(at)} y2={CHART.foot} stroke="currentColor" strokeWidth={1.6} />
      )}
    </svg>
  );
}

/** One of the reader's own times: how long the water fell, how long the rock seemed to climb. */
export interface OwnTime {
  down_s: number;
  lasts_s: number;
}

/** How long the illusion lasts after how long a waterfall: the curve the model's, the dots Wohlgemuth's, the rings the reader's. */
export function DurationChart({ look, longest, own }: { look: Look; longest: number; own: readonly OwnTime[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const d = (key: string) => t(`experiments.waterfall.duration.${key}`);
  const plain: Look = { ...look, up_s: 0 };
  const lasts = (down_s: number) => figures({ ...plain, down_s }).lasts_s;
  const top = 10 * Math.ceil(Math.max(24, 1.05 * figures(plain).most_s, ...own.map((o) => o.lasts_s)) / 10);
  const x = (s: number) => CHART.left + (s / longest) * (CHART.right - CHART.left);
  const y = (s: number) => CHART.foot - (s / top) * (CHART.foot - CHART.top);
  const points = Array.from({ length: POINTS + 1 }, (_, i) => {
    const s = (longest * i) / POINTS;
    return `${x(s).toFixed(1)},${y(lasts(s)).toFixed(1)}`;
  }).join(" ");
  const step = [10, 20, 30, 60].find((s) => top / s <= 5) ?? 60;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.waterfall.view_duration")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Axes
        ys={Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => ({
          y: y(i * step),
          label: `${formatNumber(i * step, 0, locale)} s`,
        }))}
        end={longest}
        words={d("axis")}
      />
      <polyline points={points} fill="none" stroke={hue(UP_HUE)} strokeWidth={2.4} strokeLinejoin="round" />
      {WOHLGEMUTH.map(([looked, lasted]) => (
        <circle key={looked} cx={x(looked)} cy={y(lasted)} r={4} className="fill-current" data-testid="measured" />
      ))}
      {own.map((o, i) => (
        <circle
          key={i}
          cx={x(o.down_s)}
          cy={y(o.lasts_s)}
          r={5}
          fill="none"
          stroke={hue(DOWN_HUE)}
          strokeWidth={2.2}
          data-testid="own"
        />
      ))}
      <circle
        cx={x(look.down_s)}
        cy={y(lasts(look.down_s))}
        r={5}
        fill={hue(UP_HUE)}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <g fontSize={11} className="fill-current">
        <rect x={CHART.left} y={8} width={10} height={10} rx={2} fill={hue(UP_HUE)} />
        <text x={CHART.left + 15} y={17}>
          {d("model")}
        </text>
        <circle cx={CHART.left + 125} cy={13} r={4} />
        <text x={CHART.left + 135} y={17}>
          {d("measured")}
        </text>
        <circle cx={CHART.left + 262} cy={13} r={4.5} fill="none" stroke={hue(DOWN_HUE)} strokeWidth={2.2} />
        <text x={CHART.left + 273} y={17} {...HALO}>
          {d("own")}
        </text>
      </g>
    </svg>
  );
}

/** The balance: each side's middle, the pivot's height, half the beam, a full crowd's height, the steepest tilt. */
const BALANCE = { width: 400, height: 214, middles: [104, 296], pivot: 142, half: 52, full: 72, tilt: 11 };

/** One balance: the freshness of the cells for down on the left, for up on the right, tipped to the fresher side. */
function Balance({ cx, title, verdict, tired }: BalanceProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const sides = [
    { key: "down", fresh: 1 - tired.down, x: cx - BALANCE.half, hue: hue(DOWN_HUE) },
    { key: "up", fresh: 1 - tired.up, x: cx + BALANCE.half, hue: hue(UP_HUE) },
  ];
  return (
    <g className="fill-current">
      <text x={cx} y={20} fontSize={12} textAnchor="middle">
        {title}
      </text>
      <text x={cx} y={38} fontSize={12} fontWeight={600} textAnchor="middle">
        {verdict}
      </text>
      <g transform={`rotate(${(BALANCE.tilt * (tired.down - tired.up)).toFixed(2)} ${cx} ${BALANCE.pivot})`}>
        {sides.map((side) => (
          <rect
            key={side.key}
            x={side.x - 15}
            y={BALANCE.pivot - 2 - BALANCE.full * side.fresh}
            width={30}
            height={BALANCE.full * side.fresh}
            rx={3}
            fill={side.hue}
          />
        ))}
        <line
          x1={cx - BALANCE.half - 20}
          y1={BALANCE.pivot}
          x2={cx + BALANCE.half + 20}
          y2={BALANCE.pivot}
          stroke="currentColor"
          strokeWidth={4}
          strokeLinecap="round"
        />
      </g>
      <path d={`M${cx},${BALANCE.pivot + 3} l-11,20 h22 Z`} />
      {sides.map((side) => (
        <g key={side.key} fontSize={11}>
          <text x={side.x} y={186} textAnchor="middle">
            {t(`experiments.waterfall.trick.${side.key}`)}
          </text>
          <text x={side.x} y={202} textAnchor="middle">
            {`${formatNumber(100 * side.fresh, 0, locale)} %`}
          </text>
        </g>
      ))}
    </g>
  );
}
interface BalanceProps {
  cx: number;
  title: string;
  verdict: string;
  tired: { down: number; up: number };
}

/** The trick: the page's start before the look and after it, the draw and the draw tipped. */
export function TrickView({ look }: { look: Look }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const tr = (key: string, o?: Record<string, string>) => t(`experiments.waterfall.trick.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${BALANCE.width} ${BALANCE.height}`}
      role="img"
      aria-label={t("experiments.waterfall.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Balance cx={BALANCE.middles[0]} title={tr("rested")} verdict={tr("still")} tired={tiredness(look, 0)} />
      <Balance
        cx={BALANCE.middles[1]}
        title={tr("after", { s: formatNumber(look.down_s, 0, locale) })}
        verdict={tr("climbs")}
        tired={tiredness(look, look.down_s)}
      />
    </svg>
  );
}
