/**
 * The drawings of four propellers, four motions: `SceneView`, `ThrustChart` and `PatternView`, and the drone between two of the port's
 * moments (`between`).
 *
 * Apart from `drone-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `drone-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/drone.ts`); only the
 * propellers' turning is drawn slower than it is.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { craft, END_S, GUST_S, ORDER_S, SIGNS, type Moment } from "./simulate/drone";
import { STAGE, VIEW_FRAME } from "./stage";

/** A propeller that pulls less than in hover, and one that pulls more: the same in every drawing. */
const LESS_HUE = 0;
const MORE_HUE = 1;
const GROUND = "var(--bg-surface-2)";
/** Behind words that a line may run through. */
const HALO = { stroke: GROUND, strokeWidth: 4, paintOrder: "stroke" } as const;
const HOVER_N = craft().hover_n;
/** The port's flight keeps this many moments a second. */
const MOMENTS_A_SECOND = 50;

const share = (thrust: number) => thrust / HOVER_N - 1;
const rad = (deg: number) => (deg * Math.PI) / 180;

/** A deviation from hover as one says it: +12 %, −3 %, 0 %. */
function percent(deviation: number, locale: string): string {
  const whole = Math.round(100 * deviation);
  return `${whole > 0 ? "+" : ""}${formatNumber(whole || 0, 0, locale)}\u00a0%`;
}

/** The drone at `t`, between the two moments of the flight beside it. */
export function between(flight: readonly Moment[], t: number): Moment {
  const last = flight.length - 1;
  const at = Math.min(last, Math.max(0, t * MOMENTS_A_SECOND));
  const from = flight[Math.floor(at)];
  const to = flight[Math.min(last, Math.floor(at) + 1)];
  const part = at - Math.floor(at);
  const mid = (a: number, b: number) => a + (b - a) * part;
  return {
    t: mid(from.t, to.t),
    thrust_n: from.thrust_n.map((f, i) => mid(f, to.thrust_n[i])),
    pitch_deg: mid(from.pitch_deg, to.pitch_deg),
    roll_deg: mid(from.roll_deg, to.roll_deg),
    turned_deg: mid(from.turned_deg, to.turned_deg),
    ahead_m: mid(from.ahead_m, to.ahead_m),
    aside_m: mid(from.aside_m, to.aside_m),
    height_m: mid(from.height_m, to.height_m),
    speed_m_s: mid(from.speed_m_s, to.speed_m_s),
  };
}

const VIEW = { width: 400, height: 344, x: 200, y: 120, arm: 76, disc: 32, split: 240 } as const;
/** Pixels for a metre from above: the arm of 17.85 cm is `VIEW.arm` long. */
const SCALE = VIEW.arm / 0.1785;
const GRID_M = 0.25;
/** Turns a second of the flight a propeller is drawn with in hover; in truth it is some 58. */
const DRAWN_TURNS = 2;
/** So far from its middle a propeller's blade begins: the number stands there. */
const NUMBER = 19;
/** The corners' directions from above, degrees from ahead to the right: front right, back right, back left, front left. */
const CORNERS = [45, 135, 225, 315] as const;

/** Screen coordinates `radius` from the centre, `deg` from ahead to the right. */
const around = (deg: number, radius: number) =>
  [Math.sin(rad(deg)) * radius, -Math.cos(rad(deg)) * radius].map((v) => v.toFixed(1)) as [string, string];

/** One propeller from above, about its own centre, which lies `out` degrees from ahead: how much it pulls beside hover, which way round it
 *  turns. */
function Propeller({ index, thrust, out, t }: { index: number; thrust: number; out: number; t: number }) {
  const locale = useLocale();
  const hue = useChartHue();
  const deviation = share(thrust);
  const shown = Math.round(100 * deviation);
  // The first and the third turn to the left, seen from above; they push the body to the right (`SIGNS`).
  const way = -SIGNS[index][2];
  const { disc } = VIEW;
  const [x1, y1] = around(out - 50 * way, disc + 6);
  const [x2, y2] = around(out + 50 * way, disc + 6);
  const tip = around(out + 66 * way, disc + 6);
  const sides = [disc + 1, disc + 11].map((r) => around(out + 50 * way, r));
  return (
    <>
      <circle r={disc} fill={GROUND} stroke="currentColor" strokeWidth={1.5} />
      <circle
        r={disc}
        fill={shown === 0 ? "none" : hue(shown > 0 ? MORE_HUE : LESS_HUE)}
        fillOpacity={0.15 + Math.min(0.4, 3 * Math.abs(deviation))}
      />
      <path
        d={`M${3 - disc},0 H${-NUMBER} M${NUMBER},0 H${disc - 3}`}
        stroke="currentColor"
        strokeOpacity={0.45}
        strokeWidth={4}
        strokeLinecap="round"
        transform={`rotate(${((way * 360 * DRAWN_TURNS * t + 45) % 360).toFixed(1)})`}
      />
      <path
        d={`M${x1},${y1} A${disc + 6},${disc + 6} 0 0 ${way > 0 ? 1 : 0} ${x2},${y2}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <polygon points={[...sides, tip].map((p) => p.join(",")).join(" ")} className="fill-current" />
      <text y={5} textAnchor="middle" fontSize={14} fontWeight={700} className="fill-current" {...HALO}>
        {percent(deviation, locale)}
      </text>
    </>
  );
}

/** The ground under the drone, a line every quarter of a metre, sliding away beneath it. */
function Grid({ now }: { now: Moment }) {
  const step = GRID_M * SCALE;
  const slip = (m: number) => (((m * SCALE) % step) + step) % step;
  const lines = Array.from({ length: 6 }, (_, k) => k - 2);
  return (
    <g stroke="currentColor" strokeOpacity={0.25}>
      {lines.map((k) => {
        const x = VIEW.x + k * step - slip(now.aside_m);
        const y = VIEW.y + k * step + slip(now.ahead_m);
        return (
          <g key={k}>
            <line x1={x} x2={x} y1={0} y2={VIEW.split} />
            <line x1={0} x2={VIEW.width} y1={y} y2={y} />
          </g>
        );
      })}
    </g>
  );
}

const SIDE_VIEW = { width: 200, height: 104, x: 100, y: 68, half: 46, metre: 60 } as const;

/** The drone from behind or from its right: its tilt, and the pull of the pair at either end. */
function Tilted({
  x,
  title,
  deg,
  pulls,
  height,
}: {
  x: number;
  title: string;
  deg: number;
  pulls: readonly [number, number];
  height: number;
}) {
  const locale = useLocale();
  const hue = useChartHue();
  const { half } = SIDE_VIEW;
  const step = SIDE_VIEW.metre / 2;
  // Tipped over, it stands higher and smaller: the lower propeller would leave the picture, the upper one's arrow cross the title.
  const steep = Math.min(1, Math.max(0, 2 * (Math.abs(Math.sin((deg * Math.PI) / 180)) - 0.42)));
  const slip = (((height * SIDE_VIEW.metre) % step) + step) % step;
  return (
    <svg x={x} y={VIEW.split} width={SIDE_VIEW.width} height={SIDE_VIEW.height}>
      <g stroke="currentColor" strokeOpacity={0.25}>
        {[0, 1, 2, 3, 4].map((k) => (
          <line key={k} x1={0} x2={SIDE_VIEW.width} y1={(k - 1) * step + slip} y2={(k - 1) * step + slip} />
        ))}
      </g>
      <g
        transform={`translate(${SIDE_VIEW.x} ${SIDE_VIEW.y - 10 * steep}) rotate(${deg.toFixed(2)}) scale(${1 - steep / 4})`}
      >
        <line x1={-half} x2={half} stroke="currentColor" strokeWidth={5} strokeLinecap="round" />
        <rect x={-13} y={-6} width={26} height={12} rx={4} className="fill-current" />
        {pulls.map((thrust, k) => {
          const deviation = share(thrust);
          const long = Math.max(8, Math.min(36, 22 + 80 * deviation));
          const shown = Math.round(100 * deviation);
          const colour = shown === 0 ? "currentColor" : hue(shown > 0 ? MORE_HUE : LESS_HUE);
          return (
            <g key={k} transform={`translate(${k ? half : -half} 0)`}>
              <line x1={-19} x2={19} y1={-6} y2={-6} stroke="currentColor" strokeWidth={2} />
              <line y1={-8} y2={-long} stroke={colour} strokeWidth={4} />
              <polygon points={`-6,${-long} 6,${-long} 0,${-long - 9}`} fill={colour} />
            </g>
          );
        })}
      </g>
      <g className="fill-current" {...HALO}>
        <text x={8} y={16}>
          {title}
        </text>
        <text x={SIDE_VIEW.width - 8} y={16} textAnchor="end" fontWeight={700}>
          {`${formatNumber(Math.abs(deg), 0, locale)}°`}
        </text>
      </g>
    </svg>
  );
}

/** The drone at a moment: from above over its ground, from behind and from its right. */
export function SceneView({ now }: { now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string) => t(`experiments.drone.scene.${key}`);
  const [frontRight, backRight, backLeft, frontLeft] = now.thrust_n;
  const centres = CORNERS.map((deg) => around(deg + now.turned_deg, VIEW.arm));
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.drone.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      fontSize={13}
    >
      <svg width={VIEW.width} height={VIEW.split}>
        <Grid now={now} />
        <g transform={`translate(${VIEW.x} ${VIEW.y})`}>
          {centres.map(([x, y], i) => (
            <line key={i} x2={x} y2={y} stroke="currentColor" strokeWidth={6} />
          ))}
          <g transform={`rotate(${now.turned_deg.toFixed(2)})`} className="fill-current">
            <rect x={-13} y={-18} width={26} height={36} rx={7} />
            <polygon points="-9,-22 9,-22 0,-38" />
          </g>
          {centres.map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <Propeller index={i} thrust={now.thrust_n[i]} out={CORNERS[i] + now.turned_deg} t={now.t} />
            </g>
          ))}
        </g>
      </svg>
      <g className="fill-current" {...HALO}>
        <text x={8} y={18}>
          {w("above")}
        </text>
        <text x={8} y={VIEW.split - 9}>
          {`${formatNumber(now.t, 1, locale)}\u00a0s`}
        </text>
        <text x={VIEW.width - 8} y={VIEW.split - 9} textAnchor="end">
          {`${formatNumber(now.speed_m_s, 1, locale)}\u00a0m/s`}
        </text>
      </g>
      <Tilted
        x={0}
        title={w("behind")}
        deg={now.roll_deg}
        pulls={[(backLeft + frontLeft) / 2, (frontRight + backRight) / 2]}
        height={now.height_m}
      />
      <Tilted
        x={200}
        title={w("side")}
        deg={now.pitch_deg}
        pulls={[(backRight + backLeft) / 2, (frontRight + frontLeft) / 2]}
        height={now.height_m}
      />
      <path
        d={`M0,${VIEW.split} H${VIEW.width} M200,${VIEW.split} V${VIEW.height}`}
        stroke="currentColor"
        strokeWidth={1.5}
      />
    </svg>
  );
}

const CHART = { width: 400, height: 236, left: 112, right: 386, top: 24, row: 44, swing: 18 } as const;
const chartX = (s: number) => CHART.left + ((CHART.right - CHART.left) * s) / END_S;
/** The rows: the engine's number of the propeller and its name. */
const ROWS = [
  { index: 3, key: "front_left" },
  { index: 0, key: "front_right" },
  { index: 2, key: "back_left" },
  { index: 1, key: "back_right" },
] as const;
/** The chart's full swing is at least this share of hover, so that a still flight is a flat line. */
const LEAST_SWING = 0.05;

/** The four thrusts over the flight, each beside its own in hover: above the line more, below it less. */
export function ThrustChart({ flight, t, gust }: { flight: readonly Moment[]; t: number; gust: boolean }) {
  const { t: say } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => say(`experiments.drone.chart.${key}`);
  const { full, areas } = useMemo(() => {
    const most = Math.max(LEAST_SWING, ...flight.flatMap((m) => m.thrust_n.map((f) => Math.abs(share(f)))));
    const area = (index: number, keep: (deviation: number) => number) =>
      [
        `${chartX(0)},0`,
        ...flight.map((m) => {
          const y = (-CHART.swing * keep(share(m.thrust_n[index]))) / most;
          return `${chartX(m.t).toFixed(1)},${y.toFixed(2)}`;
        }),
        `${chartX(flight[flight.length - 1].t).toFixed(1)},0`,
      ].join(" ");
    return {
      full: most,
      areas: ROWS.map(({ index }) => ({
        more: area(index, (d) => Math.max(0, d)),
        less: area(index, (d) => Math.min(0, d)),
      })),
    };
  }, [flight]);
  const foot = CHART.top + ROWS.length * CHART.row;
  const band = (from: number, to: number) => (
    <rect x={chartX(from)} width={chartX(to) - chartX(from)} y={CHART.top} height={foot - CHART.top} opacity={0.1} />
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={say("experiments.drone.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      fontSize={13}
    >
      <g className="fill-current">
        {band(ORDER_S[0], ORDER_S[2])}
        {gust && band(GUST_S[0], GUST_S[1])}
        <text x={chartX((ORDER_S[0] + ORDER_S[2]) / 2)} y={17} textAnchor="middle">
          {w("order")}
        </text>
        {gust && (
          <text x={chartX((GUST_S[0] + GUST_S[1]) / 2)} y={17} textAnchor="middle">
            {w("gust")}
          </text>
        )}
        <text x={CHART.right + 6} y={17} textAnchor="end">
          {`±${formatNumber(Math.ceil(100 * full), 0, locale)}\u00a0%`}
        </text>
        {[0, 1, 2, 3, 4, 5].map((s) => (
          <g key={s}>
            <line x1={chartX(s)} x2={chartX(s)} y1={foot} y2={foot + 5} stroke="currentColor" />
            <text x={chartX(s)} y={foot + 19} textAnchor="middle">
              {s}
            </text>
          </g>
        ))}
        <text x={CHART.left - 16} y={foot + 19} textAnchor="end">
          {w("time")}
        </text>
      </g>
      {ROWS.map(({ key }, i) => (
        <g key={key} transform={`translate(0 ${CHART.top + (i + 0.5) * CHART.row})`}>
          <text x={8} y={4} className="fill-current">
            {w(key)}
          </text>
          <polygon points={areas[i].more} fill={hue(MORE_HUE)} />
          <polygon points={areas[i].less} fill={hue(LESS_HUE)} />
          <line x1={CHART.left} x2={CHART.right} stroke="currentColor" />
        </g>
      ))}
      <line x1={chartX(t)} x2={chartX(t)} y1={CHART.top} y2={foot} stroke="currentColor" strokeWidth={2} />
    </svg>
  );
}

/** The four patterns: which of the port's signs each stands for; climbing asks all four for more. */
const PATTERNS = [
  { key: "climb", signs: [1, 1, 1, 1] },
  { key: "pitch", signs: SIGNS.map((sign) => sign[0]) },
  { key: "roll", signs: SIGNS.map((sign) => sign[1]) },
  { key: "turn", signs: SIGNS.map((sign) => sign[2]) },
] as const;

/** Four small drones from above, a plus where a propeller has to pull more and a minus where it has to pull less. */
export function PatternView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <svg
      viewBox="0 0 400 276"
      role="img"
      aria-label={t("experiments.drone.view_patterns")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      fontSize={14}
    >
      {PATTERNS.map(({ key, signs }, k) => (
        <g key={key} transform={`translate(${100 + 200 * (k % 2)} ${56 + 136 * Math.floor(k / 2)})`}>
          <path d="M-26,-26 L26,26 M-26,26 L26,-26" stroke="currentColor" strokeWidth={4} />
          <polygon points="-6,-10 6,-10 0,-24" className="fill-current" />
          {signs.map((sign, i) => {
            const [x, y] = around(CORNERS[i], 37);
            return (
              <g key={i} transform={`translate(${x} ${y})`}>
                <circle r={20} fill={GROUND} />
                <circle r={20} fill={hue(sign > 0 ? MORE_HUE : LESS_HUE)} fillOpacity={0.35} stroke="currentColor" />
                <path d={sign > 0 ? "M-8,0 H8 M0,-8 V8" : "M-8,0 H8"} stroke="currentColor" strokeWidth={3} />
              </g>
            );
          })}
          <text y={68} textAnchor="middle" className="fill-current">
            {t(`experiments.drone.patterns.${key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}
