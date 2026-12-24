/**
 * The drawings of the chain reaction on a leash: `SceneView`, `PowerChart`,
 * `TimesChart`, and `Run`, the chain and the trace it leaves on the chart.
 *
 * Apart from `reactor-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `reactor-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/reactor.ts`); how deep the rods hang and where a dot flies are a picture.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  advance,
  AWAY,
  BETA,
  ended,
  even,
  figures,
  HIGHEST,
  LOWEST,
  STEP_S,
  waitingAll,
  type Chain,
  type Mode,
  type State,
} from "./simulate/reactor";
import { STAGE, VIEW_FRAME } from "./stage";

/** The free neutrons (and the power they make) and the waiting nuclei, each one colour on the whole page. */
const FREE_HUE = 1;
const WAITING_HUE = 2;
const BARE_HUE = 4;
/** The lamp's light, warm in both themes. */
const LIGHT = "#f2b632";

/** How far back the chart looks, s, and how fine the trace is kept: a point every so many
 *  seconds, or as soon as the power has changed by this factor. */
const WINDOW_S = 120;
const EVERY_S = 0.2;
const FACTOR = 1.05;

interface Point {
  t: number;
  power: number;
  waiting: number;
}

/** The chain as it stands and what the chart remembers of it. */
export interface Run {
  state: State;
  /** Seconds that have passed but are not yet a whole step. */
  rest: number;
  /** When the rods were moved last, on the chain's clock. */
  moved: number;
  trace: readonly Point[];
}

const pointOf = (state: State): Point => ({ t: state.t_s, power: state.power, waiting: waitingAll(state) });

/** An even chain that has run for as long as the chart looks back. */
export function opened(): Run {
  const state = even();
  const now = pointOf(state);
  return { state, rest: 0, moved: 0, trace: [{ ...now, t: -WINDOW_S }, now] };
}

/** The run `seconds` further on the chain's clock. */
export function played(run: Run, chain: Chain, seconds: number): Run {
  const steps = Math.floor((run.rest + seconds) / STEP_S);
  const state = advance(run.state, chain, steps);
  const now = pointOf(state);
  const last = run.trace[run.trace.length - 1];
  const changed = Math.max(now.power / last.power, last.power / now.power) > FACTOR;
  const kept = now.t - last.t >= EVERY_S || changed || ended(state);
  const from = run.trace.findIndex(({ t }) => t >= now.t - WINDOW_S);
  return {
    ...run,
    state,
    rest: run.rest + seconds - steps * STEP_S,
    // One point before the window stays, so the line begins at the chart's edge.
    trace: kept ? [...run.trace.slice(Math.max(0, from - 1)), now] : run.trace,
  };
}

/** A power in multiples of the start, with as many digits as it can show. */
export function times(power: number, locale: string): string {
  return formatNumber(power, power >= 100 ? 0 : power >= 10 ? 1 : power >= 0.1 ? 2 : 3, locale);
}

/** A span of time in seconds, with as many digits as it can show. */
export function seconds(s: number, locale: string): string {
  return formatNumber(s, s >= 10 ? 0 : s >= 1 ? 1 : s >= 0.1 ? 2 : 3, locale);
}

/** The scene in its own units: the tank, the fuel rods, the room between two of them. */
const SCENE = { width: 560, height: 268, left: 14, right: 378, water: 38, floor: 256 };
const FUEL = { count: 7, first: 34, apart: 51, wide: 16, top: 62, foot: 244 };
const GAP = FUEL.apart - FUEL.wide;
const LAMP = { x: 468, y: 92, r: 32 };
/** Dots for the power and the waiting nuclei of the start, and the most that are drawn. */
const FREE = { even: 26, most: 170 };
const WAITING = { even: 49, most: 175 };
/** How often a neutron crosses from one fuel rod to the next, in the picture. */
const CROSSINGS_S = 0.7;

const part = (x: number) => x - Math.floor(x);
const fuelX = (i: number) => FUEL.first + i * FUEL.apart;
const depth = (share: number) => FUEL.top + 4 + share * (FUEL.foot - FUEL.top - 4);

/** How many dots stand for `value`, one at least while anything is left to see. */
const dots = (value: number, { even: at, most }: { even: number; most: number }) =>
  Math.min(most, value > 0.004 ? Math.max(1, Math.round(at * value)) : 0);

/** The control rods' tips: all the way in at the slider's low end, all but out at its high one. */
const tipOf = (next: number) => depth(0.05 + (0.95 * (HIGHEST - next)) / (HIGHEST - LOWEST));

/** The neutrons on their way between two fuel rods; one that meets a control rod ends there. */
function Neutrons({ power, clock, tip }: { power: number; clock: number; tip: number }) {
  const hue = useChartHue();
  return (
    <g fill={hue(FREE_HUE)}>
      {Array.from({ length: dots(power, FREE) }, (_, i) => {
        const across = part(clock * CROSSINGS_S + i * 0.618034);
        const right = i % 2 === 0;
        const y = depth(part(i * 0.754878 + Math.floor(clock * CROSSINGS_S + i * 0.618034) * 0.569841));
        if (y < tip && across > 0.38) return null;
        const start = fuelX(i % (FUEL.count - 1)) + FUEL.wide / 2;
        return <circle key={i} cx={start + GAP * (right ? across : 1 - across)} cy={y} r={2.6} />;
      })}
    </g>
  );
}

/** The nuclei in the fuel rods that will still give a neutron. */
function Waiting({ waiting }: { waiting: number }) {
  const hue = useChartHue();
  return (
    <g fill={hue(WAITING_HUE)}>
      {Array.from({ length: dots(waiting, WAITING) }, (_, i) => (
        <circle
          key={i}
          cx={fuelX(i % FUEL.count) + (part(i * 0.324718) - 0.5) * 9}
          cy={depth(part(i * 0.569841 + 0.03))}
          r={2.4}
        />
      ))}
    </g>
  );
}

/** The lamp the chain feeds: from dark at a thousandth to dazzling at a thousand times the start. */
function Lamp({ power }: { power: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const level = Math.min(1, Math.max(0, (Math.log10(Math.max(power, 1e-9)) + 3) / 6));
  const { x, y, r } = LAMP;
  return (
    <g>
      <circle cx={x} cy={y} r={r + 44 * level} fill={LIGHT} fillOpacity={0.12 + 0.2 * level} />
      <circle cx={x} cy={y} r={r + 18 * level} fill={LIGHT} fillOpacity={0.3 * level} />
      <circle cx={x} cy={y} r={r} fill={LIGHT} fillOpacity={level} stroke="currentColor" strokeWidth={2} />
      <rect x={x - 11} y={y + r - 2} width={22} height={16} rx={3} className="fill-current" />
      <text x={x} y={y + r + 40} fontSize={20} fontWeight={700} textAnchor="middle" className="fill-current">
        {`× ${times(power, locale)}`}
      </text>
      <text x={x} y={y + r + 60} fontSize={16} textAnchor="middle" className="fill-current">
        {t("experiments.reactor.scene.power")}
      </text>
    </g>
  );
}

/** What a dot stands for, at the foot under the lamp. */
function Legend({ mode }: { mode: Mode }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const lines = [{ key: "free", hue: FREE_HUE }, ...(mode === "none" ? [] : [{ key: "waiting", hue: WAITING_HUE }])];
  return (
    <g>
      {lines.map((line, i) => (
        <g key={line.key}>
          <circle cx={396} cy={220 + 23 * i} r={4} fill={hue(line.hue)} />
          <text x={406} y={225.5 + 23 * i} fontSize={16} className="fill-current">
            {t(`experiments.reactor.scene.${line.key}`)}
          </text>
        </g>
      ))}
    </g>
  );
}

/**
 * The core cut open: fuel rods in water, the control rods hanging in from above, the
 * free neutrons between the fuel, the nuclei in it that still owe one, and the lamp the
 * power feeds.
 */
export function SceneView({ chain, state, clock }: { chain: Chain; state: State; clock: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const tip = tipOf(chain.next_per_1000);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.reactor.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={SCENE.left}
        y={SCENE.water}
        width={SCENE.right - SCENE.left}
        height={SCENE.floor - SCENE.water}
        fill={hue(0)}
        fillOpacity={0.1}
      />
      <path
        d={`M${SCENE.left},22V${SCENE.floor}H${SCENE.right}V22`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {Array.from({ length: FUEL.count }, (_, i) => (
        <rect
          key={i}
          x={fuelX(i) - FUEL.wide / 2}
          y={FUEL.top}
          width={FUEL.wide}
          height={FUEL.foot - FUEL.top}
          rx={3}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.4}
        />
      ))}
      {Array.from({ length: FUEL.count - 1 }, (_, i) => (
        <rect
          key={i}
          x={fuelX(i) + FUEL.apart / 2 - 4}
          y={-6}
          width={8}
          height={tip + 6}
          rx={3}
          className="fill-current"
        />
      ))}
      {chain.mode !== "none" && <Waiting waiting={waitingAll(state)} />}
      <Neutrons power={state.power} clock={clock} tip={tip} />
      <Lamp power={state.power} />
      <Legend mode={chain.mode} />
    </svg>
  );
}

/** The chart of the power: its room and its steps of ten. */
const POWER = { width: 320, height: 168, left: 40, right: 310, top: 24, base: 142, decades: 3 };

/** The power (a line) and the waiting nuclei (dashed) over the last two minutes, in steps of ten. */
export function PowerChart({ run, mode }: { run: Run; mode: Mode }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const now = run.state.t_s;
  const { left, right, top, base, decades } = POWER;
  const x = (at: number) => right + (Math.max(at - now, -WINDOW_S) / WINDOW_S) * (right - left);
  const y = (value: number) => {
    const step = Math.min(decades, Math.max(-decades, Math.log10(Math.max(value, 1e-9))));
    return (top + base) / 2 - (step / decades) * ((base - top) / 2);
  };
  const line = (value: (p: Point) => number) =>
    [...run.trace, pointOf(run.state)].map((p) => `${x(p.t).toFixed(1)},${y(value(p)).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${POWER.width} ${POWER.height}`}
      role="img"
      aria-label={t("experiments.reactor.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[1 / AWAY, 1, AWAY].map((value) => (
        <g key={value}>
          <line x1={left} y1={y(value)} x2={right} y2={y(value)} stroke="currentColor" strokeOpacity={0.35} />
          <text x={left - 4} y={y(value) + 3} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(value, value < 1 ? 3 : 0, locale)}
          </text>
        </g>
      ))}
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      {mode !== "none" && (
        <polyline
          points={line((p) => p.waiting)}
          fill="none"
          stroke={hue(WAITING_HUE)}
          strokeWidth={1.6}
          strokeDasharray="5 3"
        />
      )}
      <polyline points={line((p) => p.power)} fill="none" stroke={hue(FREE_HUE)} strokeWidth={2} />
      <circle cx={right} cy={y(run.state.power)} r={4} fill={hue(FREE_HUE)} />
      <text x={6} y={14} fontSize={10} className="fill-current">
        {t("experiments.reactor.chart.axis_power")}
      </text>
      <text x={left} y={base + 15} fontSize={10} className="fill-current">
        {t("experiments.reactor.chart.ago", { s: formatNumber(WINDOW_S, 0, locale) })}
      </text>
      <text x={right} y={base + 15} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.reactor.chart.now")}
      </text>
    </svg>
  );
}

/** The trick's chart: neutrons on a thousand across, the time to double upwards, in steps of ten. */
const TIMES = { width: 320, height: 200, left: 40, right: 308, top: 28, base: 164, low: -2.2, high: 3 };
/** Where both curves are read out: the page's "a little out". */
export const A_LITTLE = 1001;

const FOLLOWING = Array.from({ length: 100 }, (_, i) => 1000.1 + (9.9 * i) / 99);
const DOUBLING = FOLLOWING.map((next) => {
  const { twofold_s, bare_twofold_s } = figures({ next_per_1000: next, mode: "late" });
  return { next, late: twofold_s ?? 0, bare: bare_twofold_s ?? 0 };
});

/** How long the power takes to double, with the latecomers and without, wherever the rods stand. */
export function TimesChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, low, high } = TIMES;
  const x = (next: number) => left + ((next - 1000) / 10) * (right - left);
  const y = (s: number) => base - ((Math.log10(s) - low) / (high - low)) * (base - top);
  const curve = (value: (p: (typeof DOUBLING)[number]) => number) =>
    DOUBLING.map((p) => `${x(p.next).toFixed(1)},${y(value(p)).toFixed(1)}`).join(" ");
  const snap = 1000 / (1 - BETA);
  const at = figures({ next_per_1000: A_LITTLE, mode: "late" });
  const read = [
    { key: "late", s: at.twofold_s ?? 0, hue: FREE_HUE, up: -6 },
    { key: "bare", s: at.bare_twofold_s ?? 0, hue: BARE_HUE, up: -6 },
  ];
  return (
    <svg
      viewBox={`0 0 ${TIMES.width} ${TIMES.height}`}
      role="img"
      aria-label={t("experiments.reactor.view_times")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      {[0.01, 0.1, 1, 10, 100, 1000].map((s) => (
        <text key={s} x={left - 4} y={y(s) + 3} fontSize={10} textAnchor="end" className="fill-current">
          {formatNumber(s, s < 0.1 ? 2 : s < 1 ? 1 : 0, locale)}
        </text>
      ))}
      {[1000, 1002, 1004, 1006, 1008, 1010].map((next) => (
        <text key={next} x={x(next)} y={base + 12} fontSize={10} textAnchor="middle" className="fill-current">
          {String(next)}
        </text>
      ))}
      <line x1={x(snap)} y1={top} x2={x(snap)} y2={base} stroke="currentColor" strokeDasharray="4 3" />
      <text x={x(snap) + 4} y={top + 8} fontSize={10} className="fill-current">
        {t("experiments.reactor.times.snap", { next: formatNumber(snap, 1, locale) })}
      </text>
      <polyline points={curve((p) => p.late)} fill="none" stroke={hue(FREE_HUE)} strokeWidth={2} />
      <polyline points={curve((p) => p.bare)} fill="none" stroke={hue(BARE_HUE)} strokeWidth={2} />
      {read.map((one) => (
        <g key={one.key}>
          <circle cx={x(A_LITTLE)} cy={y(one.s)} r={3.6} fill={hue(one.hue)} />
          <text x={x(A_LITTLE) + 7} y={y(one.s) + one.up} fontSize={10.5} className="fill-current">
            {t(`experiments.reactor.times.${one.key}`, { s: seconds(one.s, locale) })}
          </text>
        </g>
      ))}
      <text x={6} y={14} fontSize={10} className="fill-current">
        {t("experiments.reactor.times.axis_time")}
      </text>
      <text x={right} y={TIMES.height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.reactor.times.axis_next")}
      </text>
    </svg>
  );
}
