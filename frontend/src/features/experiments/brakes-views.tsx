/**
 * The drawings of the braking page: `SceneView`, `SpeedChart`, `GripChart`, `TrickView`.
 *
 * Apart from `brakes-page.tsx` (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `brakes-sections.tsx` the text below it, and this
 * file the drawings. Every number drawn is the port's (`simulate/brakes.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  bestSlip,
  grip,
  ROADS,
  speedAtKmh,
  wayM,
  type BrakesFigures,
  type Cars,
  type Road,
  type Stop,
} from "./simulate/brakes";
import { STAGE, VIEW_FRAME } from "./stage";

const SLOW_HUE = 3;
const FAST_HUE = 1;

/** The scene in its own units: where both drivers see the ball, where the faster car stands, a
 *  lane's height, and in a lane its words, its road and its bar. */
const SCENE = { width: 560, height: 228, from: 58, to: 540, lane: 94, words: 20, road: 62, bar: 66, thick: 10 };
/** A car's wheels, behind its nose. */
const WHEELS = [11, 36] as const;
const WHEEL_R = 6;

/** A car from the side, its nose at `x`, its wheels having rolled `rolled` along the drawing. */
function CarSide({ x, road, rolled, colour }: { x: number; road: number; rolled: number; colour: string }) {
  const turn = (rolled / WHEEL_R) % (2 * Math.PI);
  return (
    <g>
      <path
        d={`M${x - 46},${road - 8} v-9 q1,-4 8,-5 l8,-10 h15 l9,10 q6,1 6,6 v8 z`}
        fill={colour}
        fillOpacity={0.75}
        stroke="currentColor"
        strokeWidth={1.2}
      />
      {WHEELS.map((back) => {
        const cx = x - back;
        const cy = road - WHEEL_R;
        const [dx, dy] = [WHEEL_R * Math.cos(turn), WHEEL_R * Math.sin(turn)];
        return (
          <g key={back}>
            <circle cx={cx} cy={cy} r={WHEEL_R} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2.5} />
            <line x1={cx - dx} y1={cy - dy} x2={cx + dx} y2={cy + dy} stroke="currentColor" strokeWidth={1.8} />
          </g>
        );
      })}
    </g>
  );
}

/** One car's lane: its ways so far in words and as a bar, its road, the car, and how fast it is now. */
function Lane({
  top,
  kmh,
  stop,
  way,
  now,
  slip,
  scale,
  hueOf,
}: {
  top: number;
  kmh: number;
  stop: Stop;
  way: number;
  now: number;
  slip: number;
  scale: number;
  hueOf: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const colour = useChartHue()(hueOf);
  const one = (v: number) => formatNumber(v, 1, locale);
  const reacting = Math.min(way, stop.reaction_m);
  const braking = way - reacting;
  const x = (m: number) => SCENE.from + m * scale;
  const road = top + SCENE.road;
  return (
    <g>
      <circle cx={14} cy={top + SCENE.words - 6} r={6} fill={colour} />
      <g fontSize={16} className="fill-current">
        <text x={26} y={top + SCENE.words}>
          {`${formatNumber(kmh, 0, locale)} km/h: ${one(reacting)} + ${one(braking)} = ${one(way)} m`}
        </text>
        <text x={SCENE.width - 12} y={top + SCENE.words} textAnchor="end">
          {t("experiments.brakes.play.now", { v: formatNumber(now, 0, locale) })}
        </text>
      </g>
      <line x1={8} y1={road} x2={SCENE.width - 8} y2={road} stroke="currentColor" strokeWidth={1.5} />
      <rect
        x={x(0)}
        y={top + SCENE.bar}
        width={reacting * scale}
        height={SCENE.thick}
        fill="currentColor"
        fillOpacity={0.35}
      />
      <rect x={x(reacting)} y={top + SCENE.bar} width={braking * scale} height={SCENE.thick} fill={colour} />
      <CarSide x={x(way)} road={road} rolled={(reacting + braking * (1 - slip)) * scale} colour={colour} />
    </g>
  );
}

/** What the bars' two shades mean. */
function SceneLegend({ y }: { y: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.brakes.play.${key}`);
  const swatch = { y: y - 11, height: 10 };
  return (
    <g fontSize={15} className="fill-current">
      <rect x={58} width={20} {...swatch} fill="currentColor" fillOpacity={0.35} />
      <text x={84} y={y}>
        {p("reaction_way")}
      </text>
      <rect x={290} width={10} {...swatch} fill={hue(SLOW_HUE)} />
      <rect x={300} width={10} {...swatch} fill={hue(FAST_HUE)} />
      <text x={316} y={y}>
        {p("braking_way")}
      </text>
    </g>
  );
}

/**
 * The road twice, one car on each, `time` seconds after both drivers saw the
 * ball. The ball and the broken line stand where the slower car comes to a
 * stand; once the faster one is past it, what it still did there is written
 * under the line. The ways are to one scale, the cars larger than it.
 */
export function SceneView({ cars, shown, time }: { cars: Cars; shown: BrakesFigures; time: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const scale = (SCENE.to - SCENE.from) / shown.fast.stop_m;
  const stand = SCENE.from + shown.slow.stop_m * scale;
  const lanes = [
    { kmh: cars.slow_kmh, stop: shown.slow, hueOf: SLOW_HUE },
    { kmh: shown.fast_kmh, stop: shown.fast, hueOf: FAST_HUE },
  ].map((lane) => ({ ...lane, way: wayM(cars, lane.kmh, Math.min(time, lane.stop.stop_s)) }));
  const past = lanes[1].way >= shown.slow.stop_m;
  const foot = SCENE.lane + SCENE.bar + SCENE.thick;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.brakes.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {lanes.map(({ kmh, stop, way, hueOf }, k) => (
        <Lane
          key={hueOf}
          top={k * SCENE.lane}
          kmh={kmh}
          stop={stop}
          way={way}
          now={time >= stop.stop_s ? 0 : speedAtKmh(cars, kmh, way)}
          slip={shown.slip}
          scale={scale}
          hueOf={hueOf}
        />
      ))}
      <circle
        cx={stand + 8}
        cy={SCENE.road - 6}
        r={5.5}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2}
      />
      <path
        d={`M${stand},${SCENE.words + 8} V${SCENE.bar + SCENE.thick + 3} M${stand},${SCENE.lane + SCENE.words + 8} V${foot + 4}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="4 3"
      />
      {past && (
        <text
          x={Math.min(470, Math.max(90, stand))}
          y={foot + 20}
          fontSize={16}
          fontWeight={600}
          textAnchor="middle"
          className="fill-current"
        >
          {t("experiments.brakes.play.here", { v: formatNumber(shown.rest_kmh, 0, locale) })}
        </text>
      )}
      <SceneLegend y={SCENE.height - 8} />
    </svg>
  );
}

/** Both charts' frame, in its own units. */
const CHART = { width: 320, height: 180, left: 36, right: 308, base: 146, top: 28 };

/** A round step that cuts `reach` into at most `most` parts. */
function niceStep(reach: number, most: number): number {
  const ten = 10 ** Math.floor(Math.log10(reach / most));
  return [1, 2, 5, 10].map((f) => f * ten).find((step) => reach / step <= most) ?? 10 * ten;
}

const upTo = (reach: number, step: number) => Array.from({ length: Math.floor(reach / step) + 1 }, (_, k) => k * step);

/** The axes, their round marks and their names. */
function Axes({
  ticksX,
  ticksY,
  nameX,
  nameY,
}: {
  ticksX: { at: number; label: string }[];
  ticksY: { at: number; label: string }[];
  nameX: string;
  nameY: string;
}) {
  return (
    <g>
      <path
        d={`M${CHART.left},${CHART.top - 6} V${CHART.base} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {nameY}
        </text>
        <text x={CHART.right} y={CHART.height - 5} textAnchor="end">
          {nameX}
        </text>
        {ticksX.map(({ at, label }) => (
          <text key={label} x={at} y={CHART.base + 13} textAnchor="middle">
            {label}
          </text>
        ))}
        {ticksY.map(({ at, label }) => (
          <text key={label} x={CHART.left - 5} y={at + 3} textAnchor="end">
            {label}
          </text>
        ))}
      </g>
    </g>
  );
}

/** The speed over the way, for both cars: level while the driver reacts, then falling ever more steeply. */
export function SpeedChart({ cars, shown, time }: { cars: Cars; shown: BrakesFigures; time: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.brakes.chart.${key}`, o);
  // The way's axis ends well past the faster car's stand: the words beside the dot need the room.
  const reach = 1.2 * shown.fast.stop_m;
  const x = (m: number) => CHART.left + (m / reach) * (CHART.right - CHART.left);
  const y = (kmh: number) => CHART.base - (kmh / (1.1 * shown.fast_kmh)) * (CHART.base - CHART.top);
  const whole = (v: number) => formatNumber(v, 0, locale);
  const stepX = niceStep(reach, 5);
  const stepY = niceStep(shown.fast_kmh, 4);
  const lines = [
    { kmh: cars.slow_kmh, stop: shown.slow, colour: hue(SLOW_HUE), key: 128 },
    { kmh: shown.fast_kmh, stop: shown.fast, colour: hue(FAST_HUE), key: 222 },
  ];
  const stand = x(shown.slow.stop_m);
  const rest = y(shown.rest_kmh);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.brakes.view_speed")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Axes
        ticksX={upTo(reach, stepX).map((m) => ({ at: x(m), label: whole(m) }))}
        ticksY={upTo(shown.fast_kmh, stepY).map((v) => ({ at: y(v), label: whole(v) }))}
        nameX={c("way")}
        nameY={c("speed")}
      />
      <line x1={stand} y1={CHART.top} x2={stand} y2={CHART.base} stroke="currentColor" strokeDasharray="4 3" />
      {lines.map(({ kmh, stop, colour, key }) => {
        const falling = Array.from({ length: 61 }, (_, k) => {
          // Evenly in speed, not in way, so the steep end stays smooth.
          const left = 1 - k / 60;
          return `${x(stop.reaction_m + stop.braking_m * (1 - left ** 2)).toFixed(1)},${y(kmh * left).toFixed(1)}`;
        });
        const way = wayM(cars, kmh, Math.min(time, stop.stop_s));
        const now = time >= stop.stop_s ? 0 : speedAtKmh(cars, kmh, way);
        return (
          <g key={key}>
            <polyline
              points={[`${x(0)},${y(kmh)}`, ...falling].join(" ")}
              fill="none"
              stroke={colour}
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
            <circle cx={x(way)} cy={y(now)} r={4.5} fill={colour} />
            <rect x={key} y={4} width={9} height={9} fill={colour} />
            <text x={key + 13} y={12} fontSize={10} className="fill-current">
              {c("from", { v: whole(kmh) })}
            </text>
          </g>
        );
      })}
      <circle cx={stand} cy={rest} r={4.5} fill="none" stroke="currentColor" strokeWidth={1.8} />
      <text x={stand + 7} y={rest - 5} fontSize={10} fontWeight={600} className="fill-current">
        {`${whole(shown.rest_kmh)} km/h`}
      </text>
    </svg>
  );
}

/** The grip over the slip on all four roads, the reader's drawn strongly; the dot is where the brakes hold the wheel. */
export function GripChart({ cars, shown }: { cars: Cars; shown: BrakesFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.brakes.chart.${key}`);
  const x = (slip: number) => CHART.left + slip * (CHART.right - CHART.left);
  const y = (mu: number) => CHART.base - (mu / 1.1) * (CHART.base - CHART.top);
  const curve = (road: Road) =>
    Array.from({ length: 201 }, (_, k) => {
      // Closer together where the curve climbs.
      const slip = (k / 200) ** 2;
      return `${x(slip).toFixed(1)},${y(grip(road, slip)).toFixed(1)}`;
    }).join(" ");
  const best = bestSlip(cars.road);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.brakes.view_grip")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Axes
        ticksX={upTo(1, 0.25).map((s) => ({ at: x(s), label: formatNumber(100 * s, 0, locale) }))}
        ticksY={[0, 0.5, 1].map((mu) => ({ at: y(mu), label: formatNumber(mu, 1, locale) }))}
        nameX={c("slip")}
        nameY={c("grip")}
      />
      {(Object.keys(ROADS) as Road[]).map((road) => {
        const mine = road === cars.road;
        return (
          <g key={road}>
            <polyline
              points={curve(road)}
              fill="none"
              stroke={mine ? hue(FAST_HUE) : "currentColor"}
              strokeOpacity={mine ? 1 : 0.45}
              strokeWidth={mine ? 2.8 : 1.3}
            />
            <text
              x={CHART.right - 10}
              y={y(grip(road, 0.88)) - 6}
              fontSize={10}
              fontWeight={mine ? 600 : 400}
              textAnchor="end"
              className="fill-current"
            >
              {t(`experiments.brakes.play.roads.${road}`)}
            </text>
          </g>
        );
      })}
      <line
        x1={x(best)}
        y1={y(grip(cars.road, best))}
        x2={x(best)}
        y2={CHART.base}
        stroke="currentColor"
        strokeDasharray="3 3"
      />
      {[best, 1].map((slip) => (
        <circle
          key={slip}
          cx={x(slip)}
          cy={y(grip(cars.road, slip))}
          r={4.5}
          fill={slip === shown.slip ? hue(FAST_HUE) : "var(--bg-surface-2)"}
          stroke={hue(FAST_HUE)}
          strokeWidth={2}
        />
      ))}
    </svg>
  );
}

/** The trick's drawing in its own units: the faster car's square, and where the square of what is left stands. */
const TRICK = { width: 320, height: 188, left: 20, foot: 160, side: 148, right: 206 };

/** The squares of the speeds: the slower car's cut out of the faster one's, and what is left as a square of its own. */
export function TrickView({ cars, shown }: { cars: Cars; shown: BrakesFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const whole = (v: number) => formatNumber(v, 0, locale);
  const squared = (v: number) => `${whole(v)} × ${whole(v)} ≈ ${whole(v * v)}`;
  const exact = (v: number) => `${whole(v)} × ${whole(v)} = ${whole(v * v)}`;
  const unit = TRICK.side / shown.fast_kmh;
  const slow = cars.slow_kmh * unit;
  const left = shown.floor_kmh * unit;
  const [x0, x1, foot] = [TRICK.left, TRICK.left + TRICK.side, TRICK.foot];
  const over = { fill: hue(FAST_HUE), fillOpacity: 0.4, stroke: "currentColor", strokeWidth: 1.2 };
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.brakes.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${x0},${foot} V${foot - TRICK.side} H${x1} V${foot} H${x0 + slow} V${foot - slow} H${x0} z`}
        {...over}
      />
      <rect
        x={x0}
        y={foot - slow}
        width={slow}
        height={slow}
        fill={hue(SLOW_HUE)}
        fillOpacity={0.25}
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <rect x={TRICK.right} y={foot - left} width={left} height={left} {...over} />
      <g fontSize={11} textAnchor="middle" className="fill-current">
        <text x={x0 + slow / 2} y={foot - slow / 2 + 4}>
          {exact(cars.slow_kmh)}
        </text>
        <text x={x0 + TRICK.side / 2} y={foot + 18}>
          {exact(shown.fast_kmh)}
        </text>
        <text x={TRICK.right + left / 2} y={foot + 18}>
          {squared(shown.floor_kmh)}
        </text>
      </g>
    </svg>
  );
}
