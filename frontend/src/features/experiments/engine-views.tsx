/**
 * The drawings of the petrol engine's page: `SceneView`, `TorqueChart`, `TrickView`.
 *
 * The page (`engine-page.tsx`) holds the state and the play,
 * `engine-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/engine.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BORE_MM,
  BURNT_GAMMA,
  CYCLE_DEG,
  depthMm,
  efficiency,
  pressureBar,
  ROAD_SHARE,
  ROD_MM,
  STROKE_DEG,
  STROKE_MM,
  temperatureK,
  totalTorqueNm,
  volumeL,
  ZERO_K,
  type EngineFigures,
  type Motor,
} from "./simulate/engine";
import { STAGE, VIEW_FRAME } from "./stage";

const HOT_HUE = 1;
const COLD_HUE = 2;

/** The four strokes in their order, the catalogue's keys. */
const STROKES = ["draw", "squeeze", "push", "blow"] as const;
/** Which of the four strokes the crank is in. */
const strokeAt = (angle: number) => Math.floor(angle / STROKE_DEG) % STROKES.length;

/** The scene in its own units: a millimetre of the engine's, the cylinder's middle, the crank's. */
const SCENE = { width: 440, height: 300, mm: 0.8, x: 76, crank: 240, wheel: 52, crown: 22 } as const;
/** How long the spark is drawn, in degrees after the top. */
const SPARK_DEG = 25;

/** The gas over the piston: how it is tinted in each stroke. */
function gasTint(angle: number): { index: number; opacity: number } {
  const part = (angle % STROKE_DEG) / STROKE_DEG;
  const tints = [
    { index: COLD_HUE, opacity: 0.25 },
    { index: COLD_HUE, opacity: 0.25 + 0.4 * part ** 3 },
    { index: HOT_HUE, opacity: 0.4 + 0.5 * (1 - part) ** 3 },
    { index: HOT_HUE, opacity: 0.3 },
  ];
  return tints[strokeAt(angle)]!;
}

/** A valve in the head: a stem and a plate, `open` units let down. */
function Valve({ x, head, open }: { x: number; head: number; open: number }) {
  return (
    <g stroke="currentColor" strokeLinecap="round">
      <line x1={x} y1={head - 18 + open} x2={x} y2={head + open} strokeWidth={2} />
      <line x1={x - 9} y1={head + open} x2={x + 9} y2={head + open} strokeWidth={3} />
    </g>
  );
}

/** Cylinder, valves, spark, piston, rod, crank and flywheel, the crank `angle` past the first top. */
function Cylinder({ ratio, wheelKg, angle }: { ratio: number; wheelKg: number; angle: number }) {
  const hue = useChartHue();
  const { mm, x, crank, wheel, crown } = SCENE;
  const half = (BORE_MM * mm) / 2;
  const radius = (STROKE_MM * mm) / 2;
  const top = crank - radius - ROD_MM * mm - crown;
  const head = top - (STROKE_MM * mm) / (ratio - 1);
  const face = top + depthMm(angle) * mm;
  const foot = top + STROKE_MM * mm + 26;
  const turn = (angle * Math.PI) / 180;
  const pin = { x: x + radius * Math.sin(turn), y: crank - radius * Math.cos(turn) };
  const stroke = strokeAt(angle);
  const lift = 7 * Math.sin((Math.PI * (angle % STROKE_DEG)) / STROKE_DEG);
  const tint = gasTint(angle);
  const lit = stroke === 2 && angle % STROKE_DEG < SPARK_DEG;
  return (
    <g>
      <circle
        cx={x}
        cy={crank}
        r={wheel}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeOpacity={0.35}
        strokeWidth={2 + wheelKg / 5}
      />
      <rect
        x={x - half}
        y={head}
        width={2 * half}
        height={face - head}
        fill={hue(tint.index)}
        fillOpacity={tint.opacity}
      />
      <path
        d={`M${x - half - 2},${foot} V${head - 2} H${x + half + 2} V${foot}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={4}
      />
      <Valve x={x - 18} head={head} open={stroke === 0 ? lift : 0} />
      <Valve x={x + 18} head={head} open={stroke === 3 ? lift : 0} />
      <line x1={x} y1={head - 16} x2={x} y2={head + 2} stroke="currentColor" strokeWidth={4} />
      {lit && <circle cx={x} cy={head + 5} r={6} fill={hue(HOT_HUE)} stroke="currentColor" />}
      <line x1={x} y1={crank} x2={pin.x} y2={pin.y} stroke="currentColor" strokeWidth={9} strokeLinecap="round" />
      <rect
        x={x - half + 1}
        y={face}
        width={2 * half - 2}
        height={crown + 10}
        rx={3}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2}
      />
      <line
        x1={x}
        y1={face + crown}
        x2={pin.x}
        y2={pin.y}
        stroke="currentColor"
        strokeWidth={5}
        strokeLinecap="round"
      />
      {[
        [x, face + crown],
        [x, crank],
        [pin.x, pin.y],
      ].map(([cx, cy], k) => (
        <circle key={k} cx={cx} cy={cy} r={4} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2} />
      ))}
    </g>
  );
}

/** The loop's frame in the scene, its axes from naught. */
const LOOP = { left: 272, right: 430, top: 40, base: 256 } as const;

/** The step between an axis's numbers, so that three to six of them stand. */
const tickStep = (top: number) => [5, 10, 20, 50, 100, 200].find((step) => top / step <= 6) ?? 500;
const ticksTo = (top: number, step: number) => Array.from({ length: Math.floor(top / step) + 1 }, (_, k) => k * step);

/** The loop's points, litres and bar: from the squeezing's start to the valve's opening, both ends of the
 *  burning at the top. */
function loopPoints(ratio: number): [number, number][] {
  const degrees = Array.from({ length: 90 }, (_, k) => STROKE_DEG + 2 * k);
  return [...degrees, 2 * STROKE_DEG - 1e-6, ...degrees.map((d) => d + STROKE_DEG), 3 * STROKE_DEG - 1e-6].map(
    (deg) => [volumeL(ratio, deg), pressureBar(ratio, deg)],
  );
}

/** Pressure over room: the round's loop, its inside the work, and where the gas is now. */
function Loop({ ratio, angle, peak }: { ratio: number; angle: number; peak: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const most = volumeL(ratio, STROKE_DEG);
  const top = 1.08 * peak;
  const x = (litres: number) => LOOP.left + (litres / 0.7) * (LOOP.right - LOOP.left);
  const y = (bar: number) => LOOP.base - (bar / top) * (LOOP.base - LOOP.top);
  const points = useMemo(() => loopPoints(ratio), [ratio])
    .map(([litres, bar]) => `${x(litres).toFixed(1)},${y(bar).toFixed(1)}`)
    .join(" ");
  const label = (key: string) => t(`experiments.engine.scene.${key}`);
  return (
    <g>
      {ticksTo(top, tickStep(top)).map((bar) => (
        <g key={bar}>
          <line
            x1={LOOP.left}
            y1={y(bar)}
            x2={LOOP.right}
            y2={y(bar)}
            stroke="currentColor"
            strokeOpacity={bar === 0 ? 1 : 0.15}
          />
          <text x={LOOP.left - 5} y={y(bar) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(bar, 0, locale)}
          </text>
        </g>
      ))}
      {[0, 0.2, 0.4, 0.6].map((litres) => (
        <text key={litres} x={x(litres)} y={LOOP.base + 15} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(litres, litres === 0 ? 0 : 1, locale)}
        </text>
      ))}
      <line x1={LOOP.left} y1={LOOP.top} x2={LOOP.left} y2={LOOP.base} stroke="currentColor" />
      <polygon points={points} fill={hue(HOT_HUE)} fillOpacity={0.25} stroke={hue(HOT_HUE)} strokeWidth={2} />
      <line x1={x(most / ratio)} y1={y(1)} x2={x(most)} y2={y(1)} stroke={hue(COLD_HUE)} strokeWidth={2} />
      <circle
        cx={x(volumeL(ratio, angle))}
        cy={y(pressureBar(ratio, angle))}
        r={5.5}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2.5}
      />
      <text x={LOOP.right} y={24} fontSize={11} textAnchor="end" className="fill-current">
        {label("axis_pressure")}
      </text>
      <text x={LOOP.right} y={LOOP.base + 33} fontSize={11} textAnchor="end" className="fill-current">
        {label("axis_volume")}
      </text>
    </g>
  );
}

/**
 * One cylinder at the crank's `angle` (0 to 720°), beside it the four strokes
 * with the one it is in, the gas's pressure and, with both valves shut, its
 * temperature; at the right the loop of pressure over room.
 */
export function SceneView({ motor, shown, angle }: { motor: Motor; shown: EngineFigures; angle: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const now = strokeAt(angle);
  const kelvin = temperatureK(motor.ratio, angle);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.engine.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Cylinder ratio={motor.ratio} wheelKg={motor.wheel_kg} angle={angle} />
      {STROKES.map((key, k) => (
        <text
          key={key}
          x={144}
          y={62 + 19 * k}
          fontSize={12}
          fontWeight={k === now ? 700 : 400}
          fillOpacity={k === now ? 1 : 0.6}
          className="fill-current"
        >
          {t(`experiments.engine.scene.${key}`)}
        </text>
      ))}
      <text x={144} y={158} fontSize={12} fontWeight={700} className="fill-current">
        {`${formatNumber(pressureBar(motor.ratio, angle), 1, locale)} bar`}
      </text>
      {kelvin !== null && (
        <text x={144} y={176} fontSize={12} fontWeight={700} className="fill-current">
          {`${formatNumber(kelvin - ZERO_K, 0, locale)} °C`}
        </text>
      )}
      <Loop ratio={motor.ratio} angle={angle} peak={shown.peak_bar} />
    </svg>
  );
}

/** The torque chart in its own units. */
const CHART = { width: 440, height: 212, left: 40, right: 428, top: 28, base: 176 } as const;

/** The torque of all cylinders over two turns, the push filled in one colour and what is taken back in the
 *  other, the mean dashed, the crank's place a line. */
export function TorqueChart({ motor, shown, angle }: { motor: Motor; shown: EngineFigures; angle: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curve = useMemo(
    () => Array.from({ length: CYCLE_DEG / 2 + 1 }, (_, k) => [2 * k, totalTorqueNm(motor, 2 * k)] as const),
    [motor],
  );
  const [most, least] = [1.05 * shown.most_nm, 1.1 * shown.least_nm];
  const x = (deg: number) => CHART.left + (deg / CYCLE_DEG) * (CHART.right - CHART.left);
  const y = (nm: number) => CHART.top + ((most - nm) / (most - least)) * (CHART.base - CHART.top);
  const area = (side: (nm: number) => number) =>
    [
      `${x(0)},${y(0)}`,
      ...curve.map(([d, nm]) => `${x(d).toFixed(1)},${y(side(nm)).toFixed(1)}`),
      `${x(720)},${y(0)}`,
    ].join(" ");
  const step = tickStep(most - least);
  const below = ticksTo(-least, step)
    .slice(1)
    .map((nm) => -nm);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.engine.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[...below, ...ticksTo(most, step)].map((nm) => (
        <g key={nm}>
          <line
            x1={CHART.left}
            y1={y(nm)}
            x2={CHART.right}
            y2={y(nm)}
            stroke="currentColor"
            strokeOpacity={nm === 0 ? 1 : 0.15}
          />
          <text x={CHART.left - 5} y={y(nm) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(nm, 0, locale)}
          </text>
        </g>
      ))}
      {[0, 180, 360, 540, 720].map((deg) => (
        <text
          key={deg}
          x={x(deg)}
          y={CHART.base + 15}
          fontSize={11}
          textAnchor={deg === CYCLE_DEG ? "end" : "middle"}
          className="fill-current"
        >
          {`${formatNumber(deg, 0, locale)}°`}
        </text>
      ))}
      <polygon points={area((nm) => Math.max(0, nm))} fill={hue(HOT_HUE)} fillOpacity={0.6} />
      <polygon points={area((nm) => Math.min(0, nm))} fill={hue(COLD_HUE)} fillOpacity={0.6} />
      <line
        x1={CHART.left}
        y1={y(shown.mean_nm)}
        x2={CHART.right}
        y2={y(shown.mean_nm)}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <line x1={x(angle)} y1={CHART.top} x2={x(angle)} y2={CHART.base} stroke="currentColor" strokeWidth={2} />
      <text x={6} y={16} fontSize={11} className="fill-current">
        {t("experiments.engine.chart.axis_torque")}
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.engine.chart.axis_angle")}
      </text>
    </svg>
  );
}

/** The trick's bars in their own units: the heat's whole length, a row's height. */
const TRICK = { width: 400, height: 226, left: 16, long: 368, bar: 22, row: 52, top: 26 } as const;

/** The petrol's heat four times: in the model squeezed five and ten times, ten times with a gas as the hot
 *  one is, and in road cars; of each the part that turns the crank, and the rest. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = [
    { key: "five", least: efficiency(5), most: efficiency(5) },
    { key: "ten", least: efficiency(10), most: efficiency(10) },
    { key: "burnt", least: efficiency(10, BURNT_GAMMA), most: efficiency(10, BURNT_GAMMA) },
    { key: "road", least: ROAD_SHARE[0], most: ROAD_SHARE[1] },
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.engine.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {rows.map(({ key, least, most }, k) => {
        const y = TRICK.top + k * TRICK.row;
        const bar = (from: number, to: number, index: number, opacity: number) => (
          <rect
            x={TRICK.left + from * TRICK.long}
            y={y}
            width={(to - from) * TRICK.long}
            height={TRICK.bar}
            fill={hue(index)}
            fillOpacity={opacity}
          />
        );
        return (
          <g key={key}>
            <text x={TRICK.left} y={y - 6} fontSize={12} className="fill-current">
              {t(`experiments.engine.trick.${key}`, {
                least: formatNumber(100 * least, 0, locale),
                most: formatNumber(100 * most, 0, locale),
              })}
            </text>
            {bar(0, least, COLD_HUE, 1)}
            {most > least && bar(least, most, COLD_HUE, 0.5)}
            {bar(most, 1, HOT_HUE, 0.3)}
          </g>
        );
      })}
    </svg>
  );
}
