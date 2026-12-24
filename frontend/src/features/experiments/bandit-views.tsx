/**
 * The drawings of the page "Which machine pays more?": `MachinesView`, `BillChart`, `PlayersChart`, `TrickChart`.
 *
 * Apart from `bandit-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * settings, `bandit-round.tsx` the visitor's round, `bandit-sections.tsx` the text. Every number drawn is the
 * port's (`simulate/bandit.ts`).
 */

import { useId, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { LASTING, MARKS, type Bill, type Chances, type Lasting } from "./simulate/bandit";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: a point won, the test's coins, the wrong pick, the best test, the rules. */
const POINT_HUE = 1;
const TEST_HUE = 2;
const WRONG_HUE = 4;
const RULE_HUE: Record<Lasting, number> = { greedy: 4, epsilon: 2, ucb: 1 };

/** The machines' frame in its own units: each machine a half, ten coins to a row under it. */
const MACHINES = { width: 560, height: 278, half: 280, grid: 200, columns: 10, top: 112, pitch: 18, bar: 244 };

/** One coin put in: the machine, 0 or 1, and whether it paid. */
export interface Coin {
  machine: number;
  won: boolean;
}

/** One machine: its window with the last result, its coins as dots, the share that paid, and at the end its chance. */
function Machine({
  machine,
  coins,
  last,
  chance,
}: {
  machine: number;
  coins: readonly Coin[];
  last: boolean;
  chance: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const left = machine * MACHINES.half + (MACHINES.half - MACHINES.grid) / 2;
  const middle = left + MACHINES.grid / 2;
  const own = coins.filter((coin) => coin.machine === machine);
  const points = own.filter((coin) => coin.won).length;
  const step = MACHINES.grid / MACHINES.columns;
  const shown = own.length === 0 ? "–" : own[own.length - 1].won ? "1" : "0";
  const text = (key: string, values: Record<string, string>) => t(`experiments.bandit.machine.${key}`, values);
  return (
    <g>
      <text x={middle} y={20} fontSize={15} textAnchor="middle" className="fill-current">
        {text("name", { name: machine === 0 ? "A" : "B" })}
      </text>
      <rect
        x={middle - 50}
        y={30}
        width={100}
        height={64}
        rx={10}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth={last ? 3 : 1.5}
      />
      <rect x={middle - 20} y={42} width={40} height={40} rx={4} fill="none" stroke="currentColor" />
      <text x={middle} y={70} fontSize={24} textAnchor="middle" className="fill-current">
        {shown}
      </text>
      <line x1={middle + 50} y1={66} x2={middle + 66} y2={66} stroke="currentColor" strokeWidth={3} />
      <line x1={middle + 66} y1={66} x2={middle + 66} y2={42} stroke="currentColor" strokeWidth={3} />
      <circle cx={middle + 66} cy={38} r={6} className="fill-current" />
      {own.map((coin, i) => (
        <circle
          key={i}
          data-testid={coin.won ? "point" : "blank"}
          cx={left + ((i % MACHINES.columns) + 0.5) * step}
          cy={MACHINES.top + Math.floor(i / MACHINES.columns) * MACHINES.pitch}
          r={6}
          fill={coin.won ? hue(POINT_HUE) : "none"}
          stroke={coin.won ? hue(POINT_HUE) : "currentColor"}
        />
      ))}
      <text x={middle} y={MACHINES.top + 104} fontSize={14} textAnchor="middle" className="fill-current">
        {text("tally", { points: formatNumber(points, 0, locale), coins: formatNumber(own.length, 0, locale) })}
      </text>
      <rect
        x={left}
        y={MACHINES.bar - 16}
        width={MACHINES.grid}
        height={10}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      {own.length > 0 && (
        <rect
          x={left}
          y={MACHINES.bar - 16}
          width={(MACHINES.grid * points) / own.length}
          height={10}
          fill={hue(POINT_HUE)}
        />
      )}
      {chance !== null && (
        <g data-testid="chance">
          <line
            x1={left + MACHINES.grid * chance}
            y1={MACHINES.bar - 20}
            x2={left + MACHINES.grid * chance}
            y2={MACHINES.bar - 2}
            stroke="currentColor"
            strokeWidth={3}
          />
          <text x={middle} y={MACHINES.bar + 18} fontSize={14} textAnchor="middle" className="fill-current">
            {text("pays", { pct: formatNumber(100 * chance, 0, locale) })}
          </text>
        </g>
      )}
    </g>
  );
}

/**
 * The two machines of a round: each with its window (the last coin's result, 1 or 0), every coin it got as a dot
 * (filled where it paid a point), and the share of its coins that paid as a bar; once the round is over the chance
 * it really has, a mark on the bar and a line of words.
 */
export function MachinesView({ coins, chances }: { coins: readonly Coin[]; chances: Chances | null }) {
  const { t } = useTranslation();
  const last = coins.length > 0 ? coins[coins.length - 1].machine : null;
  return (
    <svg
      viewBox={`0 0 ${MACHINES.width} ${MACHINES.height}`}
      role="img"
      aria-label={t("experiments.bandit.view.machines")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 1].map((machine) => (
        <Machine
          key={machine}
          machine={machine}
          coins={coins}
          last={last === machine}
          chance={chances === null ? null : chances[machine]}
        />
      ))}
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 340, height: 190, left: 36, right: 328, top: 22, base: 156 };
/** The axis goes this far over the largest value, so that the words at the top stand clear of the lines. */
const HEADROOM = 1.25;

/** A chart's axes, their ends' numbers and their names. */
function Frame({
  label,
  top,
  most,
  first,
  last,
  axisX,
  axisY,
  children,
}: {
  label: string;
  /** The value at the frame's top, and the largest one drawn, whose number stands at the axis. */
  top: number;
  most: number;
  first: number;
  last: number;
  axisX: string;
  axisY: string;
  children: ReactNode;
}) {
  const locale = useLocale();
  const digits = most < 10 ? 1 : 0;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {children}
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {axisY}
        </text>
        <text x={CHART.left - 4} y={up(most, top) + 3} textAnchor="end">
          {formatNumber(most, digits, locale)}
        </text>
        <text x={CHART.left - 4} y={CHART.base} textAnchor="end">
          0
        </text>
        <text x={CHART.left} y={CHART.base + 13} textAnchor="middle">
          {formatNumber(first, 0, locale)}
        </text>
        <text x={CHART.right} y={CHART.base + 13} textAnchor="end">
          {formatNumber(last, 0, locale)}
        </text>
        <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 6} textAnchor="middle">
          {axisX}
        </text>
      </g>
    </svg>
  );
}

const across = (share: number) => CHART.left + share * (CHART.right - CHART.left);
const up = (value: number, top: number) => CHART.base - (value / top) * (CHART.base - CHART.top);
const lineOf = (values: readonly number[], top: number) =>
  values.map((v, i) => `${across(i / (values.length - 1)).toFixed(1)},${up(v, top).toFixed(1)}`).join(" ");

/** Lines' names, one under the other, each after a stroke of its line. */
function Legend({ x, y, rows }: { x: number; y: number; rows: readonly { name: string; color: string }[] }) {
  return (
    <g>
      {rows.map(({ name, color }, i) => (
        <g key={name}>
          <line x1={x} y1={y + 12 * i} x2={x + 12} y2={y + 12 * i} stroke={color} strokeWidth={2.5} />
          <text x={x + 16} y={y + 12 * i + 3.5} fontSize={10} className="fill-current">
            {name}
          </text>
        </g>
      ))}
    </g>
  );
}

/** What each test length gives away, from no test to every coin; the best test an upright, the one set a dot. */
export function BillChart({ bill, tries, best }: { bill: Bill; tries: number; best: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.bandit.chart.${key}`, values);
  const longest = bill.waste.length - 1;
  // Two machines that pay alike give nothing away: a flat line on an axis up to 1.
  const most = Math.max(...bill.waste) || 1;
  const top = HEADROOM * most;
  const alike = Math.max(...bill.waste) === 0;
  const right = best <= longest / 2;
  return (
    <Frame
      label={t("experiments.bandit.view.bill")}
      top={top}
      most={most}
      first={0}
      last={longest}
      axisX={c("axis_tries")}
      axisY={c("axis_waste")}
    >
      {!alike && (
        <g>
          <line
            x1={across(best / longest)}
            y1={CHART.top}
            x2={across(best / longest)}
            y2={CHART.base}
            stroke="currentColor"
            strokeOpacity={0.6}
            strokeDasharray="4 3"
          />
          <text
            x={across(best / longest) + (right ? 5 : -5)}
            y={CHART.top + 8}
            fontSize={10}
            textAnchor={right ? "start" : "end"}
            className="fill-current"
          >
            {c("best", { n: formatNumber(best, 0, locale) })}
          </text>
        </g>
      )}
      <polyline points={lineOf(bill.waste, top)} fill="none" stroke={hue(TEST_HUE)} strokeWidth={2.5} />
      <circle
        data-testid="tries"
        cx={across(tries / longest)}
        cy={up(bill.waste[tries], top)}
        r={5}
        fill={hue(WRONG_HUE)}
        stroke="var(--bg-surface)"
      />
    </Frame>
  );
}

/** The bill's two parts and their sum: the coins of the test, those after a wrong pick. */
export function TrickChart({ bill }: { bill: Bill }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.bandit.chart.${key}`);
  const most = Math.max(...bill.waste) || 1;
  const top = HEADROOM * most;
  return (
    <Frame
      label={t("experiments.bandit.view.trick")}
      top={top}
      most={most}
      first={0}
      last={bill.waste.length - 1}
      axisX={c("axis_tries")}
      axisY={c("axis_waste")}
    >
      <polyline points={lineOf(bill.testing, top)} fill="none" stroke={hue(TEST_HUE)} strokeWidth={2} />
      <polyline points={lineOf(bill.picking, top)} fill="none" stroke={hue(WRONG_HUE)} strokeWidth={2} />
      <polyline points={lineOf(bill.waste, top)} fill="none" stroke="currentColor" strokeWidth={3} />
      <Legend
        x={across(0.2)}
        y={CHART.top + 4}
        rows={[
          { name: c("sum"), color: "currentColor" },
          { name: c("testing"), color: hue(TEST_HUE) },
          { name: c("picking"), color: hue(WRONG_HUE) },
        ]}
      />
    </Frame>
  );
}

/**
 * What a hundred players of each lasting rule have given away on average, against the coins on a logarithmic axis,
 * where a loss that grows by the logarithm is a straight line; the axis ends just above the two rules that keep on
 * testing, and the third may leave it at the top.
 */
export function PlayersChart({ waste }: { waste: Record<Lasting, readonly number[]> }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const clip = useId();
  const c = (key: string) => t(`experiments.bandit.chart.${key}`);
  const most = Math.max(...waste.epsilon, ...waste.ucb) || 1;
  const top = HEADROOM * most;
  const first = MARKS[0];
  const last = MARKS[MARKS.length - 1];
  const x = (coins: number) => across(Math.log(coins / first) / Math.log(last / first));
  const points = (values: readonly number[]) =>
    values.map((v, i) => `${x(MARKS[i]).toFixed(1)},${up(v, top).toFixed(1)}`).join(" ");
  return (
    <Frame
      label={t("experiments.bandit.view.players")}
      top={top}
      most={most}
      first={first}
      last={last}
      axisX={c("axis_coins")}
      axisY={c("axis_waste")}
    >
      <clipPath id={clip}>
        <rect x={CHART.left} y={CHART.top} width={CHART.right - CHART.left} height={CHART.base - CHART.top} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        {LASTING.map((rule) => (
          <polyline
            key={rule}
            data-testid={`line-${rule}`}
            points={points(waste[rule])}
            fill="none"
            stroke={hue(RULE_HUE[rule])}
            strokeWidth={2.5}
          />
        ))}
      </g>
      <Legend
        x={CHART.left + 10}
        y={CHART.top + 8}
        rows={LASTING.map((rule) => ({
          name: t(`experiments.bandit.round.rules.${rule}`),
          color: hue(RULE_HUE[rule]),
        }))}
      />
    </Frame>
  );
}
