/**
 * The drawings of the page "After the best comes the middling": `CrowdView` (the two tests side by side, a
 * line from each picked one's first score to the second), `ChangeView` (what the groups gained or lost),
 * `BackView` (the best of the second test followed back to the first) and `GaltonView` (his table).
 *
 * Apart from `regression-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `regression-sections.tsx` the text. Every number drawn is the port's
 * (`simulate/regression.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { MEAN, galton, galtonRows, type Group, type RegressionFigures, type Tests } from "./simulate/regression";
import { STAGE, VIEW_FRAME } from "./stage";

export const BEST_HUE = 2;
export const WORST_HUE = 4;

/** Points with their sign, a rise with a plus. */
export function signed(value: number, locale: string, digits = 1): string {
  const text = formatNumber(value, digits, locale);
  return Number(value.toFixed(digits)) > 0 ? `+${text}` : text;
}

/** The two tests' drawing in its own units: the first test's axis and the second's, the scores' ends. */
const CROWD = { width: 400, height: 270, first: 132, second: 268, top: 28, bottom: 258, low: 5, high: 95 } as const;
/** How far the dots scatter to either side of their axis, and how close two written means may stand. */
const JITTER = 14;
const APART = 14;

const yOf = (score: number) =>
  CROWD.bottom -
  ((Math.min(CROWD.high, Math.max(CROWD.low, score)) - CROWD.low) / (CROWD.high - CROWD.low)) *
    (CROWD.bottom - CROWD.top);
/** The golden section's steps: neighbours in the list far apart, the same person at the same place on both sides. */
const aside = (i: number) => (((i * 0.618034) % 1) * 2 - 1) * JITTER;

/** Dots as one path: a line of no length with round ends each, so a thousand are one element. */
const dots = (scores: readonly number[], members: readonly number[], x: number) =>
  members.map((i) => `M${(x + aside(i)).toFixed(1)} ${yOf(scores[i]).toFixed(1)}h0`).join("");

/** The heights of two written means, pushed apart where they would touch, the higher staying the higher. */
function written(a: number, b: number): [number, number] {
  const [ya, yb] = [yOf(a), yOf(b)];
  const gap = Math.abs(ya - yb);
  if (gap >= APART) return [ya, yb];
  const push = (APART - gap) / 2;
  return ya <= yb ? [ya - push, yb + push] : [ya + push, yb - push];
}

/** One group: its dots, its members' lines as far as they are drawn, its mean's line. */
function GroupLines({
  run,
  members,
  spoken,
  group,
  colour,
  way,
}: {
  run: Tests;
  members: number[];
  spoken: number[];
  group: Group;
  colour: string;
  way: number;
}) {
  const told = new Set(spoken);
  const opacity = members.length > 100 ? 0.12 : members.length > 25 ? 0.25 : 0.5;
  const lines = (some: number[]) =>
    some
      .map((i) => {
        const [x1, y1] = [CROWD.first + aside(i), yOf(run.first[i])];
        const [x2, y2] = [CROWD.second + aside(i), yOf(run.second[i])];
        return `M${x1.toFixed(1)} ${y1.toFixed(1)}L${(x1 + (x2 - x1) * way).toFixed(1)} ${(y1 + (y2 - y1) * way).toFixed(1)}`;
      })
      .join("");
  const [y1, y2] = [yOf(group.first), yOf(group.second)];
  return (
    <g stroke={colour} fill="none" strokeLinecap="round">
      <path d={dots(run.first, members, CROWD.first)} strokeWidth={5} />
      {way > 0 && (
        <>
          <path d={lines(members.filter((i) => told.has(i)))} strokeWidth={1.2} opacity={opacity} />
          <path
            d={lines(members.filter((i) => !told.has(i)))}
            strokeWidth={1.2}
            strokeDasharray="1 4"
            opacity={opacity}
          />
          <path d={dots(run.second, members, CROWD.second)} strokeWidth={5} opacity={way} />
          <line
            x1={CROWD.first}
            y1={y1}
            x2={CROWD.first + (CROWD.second - CROWD.first) * way}
            y2={y1 + (y2 - y1) * way}
            strokeWidth={4}
          />
        </>
      )}
    </g>
  );
}

/** A group's mean as a number beside its axis, a dot of its colour before it. */
function MeanLabel({ x, y, value, colour }: { x: number; y: number; value: number; colour: string }) {
  const locale = useLocale();
  return (
    <g>
      <circle cx={x} cy={y} r={4} fill={colour} />
      <text x={x + 8} y={y + 4} fontSize={12} fontWeight={600} className="fill-current">
        {formatNumber(value, 1, locale)}
      </text>
    </g>
  );
}

/**
 * The crowd's two tests: every score a dot on the left, the best and the worst in colour; `way` from 0 to 1 is
 * how far their lines have got to the second test, whose dots come in with them.
 */
export function CrowdView({ run, figures, way }: { run: Tests; figures: RegressionFigures; way: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.regression.chart.${key}`);
  const picked = new Set([...run.best, ...run.worst]);
  const others = run.first.map((_, i) => i).filter((i) => !picked.has(i));
  const width = run.first.length > 100 ? 2 : 4;
  const [best, worst] = [hue(BEST_HUE), hue(WORST_HUE)];
  const firsts = written(figures.best.first, figures.worst.first);
  const seconds = written(figures.best.second, figures.worst.second);
  return (
    <svg
      viewBox={`0 0 ${CROWD.width} ${CROWD.height}`}
      role="img"
      aria-label={t("experiments.regression.view_crowd")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={CROWD.first} y={17}>
          {c("first")}
        </text>
        <text x={CROWD.second} y={17}>
          {c("second")}
        </text>
      </g>
      {[20, MEAN, 80].map((score) => (
        <text key={score} x={8} y={yOf(score) + 4} fontSize={11} className="fill-current">
          {score}
        </text>
      ))}
      <line
        x1={CROWD.first + 20}
        y1={yOf(MEAN)}
        x2={CROWD.second - 20}
        y2={yOf(MEAN)}
        stroke="currentColor"
        strokeDasharray="4 4"
        opacity={0.6}
      />
      <g stroke="currentColor" strokeLinecap="round" opacity={0.35} strokeWidth={width}>
        <path d={dots(run.first, others, CROWD.first)} />
        {way > 0 && <path d={dots(run.second, others, CROWD.second)} opacity={way} />}
      </g>
      <GroupLines run={run} members={run.worst} spoken={run.scolded} group={figures.worst} colour={worst} way={way} />
      <GroupLines run={run} members={run.best} spoken={run.praised} group={figures.best} colour={best} way={way} />
      <MeanLabel x={66} y={firsts[0]} value={figures.best.first} colour={best} />
      <MeanLabel x={66} y={firsts[1]} value={figures.worst.first} colour={worst} />
      {way === 1 && (
        <>
          <MeanLabel x={300} y={seconds[0]} value={figures.best.second} colour={best} />
          <MeanLabel x={300} y={seconds[1]} value={figures.worst.second} colour={worst} />
        </>
      )}
    </svg>
  );
}

/** The changes' drawing: a bar's row, where naught stands, how far the longest bar may go. */
const CHANGE = { width: 400, top: 10, row: 44, middle: 200, reach: 130 } as const;

/** What each group gained or lost, by lot also its two halves; the broken mark is what no words bring. */
export function ChangeView({ figures, lot }: { figures: RegressionFigures; lot: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { best, worst, falls } = figures;
  const part = (group: Group, key: "told" | "left") => (group[key] ?? group.second) - group.first;
  const rows = lot
    ? [
        { key: "praised", value: part(best, "told"), expected: -falls, hue: BEST_HUE },
        { key: "best_left", value: part(best, "left"), expected: -falls, hue: BEST_HUE },
        { key: "scolded", value: part(worst, "told"), expected: falls, hue: WORST_HUE },
        { key: "worst_left", value: part(worst, "left"), expected: falls, hue: WORST_HUE },
      ]
    : [
        { key: "praised", value: best.change, expected: -falls, hue: BEST_HUE },
        { key: "scolded", value: worst.change, expected: falls, hue: WORST_HUE },
      ];
  const longest = Math.max(10, falls, ...rows.map((row) => Math.abs(row.value)));
  const xOf = (points: number) => CHANGE.middle + (points / longest) * CHANGE.reach;
  const height = CHANGE.top + rows.length * CHANGE.row + 4;
  return (
    <svg
      viewBox={`0 0 ${CHANGE.width} ${height}`}
      role="img"
      aria-label={t("experiments.regression.view_change")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {rows.map((row, k) => {
        const y = CHANGE.top + k * CHANGE.row;
        const x = xOf(row.value);
        return (
          <g key={row.key}>
            <text x={8} y={y + 11} fontSize={12} className="fill-current">
              {t(`experiments.regression.chart.${row.key}`)}
            </text>
            <rect
              data-testid="change"
              x={Math.min(x, CHANGE.middle)}
              y={y + 18}
              width={Math.abs(x - CHANGE.middle)}
              height={14}
              fill={hue(row.hue)}
              fillOpacity={row.key.endsWith("left") ? 0.45 : 1}
            />
            <line
              x1={xOf(row.expected)}
              y1={y + 15}
              x2={xOf(row.expected)}
              y2={y + 35}
              stroke="currentColor"
              strokeWidth={2}
              strokeDasharray="3 2"
            />
            <text
              x={row.value < 0 ? Math.min(x, xOf(row.expected)) - 6 : Math.max(x, xOf(row.expected)) + 6}
              y={y + 29}
              fontSize={12}
              fontWeight={600}
              textAnchor={row.value < 0 ? "end" : "start"}
              className="fill-current"
            >
              {signed(row.value, locale)}
            </text>
          </g>
        );
      })}
      <line
        x1={CHANGE.middle}
        y1={CHANGE.top + 14}
        x2={CHANGE.middle}
        y2={height - 6}
        stroke="currentColor"
        opacity={0.6}
      />
    </svg>
  );
}

/** The two ways of looking: a panel's width, its two tests, the scores drawn from the middle to 75. */
const BACK = { width: 400, height: 176, panel: 200, first: 62, second: 142, top: 52, bottom: 132 } as const;

/** The best of the first test followed to the second, and the best of the second followed back to the first. */
export function BackView({ forth, back }: { forth: [number, number]; back: [number, number] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const b = (key: string) => t(`experiments.regression.chart.${key}`);
  const y = (score: number) => BACK.bottom - ((score - MEAN) / 25) * (BACK.bottom - BACK.top);
  const panels = [
    { key: "by_first", means: forth, picked: 0 },
    { key: "by_second", means: back, picked: 1 },
  ];
  return (
    <svg
      viewBox={`0 0 ${BACK.width} ${BACK.height}`}
      role="img"
      aria-label={t("experiments.regression.view_back")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {panels.map(({ key, means, picked }, k) => {
        const left = k * BACK.panel;
        const points = [BACK.first, BACK.second].map((x, i) => ({ x: left + x, y: y(means[i]), value: means[i] }));
        return (
          <g key={key} textAnchor="middle" fontSize={12} className="fill-current">
            <text x={left + BACK.panel / 2 + 2} y={18}>
              {b(key)}
            </text>
            <line
              x1={left + 34}
              y1={BACK.bottom}
              x2={left + 170}
              y2={BACK.bottom}
              stroke="currentColor"
              strokeDasharray="4 4"
              opacity={0.6}
            />
            <line
              x1={points[0].x}
              y1={points[0].y}
              x2={points[1].x}
              y2={points[1].y}
              stroke={hue(BEST_HUE)}
              strokeWidth={4}
            />
            {points.map((point, i) => (
              <g key={point.x}>
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={6}
                  fill={i === picked ? hue(BEST_HUE) : "var(--bg-surface-2)"}
                  stroke={hue(BEST_HUE)}
                  strokeWidth={2.5}
                />
                <text x={point.x} y={point.y - 12} fontWeight={600}>
                  {formatNumber(point.value, 1, locale)}
                </text>
                <text x={point.x} y={BACK.bottom + 20}>
                  {b(i === 0 ? "first" : "second")}
                </text>
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

const CM_PER_IN = 2.54;
/** Galton's drawing: its axes in centimetres, both from 160 to 188. */
const GALTON = { width: 400, height: 270, left: 52, right: 384, top: 34, bottom: 224, low: 160, high: 188 } as const;

/** Galton's parents and their grown children, the least-squares line, and the line of children just as tall. */
export function GaltonView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const g = (key: string) => t(`experiments.regression.chart.${key}`);
  const slopes = galton();
  const x = (cm: number) =>
    GALTON.left + ((cm - GALTON.low) / (GALTON.high - GALTON.low)) * (GALTON.right - GALTON.left);
  const y = (cm: number) =>
    GALTON.bottom - ((cm - GALTON.low) / (GALTON.high - GALTON.low)) * (GALTON.bottom - GALTON.top);
  const line = (cm: number) =>
    (slopes.mean_child_in + slopes.child * (cm / CM_PER_IN - slopes.mean_parent_in)) * CM_PER_IN;
  const ticks = [160, 170, 180];
  return (
    <svg
      viewBox={`0 0 ${GALTON.width} ${GALTON.height}`}
      role="img"
      aria-label={t("experiments.regression.view_galton")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={8} y={18} fontSize={12} className="fill-current">
        {g("children")}
      </text>
      <text x={GALTON.right} y={GALTON.height - 10} fontSize={12} textAnchor="end" className="fill-current">
        {g("parents")}
      </text>
      {ticks.map((cm) => (
        <g key={cm} fontSize={11} className="fill-current">
          <line x1={GALTON.left} y1={y(cm)} x2={GALTON.right} y2={y(cm)} stroke="currentColor" opacity={0.25} />
          <text x={GALTON.left - 8} y={y(cm) + 4} textAnchor="end">
            {cm}
          </text>
          <text x={x(cm)} y={GALTON.bottom + 17} textAnchor="middle">
            {cm}
          </text>
        </g>
      ))}
      <line
        x1={x(162)}
        y1={y(162)}
        x2={x(186)}
        y2={y(186)}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <line x1={x(162)} y1={y(line(162))} x2={x(186)} y2={y(line(186))} stroke={hue(WORST_HUE)} strokeWidth={2.5} />
      {galtonRows().map(([parents, children, count]) => (
        <circle
          key={parents}
          data-testid="galton"
          cx={x(parents * CM_PER_IN)}
          cy={y(children * CM_PER_IN)}
          // The dot's area goes with the number of children.
          r={2 + Math.sqrt(count) / 2}
          fill={hue(BEST_HUE)}
          stroke="var(--bg-surface-2)"
        />
      ))}
    </svg>
  );
}
