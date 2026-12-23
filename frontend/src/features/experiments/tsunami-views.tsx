/**
 * The drawings of the page "The wave nobody notices at sea": `SeaView`,
 * `LevelView`, `HeightChart`.
 *
 * `tsunami-page.tsx` holds the state and the play, `tsunami-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every level, place and depth drawn is the port's
 * (`simulate/tsunami.ts`); how much the heights are stretched is the drawing's
 * own, or half a metre of water over 600 km would be a straight line.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  depthAt,
  green,
  OCEAN_KM,
  SHIP_KM,
  shoaling,
  speed,
  STRIP_KM,
  WIND_S,
  type Crossing,
  type Tsunami,
} from "./simulate/tsunami";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 0;
const COAST_HUE = 1;
const GREEN_HUE = 2;

type Xy = readonly [number, number];
const points = (at: readonly Xy[]) => at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
/** A quarter and three quarters of a period: where the sine's two peaks are. */
const QUARTER = 0.25;

/** m/s as km/h, in the reader's digits. */
export const kmh = (v: number, locale: string) => formatNumber(3.6 * v, 0, locale);

/** The steps of one period in a run: it lasts that much longer than the way. */
const periodSteps = (run: Crossing) => run.levels.length - run.x_km.length;

/** The cell the crest is in at a step: a wave gets on by one cell a step, and its
 *  crest comes in a quarter of a period after its front, three with the trough first. */
export function crestCell(t: Tsunami, run: Crossing, step: number): number {
  return step - Math.round(periodSteps(run) * (t.trough_first ? 1 - QUARTER : QUARTER));
}

/** The scene in its own units: the surface above, the section through the sea below. */
const SCENE = { width: 560, height: 336, left: 12, shore: 520, right: 548 } as const;
/** The surface's still line and how far the highest wave may rise from it. */
const SURFACE = { y: 112, reach: 62 } as const;
/** The section: the still water's line and how deep the deepest sea is drawn. */
const SECTION = { top: 214, deep: 84, deepest: 6000 } as const;

const totalKm = (t: Tsunami) => OCEAN_KM + t.rise_km + STRIP_KM;
const across = (t: Tsunami, km: number) => SCENE.left + (km / totalKm(t)) * (SCENE.shore - SCENE.left);

/** The section through the sea, to scale across, its depth stretched: the floor,
 *  the stretch the wave takes up just now, and its speed. */
function Section({ t, run, step }: { t: Tsunami; run: Crossing; step: number }) {
  const { t: say } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const floorAt = (km: number) => SECTION.top + (depthAt(t, km) / SECTION.deepest) * SECTION.deep;
  const rise = Array.from({ length: 41 }, (_, k) => OCEAN_KM + (k / 40) * t.rise_km);
  const ways = [0, ...rise, totalKm(t)];
  const floor = ways.map((km): Xy => [across(t, km), floorAt(km)]);
  const foot = SECTION.top + SECTION.deep + 8;
  const cells = run.x_km.length - 1;
  const [front, tail] = [Math.min(cells, step), Math.max(0, step - periodSteps(run))];
  const [from, to] = [run.x_km[Math.min(cells, tail)], run.x_km[front]];
  const inside = [from, ...ways.filter((km) => km > from && km < to), to];
  const band = inside.map((km): Xy => [across(t, km), floorAt(km)]);
  return (
    <g>
      <polygon
        points={points([[SCENE.left, SECTION.top], ...floor, [SCENE.shore, SECTION.top]])}
        fill={hue(WATER_HUE)}
        fillOpacity={0.16}
      />
      {to > from && (
        <polygon
          points={points([[across(t, from), SECTION.top], ...band, [across(t, to), SECTION.top]])}
          fill={hue(WATER_HUE)}
          fillOpacity={0.55}
          stroke={hue(WATER_HUE)}
          strokeWidth={1.5}
        />
      )}
      <polygon
        points={points([
          ...floor,
          [SCENE.shore, SECTION.top],
          [SCENE.right, SECTION.top - 14],
          [SCENE.right, foot],
          [SCENE.left, foot],
        ])}
        className="fill-current"
        fillOpacity={0.35}
      />
      <text x={SCENE.left + 6} y={SECTION.top - 8} fontSize={14} className="fill-current">
        {say("experiments.tsunami.scene.section")}
      </text>
      <text x={across(t, 60)} y={floorAt(0) - 7} fontSize={14} className="fill-current">
        {`${formatNumber(t.sea_m, 0, locale)} m`}
      </text>
      <text x={SCENE.shore} y={SECTION.top - 8} fontSize={14} textAnchor="end" className="fill-current">
        {`${formatNumber(t.coast_m, 0, locale)} m`}
      </text>
      <line x1={SCENE.left} y1={foot + 6} x2={across(t, 100)} y2={foot + 6} stroke="currentColor" strokeWidth={2} />
      <text x={across(t, 100) + 6} y={foot + 11} fontSize={14} className="fill-current">
        {`${formatNumber(100, 0, locale)} km`}
      </text>
    </g>
  );
}

/** The ship at its place, riding on the water's level there. */
function Boat({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} className="fill-current">
      <path d="M-15 -4 L15 -4 L10 4 L-11 4 Z" />
      <path d="M-9 -4 V-11 H1 V-4 Z M3 -4 V-15 H7 V-4 Z" />
    </g>
  );
}

/** Three houses on the shore. */
function Houses({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} className="fill-current">
      {[0, 9, 18].map((dx) => (
        <path key={dx} d={`M${dx} 0 V-7 L${dx + 4} -11 L${dx + 8} -7 V0 Z`} />
      ))}
    </g>
  );
}

/**
 * Above, the water's surface with its height stretched many thousand times: the
 * wave, the ship on it, and dashed the height Green's law expects. Below, the
 * section through the sea with the stretch the wave takes up: 238 km over the
 * deep sea, a narrow strip off the coast.
 */
export function SeaView({ trial, run, step }: { trial: Tsunami; run: Crossing; step: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const level = run.levels[step];
  const cells = run.x_km.length - 1;
  const top = Math.max(trial.height_m * green(trial.sea_m, trial.coast_m), 1.05 * trial.height_m);
  const up = (m: number) => SURFACE.y - (m / (1.06 * top)) * SURFACE.reach;
  const surface = level.map((m, i): Xy => [across(trial, run.x_km[i]), up(m)]);
  const law = Array.from({ length: 61 }, (_, k): Xy => {
    const km = OCEAN_KM + (k / 60) * trial.rise_km;
    return [across(trial, km), up(trial.height_m * green(trial.sea_m, depthAt(trial, km)))];
  });
  const crest = crestCell(trial, run, step);
  const seen = crest >= 0 && crest <= cells;
  const crestX = seen ? across(trial, run.x_km[crest]) : 0;
  const depth = seen ? depthAt(trial, run.x_km[crest]) : trial.sea_m;
  const here = speed(depth);
  // The speed stands above the wave and the dashed line, and ends at the crest: the line only rises beyond it.
  const label = Math.max(
    trial.height_m * green(trial.sea_m, depth),
    ...level.slice(Math.max(0, crest - 4), Math.max(0, crest + 5)),
  );
  // The words end at the crest and are some 75 wide; while they pass over the ship they stand clear of its funnel.
  const words = Math.max(SCENE.left + 80, crestX);
  const ship = across(trial, SHIP_KM);
  const clear = words > ship - 18 && words - 75 < ship + 18 ? 25 : 9;
  const minutes = formatNumber((step * run.step_s) / 60, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.tsunami.view_sea")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={SCENE.left} y={22} fontSize={15} fontWeight={600} className="fill-current">
        {t("experiments.tsunami.scene.clock", { minutes })}
      </text>
      <line
        x1={SCENE.left}
        y1={SURFACE.y}
        x2={SCENE.shore}
        y2={SURFACE.y}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="2 4"
      />
      <polyline
        points={points([
          [SCENE.left, up(trial.height_m)],
          ...law,
          [SCENE.shore, up(trial.height_m * green(trial.sea_m, trial.coast_m))],
        ])}
        fill="none"
        stroke={hue(GREEN_HUE)}
        strokeWidth={1.6}
        strokeDasharray="6 4"
      />
      <polygon
        points={points([
          ...surface,
          [SCENE.shore, SURFACE.y + SURFACE.reach + 6],
          [SCENE.left, SURFACE.y + SURFACE.reach + 6],
        ])}
        fill={hue(WATER_HUE)}
        fillOpacity={0.16}
      />
      <polyline points={points(surface)} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2.4} strokeLinejoin="round" />
      <rect
        x={SCENE.shore}
        y={SURFACE.y}
        width={SCENE.right - SCENE.shore}
        height={SURFACE.reach + 6}
        className="fill-current"
        fillOpacity={0.35}
      />
      <Houses x={SCENE.shore + 1} y={SURFACE.y} />
      <Boat x={ship} y={up(level[run.ship])} />
      {seen && (
        <text x={words} y={up(label) - clear} fontSize={15} fontWeight={600} textAnchor="end" fill={hue(WATER_HUE)}>
          {`${kmh(here, locale)} km/h`}
        </text>
      )}
      <Section t={trial} run={run} step={step} />
    </svg>
  );
}

/** The two levels' chart in its own units. */
const LEVEL = { width: 340, height: 190, left: 40, right: 328, top: 26, foot: 150 } as const;

/** The longest step of 1, 2 or 5 times a power of ten that is at most `most`. */
function stepOf(most: number): number {
  const power = 10 ** Math.floor(Math.log10(most));
  return [5, 2, 1].map((k) => k * power).find((v) => v <= most) ?? power;
}

/**
 * The water's level at the ship and off the coast, each from the minute the wave
 * begins there, as far as the run has come: the same minutes at both, and at the
 * coast some four times the height.
 */
export function LevelView({ trial, run, step }: { trial: Tsunami; run: Crossing; step: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const steps = periodSteps(run);
  const cells = run.x_km.length - 1;
  const most = 1.1 * trial.height_m * green(trial.sea_m, trial.coast_m);
  const x = (k: number) => LEVEL.left + (k / steps) * (LEVEL.right - LEVEL.left);
  const middle = (LEVEL.top + LEVEL.foot) / 2;
  const y = (m: number) => middle - (m / most) * (middle - LEVEL.top);
  const curve = (cell: number) =>
    Array.from({ length: Math.max(0, Math.min(steps, step - cell) + 1) }, (_, k): Xy => [
      x(k),
      y(run.levels[cell + k][cell]),
    ]);
  const mark = stepOf(most);
  const minutes = [0, 0.25, 0.5, 0.75, 1];
  return (
    <svg
      viewBox={`0 0 ${LEVEL.width} ${LEVEL.height}`}
      role="img"
      aria-label={t("experiments.tsunami.view_level")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={LEVEL.left} y={15} fontSize={11} fontWeight={600} fill={hue(WATER_HUE)}>
        {t("experiments.tsunami.scene.ship")}
      </text>
      <text x={LEVEL.right} y={15} fontSize={11} fontWeight={600} textAnchor="end" fill={hue(COAST_HUE)}>
        {t("experiments.tsunami.scene.coast")}
      </text>
      {[mark, 0, -mark].map((m) => (
        <g key={m}>
          <line x1={LEVEL.left} y1={y(m)} x2={LEVEL.right} y2={y(m)} stroke="currentColor" strokeOpacity={0.25} />
          <text x={LEVEL.left - 5} y={y(m) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {`${formatSig(m, locale, 1)} m`}
          </text>
        </g>
      ))}
      {minutes.map((share) => (
        <text
          key={share}
          x={x(share * steps)}
          y={LEVEL.foot + 14}
          fontSize={10}
          textAnchor="middle"
          className="fill-current"
        >
          {formatSig(share * trial.period_min, locale, 3)}
        </text>
      ))}
      <polyline points={points(curve(run.ship))} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2} />
      <polyline points={points(curve(cells))} fill="none" stroke={hue(COAST_HUE)} strokeWidth={2.4} />
      <text x={LEVEL.right} y={LEVEL.height - 8} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.tsunami.scene.axis_minutes")}
      </text>
    </svg>
  );
}

/** The trick's chart in its own units: depths tenfold from mark to mark, from the deep sea to the coast. */
const CHART = {
  width: 340,
  height: 214,
  left: 34,
  right: 326,
  top: 24,
  foot: 172,
  deep: 4000,
  shallow: 5,
  most: 5.5,
} as const;

/**
 * How many times higher than over 4000 m of water a wave is over less: a tsunami
 * of 20 minutes, who feels the bottom everywhere, and a wave of the wind of 8 s,
 * who does so only in the last metres.
 */
export function HeightChart({ trial }: { trial: Tsunami }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const span = Math.log(CHART.deep / CHART.shallow);
  const x = (depth: number) => CHART.left + (Math.log(CHART.deep / depth) / span) * (CHART.right - CHART.left);
  const y = (times: number) => CHART.foot - (times / CHART.most) * (CHART.foot - CHART.top);
  const depths = Array.from({ length: 81 }, (_, k) => CHART.deep * Math.exp((-span * k) / 80));
  const curve = (periodS: number) => points(depths.map((depth) => [x(depth), y(shoaling(periodS, CHART.deep, depth))]));
  const dot = (periodS: number, series: number, above: number) => {
    const times = shoaling(periodS, CHART.deep, trial.coast_m);
    return (
      <g>
        <circle cx={x(trial.coast_m)} cy={y(times)} r={4} fill={hue(series)} />
        <text
          x={x(trial.coast_m) - 7}
          y={y(times) + above}
          fontSize={11}
          fontWeight={600}
          textAnchor="end"
          fill={hue(series)}
        >
          {`${formatSig(times, locale, 2)}×`}
        </text>
      </g>
    );
  };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.tsunami.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={6} y={14} fontSize={10} className="fill-current">
        {t("experiments.tsunami.chart.axis_height")}
      </text>
      {[0, 1, 2, 3, 4, 5].map((times) => (
        <g key={times}>
          <line
            x1={CHART.left}
            y1={y(times)}
            x2={CHART.right}
            y2={y(times)}
            stroke="currentColor"
            strokeOpacity={0.18}
          />
          <text x={CHART.left - 5} y={y(times) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {`${times}×`}
          </text>
        </g>
      ))}
      {[4000, 1000, 200, 50, 20, 5].map((depth) => (
        <g key={depth}>
          <line x1={x(depth)} y1={CHART.foot} x2={x(depth)} y2={CHART.foot + 4} stroke="currentColor" />
          <text x={x(depth)} y={CHART.foot + 15} fontSize={10} textAnchor="middle" className="fill-current">
            {formatNumber(depth, 0, locale)}
          </text>
        </g>
      ))}
      <polyline points={curve(60 * trial.period_min)} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2.4} />
      <polyline points={curve(WIND_S)} fill="none" stroke={hue(COAST_HUE)} strokeWidth={2} />
      {dot(60 * trial.period_min, WATER_HUE, -5)}
      {dot(WIND_S, COAST_HUE, 15)}
      <text x={x(900)} y={y(2.3)} fontSize={11} fontWeight={600} textAnchor="middle" fill={hue(WATER_HUE)}>
        {t("experiments.tsunami.chart.tsunami")}
      </text>
      <text x={x(900)} y={y(0.55)} fontSize={11} fontWeight={600} textAnchor="middle" fill={hue(COAST_HUE)}>
        {t("experiments.tsunami.chart.wind")}
      </text>
      <text x={CHART.right} y={CHART.height - 8} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.tsunami.chart.axis_depth")}
      </text>
    </svg>
  );
}
