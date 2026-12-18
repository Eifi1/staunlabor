/**
 * The drawings of solar cells in a row: `SceneView`, `CurveChart`, `SweepChart`.
 *
 * Apart from `solar-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `solar-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/solar.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  FARTHEST_M,
  NEAREST_M,
  SUN_W_M2,
  motorLineV,
  rowShortA,
  rowV,
  type MotorPoint,
  type Best,
  type Source,
} from "./simulate/solar";
import { STAGE, VIEW_FRAME } from "./stage";

const CELL_HUE = 0;
const HOT_HUE = 1;
const LINE_HUE = 2;
const DIODE_HUE = 3;
const LIGHT_HUE = 4;

/** The scene in its own units: the row's cells, the lamp's track, the motor and its mobile's arm. */
const SCENE = { width: 560, height: 300 };
const ROW = { x: 44, y: 186, w: 72, h: 56, gap: 80 };
const LAMP = { x: 196, nearest: 150, farthest: 34 };
const MOTOR_AT = { x: 474, y: 214, r: 22 };
const ARM = { y: 104, half: 62 };
/** Where a cell takes in this much power its glow is at its strongest, W. */
const HOTTEST_W = 0.12;

const lampY = (distance: number) =>
  LAMP.nearest - ((distance - NEAREST_M) / (FARTHEST_M - NEAREST_M)) * (LAMP.nearest - LAMP.farthest);
const cellX = (k: number) => ROW.x + k * ROW.gap;

/** The light: the lamp over the row with its beam, or the sun in the corner; as bright as the light on the cells. */
function Light({ source, distance, irradiance }: { source: Source; distance: number; irradiance: number }) {
  const hue = useChartHue();
  const locale = useLocale();
  const glow = 0.08 + 0.32 * Math.min(1, irradiance / SUN_W_M2);
  const right = cellX(3) + ROW.w;
  if (source === "sun")
    return (
      <g>
        <rect
          x={ROW.x - 6}
          y={ROW.y - 40}
          width={right - ROW.x + 12}
          height={40}
          fill={hue(LIGHT_HUE)}
          opacity={glow}
        />
        <circle cx={70} cy={52} r={22} fill={hue(LIGHT_HUE)} />
        {Array.from({ length: 8 }, (_, k) => {
          const a = (k * Math.PI) / 4;
          return (
            <line
              key={k}
              x1={70 + 28 * Math.cos(a)}
              y1={52 + 28 * Math.sin(a)}
              x2={70 + 38 * Math.cos(a)}
              y2={52 + 38 * Math.sin(a)}
              stroke={hue(LIGHT_HUE)}
              strokeWidth={3}
            />
          );
        })}
      </g>
    );
  const y = lampY(distance);
  return (
    <g>
      <polygon
        points={`${LAMP.x - 12},${y} ${LAMP.x + 12},${y} ${right},${ROW.y} ${ROW.x},${ROW.y}`}
        fill={hue(LIGHT_HUE)}
        opacity={glow}
      />
      <path
        d={`M${LAMP.x - 16},${y} L${LAMP.x + 16},${y} L${LAMP.x + 8},${y - 18} L${LAMP.x - 8},${y - 18} Z`}
        className="fill-current"
        fillOpacity={0.7}
      />
      <line x1={LAMP.x} y1={y - 18} x2={LAMP.x} y2={8} stroke="currentColor" strokeOpacity={0.5} />
      <text x={LAMP.x + 22} y={y - 4} fontSize={14} className="fill-current">
        {`${formatNumber(distance * 100, 0, locale)} cm`}
      </text>
    </g>
  );
}

/** One cell: its fingers, the card over its covered share, its glow where it heats, its voltage, its diode. */
function Cell({
  k,
  cover,
  volts,
  heat,
  bypass,
  conducting,
  onToggle,
}: {
  k: number;
  cover: number;
  volts: number;
  heat: number;
  bypass: boolean;
  conducting: boolean;
  onToggle?: (k: number) => void;
}) {
  const hue = useChartHue();
  const locale = useLocale();
  const x = cellX(k);
  const mid = x + ROW.w / 2;
  const diodeY = ROW.y + ROW.h + 34;
  return (
    <g onClick={onToggle ? () => onToggle(k) : undefined} style={onToggle ? { cursor: "pointer" } : undefined}>
      <rect x={x} y={ROW.y} width={ROW.w} height={ROW.h} rx={3} fill={hue(CELL_HUE)} fillOpacity={0.6} />
      {[0.25, 0.5, 0.75].map((f) => (
        <line
          key={f}
          x1={x + f * ROW.w}
          y1={ROW.y}
          x2={x + f * ROW.w}
          y2={ROW.y + ROW.h}
          stroke="white"
          strokeOpacity={0.4}
        />
      ))}
      {heat > 0 && (
        <rect
          x={x}
          y={ROW.y}
          width={ROW.w}
          height={ROW.h}
          rx={3}
          fill={hue(HOT_HUE)}
          fillOpacity={0.15 + 0.55 * Math.min(1, heat / HOTTEST_W)}
        />
      )}
      {cover > 0 && (
        <rect
          x={x - 3}
          y={ROW.y - 3}
          width={ROW.w + 6}
          height={ROW.h * cover + 3}
          rx={2}
          className="fill-current"
          fillOpacity={0.75}
        />
      )}
      <text x={mid} y={ROW.y + ROW.h - 6} fontSize={12} textAnchor="middle" fill="white">
        {k + 1}
      </text>
      <text
        x={mid}
        y={ROW.y + ROW.h + 17}
        fontSize={14}
        textAnchor="middle"
        className={volts < 0 ? undefined : "fill-current"}
        fill={volts < 0 ? hue(HOT_HUE) : undefined}
      >
        {`${formatNumber(volts, 2, locale)} V`}
      </text>
      {bypass && (
        <g stroke={conducting ? hue(DIODE_HUE) : "currentColor"} strokeWidth={conducting ? 2.5 : 1.5} fill="none">
          <line x1={x + 6} y1={diodeY} x2={x + ROW.w - 6} y2={diodeY} />
          <path d={`M${mid + 8},${diodeY - 7} L${mid - 6},${diodeY} L${mid + 8},${diodeY + 7} Z`} />
          <line x1={mid - 6} y1={diodeY - 7} x2={mid - 6} y2={diodeY + 7} />
        </g>
      )}
    </g>
  );
}

/**
 * The exhibit: the light on the row of four cells (the lamp over it at its
 * distance, or the sun), each cell with the card over its covered share, its
 * voltage under it (red when driven backwards, a red glow as it heats) and,
 * switched in, its bypass diode, coloured while it carries; the wires to the
 * motor, which turns the mobile's arm, drawn a twentieth as fast as the motor
 * turns; the motor's speed, current and voltage above it. A tap on a cell
 * covers or uncovers it.
 */
export function SceneView({
  source,
  distance,
  covers,
  bypass,
  irradiance,
  at,
  angle,
  onToggle,
}: {
  source: Source;
  distance: number;
  covers: readonly number[];
  bypass: boolean;
  irradiance: number;
  at: MotorPoint;
  angle: number;
  onToggle?: (k: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const reach = ARM.half * Math.cos(angle);
  const depth = Math.sin(angle);
  const right = cellX(3) + ROW.w;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.solar.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Light source={source} distance={distance} irradiance={irradiance} />
      <path
        d={`M${ROW.x},${ROW.y + ROW.h / 2} L${ROW.x - 22},${ROW.y + ROW.h / 2} L${ROW.x - 22},${SCENE.height - 6} L${MOTOR_AT.x},${SCENE.height - 6} L${MOTOR_AT.x},${MOTOR_AT.y + MOTOR_AT.r} M${right},${ROW.y + ROW.h / 2} L${MOTOR_AT.x - MOTOR_AT.r},${MOTOR_AT.y}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      {covers.map((cover, k) => (
        <Cell
          key={k}
          k={k}
          cover={cover}
          volts={at.cells[k].volts}
          heat={at.cells[k].heat_w}
          bypass={bypass}
          conducting={at.cells[k].bypass_a > 0}
          onToggle={onToggle}
        />
      ))}
      <line
        x1={MOTOR_AT.x}
        y1={MOTOR_AT.y - MOTOR_AT.r}
        x2={MOTOR_AT.x}
        y2={ARM.y}
        stroke="currentColor"
        strokeWidth={2}
      />
      <line
        x1={MOTOR_AT.x - reach}
        y1={ARM.y}
        x2={MOTOR_AT.x + reach}
        y2={ARM.y}
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
      />
      <circle cx={MOTOR_AT.x + reach} cy={ARM.y} r={7 + 3 * depth} fill="currentColor" fillOpacity={0.5} />
      <circle cx={MOTOR_AT.x - reach} cy={ARM.y} r={7 - 3 * depth} fill="currentColor" fillOpacity={0.5} />
      <circle
        cx={MOTOR_AT.x}
        cy={MOTOR_AT.y}
        r={MOTOR_AT.r}
        className="fill-current"
        fillOpacity={0.25}
        stroke="currentColor"
      />
      <text
        x={MOTOR_AT.x}
        y={MOTOR_AT.y + 5}
        fontSize={15}
        textAnchor="middle"
        fontWeight={600}
        className="fill-current"
      >
        M
      </text>
      <text x={MOTOR_AT.x} y={40} fontSize={17} textAnchor="middle" fontWeight={600} className="fill-current">
        {t("experiments.solar.play.motor_rpm", { rpm: formatNumber(at.speed_rpm, 0, locale) })}
      </text>
      <text x={MOTOR_AT.x} y={60} fontSize={14} textAnchor="middle" className="fill-current">
        {`${formatNumber(at.current_a * 1000, 0, locale)} mA · ${formatNumber(at.volts, 2, locale)} V`}
      </text>
    </svg>
  );
}

/** The curve chart in its own units: its axes' ends, volts and amperes. */
const CURVE = { width: 560, height: 260, left: 48, right: 540, top: 20, base: 220, volts: 2.8, amps: 0.4 };
const CURVE_POINTS = 120;

/** The row's curve, `(V(I), I)` from naught to its short circuit, as a polyline. */
function rowCurve(lights: readonly number[], bypass: boolean, x: (v: number) => number, y: (i: number) => number) {
  const short = rowShortA(lights, bypass);
  if (short === 0) return "";
  return Array.from({ length: CURVE_POINTS + 1 }, (_, k) => {
    const i = (short * k) / CURVE_POINTS;
    return `${x(Math.max(0, rowV(lights, i, bypass))).toFixed(1)},${y(i).toFixed(1)}`;
  }).join(" ");
}

/** The motor's line, `(V(I), I)`, up to where it leaves the chart's right edge. */
function motorCurve(x: (v: number) => number, y: (i: number) => number) {
  const out: string[] = [];
  for (let k = 0; k <= CURVE_POINTS; k++) {
    const i = (CURVE.amps * k) / CURVE_POINTS;
    const v = motorLineV(i);
    out.push(`${x(Math.min(v, CURVE.volts)).toFixed(1)},${y(i).toFixed(1)}`);
    if (v > CURVE.volts) break;
  }
  return out.join(" ");
}

/**
 * The row and the motor in the current–voltage plane: the row's curve as it
 * is lit and covered, the same row uncovered (dashed, when a cell is covered),
 * the motor's line (a resistance while it stands, steeper once it turns), where
 * the two cross (the dot), and the row's best power (the ring).
 */
export function CurveChart({
  lights,
  lit,
  bypass,
  at,
  best,
}: {
  lights: readonly number[];
  lit: number;
  bypass: boolean;
  at: MotorPoint;
  best: Best;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (v: number) => CURVE.left + (v / CURVE.volts) * (CURVE.right - CURVE.left);
  const y = (i: number) => CURVE.base - (Math.min(i, CURVE.amps) / CURVE.amps) * (CURVE.base - CURVE.top);
  const covered = lights.some((l) => l < lit);
  return (
    <svg
      viewBox={`0 0 ${CURVE.width} ${CURVE.height}`}
      role="img"
      aria-label={t("experiments.solar.view_curve")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CURVE.left} y1={CURVE.base} x2={CURVE.right} y2={CURVE.base} stroke="currentColor" />
      <line x1={CURVE.left} y1={CURVE.top} x2={CURVE.left} y2={CURVE.base} stroke="currentColor" />
      {[0, 0.5, 1, 1.5, 2, 2.5].map((v) => (
        <text key={v} x={x(v)} y={CURVE.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {v}
        </text>
      ))}
      {[0, 100, 200, 300, 400].map((ma) => (
        <text key={ma} x={CURVE.left - 4} y={y(ma / 1000) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {ma}
        </text>
      ))}
      {covered && (
        <polyline
          points={rowCurve(
            lights.map(() => lit),
            bypass,
            x,
            y,
          )}
          fill="none"
          stroke="currentColor"
          strokeDasharray="3 3"
        />
      )}
      <polyline points={rowCurve(lights, bypass, x, y)} fill="none" stroke={hue(CELL_HUE)} strokeWidth={2.5} />
      <polyline points={motorCurve(x, y)} fill="none" stroke={hue(LINE_HUE)} strokeWidth={2} />
      {best.power_w > 0 && (
        <circle cx={x(best.volts)} cy={y(best.current_a)} r={5} fill="none" stroke={hue(CELL_HUE)} strokeWidth={2} />
      )}
      <circle cx={x(Math.max(0, at.volts))} cy={y(at.current_a)} r={5} fill={hue(LINE_HUE)} />
      <text x={CURVE.right} y={CURVE.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.solar.curve.axis_v")}
      </text>
      <text x={4} y={12} fontSize={9} className="fill-current">
        {t("experiments.solar.curve.axis_i")}
      </text>
      <text x={x(0.08)} y={y(0.37)} fontSize={10} fill={hue(LINE_HUE)}>
        {t("experiments.solar.curve.motor")}
      </text>
    </svg>
  );
}

/** The trick's chart in its own units; its speed axis ends at the next 500 rpm over the fastest. */
const SWEEP_BOX = { width: 560, height: 230, left: 48, right: 540, top: 26, base: 190 };

/**
 * The motor's speed against how much of one cell is covered, the light as at
 * the page's start: without bypass diodes it falls to standing; with them it
 * stops falling once the diode takes over.
 */
export function SweepChart({ without, within }: { without: [number, number][]; within: [number, number][] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const most = Math.ceil(Math.max(...without.map(([, r]) => r), ...within.map(([, r]) => r)) / 500) * 500 || 500;
  const x = (c: number) => SWEEP_BOX.left + c * (SWEEP_BOX.right - SWEEP_BOX.left);
  const y = (rpm: number) => SWEEP_BOX.base - (rpm / most) * (SWEEP_BOX.base - SWEEP_BOX.top);
  const line = (points: [number, number][]) =>
    points.map(([c, r]) => `${x(c).toFixed(1)},${y(r).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${SWEEP_BOX.width} ${SWEEP_BOX.height}`}
      role="img"
      aria-label={t("experiments.solar.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={SWEEP_BOX.left} y1={SWEEP_BOX.base} x2={SWEEP_BOX.right} y2={SWEEP_BOX.base} stroke="currentColor" />
      <line x1={SWEEP_BOX.left} y1={SWEEP_BOX.top} x2={SWEEP_BOX.left} y2={SWEEP_BOX.base} stroke="currentColor" />
      {[0, 25, 50, 75, 100].map((p) => (
        <text key={p} x={x(p / 100)} y={SWEEP_BOX.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {p}
        </text>
      ))}
      {Array.from({ length: most / 500 + 1 }, (_, k) => k * 500).map((r) => (
        <text key={r} x={SWEEP_BOX.left - 4} y={y(r) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {r}
        </text>
      ))}
      <polyline points={line(without)} fill="none" stroke={hue(HOT_HUE)} strokeWidth={2.5} />
      <polyline points={line(within)} fill="none" stroke={hue(DIODE_HUE)} strokeWidth={2.5} strokeDasharray="6 3" />
      <text x={x(0.98)} y={y(within[within.length - 1][1]) - 6} fontSize={10} textAnchor="end" fill={hue(DIODE_HUE)}>
        {t("experiments.solar.trick.with")}
      </text>
      <text x={x(0.52)} y={y(without[Math.round(without.length * 0.6)][1]) + 4} fontSize={10} fill={hue(HOT_HUE)}>
        {t("experiments.solar.trick.without")}
      </text>
      <text x={SWEEP_BOX.right} y={SWEEP_BOX.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.solar.trick.axis_cover")}
      </text>
      <text x={4} y={14} fontSize={9} className="fill-current">
        {t("experiments.solar.trick.axis_rpm")}
      </text>
    </svg>
  );
}
