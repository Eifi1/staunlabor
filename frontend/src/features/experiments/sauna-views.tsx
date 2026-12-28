/**
 * The drawings of the sauna's page: `SkinView`, `SkinChart` and `FlowView`.
 *
 * Apart from `sauna-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `sauna-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/sauna.ts`); how the heat fades
 * with depth, and the drops, are drawn freely.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  airFlow,
  course,
  END_S,
  figures,
  HARM_C,
  POUR_S,
  START_C,
  STEPS,
  vapourKpa,
  type Course,
  type SaunaFigures,
  type Setup,
} from "./simulate/sauna";
import { STAGE, VIEW_FRAME } from "./stage";

const MEDIA = ["air", "water", "wood", "steel"] as const;
type Medium = (typeof MEDIA)[number];

const WATER_HUE = 2;
const SKIN = "rgb(236,196,170)";
const HEAT = "rgb(200,24,16)";
const COLD = "rgb(60,110,200)";
const WOOD = "rgb(186,136,84)";
const GRAIN = "rgb(134,90,48)";
const STEEL = "rgb(150,158,168)";
const SHINE = "rgb(206,212,220)";
/** The heat's red fades with depth: how much of it is left, from the surface to as far as the heat has gone. */
const FADES = [
  [0, 1],
  [0.25, 0.56],
  [0.5, 0.25],
  [0.75, 0.06],
  [1, 0],
] as const;

const VIEW = { width: 360, height: 272 } as const;
/** The four patches: the first one's middle, the way to the next; what is on the skin, then the skin, twenty millimetres of it. */
const PATCH = { first: 47, step: 88.5, wide: 80, top: 46, skin: 100, foot: 190 } as const;
const MM = (PATCH.foot - PATCH.skin) / 20;
const middleOf = (i: number) => PATCH.first + PATCH.step * i;

/** What lies on the skin: air with its vapour, water, a board, a steel plate. */
function Cover({ medium, left, vapour }: { medium: Medium; left: number; vapour: number }) {
  const hue = useChartHue();
  const height = PATCH.skin - PATCH.top;
  const box = { x: left, y: PATCH.top, width: PATCH.wide, height };
  if (medium === "wood") {
    return (
      <g>
        <rect {...box} fill={WOOD} />
        <path
          d={[8, 19, 31, 43].map((y) => `M${left},${PATCH.top + y} q20,-5 40,0 t40,0`).join(" ")}
          fill="none"
          stroke={GRAIN}
          strokeWidth={1.5}
        />
      </g>
    );
  }
  if (medium === "steel") {
    return (
      <g>
        <rect {...box} fill={STEEL} />
        <path
          d={`M${left + 12},${PATCH.skin} l22,${-height} M${left + 24},${PATCH.skin} l22,${-height}`}
          stroke={SHINE}
          strokeWidth={4}
        />
      </g>
    );
  }
  if (medium === "water") {
    return (
      <g>
        <rect {...box} fill={hue(WATER_HUE)} fillOpacity={0.35} />
        <path
          d={[12, 26, 40].map((y) => `M${left + 4},${PATCH.top + y} q9,-6 18,0 t18,0 t18,0 t18,0`).join(" ")}
          fill="none"
          stroke={hue(WATER_HUE)}
          strokeWidth={2}
        />
      </g>
    );
  }
  // One dot for each kilopascal of vapour, spread by a fixed stride, never by chance.
  const dots = Array.from({ length: Math.round(vapour) }, (_, i) => [(i * 29) % 72, (i * 17) % 44] as const);
  return (
    <g>
      <rect {...box} fill="currentColor" fillOpacity={0.05} />
      {dots.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={left + 4 + x} cy={PATCH.top + 5 + y} r={1.8} fill={hue(WATER_HUE)} />
      ))}
    </g>
  );
}

/** Drops where the air's water settles on the skin; small arrows up where sweat leaves it. */
function OnSkin({ left, water }: { left: number; water: number }) {
  const hue = useChartHue();
  if (water > 0) {
    return [12, 26, 40, 54, 68].map((x) => (
      <ellipse key={x} cx={left + x} cy={PATCH.skin - 2} rx={4.5} ry={3} fill={hue(WATER_HUE)} />
    ));
  }
  return (
    <path
      d={[20, 40, 60].map((x) => `M${left + x},${PATCH.skin - 3} v-13 m-3.5,4 l3.5,-4 l3.5,4`).join(" ")}
      fill="none"
      stroke={hue(WATER_HUE)}
      strokeWidth={2}
    />
  );
}

/** Twenty millimetres of skin and what is under it, red as far down as the heat has gone (blue where the surface has cooled). */
function Tissue({ medium, left, skin, depth }: { medium: Medium; left: number; skin: number; depth: number }) {
  const strength = skin >= START_C ? Math.min(1, (skin - START_C) / 40 + 0.12) : Math.min(0.6, (START_C - skin) / 8);
  const id = `sauna-heat-${medium}`;
  return (
    <g>
      <defs>
        <linearGradient id={id} x1={0} y1={0} x2={0} y2={1}>
          {FADES.map(([at, left_over]) => (
            <stop
              key={at}
              offset={at}
              stopColor={skin >= START_C ? HEAT : COLD}
              stopOpacity={(left_over * strength).toFixed(3)}
            />
          ))}
        </linearGradient>
      </defs>
      <rect x={left} y={PATCH.skin} width={PATCH.wide} height={PATCH.foot - PATCH.skin} fill={SKIN} />
      {depth > 0 && <rect x={left} y={PATCH.skin} width={PATCH.wide} height={depth * MM} fill={`url(#${id})`} />}
    </g>
  );
}

/** Four patches of the same skin: in the sauna's air, in the tub, under its wood and under its steel, with temperature and heat taken up. */
export function SkinView({ setup, shown }: { setup: Setup; shown: SaunaFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string) => t(`experiments.sauna.scene.${key}`);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.sauna.view_skin")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {MEDIA.map((medium, i) => {
        const middle = middleOf(i);
        const left = middle - PATCH.wide / 2;
        const given = medium === "water" ? setup.water_c : setup.air_c;
        return (
          <g key={medium} textAnchor="middle">
            <text x={middle} y={19} fontSize={13} className="fill-current">
              {w(medium)}
            </text>
            <text x={middle} y={37} fontSize={14} fontWeight={600} className="fill-current">
              {`${n(given, medium === "water" ? 1 : 0)}\u00a0°C`}
            </text>
            <Cover medium={medium} left={left} vapour={shown.vapour_kpa} />
            <Tissue medium={medium} left={left} skin={shown.skin_c[i]} depth={shown.depth_mm} />
            {medium === "air" && <OnSkin left={left} water={shown.flow.water} />}
            <rect
              x={left}
              y={PATCH.top}
              width={PATCH.wide}
              height={PATCH.foot - PATCH.top}
              fill="none"
              stroke="currentColor"
            />
            <line x1={left} y1={PATCH.skin} x2={left + PATCH.wide} y2={PATCH.skin} stroke="currentColor" />
            <text x={middle} y={210} fontSize={16} fontWeight={700} className="fill-current">
              {`${n(shown.skin_c[i], 1)}\u00a0°C`}
            </text>
            <text x={middle} y={229} fontSize={13} className="fill-current">
              {`${n(shown.heat_kj[i], 0)}\u00a0kJ/m²`}
            </text>
          </g>
        );
      })}
      <path
        d={`M${middleOf(0) - 40},248 v8 m0,-4 h${10 * MM} m0,-4 v8`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={middleOf(0) - 40 + 10 * MM + 8} y={257} fontSize={13} className="fill-current">
        {w("scale")}
      </text>
    </svg>
  );
}

const CHART = { width: 360, height: 276, left: 36, right: 346, top: 58, foot: 224, low: 30, high: 100 } as const;
const HUES: Record<Medium, number> = { air: 0, water: WATER_HUE, wood: 1, steel: 4 };
const DASHES: Record<Medium, string | undefined> = { air: undefined, water: undefined, wood: "7 4", steel: "2 3" };
/** Where the legend's four entries stand. */
const ROWS: Record<Medium, readonly [number, number]> = {
  air: [12, 20],
  water: [190, 20],
  wood: [12, 40],
  steel: [190, 40],
};
const SECOND_TICKS = [5, 30] as const;
const MINUTE_TICKS = [1, 2, 4, 9] as const;
const chartX = (seconds: number) => CHART.left + (CHART.right - CHART.left) * Math.sqrt(seconds / END_S);
const chartY = (c: number) =>
  CHART.foot - ((CHART.foot - CHART.top) * (Math.min(CHART.high, Math.max(CHART.low, c)) - CHART.low)) / 70;

/** The skin's temperature over the nine minutes in all four places, the mark of 44 °C, and the clock's time now. */
export function SkinChart({ setup, shown, run }: { setup: Setup; shown: SaunaFigures; run: Course }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.sauna.${key}`);
  const s = (key: string, n: number) => t(`experiments.sauna.play.${key}`, { n: String(n) });
  // Wood and steel hold the skin at one temperature from the first touch on.
  const [, , wood, steel] = figures({ ...setup, seconds: END_S }, run).skin_c;
  const along = (temps: readonly number[]) =>
    temps.map((c, k) => `${chartX(END_S * (k / STEPS) ** 2).toFixed(1)},${chartY(c).toFixed(1)}`).join(" ");
  const flat = (c: number) => `${CHART.left},${chartY(c).toFixed(1)} ${CHART.right},${chartY(c).toFixed(1)}`;
  const lines: Record<Medium, string> = {
    air: along(run.air_c),
    water: along(run.water_c),
    wood: flat(wood),
    steel: flat(steel),
  };
  const ticks = [
    ...SECOND_TICKS.map((n) => ({ at: n, text: s("time_s", n) })),
    ...MINUTE_TICKS.map((n) => ({ at: 60 * n, text: n === 9 ? s("time_min", n) : String(n) })),
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={w("view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[30, 60, 80, 100].map((c) => (
        <g key={c}>
          <line
            x1={CHART.left}
            y1={chartY(c)}
            x2={CHART.right}
            y2={chartY(c)}
            stroke="currentColor"
            strokeOpacity={c === CHART.low ? 1 : 0.2}
          />
          <text x={CHART.left - 6} y={chartY(c) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {c}
          </text>
        </g>
      ))}
      <line
        x1={CHART.left}
        y1={chartY(HARM_C)}
        x2={CHART.right}
        y2={chartY(HARM_C)}
        stroke={HEAT}
        strokeWidth={1.5}
        strokeDasharray="4 4"
      />
      <text
        x={CHART.left - 6}
        y={chartY(HARM_C) + 4}
        fontSize={13}
        fontWeight={700}
        textAnchor="end"
        className="fill-current"
      >
        {HARM_C}
      </text>
      <line
        x1={chartX(setup.seconds)}
        y1={CHART.top}
        x2={chartX(setup.seconds)}
        y2={CHART.foot}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      {MEDIA.map((medium, i) => (
        <g key={medium}>
          <polyline
            points={lines[medium]}
            fill="none"
            stroke={hue(HUES[medium])}
            strokeWidth={2.5}
            strokeDasharray={DASHES[medium]}
          />
          <circle
            cx={chartX(setup.seconds)}
            cy={chartY(shown.skin_c[i])}
            r={4}
            fill={hue(HUES[medium])}
            stroke="currentColor"
          />
          <line
            x1={ROWS[medium][0]}
            y1={ROWS[medium][1] - 4}
            x2={ROWS[medium][0] + 24}
            y2={ROWS[medium][1] - 4}
            stroke={hue(HUES[medium])}
            strokeWidth={3}
            strokeDasharray={DASHES[medium]}
          />
          <text x={ROWS[medium][0] + 31} y={ROWS[medium][1]} fontSize={13} className="fill-current">
            {w(`chart.${medium}`)}
          </text>
        </g>
      ))}
      {ticks.map(({ at, text }) => (
        <g key={at}>
          <line x1={chartX(at)} y1={CHART.foot} x2={chartX(at)} y2={CHART.foot + 5} stroke="currentColor" />
          <text
            x={at === END_S ? CHART.right + 6 : chartX(at)}
            y={CHART.foot + 19}
            fontSize={13}
            textAnchor={at === END_S ? "end" : "middle"}
            className="fill-current"
          >
            {text}
          </text>
        </g>
      ))}
      <text x={191} y={CHART.height - 10} fontSize={13} textAnchor="middle" className="fill-current">
        {w("chart.axis_x")}
      </text>
    </svg>
  );
}

const FLOW = { width: 360, height: 262, zero: 156, per_w: 0.32, wide: 40 } as const;
const GROUPS = [
  { key: "before", at: 14, seconds: 0 },
  { key: "after", at: 194, seconds: POUR_S },
] as const;
const WAYS = [
  { key: "air", hue: 0 },
  { key: "walls", hue: 1 },
  { key: "water", hue: WATER_HUE },
] as const;
/** The page's sauna with one ladle, at the moment it is poured. */
const POURED: Setup = { air_c: 90, humidity_pct: 10, ladles: 1, water_c: 60, seconds: POUR_S };

/** What the air at 90 °C brings the skin just before a ladle of water and just after it: the same thermometer, another flow of heat. */
export function FlowView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, values?: Record<string, string>) => t(`experiments.sauna.flow.${key}`, values);
  const n = (value: number) => formatNumber(value, 0, locale);
  const [skin] = figures(POURED, course(POURED)).skin_c;
  return (
    <svg
      viewBox={`0 0 ${FLOW.width} ${FLOW.height}`}
      role="img"
      aria-label={t("experiments.sauna.view_flow")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {GROUPS.map(({ key, at, seconds }) => {
        const flow = airFlow(POURED.air_c, vapourKpa(POURED, seconds), skin);
        const sum = flow.air + flow.walls + flow.water;
        return (
          <g key={key}>
            <text x={at + 76} y={19} fontSize={13} textAnchor="middle" className="fill-current">
              {w(key)}
            </text>
            <text x={at + 76} y={38} fontSize={14} fontWeight={700} textAnchor="middle" className="fill-current">
              {`${n(sum)}\u00a0W/m²`}
            </text>
            {WAYS.map((way, i) => {
              const value = flow[way.key];
              const height = Math.abs(value) * FLOW.per_w;
              const left = at + 8 + 48 * i;
              return (
                <g key={way.key}>
                  <rect
                    x={left}
                    y={value > 0 ? FLOW.zero - height : FLOW.zero}
                    width={FLOW.wide}
                    height={height}
                    fill={hue(way.hue)}
                  />
                  <text
                    x={left + FLOW.wide / 2}
                    y={value > 0 ? FLOW.zero - height - 5 : FLOW.zero - 5}
                    fontSize={13}
                    fontWeight={600}
                    textAnchor="middle"
                    className="fill-current"
                  >
                    {n(value)}
                  </text>
                </g>
              );
            })}
            <line x1={at} y1={FLOW.zero} x2={at + 152} y2={FLOW.zero} stroke="currentColor" />
          </g>
        );
      })}
      {WAYS.map((way, i) => (
        <g key={way.key}>
          <rect x={14} y={201 + 19 * i} width={18} height={12} fill={hue(way.hue)} />
          <text x={40} y={212 + 19 * i} fontSize={13} className="fill-current">
            {w(way.key)}
          </text>
        </g>
      ))}
    </svg>
  );
}
