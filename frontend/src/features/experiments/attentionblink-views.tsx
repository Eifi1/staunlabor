/**
 * The drawings of the page "The blind moment": `RunView` (the card with the visitor's row, and how often he caught
 * the second digit at each gap), `RowView` (the model's row in time: the busy second stage, its door and the fading
 * trace), `CurveView` (the share kept over the time between the digits, with what was measured) and `PartsView` (the
 * two ways in, apart).
 *
 * Apart from `attentionblink-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every number drawn
 * is the port's (`simulate/attentionblink.ts`) or the visitor's own.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ALONE,
  DOOR_MS,
  MEASURED,
  MEASURED_PACE_MS,
  SECOND_LAB_PACE_MS,
  at,
  figures,
  span,
  type Setup,
  type Tally,
} from "./simulate/attentionblink";
import { STAGE, VIEW_FRAME } from "./stage";

const FIRST_HUE = 2;
const SECOND_HUE = 4;
const OTHER_HUE = 1;

/** The card is dark in both appearances, so that a sign's change is the same for everyone. */
const PAPER = "#16181d";
const PRINT = "#f1f3f7";
const FAINT = "#8b93a1";

/** The run's drawing in its own units: the card, the three gaps' bars under it. */
const RUN = { width: 400, height: 226, cardX: 110, cardY: 8, cardW: 180, cardH: 112 } as const;
const BARS = { left: 152, right: 332, top: 158, row: 24, high: 10 } as const;
/**
 * The signs' size. They change ten times a second, more than the three flashes WCAG 2.2 (2.3.1) allows without a
 * look at their area: a quarter of 341 x 256 CSS pixels, 21,824. At the card's widest (36rem for 400 units) a sign's
 * square is some 6,500 (`attentionblink-page.test.tsx` holds it). Do not enlarge it without counting again.
 */
const SIGN_SIZE = 56;

/** What the card shows: a sign, the digits typed so far, or the row's two with whether each was named. */
export type Face =
  | { kind: "sign"; text: string }
  | { kind: "typed"; typed: readonly string[] }
  | { kind: "told"; digits: readonly { digit: string; named: boolean }[] };

/** Two places side by side: what was typed, or the row's own two digits and a tick or a cross under each. */
function Places({ face }: { face: Exclude<Face, { kind: "sign" }> }) {
  return [0, 1].map((k) => {
    const x = 160 + k * 80;
    const told = face.kind === "told" ? face.digits[k] : null;
    return (
      <g key={k}>
        <rect x={x - 24} y={22} width={48} height={56} rx={6} fill="none" stroke={FAINT} strokeWidth={1.5} />
        <text x={x} y={63} fontSize={36} textAnchor="middle" fill={PRINT}>
          {told ? told.digit : face.kind === "typed" ? (face.typed[k] ?? "") : ""}
        </text>
        {told && (
          <text x={x} y={106} fontSize={22} textAnchor="middle" fill={PRINT} data-testid={told.named ? "hit" : "miss"}>
            {told.named ? "✓" : "✗"}
          </text>
        )}
      </g>
    );
  });
}

/** The visitor's card, and under it for every gap the share of second digits he named, with its span. */
export function RunView({
  face,
  progress,
  tallies,
}: {
  face: Face;
  progress: string | null;
  tallies: readonly Tally[];
}) {
  const { t } = useTranslation();
  const own = useChartHue()(SECOND_HUE);
  const x = (share: number) => BARS.left + share * (BARS.right - BARS.left);
  return (
    <svg
      viewBox={`0 0 ${RUN.width} ${RUN.height}`}
      role="img"
      aria-label={t("experiments.attentionblink.view_run")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={RUN.cardX} y={RUN.cardY} width={RUN.cardW} height={RUN.cardH} rx={8} fill={PAPER} />
      {face.kind === "sign" ? (
        <text
          data-testid="sign"
          x={200}
          y={RUN.cardY + RUN.cardH / 2 + SIGN_SIZE * 0.36}
          fontSize={SIGN_SIZE}
          textAnchor="middle"
          fill={PRINT}
        >
          {face.text}
        </text>
      ) : (
        <Places face={face} />
      )}
      {progress && (
        <text x={200} y={138} fontSize={12} textAnchor="middle" className="fill-current">
          {progress}
        </text>
      )}
      {tallies.map(({ gap, rows, both }, k) => {
        const y = BARS.top + k * BARS.row;
        const [low, high] = rows > 0 ? span(both, rows) : [0, 0];
        return (
          <g key={gap}>
            <text x={BARS.left - 8} y={y + 9} fontSize={12} textAnchor="end" className="fill-current">
              {t(`experiments.attentionblink.run.gaps.${gap}`)}
            </text>
            <rect
              x={BARS.left}
              y={y}
              width={BARS.right - BARS.left}
              height={BARS.high}
              fill="none"
              stroke="currentColor"
              opacity={0.4}
            />
            {rows > 0 && (
              <>
                <rect x={BARS.left} y={y} width={x(both / rows) - BARS.left} height={BARS.high} fill={own} />
                <line
                  data-testid="span"
                  x1={x(low)}
                  y1={y + BARS.high + 4}
                  x2={x(high)}
                  y2={y + BARS.high + 4}
                  stroke="currentColor"
                  strokeWidth={2}
                />
              </>
            )}
            <text x={BARS.right + 8} y={y + 9} fontSize={12} className="fill-current">
              {`${both} / ${rows}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The model's row in its own units; its times run from a little before the first digit to past the slowest row's end. */
const ROW = { width: 400, height: 236, left: 10, right: 390 } as const;
/** From when to when the row is drawn, ms after the first digit. */
export const ROW_MS = { from: -120, to: 1180 } as const;
const FILL = "KTXAEWRDLCPFNHVYUJM";
const xOf = (ms: number) => ROW.left + ((ms - ROW_MS.from) / (ROW_MS.to - ROW_MS.from)) * (ROW.right - ROW.left);
/** The trace's strip: whole at its top, gone at its foot; the door's. */
const TRACE = { top: 172, foot: 214 } as const;
const DOOR = { top: 104, foot: 136, to_ms: 400 } as const;
const STEP_MS = 10;

/** `share(ms)` from `from` to `to` as an area over `foot`, its height at 1 at `top`. */
function area(share: (ms: number) => number, from: number, to: number, strip: { top: number; foot: number }): string {
  const steps = Math.max(1, Math.ceil((to - from) / STEP_MS));
  const points = Array.from({ length: steps + 1 }, (_, k) => {
    const ms = from + ((to - from) * k) / steps;
    return `${xOf(ms).toFixed(1)},${(strip.foot - share(ms) * (strip.foot - strip.top)).toFixed(1)}`;
  });
  return [`${xOf(from).toFixed(1)},${strip.foot}`, ...points, `${xOf(to).toFixed(1)},${strip.foot}`].join(" ");
}

/** The signs one after another, the two digits framed; those after `now` not yet there. */
function Signs({ setup, now, hues }: { setup: Setup; now: number; hues: readonly [string, string] }) {
  const { pace_ms, gap } = setup;
  const last = Math.floor((ROW_MS.to - pace_ms) / pace_ms);
  return Array.from({ length: last + 2 }, (_, k) => k - 1).map((k) => {
    const x = xOf(k * pace_ms);
    const wide = xOf((k + 1) * pace_ms) - x;
    const digit = k === 0 ? 0 : k === gap ? 1 : null;
    return (
      <g key={k} opacity={k * pace_ms <= now ? 1 : 0.25}>
        <rect
          x={x + 0.75}
          y={22}
          width={wide - 1.5}
          height={24}
          rx={3}
          fill="none"
          stroke={digit === null ? "currentColor" : hues[digit]}
          strokeWidth={digit === null ? 0.6 : 2.5}
        />
        <text
          x={x + wide / 2}
          y={39}
          fontSize={13}
          fontWeight={digit === null ? undefined : 700}
          textAnchor="middle"
          className="fill-current"
        >
          {digit === null ? FILL[(k + FILL.length) % FILL.length] : ["7", "3"][digit]}
        </text>
      </g>
    );
  });
}

/** The model's row in time. `now` is how far it has come, ms after the first digit: all of it if left out. */
export function RowView({ setup, now = ROW_MS.to }: { setup: Setup; now?: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const v = (key: string) => t(`experiments.attentionblink.row.${key}`);
  const hue = useChartHue();
  const [one, two] = [hue(FIRST_HUE), hue(SECOND_HUE)];
  const { after_ms, wait_ms, left } = figures(setup);
  const free = after_ms + wait_ms;
  const trace = (ms: number) => Math.exp(-(ms - after_ms) / setup.fade_ms);
  const landed = TRACE.foot - left * (TRACE.foot - TRACE.top);
  const strips = [[20, 48], [72, 89], [TRACE.top, TRACE.foot], ...(now <= DOOR.to_ms ? [[DOOR.top, DOOR.foot]] : [])];
  return (
    <svg
      viewBox={`0 0 ${ROW.width} ${ROW.height}`}
      role="img"
      aria-label={t("experiments.attentionblink.view_row")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={ROW.left} y={14} fontSize={12} className="fill-current">
        {v("signs")}
      </text>
      <Signs setup={setup} now={now} hues={[one, two]} />
      <text x={ROW.left} y={68} fontSize={12} className="fill-current">
        {v(setup.busy_ms > 0 ? "busy" : "never_busy")}
      </text>
      {setup.busy_ms > 0 && now > 0 && (
        <rect
          data-testid="busy"
          x={xOf(0)}
          y={75}
          width={xOf(Math.min(setup.busy_ms, now)) - xOf(0)}
          height={11}
          fill={one}
        />
      )}
      <line x1={xOf(0)} y1={DOOR.foot} x2={xOf(DOOR.to_ms)} y2={DOOR.foot} stroke="currentColor" opacity={0.4} />
      {now > 0 && (
        <polygon
          points={area((ms) => Math.exp(-((ms / DOOR_MS) ** 2)), 0, Math.min(DOOR.to_ms, now), DOOR)}
          fill={one}
          opacity={0.5}
        />
      )}
      <text x={xOf(DOOR.to_ms) + 8} y={DOOR.foot - 2} fontSize={12} className="fill-current">
        {v("door")}
      </text>
      <text x={ROW.left} y={162} fontSize={12} className="fill-current">
        {v("trace")}
      </text>
      <line x1={ROW.left} y1={TRACE.foot} x2={ROW.right} y2={TRACE.foot} stroke="currentColor" opacity={0.6} />
      {wait_ms > 0 && now > after_ms && (
        <polygon
          data-testid="trace"
          points={area(trace, after_ms, Math.min(free, now), TRACE)}
          fill={two}
          opacity={0.5}
        />
      )}
      {now >= free && (
        <>
          <line x1={xOf(free)} y1={TRACE.top - 4} x2={xOf(free)} y2={TRACE.foot} stroke={two} strokeWidth={2} />
          <circle cx={xOf(free)} cy={landed} r={5} fill={two} />
          <text x={xOf(free) + 9} y={Math.min(landed + 4, TRACE.foot - 4)} fontSize={12} className="fill-current">
            {t("experiments.attentionblink.percent", { pct: formatNumber(100 * left, 0, locale) })}
          </text>
        </>
      )}
      {[0, 200, 400, 600, 800, 1000].map((ms) => (
        <text key={ms} x={xOf(ms)} y={230} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(ms, 0, locale)}
        </text>
      ))}
      <text x={ROW.right} y={230} fontSize={12} textAnchor="end" className="fill-current">
        ms
      </text>
      {/* Where the preview has come to: in the strips only, not through their names. */}
      {now < ROW_MS.to &&
        strips.map(([top, foot]) => (
          <line key={top} x1={xOf(now)} y1={top} x2={xOf(now)} y2={foot} stroke="currentColor" strokeWidth={1.5} />
        ))}
    </svg>
  );
}

/** The charts' frame, in their own units; the plot stands under its legend. */
const PLOT = { width: 400, left: 38, right: 380, height: 170, foot: 38, to_ms: 1000 } as const;
const chartX = (ms: number) => PLOT.left + (ms / PLOT.to_ms) * (PLOT.right - PLOT.left);
const legendY = (line: number) => 32 + line * 17;

/** The two axes, the time between the digits across and the share kept upwards, and what `children` draws. */
function Chart({
  name,
  lines,
  children,
}: {
  name: string;
  lines: number;
  children: (y: (share: number) => number) => ReactNode;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const top = legendY(lines) - 4;
  const foot = top + PLOT.height;
  const y = (share: number) => foot - share * PLOT.height;
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${foot + PLOT.foot}`}
      role="img"
      aria-label={name}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={6} y={14} fontSize={12} className="fill-current">
        {t("experiments.attentionblink.chart.kept")}
      </text>
      {[0, 25, 50, 75, 100].map((pct) => (
        <g key={pct}>
          <line
            x1={PLOT.left}
            y1={y(pct / 100)}
            x2={PLOT.right}
            y2={y(pct / 100)}
            stroke="currentColor"
            opacity={pct === 0 ? 1 : 0.2}
          />
          <text x={PLOT.left - 6} y={y(pct / 100) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {String(pct)}
          </text>
        </g>
      ))}
      {[0, 200, 400, 600, 800, 1000].map((ms) => (
        <text key={ms} x={chartX(ms)} y={foot + 16} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(ms, 0, locale)}
        </text>
      ))}
      <text x={PLOT.right} y={foot + 32} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.attentionblink.chart.after")}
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

/** `share(ms)` as the points of a line across the chart. */
function curve(share: (ms: number) => number, y: (share: number) => number): string {
  return Array.from({ length: PLOT.to_ms / STEP_MS + 1 }, (_, k) => k * STEP_MS)
    .map((ms) => `${chartX(ms).toFixed(1)},${y(share(ms)).toFixed(1)}`)
    .join(" ");
}

/** The share kept over the time between the digits: the model's, and what the two groups did. */
export function CurveView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.attentionblink.chart.${key}`);
  const hue = useChartHue();
  const [model, lab] = [hue(SECOND_HUE), hue(FIRST_HUE)];
  const { busy_ms, fade_ms } = setup;
  const { after_ms, seen } = figures(setup);
  const ms = (k: number, pace_ms = MEASURED_PACE_MS) => (k + 1) * pace_ms;
  const cross = "M-4,-4 L4,4 M-4,4 L4,-4";
  return (
    <Chart name={t("experiments.attentionblink.view_curve")} lines={4}>
      {(y) => (
        <>
          <Legend line={0} name={c("model")}>
            <line x1={0} y1={0} x2={26} y2={0} stroke={model} strokeWidth={2.5} />
          </Legend>
          <Legend line={1} name={c("both")}>
            <circle cx={13} cy={0} r={4} fill={lab} />
          </Legend>
          <Legend line={2} name={c("second_lab")}>
            <path d={cross} transform="translate(13,0)" stroke={lab} strokeWidth={2} />
          </Legend>
          <Legend line={3} name={c("alone")}>
            <circle cx={13} cy={0} r={4} fill="none" stroke="currentColor" strokeWidth={1.5} />
          </Legend>
          <polyline
            points={curve((at_ms) => at(at_ms, busy_ms, fade_ms).seen, y)}
            fill="none"
            stroke={model}
            strokeWidth={2.5}
          />
          {MEASURED.alone.map((share, k) => (
            <circle
              key={k}
              cx={chartX(ms(k))}
              cy={y(share)}
              r={4}
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
            />
          ))}
          {MEASURED.both.map((share, k) => (
            <circle key={k} data-testid="measured" cx={chartX(ms(k))} cy={y(share)} r={4} fill={lab} />
          ))}
          {MEASURED.second_lab.map((share, k) => (
            <path
              key={k}
              data-testid="second-lab"
              d={cross}
              transform={`translate(${chartX(ms(k, SECOND_LAB_PACE_MS)).toFixed(1)},${y(share).toFixed(1)})`}
              stroke={lab}
              strokeWidth={2}
            />
          ))}
          <line
            x1={chartX(after_ms)}
            y1={y(0)}
            x2={chartX(after_ms)}
            y2={y(1)}
            stroke="currentColor"
            strokeDasharray="4 4"
            opacity={0.6}
          />
          <circle data-testid="chosen" cx={chartX(after_ms)} cy={y(seen)} r={6.5} fill={model} />
        </>
      )}
    </Chart>
  );
}

/** The two ways in, apart and together: with the first digit through the door, or after a wait. */
export function PartsView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.attentionblink.chart.${key}`);
  const hue = useChartHue();
  const { busy_ms, fade_ms } = setup;
  const lines = [
    { key: "slip", colour: hue(FIRST_HUE), dash: "7 4", share: (ms: number) => ALONE * at(ms, busy_ms, fade_ms).slip },
    { key: "wait", colour: hue(OTHER_HUE), dash: "2 4", share: (ms: number) => ALONE * at(ms, busy_ms, fade_ms).left },
    { key: "together", colour: hue(SECOND_HUE), dash: undefined, share: (ms: number) => at(ms, busy_ms, fade_ms).seen },
  ];
  return (
    <Chart name={t("experiments.attentionblink.view_parts")} lines={lines.length}>
      {(y) =>
        lines.map(({ key, colour, dash, share }, k) => (
          <g key={key}>
            <Legend line={k} name={c(key)}>
              <line x1={0} y1={0} x2={26} y2={0} stroke={colour} strokeWidth={2.5} strokeDasharray={dash} />
            </Legend>
            <polyline
              points={curve(share, y)}
              fill="none"
              stroke={colour}
              strokeWidth={dash ? 2 : 3}
              strokeDasharray={dash}
            />
          </g>
        ))
      }
    </Chart>
  );
}
