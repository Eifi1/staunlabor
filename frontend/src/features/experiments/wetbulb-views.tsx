/**
 * The drawings of the page on sweating in hot air: `SceneView`, `AirChart`, `TrickView`.
 *
 * Apart from `wetbulb-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `wetbulb-sections.tsx` the text below it. Every number
 * drawn is the port's (`simulate/wetbulb.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { AIR_C, edge, figures, HUMIDITY_PCT, MEASURED, type Setup, type WetbulbFigures } from "./simulate/wetbulb";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 2;
const HEAT_HUE = 4;
const AIR_HUE = 1;

/** The scene in its own units: the floor, the person's middle, the tubes and the two bars. */
const SCENE = { width: 560, height: 280, floor: 262, x: 262 };
const TUBE = { top: 54, bottom: 196, dry: 48, wet: 128, coldest: 0, hottest: 60 };
const BAR = { base: 226, high: 160, width: 44, need: 412, gone: 504, least_w: 400 };
/** One drop or wisp for so many litres an hour, at most so many of each. */
const DROP_L_H = 0.05;
const MOST_DROPS = 30;
/** A drop's way down the body and a wisp's way up, s. */
const FALL_S = 2.6;
const RISE_S = 3.4;

const share = (v: number) => v - Math.floor(v);

/** A thermometer from 0 to 60 °C; the wet one with its bulb in a sock that hangs into a cup. */
function Thermometer({ x, reading, label, wet }: { x: number; reading: number; label: string; wet: boolean }) {
  const locale = useLocale();
  const hue = useChartHue();
  const colour = hue(wet ? WATER_HUE : HEAT_HUE);
  const along = (reading - TUBE.coldest) / (TUBE.hottest - TUBE.coldest);
  const y = TUBE.bottom - Math.min(1, Math.max(0, along)) * (TUBE.bottom - TUBE.top);
  return (
    <g>
      <rect
        x={x - 6}
        y={TUBE.top - 6}
        width={12}
        height={TUBE.bottom - TUBE.top + 10}
        rx={6}
        fill="none"
        stroke="currentColor"
      />
      {[0, 20, 40, 60].map((c) => {
        const tick = TUBE.bottom - (c / 60) * (TUBE.bottom - TUBE.top);
        return <line key={c} x1={x + 8} y1={tick} x2={x + 13} y2={tick} stroke="currentColor" strokeOpacity={0.6} />;
      })}
      <line x1={x} y1={TUBE.bottom} x2={x} y2={y} stroke={colour} strokeWidth={5} />
      <circle cx={x} cy={TUBE.bottom + 9} r={10} fill={colour} />
      {wet && (
        <g>
          <path
            d={`M${x - 13},${TUBE.bottom - 6} h26 v20 q0,8 -7,10 v18 h-12 v-18 q-7,-2 -7,-10 Z`}
            fill={hue(WATER_HUE)}
            fillOpacity={0.35}
            stroke="currentColor"
          />
          <path
            d={`M${x - 20},${TUBE.bottom + 34} v26 h40 v-26`}
            fill={hue(WATER_HUE)}
            fillOpacity={0.35}
            stroke="currentColor"
          />
        </g>
      )}
      <text x={x} y={19} fontSize={14} textAnchor="middle" className="fill-current">
        {label}
      </text>
      <text x={x} y={39} fontSize={16} fontWeight={600} textAnchor="middle" className="fill-current">
        {`${formatNumber(reading, 1, locale)} °C`}
      </text>
    </g>
  );
}

/** The person: head, T-shirt with arms, shorts and legs, standing on the floor. */
function Person() {
  const { x, floor } = SCENE;
  return (
    <g>
      <g fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round">
        <path
          d={`M${x - 19},196 L${x - 21},${floor} h15 L${x - 2},196 Z M${x + 19},196 L${x + 21},${floor} h-15 L${x + 2},196 Z`}
        />
        <path
          d={`M${x - 40},112 L${x - 48},170 h11 L${x - 29},116 Z M${x + 40},112 L${x + 48},170 h-11 L${x + 29},116 Z`}
        />
        <circle cx={x} cy={62} r={19} />
      </g>
      <g className="fill-current" fillOpacity={0.3} stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round">
        <path d={`M${x - 14},84 h28 l24,12 l6,24 l-14,3 l-3,-8 v45 h-54 v-45 l-3,8 l-14,-3 l6,-24 Z`} />
        <path d={`M${x - 27},160 h54 l3,44 h-26 l-4,-20 l-4,20 h-26 Z`} />
      </g>
    </g>
  );
}

/** The sweat: drops that run down to the floor, and wisps that rise from the body and fade. */
function Sweat({ shown, t }: { shown: WetbulbFigures; t: number }) {
  const hue = useChartHue();
  const count = (litres: number) => (litres > 0 ? Math.min(MOST_DROPS, Math.max(1, Math.round(litres / DROP_L_H))) : 0);
  return (
    <g>
      {Array.from({ length: count(shown.runs_l_h) }, (_, k) => {
        const along = share(t / FALL_S + k * 0.618034);
        const x = SCENE.x + 62 * (share(k * 0.754877 + 0.3) - 0.5);
        const y = 74 + along * (SCENE.floor - 78);
        return <path key={`d${k}`} d={`M${x},${y - 6} q5,7 0,9 q-5,-2 0,-9 Z`} fill={hue(WATER_HUE)} />;
      })}
      {Array.from({ length: count(shown.evaporated_l_h) }, (_, k) => {
        const along = share(t / RISE_S + k * 0.618034);
        const side = k % 2 ? 1 : -1;
        const x = SCENE.x + side * (32 + 26 * share(k * 0.754877 + 0.1) + 8 * along);
        const y = 180 - 90 * share(k * 0.569841) - 60 * along;
        return (
          <path
            key={`w${k}`}
            d={`M${x},${y} q4,-4 0,-8 q-4,-4 0,-8`}
            fill="none"
            stroke={hue(WATER_HUE)}
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeOpacity={0.9 * (1 - along)}
          />
        );
      })}
    </g>
  );
}

/** Two bars: the heat that has to go, the body's with the air's on top, and what the sweat takes. */
function Bars({ setup, shown }: { setup: Setup; shown: WetbulbFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const scale = BAR.high / Math.max(BAR.least_w, shown.needed_w);
  const need = Math.max(0, shown.needed_w);
  const body = Math.min(need, setup.heat_w);
  const gone = Math.max(0, shown.evaporated_w);
  const bar = (x: number, from: number, watts: number, fill: string) => (
    <rect
      x={x - BAR.width / 2}
      y={BAR.base - (from + watts) * scale}
      width={BAR.width}
      height={watts * scale}
      fill={fill}
      fillOpacity={0.75}
    />
  );
  const words = (x: number, watts: number, top: number, label: string) => (
    <>
      <text
        x={x}
        y={BAR.base - top * scale - 6}
        fontSize={15}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
      >
        {`${formatNumber(watts, 0, locale)} W`}
      </text>
      <text x={x} y={BAR.base + 18} fontSize={14} textAnchor="middle" className="fill-current">
        {label}
      </text>
    </>
  );
  return (
    <g>
      {bar(BAR.need, 0, body, hue(HEAT_HUE))}
      {need > body && bar(BAR.need, body, need - body, hue(AIR_HUE))}
      {bar(BAR.gone, 0, gone, hue(WATER_HUE))}
      <line x1={BAR.need - 34} y1={BAR.base} x2={BAR.gone + 34} y2={BAR.base} stroke="currentColor" />
      {words(BAR.need, need, need, t("experiments.wetbulb.scene.need"))}
      {words(BAR.gone, shown.evaporated_w, gone, t("experiments.wetbulb.scene.gone"))}
    </g>
  );
}

/**
 * The exhibit: a dry and a wet thermometer in the same air, a person whose sweat rises as wisps
 * where it evaporates and runs down as drops where it does not, `t` seconds into the drawing,
 * and beside them the heat that has to go against the heat the sweat takes.
 */
export function SceneView({ setup, shown, t: time }: { setup: Setup; shown: WetbulbFigures; t: number }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.wetbulb.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={186} y1={SCENE.floor} x2={338} y2={SCENE.floor} stroke="currentColor" />
      <Thermometer x={TUBE.dry} reading={setup.air_c} label={t("experiments.wetbulb.scene.dry")} wet={false} />
      <Thermometer x={TUBE.wet} reading={shown.wet_c} label={t("experiments.wetbulb.scene.wet")} wet />
      <Person />
      <Sweat shown={shown} t={time} />
      <Bars setup={setup} shown={shown} />
    </svg>
  );
}

/** The chart of every air, in its own units. */
const CHART = { width: 340, height: 238, left: 34, right: 328, top: 22, base: 172 };
const airX = (c: number) => CHART.left + ((c - AIR_C[0]) / (AIR_C[1] - AIR_C[0])) * (CHART.right - CHART.left);
const humidY = (pct: number) => CHART.base - (pct / 100) * (CHART.base - CHART.top);
const path = (points: [number, number][]) =>
  points.map(([c, pct]) => `${airX(c).toFixed(1)},${humidY(pct).toFixed(1)}`).join(" ");

/**
 * Every air by its temperature and humidity: shaded where the page's person keeps up by sweating,
 * dashed where a wet thermometer would show 35 °C, the limits Fisher et al. measured as small
 * rings, and the air that is set as a dot.
 */
export function AirChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.wetbulb.chart.${key}`);
  const lines = edge(setup);
  const limit = lines.flatMap(([air, pct]): [number, number][] => (pct === null ? [] : [[air, pct]]));
  const deadly = lines.flatMap(([air, , pct]): [number, number][] => (pct === null ? [] : [[air, pct]]));
  const area: [number, number][] =
    limit.length > 0 ? [[limit[0][0], 0], ...limit, [limit[limit.length - 1][0], 0]] : [];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.wetbulb.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {area.length > 0 && (
        <polygon points={path(area)} fill={hue(WATER_HUE)} fillOpacity={0.22} stroke={hue(WATER_HUE)} />
      )}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <polyline points={path(deadly)} fill="none" stroke={hue(HEAT_HUE)} strokeWidth={1.8} strokeDasharray="5 3" />
      {MEASURED.map(([air, pct]) => (
        <circle key={air} cx={airX(air)} cy={humidY(pct)} r={3} fill="var(--bg-surface-2)" stroke="currentColor" />
      ))}
      <circle
        cx={airX(setup.air_c)}
        cy={humidY(setup.humidity_pct)}
        r={5}
        fill={hue(HEAT_HUE)}
        stroke="var(--bg-surface-2)"
      />
      <g fontSize={9} className="fill-current">
        {limit.length > 0 && (
          <text x={CHART.left + 6} y={CHART.base - 8}>
            {c("enough")}
          </text>
        )}
        <text x={CHART.right - 4} y={CHART.top + 10} textAnchor="end">
          {c("too_much")}
        </text>
        {[20, 30, 40, 50].map((air) => (
          <text key={air} x={airX(air)} y={CHART.base + 11} textAnchor="middle">
            {formatNumber(air, 0, locale)}
          </text>
        ))}
        {[0, 50, 100].map((pct) => (
          <text key={pct} x={CHART.left - 4} y={humidY(pct) + 3} textAnchor="end">
            {formatNumber(pct, 0, locale)}
          </text>
        ))}
        <text x={4} y={11}>
          {c("up")}
        </text>
        <text x={CHART.right} y={CHART.base + 23} textAnchor="end">
          {c("along")}
        </text>
        <line x1={8} y1={211} x2={26} y2={211} stroke={hue(HEAT_HUE)} strokeWidth={1.8} strokeDasharray="5 3" />
        <text x={32} y={214}>
          {c("deadly")}
        </text>
        <circle cx={17} cy={226} r={3} fill="var(--bg-surface-2)" stroke="currentColor" />
        <text x={32} y={229}>
          {c("measured")}
        </text>
      </g>
    </svg>
  );
}

/** The trick's chart in its own units, and the watts at its top. */
const TRICK = { width: 340, height: 196, left: 34, right: 328, top: 22, base: 162, most_w: 650 };

/**
 * Air of 35 °C from dry to saturated: the most the sweat can take falls to nothing in a straight
 * line, the heat that has to go stays the same; where they meet, sweating stops sufficing.
 */
export function TrickView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.wetbulb.trick.${key}`, o);
  const at = figures({ ...setup, air_c: 35 });
  const [driest, dampest] = HUMIDITY_PCT;
  const from = figures({ ...setup, air_c: 35, humidity_pct: driest }).most_w;
  const to = figures({ ...setup, air_c: 35, humidity_pct: dampest }).most_w;
  // The line is straight, so the engine's two ends give its start in wholly dry air.
  const start = from + ((from - to) * driest) / (dampest - driest);
  const x = (pct: number) => TRICK.left + (pct / 100) * (TRICK.right - TRICK.left);
  const y = (w: number) => TRICK.base - (w / TRICK.most_w) * (TRICK.base - TRICK.top);
  const n = (v: number) => formatNumber(v, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.wetbulb.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      <line x1={x(0)} y1={y(start)} x2={x(100)} y2={y(to)} stroke={hue(WATER_HUE)} strokeWidth={2.4} />
      <line x1={x(0)} y1={y(at.needed_w)} x2={x(100)} y2={y(at.needed_w)} stroke={hue(HEAT_HUE)} strokeWidth={2.4} />
      <g fontSize={9} className="fill-current">
        {at.limit_pct !== null && (
          <>
            <line
              x1={x(at.limit_pct)}
              y1={y(at.needed_w)}
              x2={x(at.limit_pct)}
              y2={TRICK.base}
              stroke="currentColor"
              strokeDasharray="3 3"
            />
            <circle cx={x(at.limit_pct)} cy={y(at.needed_w)} r={4} />
            <text x={x(at.limit_pct) - 5} y={TRICK.base - 5} textAnchor="end" fontWeight={700}>
              {`${n(at.limit_pct)} %`}
            </text>
          </>
        )}
        <text x={TRICK.right} y={TRICK.top + 12} textAnchor="end">
          {c("most")}
        </text>
        <text x={TRICK.left + 6} y={y(at.needed_w) + 12}>
          {c("need", { w: n(at.needed_w) })}
        </text>
        {[0, 300, 600].map((w) => (
          <text key={w} x={TRICK.left - 4} y={y(w) + 3} textAnchor="end">
            {n(w)}
          </text>
        ))}
        {[0, 50, 100].map((pct) => (
          <text key={pct} x={x(pct)} y={TRICK.base + 11} textAnchor={pct === 100 ? "end" : "middle"}>
            {n(pct)}
          </text>
        ))}
        <text x={4} y={11}>
          W
        </text>
        <text x={TRICK.right} y={TRICK.base + 24} textAnchor="end">
          {c("along")}
        </text>
      </g>
    </svg>
  );
}
