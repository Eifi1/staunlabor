/**
 * The drawings of the hundred drawers' page: `CabinetView`, `LoopsView` and `LumpChart` with its `LumpKey`.
 *
 * Apart from `hundredprisoners-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `hundredprisoners-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/hundredprisoners.ts`).
 */

import { useMemo, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { distribution, type Setup } from "./simulate/hundredprisoners";
import { STAGE, VIEW_FRAME } from "./stage";

const HUE = { numbers: 0, blind: 1, swapped: 3 } as const;
/** The slips' paper and ink, and the own number's paper: the same in light and dark. */
const PAPER = { slip: "#fefce8", own: "#86efac", ink: "#1c1917" };

/** A drawer in the cabinet's own units, and the margin round all of them. */
const DRAWER = { width: 37, height: 34, gap: 3, pad: 5 };
/** Up to so many drawers stand five in a row, more of them ten: a small cabinet is drawn larger, not as a thin strip. */
const FEW = 30;

const columnsOf = (people: number) => (people <= FEW ? 5 : 10);

/** Where a drawer's upper left corner stands. */
function cornerOf(drawer: number, columns: number): [number, number] {
  const at = drawer - 1;
  return [DRAWER.pad + (at % columns) * DRAWER.width, DRAWER.pad + Math.floor(at / columns) * DRAWER.height];
}

/** The hop to the drawer opened last, from the middle of the one before it. */
function Hop({ from, to, columns, colour }: { from: number; to: number; columns: number; colour: string }) {
  const middle = (drawer: number) => {
    const [x, y] = cornerOf(drawer, columns);
    return [x + (DRAWER.width - DRAWER.gap) / 2, y + (DRAWER.height - DRAWER.gap) / 2];
  };
  const [x1, y1] = middle(from);
  const [x2, y2] = middle(to);
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={colour} strokeWidth={3} strokeLinecap="round" />;
}

interface CabinetProps {
  setup: Setup;
  /** The number in each drawer. */
  order: number[];
  person: number;
  /** The drawers this player opens, and how many of them stand open by now. */
  way: number[];
  opened: number;
  /** The two drawers whose slips were swapped, or none. */
  swapped: number[];
  /** A tap on a drawer sends the player of that number. */
  onPick?: (person: number) => void;
}

/** The cabinet: a drawer shut shows its number and its knob, one opened the slip in it. */
export function CabinetView({ setup, order, person, way, opened, swapped, onPick }: CabinetProps) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { people } = setup;
  const columns = columnsOf(people);
  const width = 2 * DRAWER.pad + columns * DRAWER.width - DRAWER.gap;
  const height = 2 * DRAWER.pad + Math.ceil(people / columns) * DRAWER.height - DRAWER.gap;
  const open = new Set(way.slice(0, opened));
  const last = way[opened - 1];
  const before = way[opened - 2];
  const box = { width: DRAWER.width - DRAWER.gap, height: DRAWER.height - DRAWER.gap };

  const pick = (e: MouseEvent<SVGSVGElement>) => {
    const p = svgPoint(e.currentTarget, e.clientX, e.clientY);
    if (!p) return;
    const column = Math.floor((p[0] - DRAWER.pad) / DRAWER.width);
    const row = Math.floor((p[1] - DRAWER.pad) / DRAWER.height);
    const drawer = row * columns + column + 1;
    if (column >= 0 && column < columns && row >= 0 && drawer <= people) onPick?.(drawer);
  };

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.hundredprisoners.view_cabinet")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onPick ? "cursor-pointer" : ""}`}
      onClick={onPick && pick}
    >
      {order.map((_, i) => {
        const drawer = i + 1;
        const [x, y] = cornerOf(drawer, columns);
        const now = drawer === last;
        const moved = swapped.includes(drawer);
        return (
          <rect
            key={drawer}
            x={x}
            y={y}
            {...box}
            rx={3}
            fill={open.has(drawer) ? hue(HUE.numbers) : "currentColor"}
            fillOpacity={open.has(drawer) ? 0.35 : 0.08}
            stroke={moved ? hue(HUE.swapped) : now ? hue(HUE.numbers) : "currentColor"}
            strokeOpacity={moved || now ? 1 : 0.4}
            strokeWidth={moved || now ? 2.4 : 0.8}
            strokeDasharray={moved ? "4 2" : undefined}
          />
        );
      })}
      {last !== undefined && before !== undefined && opened < way.length && (
        <Hop from={before} to={last} columns={columns} colour={hue(HUE.numbers)} />
      )}
      {order.map((slip, i) => {
        const drawer = i + 1;
        const [x, y] = cornerOf(drawer, columns);
        const middle = x + box.width / 2;
        return (
          <g key={drawer} textAnchor="middle">
            <text
              x={middle}
              y={y + 11}
              fontSize={11}
              fontWeight={drawer === person ? 700 : 400}
              fill={drawer === person ? "var(--text-primary)" : "currentColor"}
            >
              {String(drawer)}
            </text>
            {open.has(drawer) ? (
              <>
                <rect
                  x={x + 4}
                  y={y + 14}
                  width={box.width - 8}
                  height={14}
                  rx={1.5}
                  fill={slip === person ? PAPER.own : PAPER.slip}
                />
                <text x={middle} y={y + 25.2} fontSize={12} fontWeight={700} fill={PAPER.ink}>
                  {String(slip)}
                </text>
              </>
            ) : (
              <rect x={middle - 5} y={y + 19} width={10} height={3.5} rx={1.7} fill="currentColor" fillOpacity={0.45} />
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** The players in rows of twenty, a group for each loop; its length stands before it. */
const ROWS = { width: 380, left: 34, pitch: 17, each: 20, gap: 4, pad: 6, most: 16 };

/** The players by the loops their numbers lie in: full who finds the own number, empty who does not. */
export function LoopsView({ loops, found, person }: { loops: number[][]; found: boolean[]; person: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { width, left, pitch, each, gap, pad, most } = ROWS;
  // The height goes with the number of players, not with the loops, so that a new order moves nothing on the page.
  const height = 2 * pad + (Math.ceil(found.length / each) + 7) * most;
  const lines = loops.map((loop) => Math.ceil(loop.length / each));
  const total = lines.reduce((sum, count) => sum + count, 0);
  const row = Math.max(2, Math.min(most, (height - 2 * pad - gap * (loops.length - 1)) / total));
  const tops = lines.map((_, k) => pad + k * gap + row * lines.slice(0, k).reduce((sum, count) => sum + count, 0));
  const r = Math.min(6, row / 2 - 0.8);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.hundredprisoners.view_loops")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {loops.map((loop, k) => (
        <g key={loop[0]}>
          <text x={left - 8} y={tops[k] + row / 2 + 4} fontSize={12} textAnchor="end" className="fill-current">
            {String(loop.length)}
          </text>
          {loop.map((one, i) => {
            const cx = left + ((i % each) + 0.5) * pitch;
            const cy = tops[k] + (Math.floor(i / each) + 0.5) * row;
            return (
              <g key={one}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={Math.max(0.6, r - 1)}
                  fill={found[one - 1] ? hue(HUE.numbers) : "none"}
                  stroke={found[one - 1] ? hue(HUE.numbers) : "currentColor"}
                  strokeWidth={1.2}
                />
                {one === person && (
                  <circle cx={cx} cy={cy} r={r + 1.6} fill="none" stroke="var(--text-primary)" strokeWidth={1.8} />
                )}
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 380, height: 214, left: 46, right: 368, top: 14, base: 164 };

/** The next full ten above the chart's highest bar. */
const ceiling = (values: number[]) => Math.min(100, 10 * Math.ceil(Math.max(...values) / 10 + 1e-9));

/** How likely every number of finders is, over all orders: by the numbers as bars, blind as a line. The wedge under the axis
 *  is this round's number. */
export function LumpChart({ people, tries, found }: { people: number; tries: number; found: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, base } = CHART;
  const [numbers, blind] = useMemo(() => {
    const setup: Setup = { people, tries, plan: "numbers", seed: 0, swap: false };
    return [distribution(setup), distribution({ ...setup, plan: "blind" })];
  }, [people, tries]);
  const full = ceiling([...numbers, ...blind]);
  const step = (right - left) / (people + 1);
  const x = (k: number) => left + (k + 0.5) * step;
  const y = (percent: number) => base - (percent / full) * (base - top);
  const at = x(found);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.hundredprisoners.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      {[0, full / 2, full].map((percent) => (
        <text key={percent} x={left - 6} y={y(percent) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {`${formatNumber(percent, 0, locale)}\u00a0%`}
        </text>
      ))}
      {numbers.map((percent, k) => (
        <rect
          key={k}
          x={x(k) - step * 0.4}
          y={y(percent)}
          width={step * 0.8}
          height={base - y(percent)}
          fill={hue(HUE.numbers)}
        />
      ))}
      <polyline
        points={blind.map((percent, k) => `${x(k).toFixed(2)},${y(percent).toFixed(2)}`).join(" ")}
        fill="none"
        stroke={hue(HUE.blind)}
        strokeWidth={2}
      />
      <path d={`M${at},${base + 2}l5,9h-10z`} fill="var(--text-primary)" />
      {[0, Math.round(people / 2), people].map((k) => (
        <text key={k} x={x(k)} y={base + 25} fontSize={11} textAnchor="middle" className="fill-current">
          {String(k)}
        </text>
      ))}
      <text x={right} y={height - 8} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.hundredprisoners.chart.axis")}
      </text>
    </svg>
  );
}

const MARKS = ["numbers", "blind", "round"] as const;

/** What the chart's marks mean. */
export function LumpKey() {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      {MARKS.map((kind) => (
        <li key={kind} className="flex items-center gap-1.5">
          <svg viewBox="0 0 16 16" className="size-4 shrink-0" aria-hidden="true" data-no-dock>
            {kind === "numbers" && <rect x={5} y={2} width={6} height={12} fill={hue(HUE.numbers)} />}
            {kind === "blind" && <path d="M1,8H15" stroke={hue(HUE.blind)} strokeWidth={2.5} />}
            {kind === "round" && <path d="M8,3l5,9h-10z" fill="var(--text-primary)" />}
          </svg>
          {t(`experiments.hundredprisoners.chart.${kind}`)}
        </li>
      ))}
    </ul>
  );
}
