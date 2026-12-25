/**
 * The drawings of the page on the clay pot cooler: `PotView`, `TimeChart`, `TrickView`.
 *
 * Apart from `claycooler-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `claycooler-sections.tsx` the text below it. Every number drawn is the port's (`simulate/claycooler.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  byHumidity,
  figures,
  HOLLOW_M,
  HOURS,
  HUMIDITY_PCT,
  INNER_M,
  OUTER_M,
  SAND_M,
  WATER_L,
  WIND_M_S,
  type ClaycoolerFigures,
  type Sample,
  type Setup,
} from "./simulate/claycooler";
import { STAGE, VIEW_FRAME } from "./stage";

const AIR_HUE = 4;
const POT_HUE = 1;
const FOOD_HUE = 0;
const WATER_HUE = 2;

/** The scene in its own units: the pots cut through the middle, 600 units a metre, standing on the floor. */
const SCENE = { width: 560, height: 280, floor: 254, x: 270, scale: 600, left: 14, right: 404 };
const TOP = SCENE.floor - OUTER_M[1] * SCENE.scale;
const EDGE = OUTER_M[0] * SCENE.scale;
/** A wisp for so many litres a day, at most so many; and how many hours of the film one takes to rise. */
const WISP_L_DAY = 0.25;
const MOST_WISPS = 24;
const RISE_H = 3;

const share = (v: number) => v - Math.floor(v);

/** One layer of the cut pots, all of them flush at the top. */
function Layer({ size, fill, opacity }: { size: readonly [number, number]; fill: string; opacity: number }) {
  const [r, h] = [size[0] * SCENE.scale, size[1] * SCENE.scale];
  return (
    <g>
      <rect x={SCENE.x - r} y={TOP} width={2 * r} height={h} fill="var(--bg-surface-2)" />
      <rect x={SCENE.x - r} y={TOP} width={2 * r} height={h} fill={fill} fillOpacity={opacity} stroke="currentColor" />
    </g>
  );
}

/** The vegetables in the hollow. */
function Vegetables() {
  const hue = useChartHue();
  const base = TOP + HOLLOW_M[1] * SCENE.scale;
  return (
    <g fill={hue(FOOD_HUE)} fillOpacity={0.8} stroke="currentColor">
      {[-38, 0, 38].map((dx) => (
        <circle key={dx} cx={SCENE.x + dx} cy={base - 20} r={18} />
      ))}
      {[-19, 19].map((dx) => (
        <circle key={dx} cx={SCENE.x + dx} cy={base - 51} r={18} />
      ))}
    </g>
  );
}

/** The water that leaves: wisps from the cloth and from both walls, none once the pot is dry. */
function Vapour({ litres, t }: { litres: number; t: number }) {
  const hue = useChartHue();
  const count = litres > 0 ? Math.min(MOST_WISPS, Math.max(2, Math.round(litres / WISP_L_DAY))) : 0;
  return (
    <g fill="none" stroke={hue(WATER_HUE)} strokeWidth={2} strokeLinecap="round">
      {Array.from({ length: count }, (_, k) => {
        const along = share(t / RISE_H + k * 0.618034);
        const spot = share(k * 0.754877 + 0.1);
        const [x, y] = [
          [SCENE.x + (2 * spot - 1) * (EDGE - 12), TOP - 14 - 26 * along],
          [SCENE.x - EDGE - 8 - 10 * along, TOP + 40 + 125 * spot - 26 * along],
          [SCENE.x + EDGE + 8 + 10 * along, TOP + 40 + 125 * spot - 26 * along],
        ][k % 3];
        return <path key={k} d={`M${x},${y} q4,-4 0,-8 q-4,-4 0,-8`} strokeOpacity={0.95 * (1 - along)} />;
      })}
    </g>
  );
}

/** A name with its colour's dot, and the number under it. */
function Reading({ x, y, name, value, hue }: { x: number; y: number; name: string; value: string; hue?: number }) {
  const colour = useChartHue();
  return (
    <g className="fill-current">
      {hue !== undefined && <circle cx={x + 5} cy={y - 5} r={5} fill={colour(hue)} />}
      <text x={x + (hue === undefined ? 0 : 15)} y={y} fontSize={14}>
        {name}
      </text>
      <text x={x} y={y + 20} fontSize={17} fontWeight={600}>
        {value}
      </text>
    </g>
  );
}

/** The wind on the pot: arrows from the left, the longer the stronger. */
function WindArrows({ wind }: { wind: number }) {
  const length = 24 + 40 * Math.sqrt((wind - WIND_M_S[0]) / (WIND_M_S[1] - WIND_M_S[0]));
  return (
    <g stroke="currentColor" strokeWidth={1.8} fill="none">
      {[0, 16].map((dy) => (
        <path key={dy} d={`M${SCENE.left},${216 + dy} h${length} m-7,-5 l7,5 l-7,5`} />
      ))}
    </g>
  );
}

/**
 * The exhibit: the two pots cut through the middle with sand between them, the darker the more water it holds, vegetables
 * inside, a wet cloth on top; vapour rises while there is water, and beside it stand the temperatures of this hour.
 */
export function PotView({ setup, shown, now }: { setup: Setup; shown: ClaycoolerFigures; now: Sample }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.claycooler.scene.${key}`, o);
  const n = (v: number, digits = 1) => formatNumber(v, digits, locale);
  const wet = now.water_l / WATER_L[1];
  const clay = hue(AIR_HUE);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.claycooler.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={12} y1={SCENE.floor} x2={SCENE.width - 12} y2={SCENE.floor} stroke="currentColor" />
      <Layer size={OUTER_M} fill={clay} opacity={0.45} />
      <Layer size={SAND_M} fill={hue(WATER_HUE)} opacity={now.water_l > 0 ? 0.2 + 0.6 * wet : 0.05} />
      <Layer size={INNER_M} fill={clay} opacity={0.45} />
      <Layer size={HOLLOW_M} fill="var(--bg-surface-2)" opacity={1} />
      <Vegetables />
      <rect
        x={SCENE.x - EDGE - 4}
        y={TOP - 9}
        width={2 * EDGE + 8}
        height={9}
        rx={3}
        fill={hue(WATER_HUE)}
        fillOpacity={now.water_l > 0 ? 0.6 : 0.1}
        stroke="currentColor"
      />
      <Vapour litres={now.water_l > 0 ? shown.litres_a_day : 0} t={now.t_h} />
      <text x={SCENE.left} y={24} fontSize={16} fontWeight={600} className="fill-current">
        {p("hour", { h: n(now.t_h) })}
      </text>
      <Reading x={SCENE.left} y={92} name={p("air")} value={`${n(setup.air_c)} °C`} hue={AIR_HUE} />
      <Reading x={SCENE.left} y={146} name={p("humidity")} value={`${n(setup.humidity_pct, 0)} %`} />
      <Reading x={SCENE.left} y={186} name={p("wind")} value="" />
      <WindArrows wind={setup.wind_m_s} />
      <Reading x={SCENE.right} y={92} name={p("pot")} value={`${n(now.pot_c)} °C`} hue={POT_HUE} />
      <Reading x={SCENE.right} y={146} name={p("food")} value={`${n(now.food_c)} °C`} hue={FOOD_HUE} />
      <Reading x={SCENE.right} y={200} name={p("water")} value={`${n(now.water_l)} L`} hue={WATER_HUE} />
    </svg>
  );
}

/** Both charts in their own units. */
const CHART = { width: 340, height: 214, left: 30, right: 328, top: 22, base: 152 };
const yOf = (lo: number, hi: number) => (c: number) => CHART.base - ((c - lo) / (hi - lo)) * (CHART.base - CHART.top);
const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
/** Round ends in steps of five round the temperatures drawn, and the marks between them. */
function scaleOf(coldest: number, warmest: number) {
  const lo = 5 * Math.floor((coldest - 0.5) / 5);
  const hi = 5 * Math.ceil((warmest + 0.5) / 5);
  const apart = hi - lo > 20 ? 10 : 5;
  const marks = [];
  for (let c = Math.ceil(lo / apart) * apart; c <= hi; c += apart) marks.push(c);
  return { y: yOf(lo, hi), marks };
}

/** The axes with their marks, and what stands along them. */
function Axes({
  y,
  marks,
  along,
  x,
  up,
  under,
}: {
  y: (c: number) => number;
  marks: number[];
  along: number[];
  x: (v: number) => number;
  up: string;
  under: string;
}) {
  const locale = useLocale();
  return (
    <>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <g fontSize={9} className="fill-current">
        {marks.map((c) => (
          <text key={c} x={CHART.left - 4} y={y(c) + 3} textAnchor="end">
            {formatNumber(c, 0, locale)}
          </text>
        ))}
        {along.map((v) => (
          <text key={v} x={x(v)} y={CHART.base + 11} textAnchor="middle">
            {formatNumber(v, 0, locale)}
          </text>
        ))}
        <text x={4} y={11}>
          {up}
        </text>
        <text x={CHART.right} y={CHART.base + 24} textAnchor="end">
          {under}
        </text>
      </g>
    </>
  );
}

/** The lines' names in two rows under a chart, each with a piece of its line. */
function Legend({ entries }: { entries: { key: string; colour: string; dashed?: boolean; label: string }[] }) {
  return (
    <g fontSize={9}>
      {entries.map(({ key, colour, dashed, label }, i) => {
        const [x, y] = [8 + 166 * (i % 2), CHART.base + 38 + 14 * Math.floor(i / 2)];
        return (
          <g key={key}>
            <line
              x1={x}
              y1={y}
              x2={x + 16}
              y2={y}
              stroke={colour}
              strokeWidth={2.2}
              strokeDasharray={dashed ? "4 3" : undefined}
            />
            <text x={x + 21} y={y + 3} className="fill-current">
              {label}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** 48 hours with one filling of water: the air, the pot, the vegetables and the wet thermometer, and the hour shown. */
export function TimeChart({
  setup,
  shown,
  samples,
  now,
}: {
  setup: Setup;
  shown: ClaycoolerFigures;
  samples: Sample[];
  now: Sample;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.claycooler.chart.${key}`);
  const { y, marks } = scaleOf(shown.wet_c, setup.air_c);
  const x = (h: number) => CHART.left + (h / HOURS) * (CHART.right - CHART.left);
  const across = (v: number): [number, number][] => [
    [x(0), y(v)],
    [x(HOURS), y(v)],
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.claycooler.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes y={y} marks={marks} along={[0, 12, 24, 36, 48]} x={x} up={c("up")} under={c("hours")} />
      <line x1={x(now.t_h)} y1={CHART.top} x2={x(now.t_h)} y2={CHART.base} stroke="currentColor" strokeOpacity={0.4} />
      <g fill="none" strokeWidth={2.2}>
        <polyline points={line(across(setup.air_c))} stroke={hue(AIR_HUE)} />
        <polyline points={line(across(shown.wet_c))} stroke={hue(WATER_HUE)} strokeDasharray="4 3" />
        <polyline points={line(samples.map((s) => [x(s.t_h), y(s.pot_c)]))} stroke={hue(POT_HUE)} />
        <polyline points={line(samples.map((s) => [x(s.t_h), y(s.food_c)]))} stroke={hue(FOOD_HUE)} />
      </g>
      <circle cx={x(now.t_h)} cy={y(now.pot_c)} r={4} fill={hue(POT_HUE)} stroke="var(--bg-surface-2)" />
      <circle cx={x(now.t_h)} cy={y(now.food_c)} r={4} fill={hue(FOOD_HUE)} stroke="var(--bg-surface-2)" />
      <Legend
        entries={[
          { key: "air", colour: hue(AIR_HUE), label: c("air") },
          { key: "pot", colour: hue(POT_HUE), label: c("pot") },
          { key: "food", colour: hue(FOOD_HUE), label: c("food") },
          { key: "wet", colour: hue(WATER_HUE), dashed: true, label: c("wet") },
        ]}
      />
    </svg>
  );
}

/**
 * The trick: the same hot air from dry to damp. The wet pot stays between the air and the wet thermometer; in dry air the
 * gap is wide, in damp air it closes; a strong wind brings the pot nearer to the wet thermometer than a light one.
 */
export function TrickView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.claycooler.chart.${key}`);
  const [lightest, strongest] = WIND_M_S;
  const calm = byHumidity({ ...setup, wind_m_s: lightest });
  const windy = byHumidity({ ...setup, wind_m_s: strongest });
  const { y, marks } = scaleOf(calm[0][2], setup.air_c);
  const x = (pct: number) => CHART.left + (pct / 100) * (CHART.right - CHART.left);
  const at = figures(setup);
  const [driest, dampest] = HUMIDITY_PCT;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.claycooler.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes y={y} marks={marks} along={[0, 25, 50, 75, 100]} x={x} up={c("up")} under={c("humidity")} />
      <g fill="none" strokeWidth={2.2}>
        <line x1={x(driest)} y1={y(setup.air_c)} x2={x(dampest)} y2={y(setup.air_c)} stroke={hue(AIR_HUE)} />
        <polyline
          points={line(calm.map(([pct, , wet]) => [x(pct), y(wet)]))}
          stroke={hue(WATER_HUE)}
          strokeDasharray="4 3"
        />
        <polyline points={line(calm.map(([pct, pot]) => [x(pct), y(pot)]))} stroke={hue(POT_HUE)} />
        <polyline points={line(windy.map(([pct, pot]) => [x(pct), y(pot)]))} stroke={hue(FOOD_HUE)} />
      </g>
      <circle cx={x(setup.humidity_pct)} cy={y(at.pot_c)} r={4} className="fill-current" />
      <Legend
        entries={[
          { key: "air", colour: hue(AIR_HUE), label: c("air") },
          { key: "calm", colour: hue(POT_HUE), label: c("calm") },
          { key: "windy", colour: hue(FOOD_HUE), label: c("windy") },
          { key: "wet", colour: hue(WATER_HUE), dashed: true, label: c("wet") },
        ]}
      />
    </svg>
  );
}
