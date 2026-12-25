/**
 * The drawings of the page of the motor that counts: `SceneView`, `ForceChart`, `TraceView`.
 *
 * Apart from `steppermotor-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `steppermotor-sections.tsx` the text below it, and this file the drawings. Every number drawn is
 * the port's (`simulate/steppermotor.ts`).
 */

import { memo, useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  currents,
  field,
  MOST_PULL_N,
  PERIOD,
  pushN,
  RAIL_HIGH,
  RAIL_LOW,
  STEP_MM,
  STEPS,
  trace,
  type Setup,
  type State,
} from "./simulate/steppermotor";
import { STAGE, VIEW_FRAME } from "./stage";

/** The two windings wear hues 0 and 1; the head and the wheel's mark another. */
const HEAD_HUE = 3;

const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
/** Naught, never "−0.0", for what the last digit does not show. */
const plain = (v: number) => (Math.abs(v) < 0.05 ? 0 : v);

/** The scene in its own units, narrow so that its words are read on a phone: motor and numbers above, the rail below. */
const SCENE = { width: 360, height: 290 };
const MOTOR = { x: 92, y: 96, tip: 56, root: 50, face: 58, shoe: 64, back: 88 };
const RAIL = { left: 20, perMm: 1.6, y: 256, high: 30, half: 10 };
const WORDS_X = 196;

/** The wheel's teeth, as many as the pull has periods in a turn, and the angle from one to the next, degrees. */
const TEETH = STEPS / PERIOD;
const PITCH_DEG = 360 / TEETH;
const STEP_DEG = 360 / STEPS;

/** The point `deg` clockwise from the top, `r` from the motor's middle. */
function at(deg: number, r: number): [number, number] {
  const a = (Math.PI * deg) / 180;
  return [MOTOR.x + r * Math.sin(a), MOTOR.y - r * Math.cos(a)];
}

/** The wheel's outline, a tooth on every pitch, the first one at the top. */
const WHEEL = Array.from({ length: TEETH }, (_, i) => {
  const a = i * PITCH_DEG;
  return [
    at(a - 0.27 * PITCH_DEG, MOTOR.root),
    at(a - 0.2 * PITCH_DEG, MOTOR.tip),
    at(a + 0.2 * PITCH_DEG, MOTOR.tip),
    at(a + 0.27 * PITCH_DEG, MOTOR.root),
  ];
}).flat();

/** The four coils' middles: each a quarter of a tooth further on than the one before, so that one after the other finds
 *  the wheel's teeth a quarter off. */
const COILS = [0, 1, 2, 3].map((k) => k * STEP_DEG + PITCH_DEG * Math.round((k * 90 - k * STEP_DEG) / PITCH_DEG));

/** The coils round the wheel, the opposite ones of one winding: filled as strongly as the current pulls there. */
function Coils({ now }: { now: readonly [number, number] }) {
  const hue = useChartHue();
  const { x, y, face, shoe, back } = MOTOR;
  return (
    <>
      {COILS.map((deg, k) => {
        const pull = Math.max(0, (k < 2 ? 1 : -1) * now[k % 2]);
        const [lx, ly] = at(deg + 25, 78);
        return (
          <g key={k}>
            <g transform={`rotate(${deg.toFixed(1)} ${x} ${y})`} data-testid={`coil-${k + 1}`}>
              {[-1, 0, 1].map((tooth) => (
                <rect
                  key={tooth}
                  x={x - 1.5}
                  y={y - shoe}
                  width={3}
                  height={shoe - face}
                  className="fill-current"
                  transform={`rotate(${tooth * PITCH_DEG} ${x} ${y})`}
                />
              ))}
              <rect
                x={x - 14}
                y={y - back}
                width={28}
                height={back - shoe}
                rx={3}
                fill={hue(k % 2)}
                fillOpacity={0.08 + 0.92 * pull}
                stroke={hue(k % 2)}
                strokeWidth={1.5}
              />
            </g>
            <text x={lx} y={ly + 4} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-current">
              {(k % 2) + 1}
            </text>
          </g>
        );
      })}
    </>
  );
}

/** The toothed wheel, turned with the head; between two coils where the count is naught. */
function Wheel({ q }: { q: number }) {
  const hue = useChartHue();
  const { x, y, root } = MOTOR;
  const deg = ((q + 0.5) * STEP_DEG) % 360;
  return (
    <g transform={`rotate(${deg.toFixed(2)} ${x} ${y})`} data-testid="wheel">
      <polygon points={line(WHEEL)} fill="currentColor" fillOpacity={0.12} stroke="currentColor" />
      <circle cx={x} cy={y - root + 11} r={5} fill={hue(HEAD_HUE)} stroke="currentColor" />
      <circle cx={x} cy={y} r={5} className="fill-current" />
    </g>
  );
}

const mmX = (mm: number) => RAIL.left + (mm - RAIL_LOW * STEP_MM) * RAIL.perMm;

/** The head on its rail, its stops, a dashed outline where the count has it, and the pull backwards as an arrow. */
function Rail({ n, q, pull }: { n: number; q: number; pull: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { y, high, half } = RAIL;
  const [low, end] = [mmX(RAIL_LOW * STEP_MM), mmX(RAIL_HIGH * STEP_MM)];
  const [real, counted] = [mmX(q * STEP_MM), mmX(n * STEP_MM)];
  const reach = (44 * pull) / MOST_PULL_N;
  const ticks = [0, 1, 2, 3, 4, 5].map((i) => RAIL_LOW * STEP_MM + 40 * i);
  const s = (key: string) => t(`experiments.steppermotor.scene.${key}`);
  return (
    <>
      <rect x={low} y={196} width={12} height={10} fill="none" stroke="currentColor" strokeDasharray="3 2" />
      <text x={low + 18} y={205} fontSize={12} className="fill-current">
        {s("is_counted")}
      </text>
      <rect x={WORDS_X} y={196} width={12} height={10} fill={hue(HEAD_HUE)} stroke="currentColor" />
      <text x={WORDS_X + 18} y={205} fontSize={12} className="fill-current">
        {s("is_real")}
      </text>
      <line x1={low - half} y1={y} x2={end + half} y2={y} stroke="currentColor" strokeWidth={2} />
      {[low - half - 6, end + half].map((x) => (
        <rect key={x} x={x} y={y - high} width={6} height={high} className="fill-current" fillOpacity={0.5} />
      ))}
      {ticks.map((mm) => (
        <g key={mm}>
          <line x1={mmX(mm)} y1={y} x2={mmX(mm)} y2={y + 5} stroke="currentColor" />
          <text x={mmX(mm)} y={y + 19} fontSize={11} textAnchor="middle" className="fill-current">
            {formatNumber(mm, 0, locale)}
          </text>
        </g>
      ))}
      <text x={mmX(140)} y={y + 19} fontSize={11} textAnchor="middle" className="fill-current">
        mm
      </text>
      <rect
        data-testid="head"
        x={real - half}
        y={y - high + 4}
        width={2 * half}
        height={high - 5}
        rx={2}
        fill={hue(HEAD_HUE)}
        stroke="currentColor"
      />
      <rect
        data-testid="counted"
        x={counted - half}
        y={y - high}
        width={2 * half}
        height={high}
        rx={2}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="3 2"
      />
      {pull > 0 && (
        <g className="fill-current">
          <line
            x1={real - half}
            y1={y - 14}
            x2={real - half - reach}
            y2={y - 14}
            stroke="currentColor"
            strokeWidth={2.5}
          />
          <path d={`M${(real - half - reach - 7).toFixed(1)},${y - 14} l8,-5 v10 Z`} />
        </g>
      )}
    </>
  );
}

/** The motor from the front with the current in its coils, the head it drags along the rail, and where the count has it. */
export function SceneView({ setup, state }: { setup: Setup; state: State }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = field(setup, state);
  const now = currents(setup, n);
  const s = (key: string, value: number, digits: number) =>
    t(`experiments.steppermotor.scene.${key}`, { n: formatNumber(plain(value), digits, locale) });
  const rows = [
    s("counted", n, 1),
    s("head", state.q, 1),
    s("place", state.q * STEP_MM, 1),
    s("current_1", 100 * now[0], 0),
    s("current_2", 100 * now[1], 0),
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.steppermotor.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Coils now={now} />
      <Wheel q={state.q} />
      {rows.map((text, i) => (
        <text key={i} x={WORDS_X} y={34 + 22 * i + (i > 2 ? 14 : 0)} fontSize={12.5} className="fill-current">
          {text}
        </text>
      ))}
      <Rail n={n} q={state.q} pull={setup.pull_n} />
    </svg>
  );
}

const CHART = { width: 340, height: 196, left: 38, right: 328, top: 24, base: 156 };

/** Words on a chart, in its ink. */
function Words({
  x,
  y,
  children,
  anchor = "start",
}: {
  x: number;
  y: number;
  children: ReactNode;
  anchor?: "start" | "middle" | "end";
}) {
  return (
    <text x={x} y={y} fontSize={11} textAnchor={anchor} className="fill-current">
      {children}
    </text>
  );
}

/** A chart's frame, its ticks and names, and what `draw` puts in. */
function Chart({
  label,
  across,
  up,
  names,
  draw,
}: {
  label: string;
  /** The ticks, the first and the last the axis' ends. */
  across: readonly number[];
  up: { low: number; high: number; ticks: readonly number[] };
  /** What stands along the axes: across below, up above. */
  names: { across: string; up: string };
  draw: (x: (v: number) => number, y: (v: number) => number) => ReactNode;
}) {
  const locale = useLocale();
  const { left, right, top, base } = CHART;
  const [first, last] = [across[0], across[across.length - 1]];
  const x = (v: number) => left + ((v - first) / (last - first)) * (right - left);
  const y = (v: number) => base - ((v - up.low) / (up.high - up.low)) * (base - top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      {up.ticks.map((v) => (
        <g key={v}>
          <line x1={left} y1={y(v)} x2={right} y2={y(v)} stroke="currentColor" strokeOpacity={v === 0 ? 0.6 : 0.15} />
          <Words x={left - 5} y={y(v) + 4} anchor="end">
            {formatNumber(v, 0, locale)}
          </Words>
        </g>
      ))}
      {across.map((v) => (
        <g key={v}>
          <line x1={x(v)} y1={base} x2={x(v)} y2={base + 4} stroke="currentColor" />
          <Words x={x(v)} y={base + 16} anchor="middle">
            {formatNumber(v, 0, locale)}
          </Words>
        </g>
      ))}
      <Words x={6} y={13}>
        {names.up}
      </Words>
      <Words x={right} y={CHART.height - 6} anchor="end">
        {names.across}
      </Words>
      {draw(x, y)}
    </svg>
  );
}

/** The windings' force on the head, over how far it is off the resting place, and where it is now. */
export function ForceChart({ setup, state }: { setup: Setup; state: State }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const n = field(setup, state);
  const force = (off: number) => pushN(setup, n, n + off);
  const curve = Array.from({ length: 121 }, (_, i) => -PERIOD + (i * 2 * PERIOD) / 120);
  // Further off than two steps the head is nearer to another resting place, and feels the pull to that one.
  const off = state.q - n;
  const here = off - PERIOD * Math.floor((off + PERIOD / 2) / PERIOD);
  return (
    <Chart
      label={t("experiments.steppermotor.view_force")}
      across={[-4, -2, 0, 2, 4]}
      up={{ low: -74, high: 74, ticks: [-60, -30, 0, 30, 60] }}
      names={{ across: t("experiments.steppermotor.chart.axis_off"), up: "N" }}
      draw={(x, y) => (
        <>
          {setup.pull_n > 0 && (
            <>
              <line
                x1={CHART.left}
                y1={y(setup.pull_n)}
                x2={CHART.right}
                y2={y(setup.pull_n)}
                stroke="currentColor"
                strokeDasharray="5 4"
              />
              <Words x={CHART.right} y={13} anchor="end">
                {t("experiments.steppermotor.chart.pull")}
              </Words>
            </>
          )}
          <polyline
            points={line(curve.map((v) => [x(v), y(force(v))]))}
            fill="none"
            stroke={hue(0)}
            strokeWidth={2.4}
          />
          <circle data-testid="now" cx={x(here)} cy={y(force(here))} r={5} fill={hue(HEAD_HUE)} stroke="currentColor" />
        </>
      )}
    />
  );
}

/** The trick's two runs: steps a second, and for how long they are drawn, s. */
const RUNS = [1000, 1300] as const;
const SHOWN_S = 0.05;
const POINTS = 200;

/** The first twentieth of a second of two orders from a standstill: one the head follows, one it loses. */
export const TraceView = memo(function TraceView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const runs = useMemo(() => RUNS.map((rate) => trace({ ...start, rate }, STEPS, SHOWN_S, POINTS)), [start]);
  return (
    <Chart
      label={t("experiments.steppermotor.view_trace")}
      across={[0, 10, 20, 30, 40, 50]}
      up={{ low: 0, high: 68, ticks: [0, 20, 40, 60] }}
      names={{
        across: t("experiments.steppermotor.chart.axis_time"),
        up: t("experiments.steppermotor.chart.axis_steps"),
      }}
      draw={(x, y) => (
        <>
          {runs.map((run, i) => (
            <g key={RUNS[i]}>
              <polyline
                points={line(run.map(([time, counted]) => [x(1000 * time), y(counted)]))}
                fill="none"
                stroke={hue(i)}
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />
              <polyline
                points={line(run.map(([time, , head]) => [x(1000 * time), y(head)]))}
                fill="none"
                stroke={hue(i)}
                strokeWidth={2.6}
              />
              <line x1={48} y1={34 + 16 * i} x2={64} y2={34 + 16 * i} stroke={hue(i)} strokeWidth={2.6} />
              <Words x={69} y={38 + 16 * i}>
                {t("experiments.steppermotor.chart.run", { n: formatNumber(RUNS[i], 0, locale) })}
              </Words>
            </g>
          ))}
          <line x1={48} y1={66} x2={64} y2={66} stroke="currentColor" strokeWidth={1.5} strokeDasharray="4 3" />
          <Words x={69} y={70}>
            {t("experiments.steppermotor.chart.counted")}
          </Words>
        </>
      )}
    />
  );
});
