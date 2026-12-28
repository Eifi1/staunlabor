/**
 * The drawings of the ton of stone on water: `BallView` (the ball in its socket, the film between them and the pressure that carries it),
 * `FilmChart` (the film over what the pump presses) and `FadeChart` (how long the turning lasts).
 *
 * Apart from `granitefountain-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `granitefountain-sections.tsx` the text below it. Every number drawn is the port's (`simulate/granitefountain.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  course,
  films,
  FLOW_L_MIN,
  INLET_RAD,
  MEASURED_FILM_M,
  MEASURED_FOR_S,
  MEASURED_TAU_S,
  pressurePa,
  RIM_RAD,
  WATCH_S,
  type Fountain,
  type FountainFigures,
} from "./simulate/granitefountain";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER = "#7fb8e0";
const WATER_HUE = 0;
const HAND_HUE = 1;
const OTHER_HUE = 2;

/** Turns a minute from rad/s. */
export const rpm = (omega: number) => (omega * 60) / (2 * Math.PI);

/** What the ball is doing just now. */
interface Motion {
  omega: number;
  /** How far the drawn ball has turned, rad. */
  angle: number;
  pushing: boolean;
}

/** The ball on the drawing: its middle and its radius. */
const [CX, CY, R] = [180, 132, 88];
/** The socket's block and the basin's floor. */
const BLOCK = { left: 90, right: 270, foot: 276 };

/** The ball's specks, spread evenly over it (a sunflower's spiral), as points of the unit ball. */
const SPECKS = Array.from({ length: 90 }, (_, i) => {
  const y = 1 - (2 * i + 1) / 90;
  const round = i * 2.39996;
  const r = Math.sqrt(1 - y * y);
  return { i, x: r * Math.cos(round), y, z: r * Math.sin(round), size: 1.6 + (i % 3) * 0.7 };
});

/** The specks one sees, after the ball has turned by `angle`: about the line of sight, or about the upright axis. */
function seen(axis: Fountain["axis"], angle: number) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return SPECKS.map((p) =>
    axis === "level"
      ? { ...p, x: p.x * c - p.y * s, y: p.x * s + p.y * c }
      : { ...p, x: p.x * c + p.z * s, z: p.z * c - p.x * s },
  ).filter((p) => p.z > 0.05);
}

/** The hand's push: over the top of a ball that rolls on the spot, across the front of one that spins upright. */
function HandArrow({ ball }: { ball: Fountain }) {
  const locale = useLocale();
  const hue = useChartHue();
  const upright = ball.axis === "upright";
  const y = upright ? CY : CY - R - 11;
  return (
    <g fill={hue(HAND_HUE)}>
      <line x1={CX - 28} y1={y} x2={CX + 20} y2={y} stroke={hue(HAND_HUE)} strokeWidth={4} />
      <path d={`M${CX + 32},${y} l-13,-7 v14 Z`} />
      {upright && <rect x={CX - 24} y={y - 26} width={48} height={17} rx={3} fill="var(--bg-surface-2)" />}
      <text
        x={upright ? CX : CX - 34}
        y={upright ? y - 13 : y + 4}
        fontSize={12}
        textAnchor={upright ? "middle" : "end"}
      >
        {`${formatNumber(ball.push_n, 0, locale)}\u00a0N`}
      </text>
    </g>
  );
}

/** The pressure on the ball at some places of the socket, as arrows as long as it is high. */
function PressureArrows({ ball, shown, gap }: { ball: Fountain; shown: FountainFigures; gap: number }) {
  const hue = useChartHue();
  const places = [0.12, 0.22, 0.32, 0.42, 0.52].flatMap((a) => [-a, a]);
  return (
    <g stroke={hue(OTHER_HUE)} fill={hue(OTHER_HUE)}>
      {places.map((angle) => {
        const length = (13 * pressurePa(ball, Math.abs(angle))) / shown.mean_pa;
        const [ux, uy] = [Math.sin(angle), Math.cos(angle)];
        const at = (r: number, aside: number) => `${CX + r * ux + aside * uy},${CY + r * uy - aside * ux}`;
        const [tip, tail] = [R + gap + 1, R + gap + 1 + length];
        const head = Math.min(6, length);
        return (
          <g key={angle}>
            <polyline points={`${at(tail, 0)} ${at(tip + head / 2, 0)}`} strokeWidth={2} />
            <polygon points={`${at(tip, 0)} ${at(tip + head, 3)} ${at(tip + head, -3)}`} stroke="none" />
          </g>
        );
      })}
    </g>
  );
}

/** The socket in section, its inlet, the film (far thicker than it is) and the water running over the rim. */
function Socket({ ball, gap }: { ball: Fountain; gap: number }) {
  const locale = useLocale();
  const wet = ball.flow_l_min > 0;
  const outer = R + gap;
  const [dx, rim] = [outer * Math.sin(RIM_RAD), CY + outer * Math.cos(RIM_RAD)];
  const inlet = outer * INLET_RAD;
  const { left, right, foot } = BLOCK;
  return (
    <g>
      <path
        d={`M${left},${rim} H${CX - dx} A${outer},${outer} 0 0 0 ${CX + dx},${rim} H${right} V${foot} H${left} Z`}
        className="fill-current"
        fillOpacity={0.22}
      />
      <rect
        x={CX - inlet}
        y={CY + outer - 1}
        width={2 * inlet}
        height={foot + 10 - CY - outer}
        fill="var(--bg-surface-2)"
      />
      {wet && (
        <g fill={WATER}>
          {/* The ball is drawn over this: what is left of it is the film. */}
          <path d={`M${CX - dx},${rim} A${outer},${outer} 0 0 0 ${CX + dx},${rim} Z`} />
          <rect x={CX - inlet} y={CY + outer - 1} width={2 * inlet} height={foot + 10 - CY - outer} />
          <path d={`M${CX - dx},${rim} v-3 H${left - 4} V${foot} h4 V${rim} Z`} />
          <path d={`M${CX + dx},${rim} v-3 H${right + 4} V${foot} h-4 V${rim} Z`} />
        </g>
      )}
      <rect x={40} y={foot} width={280} height={8} fill={WATER} fillOpacity={wet ? 0.7 : 0.35} />
      <text x={CX} y={foot + 23} fontSize={12} textAnchor="middle" className="fill-current">
        {`${formatNumber(ball.flow_l_min, 0, locale)}\u00a0L/min`}
      </text>
    </g>
  );
}

/** What the drawing's parts measure, beside them. */
function Labels({ ball, shown, motion, gap }: { ball: Fountain; shown: FountainFigures; motion: Motion; gap: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.granitefountain.scene.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const film = shown.film_m;
  return (
    <g fontSize={12} className="fill-current">
      <text x={CX} y={15} textAnchor="middle">
        {`${n(ball.diameter_m, 2)}\u00a0m, ${n(shown.mass_kg / 1000, 2)}\u00a0t`}
      </text>
      <text x={352} y={60} textAnchor="end">
        {s("rpm", { n: n(rpm(motion.omega), 2) })}
      </text>
      <line
        x1={CX + (R + gap / 2) * 0.5}
        y1={CY + (R + gap / 2) * 0.866}
        x2={300}
        y2={194}
        stroke="currentColor"
        strokeWidth={1}
      />
      {film === null ? (
        <text x={354} y={192} textAnchor="end">
          {s("dry")}
        </text>
      ) : (
        <>
          <text x={354} y={176} textAnchor="end">
            {s("film")}
          </text>
          <text x={354} y={192} textAnchor="end">
            {`${n(film * 1000, 2)}\u00a0mm`}
          </text>
          <text x={6} y={236}>
            {`${n(shown.mean_pa / 1e5, 2)}\u00a0bar`}
          </text>
          <text x={6} y={252}>
            {s("mean")}
          </text>
        </>
      )}
    </g>
  );
}

/**
 * The ball in its socket, cut open: the specks turn with the ball, the arrow is the hand while it pushes, blue the water, its film drawn far
 * thicker than it is, and the arrows under the ball the pressure that carries it.
 */
export function BallView({ ball, shown, motion }: { ball: Fountain; shown: FountainFigures; motion: Motion }) {
  const { t } = useTranslation();
  const gap = shown.film_m === null ? 0 : 2 + 20_000 * shown.film_m;
  return (
    <svg
      viewBox="0 0 360 304"
      role="img"
      aria-label={t("experiments.granitefountain.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Socket ball={ball} gap={gap} />
      {shown.film_m !== null && <PressureArrows ball={ball} shown={shown} gap={gap} />}
      <circle cx={CX} cy={CY} r={R} fill="var(--bg-surface-2)" />
      <circle cx={CX} cy={CY} r={R} className="fill-current" fillOpacity={0.14} stroke="currentColor" />
      {seen(ball.axis, motion.angle).map((p) => (
        <circle
          key={p.i}
          cx={CX + p.x * (R - 3)}
          cy={CY + p.y * (R - 3)}
          r={p.size}
          className="fill-current"
          fillOpacity={0.25 + 0.4 * p.z}
        />
      ))}
      {ball.axis === "upright" ? (
        <line x1={CX} y1={CY - R - 12} x2={CX} y2={CY + R} stroke="currentColor" strokeDasharray="5 4" />
      ) : (
        <circle cx={CX} cy={CY} r={3.5} className="fill-current" />
      )}
      {motion.pushing && <HandArrow ball={ball} />}
      <Labels ball={ball} shown={shown} motion={motion} gap={gap} />
    </svg>
  );
}

const CHART = { width: 360, height: 240, left: 40, right: 346, top: 66, foot: 204 };

interface Line {
  key: string;
  label: string;
  hue: number;
  dash?: string;
  /** The curve's points on the drawing; none: a tinted band stands for it. */
  points: string | null;
  /** Its dotted continuation, where the curve is not measured any more. */
  beyond?: string;
}

/** The two charts' frame: their axes, their curves, and above them what each one is. */
function Curves({
  name,
  lines,
  x,
  y,
  axes,
  children,
}: {
  name: string;
  lines: readonly Line[];
  /** Each axis's marks: where they stand on the drawing and what they read. */
  x: readonly (readonly [number, string])[];
  y: readonly (readonly [number, string])[];
  axes: readonly [string, string];
  children?: ReactNode;
}) {
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={name}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {children}
      <path
        d={`M${CHART.left},${CHART.top} V${CHART.foot} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.7}
      />
      <g fontSize={11} className="fill-current">
        {x.map(([at, text]) => (
          <text key={text} x={at} y={CHART.foot + 14} textAnchor="middle">
            {text}
          </text>
        ))}
        {y.map(([at, text]) => (
          <text key={text} x={CHART.left - 5} y={at + 4} textAnchor="end">
            {text}
          </text>
        ))}
        <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
          {axes[0]}
        </text>
        <text x={4} y={CHART.top - 10}>
          {axes[1]}
        </text>
        {lines.map((line, i) => (
          <text key={line.key} x={98} y={15 + 15 * i}>
            {line.label}
          </text>
        ))}
      </g>
      {lines.map((line, i) => {
        const stroke = { stroke: hue(line.hue), strokeWidth: 2.5, strokeDasharray: line.dash };
        const at = 11 + 15 * i;
        if (line.points === null) {
          return (
            <rect key={line.key} x={70} y={at - 5} width={22} height={10} fill={hue(line.hue)} fillOpacity={0.25} />
          );
        }
        return (
          <g key={line.key}>
            <line x1={70} y1={at} x2={92} y2={at} {...stroke} />
            <polyline points={line.points} fill="none" {...stroke} />
            {line.beyond && <polyline points={line.beyond} fill="none" {...stroke} strokeDasharray="1.5 5" />}
          </g>
        );
      })}
    </svg>
  );
}

const across = (share: number) => CHART.left + share * (CHART.right - CHART.left);
const up = (share: number) => CHART.foot - share * (CHART.foot - CHART.top);
const polyline = (points: readonly (readonly [number, number])[]) =>
  points.map(([a, b]) => `${across(a).toFixed(1)},${up(b).toFixed(1)}`).join(" ");

/** The film over what the pump presses: in creeping flow, and dashed as the water's inertia lets it be; a dot at the pump's setting. */
export function FilmChart({ ball, shown }: { ball: Fountain; shown: FountainFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.granitefountain.chart.${key}`);
  const most = FLOW_L_MIN[1];
  const samples = Array.from({ length: 81 }, (_, i) => films({ ...ball, flow_l_min: (most * i) / 80 }));
  // The axis ends at the next tenth of a millimetre.
  const tenths = Math.ceil((samples[80].film_m ?? 0) * 10_000);
  const high = (film: number | null) => ((film ?? 0) * 10_000) / tenths;
  // Measured on one ball, a metre across: shown for that one alone.
  const measured = ball.diameter_m === 1;
  const [middle, error] = MEASURED_FILM_M;
  const lines: Line[] = [
    {
      key: "creeping",
      label: c("creeping"),
      hue: WATER_HUE,
      points: polyline(samples.map((s, i) => [i / 80, high(s.film_m)])),
    },
    {
      key: "inertia",
      label: c("inertia"),
      hue: OTHER_HUE,
      dash: "6 4",
      points: polyline(samples.map((s, i) => [i / 80, high(s.estimate_m)])),
    },
  ];
  if (measured) lines.push({ key: "measured", label: c("measured"), hue: HAND_HUE, points: null });
  const at = across(ball.flow_l_min / most);
  return (
    <Curves
      name={t("experiments.granitefountain.view_chart")}
      lines={lines}
      x={[0, 50, 100, 150, 200].map((q) => [across(q / most), formatNumber(q, 0, locale)])}
      y={Array.from({ length: tenths + 1 }, (_, i) => [up(i / tenths), formatNumber(i / 10, 1, locale)])}
      axes={[c("axis_flow"), c("axis_film")]}
    >
      {measured && (
        <rect
          x={CHART.left}
          y={up(high(middle + error))}
          width={CHART.right - CHART.left}
          height={up(high(middle - error)) - up(high(middle + error))}
          fill={hue(HAND_HUE)}
          fillOpacity={0.18}
        />
      )}
      {shown.film_m !== null && (
        <>
          <circle cx={at} cy={up(high(shown.film_m))} r={5} fill={hue(WATER_HUE)} />
          <circle cx={at} cy={up(high(shown.estimate_m))} r={4} fill={hue(OTHER_HUE)} />
        </>
      )}
    </Curves>
  );
}

/** How much of its turning a ball of a metre keeps over half an hour: by the film's shear about both axes, and as it was measured:
 *  dashed as long as it was followed, dotted where only the fitted law goes on. */
export function FadeChart({ ball }: { ball: Fountain }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string) => t(`experiments.granitefountain.trick.${key}`);
  const curve = (keeps: (t: number) => number, from = 0, to = WATCH_S) =>
    polyline(
      Array.from({ length: 91 }, (_, i) => {
        const s = from + ((to - from) * i) / 90;
        return [s / WATCH_S, keeps(s)] as const;
      }),
    );
  const measured = (s: number) => Math.exp(-s / MEASURED_TAU_S);
  const lines: Line[] = [
    {
      key: "upright",
      label: c("upright"),
      hue: OTHER_HUE,
      points: curve((s) => course({ ...ball, axis: "upright" }, 1, 0, s)),
    },
    {
      key: "level",
      label: c("level"),
      hue: WATER_HUE,
      points: curve((s) => course({ ...ball, axis: "level" }, 1, 0, s)),
    },
    {
      key: "measured",
      label: c("measured"),
      hue: HAND_HUE,
      dash: "6 4",
      points: curve(measured, 0, MEASURED_FOR_S),
      beyond: curve(measured, MEASURED_FOR_S),
    },
  ];
  return (
    <Curves
      name={t("experiments.granitefountain.view_trick")}
      lines={lines}
      x={[0, 10, 20, 30].map((m) => [across((60 * m) / WATCH_S), formatNumber(m, 0, locale)])}
      y={[0, 25, 50, 75, 100].map((p) => [up(p / 100), formatNumber(p, 0, locale)])}
      axes={[c("axis_time"), c("axis_share")]}
    />
  );
}
