/**
 * The drawings of the ants on two bridges: `BridgeView` (the double bridge from
 * above, the ants on it, the marks behind each fork and the next ant's chance
 * there), `MinutesView` (each minute's crossings on the short branch so far),
 * `RunsView` (a hundred runs by the short branch's share, beside Goss et al.'s)
 * and `TrickView` (the chance at a fork over the short branch's share of the
 * marks, for n 1, 2 and 4).
 *
 * Apart from `ants-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `ants-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/ants.ts`); the bridge's shape is the drawing's own (its forks
 * 11 cm apart, so both branches bend), its lengths the model's.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BINS,
  FOOD,
  GOSS_BINS,
  GOSS_LATE_BINS,
  GOSS_RATIO,
  LATE_MIN,
  LONG,
  NEST,
  SHORT,
  SHORT_CM,
  THRESHOLD,
  TICKS_PER_MIN,
  choice,
  marksAt,
  walkers,
  type AntRun,
  type Bridge,
  type Many,
  type Marks,
} from "./simulate/ants";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's hues: the short branch, the long one. */
export const SHORT_HUE = 2;
export const LONG_HUE = 4;

/** The bridge's frame: px a centimetre, the forks 11 cm apart, the nest's fork's place. */
const BRIDGE = { width: 360, height: 300, scale: 11, gapCm: 11, x: 92, fork: 236 };
const FORKS = [BRIDGE.fork, BRIDGE.fork - BRIDGE.gapCm * BRIDGE.scale];

/** How far a branch of `cm` bends out from the line through the forks, px. */
function bend(cm: number): number {
  return Math.sqrt(Math.max(0, (cm / 2) ** 2 - (BRIDGE.gapCm / 2) ** 2)) * BRIDGE.scale;
}

/** The branch's corner: left for the short one, right for the long one. */
function apex(branch: number, cm: number): [number, number] {
  const side = branch === SHORT ? -1 : 1;
  return [BRIDGE.x + side * bend(cm), (FORKS[0] + FORKS[1]) / 2];
}

/** A point `along` the branch from the nest's fork (0) to the food's (1). */
function pointOn(branch: number, cm: number, along: number): [number, number] {
  const [ax, ay] = apex(branch, cm);
  if (along <= 0.5) return [BRIDGE.x + (ax - BRIDGE.x) * 2 * along, FORKS[0] + (ay - FORKS[0]) * 2 * along];
  const w = (along - 0.5) * 2;
  return [ax + (BRIDGE.x - ax) * w, ay + (FORKS[1] - ay) * w];
}

const path = (points: [number, number][]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** How strongly a branch's end is tinted: by its share of the marks behind its fork, the threshold
 *  counted on both sides, so a few marks stay faint and a branch the colony has left fades. */
const tint = (fork: [number, number], branch: number) =>
  0.1 + (0.85 * fork[branch]) / (fork[SHORT] + fork[LONG] + 2 * THRESHOLD);

function Branch({ branch, cm, marks, open }: { branch: number; cm: number; marks: Marks; open: boolean }) {
  const hue = useChartHue();
  const colour = hue(branch === SHORT ? SHORT_HUE : LONG_HUE);
  const near = path([pointOn(branch, cm, 0), pointOn(branch, cm, 0.25), pointOn(branch, cm, 0.5)]);
  const far = path([pointOn(branch, cm, 0.5), pointOn(branch, cm, 0.75), pointOn(branch, cm, 1)]);
  const whole = path([pointOn(branch, cm, 0), apex(branch, cm), pointOn(branch, cm, 1)]);
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      <polyline points={whole} stroke="currentColor" strokeOpacity={open ? 0.18 : 0.1} strokeWidth={11} />
      {open && (
        <>
          <polyline points={near} stroke={colour} strokeOpacity={tint(marks[NEST], branch)} strokeWidth={7} />
          <polyline points={far} stroke={colour} strokeOpacity={tint(marks[FOOD], branch)} strokeWidth={7} />
        </>
      )}
      {!open && <polyline points={whole} stroke="currentColor" strokeDasharray="3 4" strokeWidth={1} />}
    </g>
  );
}

/** The marks behind a fork on each branch, written beside the branch's end. */
function MarkLabels({ cm, marks, fork }: { cm: number; marks: Marks; fork: number }) {
  const locale = useLocale();
  const at = fork === NEST ? 0.12 : 0.88;
  return (
    <g fontSize={9} className="fill-current">
      {[SHORT, LONG].map((branch) => {
        const [x, y] = pointOn(branch, branch === SHORT ? SHORT_CM : cm, at);
        return (
          <text
            key={branch}
            x={x + (branch === SHORT ? -9 : 9)}
            y={y + 3}
            textAnchor={branch === SHORT ? "end" : "start"}
          >
            {formatNumber(marks[fork][branch], 0, locale)}
          </text>
        );
      })}
    </g>
  );
}

/**
 * The double bridge from above: the nest below, the food above, the short
 * branch left and the long one right, each end tinted by its share of the marks there; the ants
 * as dots (on the way out left of the branch's middle, coming back right of
 * it); the marks at each end and the next ant's chance for the short branch
 * at each fork; the minute.
 */
export function BridgeView({ r, tick }: { r: AntRun; tick: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const b = r.bridge;
  const whole = Math.max(0, Math.floor(tick));
  const marks = marksAt(r, whole);
  const open = !b.late || tick >= LATE_MIN * TICKS_PER_MIN;
  const equal = b.long_cm === SHORT_CM;
  const v = (key: string, o?: Record<string, string>) => t(`experiments.ants.bridge.${key}`, o);
  const seconds = Math.floor(tick / 4);
  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const chance = (fork: number) =>
    formatNumber(100 * choice(marks[fork][SHORT], marks[fork][LONG], b.exponent), 0, locale);
  const ants = walkers(r, tick);
  return (
    <svg
      viewBox={`0 0 ${BRIDGE.width} ${BRIDGE.height}`}
      role="img"
      aria-label={t("experiments.ants.view_bridge")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={10} y={18} fontSize={12} className="fill-current">
        {v("clock", { t: clock })}
      </text>
      <line
        x1={BRIDGE.x}
        y1={FORKS[0]}
        x2={BRIDGE.x}
        y2={FORKS[0] + 34}
        stroke="currentColor"
        strokeOpacity={0.3}
        strokeWidth={11}
      />
      <line
        x1={BRIDGE.x}
        y1={FORKS[1]}
        x2={BRIDGE.x}
        y2={FORKS[1] - 34}
        stroke="currentColor"
        strokeOpacity={0.3}
        strokeWidth={11}
      />
      <ellipse cx={BRIDGE.x} cy={FORKS[0] + 44} rx={34} ry={12} className="fill-current" fillOpacity={0.35} />
      <circle cx={BRIDGE.x} cy={FORKS[1] - 42} r={10} fill="#e0b040" />
      <text x={BRIDGE.x + 42} y={FORKS[0] + 48} fontSize={11} className="fill-current">
        {v("nest")}
      </text>
      <text x={BRIDGE.x + 18} y={FORKS[1] - 38} fontSize={11} className="fill-current">
        {v("food")}
      </text>
      <Branch branch={SHORT} cm={SHORT_CM} marks={marks} open={open} />
      <Branch branch={LONG} cm={b.long_cm} marks={marks} open />
      <MarkLabels cm={b.long_cm} marks={marks} fork={NEST} />
      <MarkLabels cm={b.long_cm} marks={marks} fork={FOOD} />
      {[SHORT, LONG].map((branch) => {
        const cm = branch === SHORT ? SHORT_CM : b.long_cm;
        const [x, y] = apex(branch, cm);
        return (
          <text
            key={branch}
            x={x + (branch === SHORT ? -9 : 9)}
            y={y + 4}
            fontSize={10}
            textAnchor={branch === SHORT ? "end" : "start"}
            className="fill-current"
          >
            {branch === SHORT && !open ? v("later") : `${formatNumber(cm, 1, locale)} cm`}
          </text>
        );
      })}
      {open &&
        [NEST, FOOD].map((fork) => (
          <text
            key={fork}
            x={BRIDGE.x + 12}
            y={FORKS[fork] + (fork === NEST ? 16 : -8)}
            fontSize={10}
            className="fill-current"
          >
            {v(equal ? "chance_left" : "chance_short", { p: chance(fork) })}
          </text>
        ))}
      {ants.map((w, i) => {
        const cm = w.branch === SHORT ? SHORT_CM : b.long_cm;
        const [x, y] = pointOn(w.branch, cm, w.out ? w.along : 1 - w.along);
        return (
          <circle key={i} cx={x + (w.out ? -2.4 : 2.4)} cy={y} r={2.6} className="fill-current" fillOpacity={0.9} />
        );
      })}
    </svg>
  );
}

/** The minutes' frame in its own units. */
const MINUTES = { width: 400, height: 200, left: 40, right: 390, top: 14, foot: 170 };

/**
 * Each minute so far: the short branch's share of its crossings, a bar for
 * each; 50 % dashed; with the short branch put in late, the minute it comes.
 */
export function MinutesView({ r, tick }: { r: AntRun; tick: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const done = Math.min(r.minutes, Math.floor(tick / TICKS_PER_MIN));
  const width = (MINUTES.right - MINUTES.left) / r.minutes;
  const yOf = (share: number) => MINUTES.foot - share * (MINUTES.foot - MINUTES.top);
  const xOf = (minute: number) => MINUTES.left + minute * width;
  const ticks = Array.from({ length: r.minutes / 10 + 1 }, (_, i) => i * 10);
  return (
    <svg
      viewBox={`0 0 ${MINUTES.width} ${MINUTES.height}`}
      role="img"
      aria-label={t("experiments.ants.view_minutes")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={MINUTES.left} y1={MINUTES.foot} x2={MINUTES.right} y2={MINUTES.foot} stroke="currentColor" />
      <line x1={MINUTES.left} y1={MINUTES.top} x2={MINUTES.left} y2={MINUTES.foot} stroke="currentColor" />
      {[0, 0.5, 1].map((s) => (
        <text key={s} x={MINUTES.left - 4} y={yOf(s) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {`${formatNumber(100 * s, 0, locale)} %`}
        </text>
      ))}
      {ticks.map((m) => (
        <text key={m} x={xOf(m)} y={MINUTES.foot + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(m, 0, locale)}
        </text>
      ))}
      <text x={MINUTES.right} y={MINUTES.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.ants.minutes.axis")}
      </text>
      <line
        x1={MINUTES.left}
        y1={yOf(0.5)}
        x2={MINUTES.right}
        y2={yOf(0.5)}
        stroke="currentColor"
        strokeDasharray="4 3"
        strokeOpacity={0.6}
      />
      {r.bridge.late && (
        <line
          x1={xOf(LATE_MIN)}
          y1={MINUTES.top}
          x2={xOf(LATE_MIN)}
          y2={MINUTES.foot}
          stroke={hue(SHORT_HUE)}
          strokeDasharray="2 3"
        />
      )}
      {r.short
        .slice(0, done)
        .map((s, m) =>
          r.total[m] ? (
            <rect
              key={m}
              x={xOf(m) + 0.5}
              y={yOf(s / r.total[m])}
              width={Math.max(1, width - 1)}
              height={MINUTES.foot - yOf(s / r.total[m])}
              fill={hue(SHORT_HUE)}
            />
          ) : null,
        )}
    </svg>
  );
}

/** The runs' frame in its own units. */
const RUNS_FRAME = { width: 400, height: 210, left: 40, right: 390, top: 16, foot: 176 };

/**
 * A hundred runs of the reader's bridge by the short branch's share of the
 * crossings in their last ten minutes, in fifths, as bars of the runs' share;
 * Goss et al.'s 14 runs (or 18, the short branch late) as outlines where the
 * long branch is theirs; the reader's run marked once it is over.
 */
export function RunsView({ many, bridge, finished }: { many: Many; bridge: Bridge; finished: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const runs = many.bins.reduce((a, b) => a + b, 0);
  const goss = bridge.long_cm === GOSS_RATIO * SHORT_CM ? (bridge.late ? GOSS_LATE_BINS : GOSS_BINS) : null;
  const gossRuns = goss ? goss.reduce((a, b) => a + b, 0) : 0;
  const slot = (RUNS_FRAME.right - RUNS_FRAME.left) / BINS;
  const yOf = (share: number) => RUNS_FRAME.foot - share * (RUNS_FRAME.foot - RUNS_FRAME.top);
  const xOf = (bin: number) => RUNS_FRAME.left + bin * slot;
  return (
    <svg
      viewBox={`0 0 ${RUNS_FRAME.width} ${RUNS_FRAME.height}`}
      role="img"
      aria-label={t("experiments.ants.view_runs")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={RUNS_FRAME.left}
        y1={RUNS_FRAME.foot}
        x2={RUNS_FRAME.right}
        y2={RUNS_FRAME.foot}
        stroke="currentColor"
      />
      <line x1={RUNS_FRAME.left} y1={RUNS_FRAME.top} x2={RUNS_FRAME.left} y2={RUNS_FRAME.foot} stroke="currentColor" />
      {[0, 0.5, 1].map((s) => (
        <text key={s} x={RUNS_FRAME.left - 4} y={yOf(s) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {`${formatNumber(100 * s, 0, locale)} %`}
        </text>
      ))}
      {many.bins.map((count, bin) => (
        <g key={bin}>
          <rect
            x={xOf(bin) + 10}
            y={yOf(count / runs)}
            width={slot / 2 - 10}
            height={RUNS_FRAME.foot - yOf(count / runs)}
            fill={hue(SHORT_HUE)}
          />
          <text
            x={xOf(bin) + slot / 4 + 5}
            y={yOf(count / runs) - 3}
            fontSize={9}
            textAnchor="middle"
            className="fill-current"
          >
            {formatNumber(count, 0, locale)}
          </text>
          {goss && (
            <rect
              x={xOf(bin) + slot / 2}
              y={yOf(goss[bin] / gossRuns)}
              width={slot / 2 - 10}
              height={RUNS_FRAME.foot - yOf(goss[bin] / gossRuns)}
              fill="none"
              stroke="currentColor"
              strokeWidth={1.4}
            />
          )}
          <text
            x={xOf(bin) + slot / 2}
            y={RUNS_FRAME.foot + 13}
            fontSize={9}
            textAnchor="middle"
            className="fill-current"
          >
            {t("experiments.ants.runs.bin", { from: 20 * bin, to: 20 * (bin + 1) })}
          </text>
        </g>
      ))}
      {finished !== null && (
        <text
          x={xOf(finished) + slot / 2}
          y={RUNS_FRAME.top + 10}
          fontSize={10}
          textAnchor="middle"
          className="fill-current"
        >
          {t("experiments.ants.runs.yours")}
        </text>
      )}
      <text x={RUNS_FRAME.right} y={RUNS_FRAME.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.ants.runs.axis")}
      </text>
      <text x={RUNS_FRAME.left + 6} y={RUNS_FRAME.top + 10} fontSize={9} fill={hue(SHORT_HUE)}>
        {t("experiments.ants.runs.model", { n: formatNumber(runs, 0, locale) })}
      </text>
      {goss && (
        <text x={RUNS_FRAME.left + 6} y={RUNS_FRAME.top + 22} fontSize={9} className="fill-current">
          {t("experiments.ants.runs.goss", { n: formatNumber(gossRuns, 0, locale) })}
        </text>
      )}
    </svg>
  );
}

/** The trick's frame, and the marks at the fork its curves are drawn for. */
const TRICK = { width: 320, height: 230, left: 40, right: 304, top: 24, foot: 194, marks: 200 };

/**
 * The trick: the chance the next ant takes the short branch over the short
 * branch's share of the marks at its fork, 200 marks in all, for n 1, 2 and 4
 * (the reader's bold); dashed, the chance equal to the share. Above it a lead
 * grows, below it shrinks.
 */
export function TrickView({ exponent }: { exponent: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const xOf = (s: number) => TRICK.left + s * (TRICK.right - TRICK.left);
  const yOf = (p: number) => TRICK.foot - p * (TRICK.foot - TRICK.top);
  const curve = (n: number) =>
    Array.from({ length: 101 }, (_, k) => {
      const s = k / 100;
      return `${xOf(s).toFixed(1)},${yOf(choice(s * TRICK.marks, (1 - s) * TRICK.marks, n)).toFixed(1)}`;
    }).join(" ");
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.ants.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.foot} x2={TRICK.right} y2={TRICK.foot} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.foot} stroke="currentColor" />
      {[0, 0.5, 1].map((s) => (
        <g key={s} fontSize={9} className="fill-current">
          <text x={TRICK.left - 4} y={yOf(s) + 3} textAnchor="end">
            {`${formatNumber(100 * s, 0, locale)} %`}
          </text>
          <text x={xOf(s)} y={TRICK.foot + 13} textAnchor="middle">
            {`${formatNumber(100 * s, 0, locale)} %`}
          </text>
        </g>
      ))}
      <text x={TRICK.right} y={TRICK.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.ants.trick.axis_share")}
      </text>
      <text x={TRICK.left} y={12} fontSize={9} className="fill-current">
        {t("experiments.ants.trick.axis_chance")}
      </text>
      <line
        x1={xOf(0)}
        y1={yOf(0)}
        x2={xOf(1)}
        y2={yOf(1)}
        stroke="currentColor"
        strokeDasharray="4 3"
        strokeOpacity={0.6}
      />
      {[1, 2, 4].map((n) => (
        <polyline
          key={n}
          points={curve(n)}
          fill="none"
          stroke={hue(n === 1 ? LONG_HUE : SHORT_HUE)}
          strokeWidth={n === exponent ? 2.6 : 1.1}
          strokeOpacity={n === exponent ? 1 : 0.6}
        />
      ))}
      {[1, 2, 4].map((n) => (
        <text
          key={n}
          x={xOf(0.66)}
          y={yOf(choice(0.66 * TRICK.marks, 0.34 * TRICK.marks, n)) - 5}
          fontSize={9}
          fill={hue(n === 1 ? LONG_HUE : SHORT_HUE)}
        >
          {`n = ${n}`}
        </text>
      ))}
    </svg>
  );
}
