/**
 * The drawings of the page of the grid that goes dark: `GridView` with its `GridKey`, `ChanceChart`.
 *
 * Apart from `blackout-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `blackout-sections.tsx` the text below it. Every number drawn is the port's (`simulate/blackout.ts`).
 */

import { useMemo, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { byChance, ends, LINES, NODES, type GridName, type Step } from "./simulate/blackout";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's blue for a line's power, its ochre for the light in the towns, its green for the rule. */
const HUE = { line: 2, light: 3, rule: 0 } as const;
const DANGER = "var(--danger)";

/** The country's drawing, one unit a kilometre; a town of 1500 MW and more is drawn `town` in radius, a station `station` wide. */
const MAP = { width: 370, height: 262, town: 15, small: 9, station: 28, most: 1500, strong: 2200, twin: 9 } as const;
/** A ground under a line's number, half its width and height. */
const GROUND = { x: 17, y: 7.5 } as const;

/** What the numbers on the lines say. */
export type Shown = "load" | "power";

/** A line's name: its two places, the second of a pair of twins with a stroke. */
export function lineName(grid: GridName, index: number): string {
  const [from, to] = LINES[grid][index];
  const before = LINES[grid][index - 1];
  return `${from}–${to}${before && before[0] === from && before[1] === to ? "′" : ""}`;
}

/** Where a line runs, twins side by side. */
function course(grid: GridName, index: number) {
  const [a, b] = ends(grid)[index];
  const [, x1, y1] = NODES[grid][a];
  const [, x2, y2] = NODES[grid][b];
  const twins = LINES[grid].flatMap(([from, to], k) =>
    from === LINES[grid][index][0] && to === LINES[grid][index][1] ? [k] : [],
  );
  const aside = twins.length < 2 ? 0 : twins[0] === index ? -MAP.twin : MAP.twin;
  const long = Math.hypot(x2 - x1, y2 - y1);
  const dx = (-(y2 - y1) / long) * aside;
  const dy = ((x2 - x1) / long) * aside;
  return { x1: x1 + dx, y1: y1 + dy, x2: x2 + dx, y2: y2 + dy };
}

type Course = ReturnType<typeof course>;

/** An arrowhead a quarter of the way along, pointing where the power goes. */
function Arrow({ at, back, fill }: { at: Course; back: boolean; fill: string }) {
  const part = back ? 0.74 : 0.26;
  const x = at.x1 + (at.x2 - at.x1) * part;
  const y = at.y1 + (at.y2 - at.y1) * part;
  const turn = (Math.atan2(at.y2 - at.y1, at.x2 - at.x1) * 180) / Math.PI + (back ? 180 : 0);
  return (
    <path
      d="M-5 -5.5L6 0L-5 5.5z"
      transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)})`}
      fill={fill}
      stroke="var(--bg-surface-2)"
      strokeWidth={0.8}
    />
  );
}

/** A line of the grid: as thick as its power, red above its limit, dashed once it is off. */
function Wire({ at, flow, on, over, label }: { at: Course; flow: number; on: boolean; over: boolean; label: string }) {
  const hue = useChartHue();
  const colour = over ? DANGER : hue(HUE.line);
  const x = (at.x1 + at.x2) / 2;
  const y = (at.y1 + at.y2) / 2;
  if (!on) {
    return <line {...at} stroke="currentColor" strokeOpacity={0.55} strokeWidth={1.2} strokeDasharray="3 5" />;
  }
  return (
    <g>
      <line {...at} stroke={colour} strokeWidth={1.5 + (6 * Math.abs(flow)) / MAP.strong} />
      {Math.abs(flow) >= 1 && <Arrow at={at} back={flow < 0} fill={colour} />}
      <rect
        x={x - GROUND.x}
        y={y - GROUND.y}
        width={2 * GROUND.x}
        height={2 * GROUND.y}
        rx={3}
        fill="var(--bg-surface-2)"
        stroke={over ? DANGER : "none"}
      />
      <text
        x={x}
        y={y + 4}
        fontSize={11}
        textAnchor="middle"
        fontWeight={over ? 700 : 400}
        fill={over ? DANGER : "var(--text-primary)"}
      >
        {label}
      </text>
    </g>
  );
}

/** A place: a square for a power station, a disc for a region, lit by the share of its power it still gives or gets. */
function Spot({ x, y, name, mw, share }: { x: number; y: number; name: string; mw: number; share: number }) {
  const hue = useChartHue();
  const half = MAP.station / 2;
  const r = MAP.small + (MAP.town - MAP.small) * Math.sqrt(Math.min(1, -mw / MAP.most));
  const outline = { stroke: "currentColor", strokeWidth: 1.5 };
  return (
    <g>
      {mw > 0 ? (
        <>
          <rect
            x={x - half}
            y={y - half}
            width={2 * half}
            height={2 * half}
            rx={4}
            fill="var(--bg-surface)"
            {...outline}
          />
          <rect
            x={x - half}
            y={y - half}
            width={2 * half}
            height={2 * half}
            rx={4}
            fill={hue(HUE.line)}
            fillOpacity={0.35 * share}
          />
        </>
      ) : (
        <>
          <circle cx={x} cy={y} r={r} fill="var(--bg-surface)" {...outline} />
          <circle cx={x} cy={y} r={r} fill={hue(HUE.light)} fillOpacity={0.75 * share} />
        </>
      )}
      <text x={x} y={y + 4.2} fontSize={12} fontWeight={700} textAnchor="middle" fill="var(--text-primary)">
        {name}
      </text>
    </g>
  );
}

/** A line's broad, unseen strip to tap: it takes the line out. */
function Strip({ at, name, onCut }: { at: Course; name: string; onCut: () => void }) {
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onCut();
  };
  return (
    <line
      {...at}
      role="button"
      tabIndex={0}
      aria-label={name}
      strokeWidth={17}
      strokeOpacity={0.3}
      className="cursor-pointer stroke-transparent outline-none focus-visible:stroke-current"
      onClick={onCut}
      onKeyDown={onKeyDown}
    />
  );
}

/** The grid as it stands between two rounds. `first` is it before anything happened, `limit` what each line may carry. */
export function GridView({
  grid,
  step,
  first,
  limit,
  shown,
  onCut,
}: {
  grid: GridName;
  step: Step;
  first: Step;
  limit: readonly number[];
  shown: Shown;
  onCut?: (index: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const courses = useMemo(() => LINES[grid].map((_, k) => course(grid, k)), [grid]);
  const label = (k: number) => {
    const mw = Math.abs(step.flows[k]);
    if (shown === "power") return formatNumber(mw, 0, locale);
    const percent = (100 * mw) / limit[k];
    // A line just above its limit is not to read "100 %".
    const digits = step.over.includes(k) && percent < 100.5 ? 1 : 0;
    return digits
      ? formatNumber(percent, 1, locale)
      : t("experiments.blackout.percent", { value: formatNumber(percent, 0, locale) });
  };
  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role={onCut ? "group" : "img"}
      aria-label={t("experiments.blackout.view_grid")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {courses.map((at, k) => (
        <Wire
          key={k}
          at={at}
          flow={step.flows[k]}
          on={step.up[k]}
          over={step.over.includes(k)}
          label={step.up[k] ? label(k) : ""}
        />
      ))}
      {onCut &&
        courses.map((at, k) => (
          <Strip
            key={k}
            at={at}
            name={t("experiments.blackout.play.cut_line", { line: lineName(grid, k) })}
            onCut={() => onCut(k)}
          />
        ))}
      {NODES[grid].map(([name, x, y, mw], i) => (
        <Spot key={name} x={x} y={y} name={name} mw={mw} share={step.power[i] / first.power[i]} />
      ))}
    </svg>
  );
}

const KEY = "flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted";

/** What the drawing's signs stand for. */
export function GridKey() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const k = (key: string) => t(`experiments.blackout.key.${key}`);
  const line = { x1: 0, x2: 24, y1: 6, y2: 6 };
  const signs = [
    {
      key: "station",
      mark: (
        <rect x={7} y={1} width={10} height={10} rx={2} fill={hue(HUE.line)} fillOpacity={0.35} stroke="currentColor" />
      ),
    },
    {
      key: "town",
      mark: <circle cx={12} cy={6} r={5} fill={hue(HUE.light)} fillOpacity={0.75} stroke="currentColor" />,
    },
    { key: "dark", mark: <circle cx={12} cy={6} r={5} fill="none" stroke="currentColor" /> },
    { key: "over", mark: <line {...line} stroke={DANGER} strokeWidth={4} /> },
    { key: "off", mark: <line {...line} stroke="currentColor" strokeWidth={1.4} strokeDasharray="3 4" /> },
  ];
  return (
    <ul className={KEY}>
      {signs.map(({ key, mark }) => (
        <li key={key} className="flex items-center gap-1.5">
          <svg viewBox="0 0 24 12" className="h-3 w-6 shrink-0" aria-hidden>
            {mark}
          </svg>
          {k(key)}
        </li>
      ))}
    </ul>
  );
}

const CHART = { width: 340, height: 226, left: 42, right: 324, top: 16, base: 182, most: 3 } as const;
/** The reserves the curve is worked out at: every twentieth from naught to three times a line's own load. */
const RESERVES = Array.from({ length: 61 }, (_, k) => k / 20);

/** What stays supplied after one line has dropped out, on average over the lines, against the reserve: even, and by the rule. */
export function ChanceChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const even = useMemo(() => RESERVES.map((reserve) => byChance("country", "even", reserve)), []);
  const rule = useMemo(() => byChance("country", "rule", 0), []);
  const { left, right, top, base, most } = CHART;
  const x = (built: number) => left + (built / most) * (right - left);
  const y = (supplied: number) => base - supplied * (base - top);
  const percent = (part: number) => t("experiments.blackout.percent", { value: formatNumber(100 * part, 0, locale) });
  const c = (key: string) => t(`experiments.blackout.chart.${key}`);
  return (
    <>
      <svg
        viewBox={`0 0 ${CHART.width} ${CHART.height}`}
        role="img"
        aria-label={t("experiments.blackout.view_chart")}
        data-no-dock
        className={`${VIEW_FRAME} ${STAGE.wide}`}
      >
        {[0, 0.5, 1].map((part) => (
          <g key={part}>
            <line x1={left} x2={right} y1={y(part)} y2={y(part)} stroke="currentColor" strokeOpacity={part ? 0.2 : 1} />
            <text x={left - 5} y={y(part) + 3.5} fontSize={10.5} textAnchor="end" className="fill-current">
              {percent(part)}
            </text>
          </g>
        ))}
        {[0, 1, 2, 3].map((reserve) => (
          <g key={reserve}>
            <line x1={x(reserve)} x2={x(reserve)} y1={base} y2={base + 4} stroke="currentColor" />
            <text x={x(reserve)} y={base + 16} fontSize={10.5} textAnchor="middle" className="fill-current">
              {percent(reserve)}
            </text>
          </g>
        ))}
        <text x={(left + right) / 2} y={base + 34} fontSize={10.5} textAnchor="middle" className="fill-current">
          {c("axis")}
        </text>
        <line
          x1={x(rule[0])}
          x2={x(rule[0])}
          y1={y(rule[1])}
          y2={base}
          stroke={hue(HUE.rule)}
          strokeWidth={1.2}
          strokeDasharray="3 4"
        />
        <polyline
          points={even.map(([built, supplied]) => `${x(built).toFixed(2)},${y(supplied).toFixed(2)}`).join(" ")}
          fill="none"
          stroke={hue(HUE.line)}
          strokeWidth={2.4}
        />
        <circle cx={x(rule[0])} cy={y(rule[1])} r={5} fill={hue(HUE.rule)} />
      </svg>
      <ul className={KEY}>
        <li className="flex items-center gap-1.5">
          <svg viewBox="0 0 28 6" className="h-1.5 w-7 shrink-0" aria-hidden>
            <line x1={0} x2={28} y1={3} y2={3} stroke={hue(HUE.line)} strokeWidth={2.4} />
          </svg>
          {c("even")}
        </li>
        <li className="flex items-center gap-1.5">
          <svg viewBox="0 0 12 12" className="size-3 shrink-0" aria-hidden>
            <circle cx={6} cy={6} r={5} fill={hue(HUE.rule)} />
          </svg>
          {c("rule")}
        </li>
      </ul>
    </>
  );
}
