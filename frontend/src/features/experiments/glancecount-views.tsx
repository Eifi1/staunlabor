/**
 * The drawings of the page "At a glance": `CardView` (the visitor's card and his answers beside it), `AnswersView` (what
 * the model answers to one number of dots), `SharesView` (how often it names each number exactly, with what people did)
 * and `CostView` (what each number costs and what a glance yields).
 *
 * Apart from `glancecount-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every number drawn is the
 * port's (`simulate/glancecount.ts`) or the visitor's own.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DISC,
  MOST_SHOWN,
  PEOPLE,
  answers as answersTo,
  cost,
  dots,
  figures,
  type Answer,
  type Setup,
} from "./simulate/glancecount";
import { draw } from "./simulate/stroop";
import { STAGE, VIEW_FRAME } from "./stage";

const MODEL_HUE = 2;
const PEOPLE_HUE = 4;

/** The largest number the visitor can say. */
export const MOST_SAID = 20;

/** The card is grey in both appearances, so that a flash is the same for everyone. */
const PAPER = "#b4b8bf";
const PRINT = "#20242b";
/** The pattern's greys, the paper's in their middle: it covers the dots without lighting up. */
const GREYS = ["#6f757f", "#969ba4", "#c3c7cd", "#dfe2e6"] as const;
const SQUARES = 14;

/** What the visitor's card shows: at rest and with dots, a cross, the pattern, a question mark. `said` is his answer. */
export type Face =
  | { kind: "rest" | "cross" | "ask" }
  | { kind: "mask"; seed: number }
  | { kind: "dots"; seed: number; shown: number; said: number | null };

/** The card at rest shows these dots. */
const REST = { seed: 4, shown: 4 } as const;

/** A card of dots round (`x`, `y`), `half` wide to each side. */
function Dots({ x, y, half, seed, shown }: { x: number; y: number; half: number; seed: number; shown: number }) {
  // The dots' middles keep a tenth of the card clear of its edge.
  const scale = (half * 0.9) / DISC;
  return (
    <>
      <rect x={x - half} y={y - half} width={2 * half} height={2 * half} rx={half * 0.08} fill={PAPER} />
      {dots(seed, shown).map((dot, k) => (
        <circle
          key={k}
          data-testid="dot"
          cx={x + dot.x * scale}
          cy={y + dot.y * scale}
          r={dot.r * scale}
          fill={PRINT}
        />
      ))}
    </>
  );
}

/** The run's drawing in its own units: the card at the left, the answers at the right. */
const RUN = { width: 400, height: 232, x: 102, y: 104, half: 98 } as const;
const SAID = { left: 234, right: 390, foot: 202, top: 32 } as const;
const shownX = (shown: number) => SAID.left + (shown / (MOST_SHOWN + 0.5)) * (SAID.right - SAID.left);
const saidY = (said: number) => SAID.foot - (said / MOST_SAID) * (SAID.foot - SAID.top);

/** The pattern that covers the dots. */
function Pattern({ seed }: { seed: number }) {
  const side = (2 * RUN.half) / SQUARES;
  return Array.from({ length: SQUARES * SQUARES }, (_, k) => (
    <rect
      key={k}
      x={RUN.x - RUN.half + (k % SQUARES) * side}
      y={RUN.y - RUN.half + Math.floor(k / SQUARES) * side}
      width={side + 0.3}
      height={side + 0.3}
      fill={GREYS[Math.floor(draw(seed, k) * GREYS.length)]}
    />
  ));
}

function CardFace({ face }: { face: Face }) {
  const { x, y, half } = RUN;
  if (face.kind === "rest") return <Dots x={x} y={y} half={half} {...REST} />;
  if (face.kind === "dots") return <Dots x={x} y={y} half={half} seed={face.seed} shown={face.shown} />;
  if (face.kind === "mask") {
    return (
      <g data-testid="mask">
        <Pattern seed={face.seed} />
      </g>
    );
  }
  return (
    <>
      <rect x={x - half} y={y - half} width={2 * half} height={2 * half} rx={8} fill={PAPER} />
      <text x={x} y={y + 14} fontSize={40} textAnchor="middle" fill={PRINT}>
        {face.kind === "cross" ? "+" : "?"}
      </text>
    </>
  );
}

/** The visitor's card, and beside it every answer over the number shown; on the line the exact ones. */
export function CardView({
  face,
  progress,
  answers,
}: {
  face: Face;
  progress: string | null;
  answers: readonly Answer[];
}) {
  const { t } = useTranslation();
  const r = (key: string) => t(`experiments.glancecount.run.${key}`);
  const own = useChartHue()(PEOPLE_HUE);
  const told = face.kind === "dots" && face.said !== null ? face : null;
  return (
    <svg
      viewBox={`0 0 ${RUN.width} ${RUN.height}`}
      role="img"
      aria-label={t("experiments.glancecount.view_card")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <CardFace face={face} />
      <text x={RUN.x} y={222} fontSize={told ? 18 : 12} textAnchor="middle" className="fill-current">
        {told ? `${told.shown} ${told.said === told.shown ? "✓" : "✗"}` : progress}
      </text>
      <text x={212} y={16} fontSize={12} className="fill-current">
        {r("said")}
      </text>
      <text x={SAID.right} y={229} fontSize={12} textAnchor="end" className="fill-current">
        {r("shown")}
      </text>
      {[5, 10, 15, 20].map((said) => (
        <g key={said}>
          <line x1={SAID.left} y1={saidY(said)} x2={SAID.right} y2={saidY(said)} stroke="currentColor" opacity={0.2} />
          <text x={SAID.left - 5} y={saidY(said) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {String(said)}
          </text>
        </g>
      ))}
      {[1, 5, 10, 15].map((shown) => (
        <text key={shown} x={shownX(shown)} y={216} fontSize={12} textAnchor="middle" className="fill-current">
          {String(shown)}
        </text>
      ))}
      <line x1={SAID.left} y1={SAID.foot} x2={SAID.right} y2={SAID.foot} stroke="currentColor" />
      <line
        x1={shownX(0)}
        y1={saidY(0)}
        x2={shownX(MOST_SHOWN)}
        y2={saidY(MOST_SHOWN)}
        stroke="currentColor"
        opacity={0.6}
        strokeDasharray="4 3"
      />
      {answers.map(({ shown, said }, k) => (
        <circle
          key={k}
          data-testid="answer"
          cx={shownX(shown)}
          cy={saidY(said)}
          r={4}
          fill={own}
          fillOpacity={0.6}
          stroke={own}
        />
      ))}
    </svg>
  );
}

/** The model's answers in their own units: a bar for each number up to `most`. */
const BARS = { width: 400, height: 236, left: 50, right: 390, top: 32, foot: 196, most: 22 } as const;
/** The little card at the top right, over the bars that stay low. */
const SMALL = { x: 352, y: 42, half: 36, seed: 7 } as const;

/** How often the model gives each answer to the number of dots shown. */
export function AnswersView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue()(MODEL_HUE);
  const { bits, exact } = figures(setup);
  const shares = answersTo(setup.shown, bits).slice(0, BARS.most);
  const wide = (BARS.right - BARS.left) / BARS.most;
  const x = (k: number) => BARS.left + (k - 0.5) * wide;
  const y = (share: number) => BARS.foot - share * (BARS.foot - BARS.top);
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.glancecount.view_answers")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={6} y={13} fontSize={12} className="fill-current">
        {t("experiments.glancecount.chart.answers")}
      </text>
      {[0, 50, 100].map((pct) => (
        <g key={pct}>
          <line
            x1={BARS.left}
            y1={y(pct / 100)}
            x2={BARS.right}
            y2={y(pct / 100)}
            stroke="currentColor"
            opacity={pct === 0 ? 1 : 0.2}
          />
          <text x={BARS.left - 8} y={y(pct / 100) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {String(pct)}
          </text>
        </g>
      ))}
      {shares.map((share, i) => (
        <rect
          key={i}
          data-testid="share"
          x={x(i + 1) - wide / 2 + 1}
          y={y(share)}
          width={wide - 2}
          height={BARS.foot - y(share)}
          fill={hue}
          opacity={i + 1 === setup.shown ? 1 : 0.45}
        />
      ))}
      {/* Over the first bar the share begins at the bar, or it ran into the axis' own 100. */}
      <text
        x={setup.shown === 1 ? x(1) - wide / 2 + 1 : x(setup.shown)}
        y={y(exact) - 4}
        fontSize={12}
        textAnchor={setup.shown === 1 ? "start" : "middle"}
        className="fill-current"
      >
        {t("experiments.glancecount.percent", { pct: formatNumber(100 * exact, 0, locale) })}
      </text>
      {[1, 5, 10, 15, 20].map((k) => (
        <text key={k} x={x(k)} y={BARS.foot + 16} fontSize={12} textAnchor="middle" className="fill-current">
          {String(k)}
        </text>
      ))}
      <text x={BARS.right} y={BARS.foot + 32} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.glancecount.chart.named")}
      </text>
      <Dots x={SMALL.x} y={SMALL.y} half={SMALL.half} seed={SMALL.seed} shown={setup.shown} />
    </svg>
  );
}

/** The two charts over the number of dots, in their own units; the plot stands under its legend. */
const PLOT = { width: 400, left: 40, right: 386, height: 160, foot: 38 } as const;
const NUMBERS = Array.from({ length: MOST_SHOWN }, (_, i) => i + 1);
const plotX = (n: number) => PLOT.left + ((n - 0.3) / MOST_SHOWN) * (PLOT.right - PLOT.left);
const legendY = (line: number) => 33 + line * 17;

/** The two axes, the number of dots across, a legend of `lines` lines above, and what `children` draws. */
function Chart({
  name,
  up,
  lines,
  ticks,
  most,
  children,
}: {
  name: string;
  up: string;
  lines: number;
  ticks: readonly number[];
  most: number;
  children: (y: (value: number) => number) => ReactNode;
}) {
  const { t } = useTranslation();
  const top = legendY(lines) - 2;
  const foot = top + PLOT.height;
  const y = (value: number) => foot - (value / most) * PLOT.height;
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${foot + PLOT.foot}`}
      role="img"
      aria-label={name}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={6} y={14} fontSize={12} className="fill-current">
        {up}
      </text>
      {ticks.map((value) => (
        <g key={value}>
          <line
            x1={PLOT.left}
            y1={y(value)}
            x2={PLOT.right}
            y2={y(value)}
            stroke="currentColor"
            opacity={value === 0 ? 1 : 0.2}
          />
          <text x={PLOT.left - 6} y={y(value) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {String(value)}
          </text>
        </g>
      ))}
      {NUMBERS.map((n) => (
        <text key={n} x={plotX(n)} y={foot + 16} fontSize={12} textAnchor="middle" className="fill-current">
          {String(n)}
        </text>
      ))}
      <text x={PLOT.right} y={foot + 32} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.glancecount.chart.dots")}
      </text>
      {children(y)}
    </svg>
  );
}

/** A mark's sample and its name on the legend's line `line`. */
function Legend({ line, name, children }: { line: number; name: string; children: ReactNode }) {
  return (
    <>
      <g transform={`translate(${PLOT.left},${legendY(line)})`}>{children}</g>
      <text x={PLOT.left + 34} y={legendY(line) + 4} fontSize={12} className="fill-current">
        {name}
      </text>
    </>
  );
}

/** How often each number of dots is named exactly: by the model at this setting, and by the people measured. */
export function SharesView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.glancecount.chart.${key}`);
  const hue = useChartHue();
  const [model, people] = [hue(MODEL_HUE), hue(PEOPLE_HUE)];
  const { bits, exact } = figures(setup);
  const shares = NUMBERS.map((n) => 100 * answersTo(n, bits)[n - 1]);
  return (
    <Chart
      name={t("experiments.glancecount.view_shares")}
      up={c("exact")}
      lines={2}
      ticks={[0, 25, 50, 75, 100]}
      most={100}
    >
      {(y) => (
        <>
          <Legend line={0} name={c("model")}>
            <line x1={0} y1={0} x2={26} y2={0} stroke={model} strokeWidth={2.5} />
          </Legend>
          <Legend line={1} name={c("people")}>
            <circle cx={13} cy={0} r={4} fill="none" stroke={people} strokeWidth={2} />
          </Legend>
          <polyline
            points={shares.map((share, i) => `${plotX(i + 1).toFixed(1)},${y(share).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={model}
            strokeWidth={2.5}
          />
          <circle data-testid="chosen" cx={plotX(setup.shown)} cy={y(100 * exact)} r={6.5} fill={model} />
          {PEOPLE.map((share, i) => (
            <circle
              key={i}
              data-testid="people"
              cx={plotX(i + 1)}
              cy={y(100 * share)}
              r={4}
              fill="none"
              stroke={people}
              strokeWidth={2}
            />
          ))}
        </>
      )}
    </Chart>
  );
}

/** What naming each number exactly costs, and the `budget` of one glance: below it the bars are full. */
export function CostView({ budget }: { budget: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.glancecount.chart.${key}`, values);
  const hue = useChartHue()(MODEL_HUE);
  const wide = ((PLOT.right - PLOT.left) / MOST_SHOWN) * 0.62;
  return (
    <Chart name={t("experiments.glancecount.view_cost")} up={c("bits")} lines={1} ticks={[0, 2, 4, 6, 8]} most={9}>
      {(y) => (
        <>
          <Legend line={0} name={c("budget", { bits: formatNumber(budget, 1, locale) })}>
            <line x1={0} y1={0} x2={26} y2={0} stroke="currentColor" strokeWidth={2} strokeDasharray="6 4" />
          </Legend>
          {NUMBERS.map((n) => {
            const paid = Math.min(cost(n), budget);
            return (
              <g key={n}>
                <rect x={plotX(n) - wide / 2} y={y(paid)} width={wide} height={y(0) - y(paid)} fill={hue} />
                {cost(n) > budget && (
                  <rect
                    data-testid="missing"
                    x={plotX(n) - wide / 2}
                    y={y(cost(n))}
                    width={wide}
                    height={y(budget) - y(cost(n))}
                    fill={hue}
                    opacity={0.3}
                  />
                )}
              </g>
            );
          })}
          <line
            x1={PLOT.left}
            y1={y(budget)}
            x2={PLOT.right}
            y2={y(budget)}
            stroke="currentColor"
            strokeWidth={2}
            strokeDasharray="6 4"
          />
        </>
      )}
    </Chart>
  );
}
