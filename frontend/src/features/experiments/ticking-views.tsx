/**
 * The drawings of what makes something tick: `FlasherView` (the store, its lamp and the
 * voltage of the last seconds), `SwingView` (van der Pol's equation, speed against
 * displacement and displacement over time) and `GoalsView` (where the voltage heads for,
 * dark and lit, over the filling resistor).
 *
 * Apart from `ticking-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `ticking-sections.tsx` the text below it, and this
 * file the drawings. Every number drawn is the port's (`simulate/ticking.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { goalV, SPAN, type Cycle, type Setup, type Swing, type TickingFigures } from "./simulate/ticking";
import { STAGE, VIEW_FRAME } from "./stage";
import { WINDOW_S, type Film } from "./ticking-film";

const STORE_HUE = 2;
const PULSE_HUE = 4;
/** An indicator's amber, in both appearances. */
const AMBER = "rgb(245 158 11)";
/** Quicker than this a minute, the lamp is drawn as a steady mean light: more than three flashes a second are
 *  hard on some readers' eyes. */
export const FAST_PER_MIN = 180;

/** The flasher's picture: the store, the words beside it and the chart share one scale of volts. */
const F = {
  width: 560,
  height: 254,
  zero: 212,
  perV: 10,
  store: [36, 88],
  words: 96,
  left: 244,
  right: 546,
  lit: 223,
  pulses: 240,
} as const;
const LAMP = { x: 62, y: 28, r: 19 } as const;

/** The strip under the chart: one line for each time the lamp was lit. */
function litSpans(film: Film): [number, number][] {
  const spans: [number, number][] = [];
  const { samples } = film;
  for (let k = 1; k < samples.length; k += 1) {
    if (!samples[k].lit) continue;
    const last = spans[spans.length - 1];
    if (last && last[1] === samples[k - 1].t) last[1] = samples[k].t;
    else spans.push([samples[k - 1].t, samples[k].t]);
  }
  return spans;
}

/** The lamp, `glow` of its light from 0 to 1, an indicator's arrow on it. */
function Lamp({ glow }: { glow: number }) {
  const { x, y, r } = LAMP;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={AMBER} fillOpacity={0.1 + 0.9 * glow} stroke="currentColor" strokeWidth={2} />
      <path
        d={`M${x - 10},${y - 4} h9 v-6 l11,10 l-11,10 v-6 h-9 Z`}
        className={glow > 0.4 ? "fill-black" : "fill-current"}
        fillOpacity={0.75}
      />
    </g>
  );
}

/**
 * The store with its level and two marks, the lamp over it, and on the same scale of volts
 * the last seconds: the voltage between its two thresholds, the battery's (dashed), under
 * them when the lamp was lit and when pulses came.
 */
export function FlasherView({
  setup,
  film,
  shown,
  perMin,
}: {
  setup: Setup;
  film: Film;
  shown: TickingFigures;
  /** How often the lamp goes on a minute, pulses included; null if it does not. */
  perMin: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.ticking.scene.${key}`, o);
  const volts = (v: number) => ({ v: formatNumber(v, 1, locale) });
  const { volts: level, lit } = film.state;
  const y = (v: number) => F.zero - v * F.perV;
  const from = Math.max(0, film.t - WINDOW_S);
  const x = (at: number) => F.left + (Math.max(0, at - from) / WINDOW_S) * (F.right - F.left);
  const [low, high] = F.store;
  const mean = perMin !== null && perMin > FAST_PER_MIN;
  // The battery's words over its line, or over a threshold's where that would cross them.
  const over = [setup.lower_v, setup.upper_v].reduce(
    (at, edge) => (edge >= at && edge - at < 1.8 ? edge : at),
    setup.supply_v,
  );
  return (
    <svg
      viewBox={`0 0 ${F.width} ${F.height}`}
      role="img"
      aria-label={t("experiments.ticking.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Lamp glow={mean ? (shown.lit_share ?? 1) : lit ? 1 : 0} />
      <rect x={low} y={y(level)} width={high - low} height={level * F.perV} fill={hue(STORE_HUE)} fillOpacity={0.6} />
      <path d={`M${low},${LAMP.y + 24} V${F.zero} H${high} V${LAMP.y + 24}`} className="fill-none stroke-current" />
      <rect
        x={F.left}
        y={y(setup.upper_v)}
        width={F.right - F.left}
        height={(setup.upper_v - setup.lower_v) * F.perV}
        fill={hue(STORE_HUE)}
        fillOpacity={0.1}
      />
      {[setup.upper_v, setup.lower_v].map((v) => (
        <line key={v} x1={low} x2={F.right} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity={0.7} />
      ))}
      <text x={F.words} y={y(setup.upper_v) - 5} fontSize={14} className="fill-current">
        {s("on", volts(setup.upper_v))}
      </text>
      <text x={F.words} y={y(setup.lower_v) + 15} fontSize={14} className="fill-current">
        {s("off", volts(setup.lower_v))}
      </text>
      <line
        x1={F.left}
        x2={F.right}
        y1={y(setup.supply_v)}
        y2={y(setup.supply_v)}
        stroke="currentColor"
        strokeDasharray="4 4"
      />
      <text x={F.right} y={y(over) - 5} fontSize={14} textAnchor="end" className="fill-current">
        {s("battery", volts(setup.supply_v))}
      </text>
      <line x1={F.left} x2={F.right} y1={F.zero} y2={F.zero} stroke="currentColor" strokeOpacity={0.4} />
      <polyline
        points={film.samples.map((p) => `${x(p.t).toFixed(1)},${y(p.volts).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(STORE_HUE)}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      {litSpans(film).map(([a, b]) => (
        <line key={a} x1={x(a)} x2={x(b)} y1={F.lit} y2={F.lit} stroke={AMBER} strokeWidth={7} />
      ))}
      <text x={F.left - 8} y={F.lit + 5} fontSize={14} textAnchor="end" className="fill-current">
        {s("lamp")}
      </text>
      {setup.pulses_per_min > 0 && (
        <>
          {film.samples
            .filter((p) => p.pulses > 0 && p.t > from)
            .map((p) => (
              <path key={p.t} d={`M${x(p.t)},${F.pulses - 6} l-4,9 h8 Z`} fill={hue(PULSE_HUE)} />
            ))}
          <text x={F.left - 8} y={F.pulses + 6} fontSize={14} textAnchor="end" className="fill-current">
            {s("pulse")}
          </text>
        </>
      )}
      <text x={F.right} y={16} fontSize={14} textAnchor="end" className="fill-current">
        {s("last", { s: String(WINDOW_S) })}
      </text>
    </svg>
  );
}

/** The swing's picture: the plane's middle and half width, the chart's ends, the common height. */
const S = { width: 560, height: 262, cx: 128, cy: 138, half: 100, left: 276, right: 546 } as const;

/**
 * Van der Pol's equation twice: on the left the speed over the displacement, the cycle all
 * end at drawn thick, the reader's run thin from its dot; on the right the same run over
 * time. The pale stripe is where the swing is driven, between −1 and 1.
 */
export function SwingView({ run, goal }: { run: Swing; goal: Cycle | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.ticking.swing.${key}`);
  const drawn = useMemo(() => {
    const far = Math.max(2.2, ...run.points.map(([, x]) => Math.abs(x)));
    const fast = 1.05 * Math.max(goal?.fastest ?? 0, ...run.points.map(([, , y]) => Math.abs(y)));
    const px = (x: number) => S.cx + (x / far) * S.half;
    const py = (y: number) => S.cy - (y / fast) * S.half;
    const time = (at: number) => S.left + (at / SPAN) * (S.right - S.left);
    const up = (x: number) => S.cy - (x / far) * S.half;
    const line = (points: [number, number][]) => points.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(" ");
    return {
      one: S.half / far,
      cycle: goal ? line([...goal.points, goal.points[0]].map(([x, y]) => [px(x), py(y)])) : null,
      path: line(run.points.map(([, x, y]) => [px(x), py(y)])),
      chart: line(run.points.map(([at, x]) => [time(at), up(x)])),
      start: [px(run.points[0][1]), py(run.points[0][2])] as const,
    };
  }, [run, goal]);
  const { one } = drawn;
  const [top, foot] = [S.cy - S.half, S.cy + S.half];
  const n = (v: number) => formatNumber(v, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${S.width} ${S.height}`}
      role="img"
      aria-label={t("experiments.ticking.view_swing")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={S.cx - one} y={top} width={2 * one} height={2 * S.half} fill={hue(STORE_HUE)} fillOpacity={0.14} />
      <rect
        x={S.left}
        y={S.cy - one}
        width={S.right - S.left}
        height={2 * one}
        fill={hue(STORE_HUE)}
        fillOpacity={0.14}
      />
      <g stroke="currentColor" strokeOpacity={0.4}>
        <line x1={S.cx - S.half} x2={S.cx + S.half} y1={S.cy} y2={S.cy} />
        <line x1={S.cx} x2={S.cx} y1={top} y2={foot} />
        <line x1={S.left} x2={S.right} y1={S.cy} y2={S.cy} />
        <line x1={S.left} x2={S.left} y1={top} y2={foot} />
      </g>
      {drawn.cycle && (
        <polyline points={drawn.cycle} fill="none" stroke={hue(PULSE_HUE)} strokeOpacity={0.55} strokeWidth={6} />
      )}
      <polyline points={drawn.path} fill="none" stroke="currentColor" strokeWidth={1.3} />
      <circle cx={drawn.start[0]} cy={drawn.start[1]} r={4.5} fill={hue(STORE_HUE)} />
      <polyline points={drawn.chart} fill="none" stroke={hue(STORE_HUE)} strokeWidth={2} />
      <g fontSize={14} className="fill-current">
        <text x={S.cx - S.half} y={22}>
          {p("phase")}
        </text>
        <text x={S.left} y={22}>
          {p("time")}
        </text>
        {[2, 1, -1, -2].map((v) => (
          <text key={v} x={S.left - 5} y={S.cy - v * one + 4} textAnchor="end">
            {n(v)}
          </text>
        ))}
        {[1, -1].map((v) => (
          <text key={v} x={S.cx + v * one} y={foot + 16} textAnchor="middle">
            {n(v)}
          </text>
        ))}
        <text x={S.left} y={foot + 16} textAnchor="middle">
          0
        </text>
        <text x={S.right} y={foot + 16} textAnchor="end">
          {n(SPAN)}
        </text>
      </g>
    </svg>
  );
}

/** The trick's chart: volts over the filling resistor, on a logarithmic track. */
const G = { width: 360, height: 222, left: 30, right: 348, zero: 180, perV: 10.5, from: 20, to: 300 } as const;
const TICKS_KOHM = [20, 50, 100, 300] as const;

/**
 * Where the voltage heads for in the dark (the battery's, a level line) and with the lamp
 * lit (a curve that rises as the resistor shrinks), and between the two the band of the
 * thresholds. It ticks where the band separates them; on the left, where the curve has
 * climbed into it, the lamp stays lit.
 */
export function GoalsView({ setup, shown }: { setup: Setup; shown: TickingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const g = (key: string) => t(`experiments.ticking.goals.${key}`);
  const volts = (v: number) => `${formatNumber(v, 0, locale)} V`;
  const y = (v: number) => G.zero - v * G.perV;
  const x = (ohms: number) => G.left + (Math.log(ohms / G.from) / Math.log(G.to / G.from)) * (G.right - G.left);
  const curve = Array.from({ length: 61 }, (_, k) => G.from * (G.to / G.from) ** (k / 60))
    .map((ohms) => `${x(ohms).toFixed(1)},${y(goalV({ ...setup, fill_kohm: ohms }, true)).toFixed(1)}`)
    .join(" ");
  const edge = x(shown.least_kohm);
  return (
    <svg
      viewBox={`0 0 ${G.width} ${G.height}`}
      role="img"
      aria-label={t("experiments.ticking.view_goals")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <rect x={G.left} y={30} width={edge - G.left} height={G.zero - 30} fill={AMBER} fillOpacity={0.16} />
      <rect
        x={G.left}
        y={y(setup.upper_v)}
        width={G.right - G.left}
        height={y(setup.lower_v) - y(setup.upper_v)}
        fill={hue(STORE_HUE)}
        fillOpacity={0.18}
      />
      <line x1={edge} x2={edge} y1={30} y2={G.zero} stroke="currentColor" strokeOpacity={0.5} strokeDasharray="3 3" />
      <line x1={G.left} x2={G.right} y1={G.zero} y2={G.zero} stroke="currentColor" />
      <line
        x1={G.left}
        x2={G.right}
        y1={y(setup.supply_v)}
        y2={y(setup.supply_v)}
        stroke="currentColor"
        strokeWidth={2}
      />
      <polyline points={curve} fill="none" stroke={AMBER} strokeWidth={3} />
      <g fontSize={10} className="fill-current">
        <text x={G.right} y={y(setup.supply_v) - 6} textAnchor="end">
          {`${g("dark")}: ${volts(setup.supply_v)}`}
        </text>
        <text x={G.right} y={y(setup.upper_v) + 12} textAnchor="end">
          {`${g("on")}: ${volts(setup.upper_v)}`}
        </text>
        <text x={G.right} y={y(setup.lower_v) - 5} textAnchor="end">
          {`${g("off")}: ${volts(setup.lower_v)}`}
        </text>
        <text x={G.right} y={y(setup.lower_v) + 13} textAnchor="end">
          {g("lit")}
        </text>
        <text x={(G.left + edge) / 2} y={76} textAnchor="middle" fontWeight={600}>
          {g("stays")}
        </text>
        <text x={(edge + G.right) / 2} y={76} textAnchor="middle" fontWeight={600}>
          {g("ticks")}
        </text>
        {TICKS_KOHM.map((ohms) => (
          <text key={ohms} x={x(ohms)} y={G.zero + 13} textAnchor={ohms === G.to ? "end" : "middle"}>
            {formatNumber(ohms, 0, locale)}
          </text>
        ))}
        <text x={G.right} y={G.zero + 30} textAnchor="end">
          {g("axis")}
        </text>
        {[0, setup.lower_v, setup.upper_v, setup.supply_v].map((v) => (
          <text key={v} x={G.left - 5} y={y(v) + 4} textAnchor="end">
            {formatNumber(v, 0, locale)}
          </text>
        ))}
      </g>
    </svg>
  );
}
