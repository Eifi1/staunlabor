/**
 * The drawings of the page of the bell that switches itself off: `SceneView`, `LoopChart`, `TraceView`.
 *
 * Apart from `doorbell-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `doorbell-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/doorbell.ts`).
 */

import { memo, useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CONTACT_MM, INDUCTANCE_MH, pullN, trace, type Bell, type BellFigures, type State } from "./simulate/doorbell";
import { STAGE, VIEW_FRAME } from "./stage";

/** The current and the way towards the gong wear one hue, the way back a second, the spark a third. */
const CURRENT_HUE = 0;
const BACK_HUE = 1;
const SPARK_HUE = 3;

const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The scene in its own units, narrow so that its words are read on a phone. The arm hangs from `pivot`; its clapper moves
 *  `perMm` for a millimetre, the magnet's iron and the contact higher up less, as on a lever. */
const SCENE = { width: 360, height: 262 };
const ARM = { x: 140, top: 30, ball: 200, radius: 9, perMm: 8, half: 3 };
const CONTACT = { y: 126, reach: 40 };
const MAGNET = { y: 80, face: 172, left: 184, right: 244, half: 19 };
const GONG = { radius: 40 };
const BATTERY = { x: 40, y: 214 };
const WIRE = { top: 14, right: 322, bottom: 250 };
const WORDS_X = 254;
/** How long a spark glows and the gong's arcs are seen, s of the bell's time; and the spark's size for a root of a mJ. */
const GLOW_S = 0.004;
const RINGS_S = 0.015;
const SPARK_SIZE = 2.6;

/** How far the arm has moved to the right at the height `y`, with the clapper `mm` from rest. */
const lean = (mm: number, y: number) => (mm * ARM.perMm * (y - ARM.top)) / (ARM.ball - ARM.top);

/** The contact: a screw that stands still, and a leaf on the arm that touches it until the arm is a millimetre over. */
function Contact({ mm, state, spark }: { mm: number; state: State; spark: number }) {
  const hue = useChartHue();
  const { t } = useTranslation();
  const { y, reach } = CONTACT;
  const tip = ARM.x + lean(CONTACT_MM, y) - reach;
  const arm = ARM.x + lean(mm, y);
  const leaf = Math.max(tip, arm - reach);
  const since = state.t - state.broke_t;
  const glow = state.breaks > 0 && spark > 0 ? Math.exp(-since / GLOW_S) : 0;
  return (
    <>
      <rect x={tip - 32} y={y - 4} width={32} height={8} rx={2} className="fill-current" />
      <text x={tip} y={y + 20} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.doorbell.scene.contact")}
      </text>
      <polyline
        data-testid="leaf"
        points={line([
          [arm, y - 14],
          [leaf + 5, y - 6],
          [leaf, y],
          [leaf + 5, y + 6],
        ])}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
      />
      {glow > 0.02 && (
        <circle
          data-testid="spark"
          cx={(tip + leaf) / 2}
          cy={y}
          r={3 + SPARK_SIZE * Math.sqrt(spark)}
          fill={hue(SPARK_HUE)}
          fillOpacity={glow}
        />
      )}
    </>
  );
}

/** The gong and, after a stroke, two arcs beside it. */
function Gong({ bell, state }: { bell: Bell; state: State }) {
  const { t } = useTranslation();
  const x = ARM.x + ARM.radius + ARM.perMm * bell.gong_mm + GONG.radius;
  const rings = state.strikes > 0 ? Math.exp(-(state.t - state.struck_t) / RINGS_S) : 0;
  const arc = (r: number) =>
    `M${x + 0.5 * r},${ARM.ball - 0.866 * r} A${r},${r} 0 0 1 ${x + 0.5 * r},${ARM.ball + 0.866 * r}`;
  return (
    <>
      <circle
        data-testid="gong"
        cx={x}
        cy={ARM.ball}
        r={GONG.radius}
        fill="currentColor"
        fillOpacity={0.12}
        stroke="currentColor"
        strokeWidth={2}
      />
      <text x={x} y={ARM.ball + 4} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.doorbell.scene.gong")}
      </text>
      {rings > 0.02 && (
        <path
          data-testid="rings"
          d={`${arc(46)} ${arc(52)}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeOpacity={rings}
        />
      )}
    </>
  );
}

/** The wires, the battery and the coil, coloured as strongly as the current flows. Without inductance the arm flutters at
 *  the contact many times a second even slowed: there the colour stands still, since it would flicker. */
function Circuit({ bell, state, shown }: { bell: Bell; state: State; shown: BellFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const flows = bell.inductance_mh === 0 ? 0.4 : Math.min(1, state.i / shown.end_a);
  const screw = ARM.x + lean(CONTACT_MM, CONTACT.y) - CONTACT.reach - 32;
  const coilX = (MAGNET.left + MAGNET.right) / 2;
  const { x, y } = BATTERY;
  const wires = [
    `M${x},${y - 14} V${CONTACT.y} H${screw}`,
    `M${ARM.x},${ARM.top} V${WIRE.top} H${coilX} V${MAGNET.y - MAGNET.half}`,
    `M${MAGNET.right},${MAGNET.y + 10} H${WIRE.right} V${WIRE.bottom} H${x} V${y + 6}`,
  ];
  const drawn = wires.join(" ");
  return (
    <>
      <path d={drawn} fill="none" stroke="currentColor" strokeWidth={1.5} strokeOpacity={0.5} />
      <path data-testid="flow" d={drawn} fill="none" stroke={hue(CURRENT_HUE)} strokeWidth={3} strokeOpacity={flows} />
      <rect x={x - 14} y={y - 14} width={28} height={3} className="fill-current" />
      <rect x={x - 8} y={y + 3} width={16} height={5} className="fill-current" />
      <text x={x + 10} y={y + 23} fontSize={12} className="fill-current">
        {`${formatNumber(bell.battery_v, 1, locale)}\u00a0V`}
      </text>
      <rect
        x={MAGNET.face}
        y={MAGNET.y - 7}
        width={MAGNET.right + 6 - MAGNET.face}
        height={14}
        className="fill-current"
        fillOpacity={0.55}
      />
      <rect
        data-testid="coil"
        x={MAGNET.left}
        y={MAGNET.y - MAGNET.half}
        width={MAGNET.right - MAGNET.left}
        height={2 * MAGNET.half}
        rx={3}
        fill={hue(CURRENT_HUE)}
        fillOpacity={0.1 + 0.8 * flows}
        stroke={hue(CURRENT_HUE)}
        strokeWidth={1.5}
      />
      <text x={coilX} y={MAGNET.y + MAGNET.half + 16} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.doorbell.scene.magnet")}
      </text>
    </>
  );
}

/** The bell from the front: battery, magnet, the arm with its clapper, the contact it opens, and the gong. */
export function SceneView({ bell, state, shown }: { bell: Bell; state: State; shown: BellFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const mm = 1000 * state.x;
  const s = (key: string, value: number, digits: number) =>
    t(`experiments.doorbell.scene.${key}`, { n: formatNumber(value, digits, locale) });
  const rows = [s("time", state.t, 2), s("current", state.i, 2), s("strokes", state.strikes, 0)];
  const iron = ARM.x + lean(mm, MAGNET.y);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.doorbell.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Circuit bell={bell} state={state} shown={shown} />
      <Contact mm={mm} state={state} spark={shown.spark_mj} />
      <Gong bell={bell} state={state} />
      <rect x={ARM.x - 12} y={ARM.top - 6} width={24} height={7} className="fill-current" />
      <rect x={iron} y={MAGNET.y - 13} width={9} height={26} rx={1.5} className="fill-current" />
      <line
        data-testid="arm"
        x1={ARM.x}
        y1={ARM.top}
        x2={ARM.x + lean(mm, ARM.ball)}
        y2={ARM.ball}
        stroke="currentColor"
        strokeWidth={2 * ARM.half - 1}
      />
      <circle cx={ARM.x + lean(mm, ARM.ball)} cy={ARM.ball} r={ARM.radius} className="fill-current" />
      {rows.map((text, i) => (
        <text key={i} x={WORDS_X} y={22 + 18 * i} fontSize={12} className="fill-current">
          {text}
        </text>
      ))}
    </svg>
  );
}

const CHART = { width: 340, height: 200, left: 44, right: 328, top: 30, base: 160 };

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

/** A line's sample and its name, above a chart. */
function Key({ x, stroke, children }: { x: number; stroke: string; children: ReactNode }) {
  return (
    <>
      <line x1={x} y1={11} x2={x + 16} y2={11} stroke={stroke} strokeWidth={2.6} />
      <Words x={x + 21} y={15}>
        {children}
      </Words>
    </>
  );
}

/** A chart's frame, its ticks and names, and what `draw` puts in. */
function Chart({
  label,
  across,
  up,
  names,
  digits,
  draw,
}: {
  label: string;
  across: { low: number; high: number; ticks: readonly number[] };
  up: { low: number; high: number; ticks: readonly number[] };
  /** What stands along the axes: across below, up above. */
  names: { across: string; up: string };
  /** Decimals of the numbers up the side. */
  digits: number;
  draw: (x: (v: number) => number, y: (v: number) => number) => ReactNode;
}) {
  const locale = useLocale();
  const { left, right, top, base } = CHART;
  const x = (v: number) => left + ((v - across.low) / (across.high - across.low)) * (right - left);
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
          <line x1={left} y1={y(v)} x2={right} y2={y(v)} stroke="currentColor" strokeOpacity={0.15} />
          <Words x={left - 5} y={y(v) + 4} anchor="end">
            {formatNumber(v, digits, locale)}
          </Words>
        </g>
      ))}
      {across.ticks.map((v) => (
        <g key={v}>
          <line x1={x(v)} y1={base} x2={x(v)} y2={base + 4} stroke="currentColor" />
          <Words x={x(v)} y={base + 16} anchor="middle">
            {formatNumber(v, 0, locale)}
          </Words>
        </g>
      ))}
      <Words x={6} y={15}>
        {names.up}
      </Words>
      <Words x={right} y={CHART.height - 7} anchor="end">
        {names.across}
      </Words>
      {draw(x, y)}
    </svg>
  );
}

/** The round steps a scale of pulls may have, N. */
const STEPS_N = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5];

/** The whole numbers from `low` to `high`, every second one where they are many. */
function wholes(low: number, high: number): number[] {
  const each = high - low > 8 ? 2 : 1;
  const first = Math.ceil(low / each) * each;
  return Array.from({ length: Math.floor((high - first) / each) + 1 }, (_, n) => first + n * each);
}

/** The magnet's pull over the arm's place: one round of the bell once it has run in, and where it is now. */
export function LoopChart({ bell, state, shown }: { bell: Bell; state: State; shown: BellFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.doorbell.chart.${key}`);
  const most = pullN({ ...state, i: shown.end_a });
  const each = STEPS_N.find((step) => 5 * step >= most) ?? 0.5;
  const high = 1.1 * Math.max(most, each);
  const low = Math.min(-1, Math.floor(shown.loop.reduce((least, [mm]) => Math.min(least, mm), 0)));
  const right = bell.gong_mm;
  const pieces = useMemo(() => branches(shown.loop), [shown.loop]);
  const here = [Math.min(right, Math.max(low, 1000 * state.x)), Math.min(high, pullN(state))] as const;
  return (
    <Chart
      label={t("experiments.doorbell.view_loop")}
      across={{ low, high: right, ticks: wholes(low, right) }}
      up={{ low: 0, high, ticks: Array.from({ length: Math.floor(high / each) + 1 }, (_, n) => n * each) }}
      names={{ across: c("axis_place"), up: "N" }}
      digits={each < 0.01 ? 3 : 2}
      draw={(x, y) => (
        <>
          <line
            x1={x(CONTACT_MM)}
            y1={CHART.top}
            x2={x(CONTACT_MM)}
            y2={CHART.base}
            stroke="currentColor"
            strokeDasharray="4 4"
          />
          {bell.inductance_mh === INDUCTANCE_MH[0] && (
            <polyline
              data-testid="no-area"
              points={line([
                [x(low), y(most)],
                [x(CONTACT_MM), y(most)],
                [x(CONTACT_MM), y(0)],
                [x(right), y(0)],
              ])}
              fill="none"
              stroke={hue(CURRENT_HUE)}
              strokeWidth={2.6}
            />
          )}
          {shown.loop.length > 0 && (
            <polygon
              data-testid="area"
              points={line(shown.loop.map(([mm, n]) => [x(mm), y(n)]))}
              fill={hue(CURRENT_HUE)}
              fillOpacity={0.18}
            />
          )}
          {pieces.map(({ back, points }, n) => (
            <polyline
              key={n}
              points={line(points.map(([mm, pull]) => [x(mm), y(pull)]))}
              fill="none"
              stroke={hue(back ? BACK_HUE : CURRENT_HUE)}
              strokeWidth={2.6}
            />
          ))}
          <Key x={60} stroke={hue(CURRENT_HUE)}>
            {c("towards")}
          </Key>
          <Key x={200} stroke={hue(BACK_HUE)}>
            {c("back")}
          </Key>
          <circle data-testid="now" cx={x(here[0])} cy={y(here[1])} r={5} fill={hue(SPARK_HUE)} stroke="currentColor" />
        </>
      )}
    />
  );
}

/** The round cut where the arm turns, each piece with its direction. */
function branches(loop: readonly (readonly [number, number])[]): {
  back: boolean;
  points: (readonly [number, number])[];
}[] {
  const out: { back: boolean; points: (readonly [number, number])[] }[] = [];
  for (let n = 1; n < loop.length; n += 1) {
    const back = loop[n][0] < loop[n - 1][0];
    const last = out[out.length - 1];
    if (last && last.back === back) last.points.push(loop[n]);
    else out.push({ back, points: [loop[n - 1], loop[n]] });
  }
  return out;
}

/** The trick's two bells: for how long they are drawn, s, and in how many points. */
const SHOWN_S = 0.5;
const POINTS = 500;

/** The first half second after the press: the page's bell, and the same one without inductance. */
export const TraceView = memo(function TraceView({ start }: { start: Bell }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.doorbell.chart.${key}`);
  const runs = useMemo(
    () => [start, { ...start, inductance_mh: INDUCTANCE_MH[0] }].map((bell) => trace(bell, SHOWN_S, POINTS)),
    [start],
  );
  const gong = start.gong_mm;
  return (
    <Chart
      label={t("experiments.doorbell.view_trace")}
      across={{ low: 0, high: 1000 * SHOWN_S, ticks: [0, 100, 200, 300, 400, 500] }}
      up={{ low: -2, high: gong + 0.4, ticks: [-2, -1, 0, 1, 2, 3] }}
      names={{ across: c("axis_time"), up: "mm" }}
      digits={0}
      draw={(x, y) => (
        <>
          <line x1={CHART.left} y1={y(gong)} x2={CHART.right} y2={y(gong)} stroke="currentColor" strokeWidth={2} />
          {runs.map((run, n) => (
            <polyline
              key={n}
              points={line(run.map(([seconds, mm]) => [x(1000 * seconds), y(mm)]))}
              fill="none"
              stroke={hue(n)}
              strokeWidth={n === 0 ? 1.8 : 2.6}
            />
          ))}
          <Key x={60} stroke={hue(0)}>
            {c("with")}
          </Key>
          <Key x={200} stroke={hue(1)}>
            {c("without")}
          </Key>
        </>
      )}
    />
  );
});
