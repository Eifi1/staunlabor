/**
 * The drawings of the snow's page: `SnowView`, `SinkChart`, `MeasuredChart`, `LadderChart`, and how a depth is written.
 *
 * Apart from `snowshoe-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `snowshoe-sections.tsx` the text below it. Every number drawn is the port's (`simulate/snowshoe.ts`); the walkers'
 * bodies are only drawn, to the scale of the snow.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  HARE,
  HEAVY_KPA,
  KPA,
  LOADS,
  MEASURED,
  SNOWSHOES,
  carries,
  sinkCm,
  type SnowshoeFigures,
  type Walk,
  type Walker,
} from "./simulate/snowshoe";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

/** A depth's digits: millimetres only below ten centimetres. */
export const cmDigits = (cm: number) => (cm < 10 ? 1 : 0);

export function cmText(cm: number, locale: string): string {
  return `${formatNumber(cm, cmDigits(cm), locale)}${NBSP}cm`;
}

/** The view in its own units: the ground, how many of them a metre is, and where the walker and the hare stand. */
const SCENE = { width: 520, height: 360, ground: 344, per: 90, walker: 185, hare: 430 } as const;

/** A body on four legs, m: its legs, from hind to front foot, the trunk's thickness, a foot, the head over the back, ears, antlers. */
interface Body {
  leg: number;
  long: number;
  thick: number;
  foot: number;
  head: number;
  ears: number;
  antlers: number;
}

const HARE_BODY: Body = { leg: 0.14, long: 0.26, thick: 0.17, foot: 0.1, head: 0.1, ears: 0.13, antlers: 0 };
const BODIES: Readonly<Record<Exclude<Walker, "person">, Body>> = {
  lynx: { leg: 0.45, long: 0.55, thick: 0.24, foot: 0.09, head: 0.16, ears: 0.07, antlers: 0 },
  coyote: { leg: 0.44, long: 0.62, thick: 0.21, foot: 0.07, head: 0.2, ears: 0.07, antlers: 0 },
  wolf: { leg: 0.66, long: 0.85, thick: 0.3, foot: 0.11, head: 0.22, ears: 0.08, antlers: 0 },
  caribou: { leg: 0.85, long: 1.05, thick: 0.42, foot: 0.13, head: 0.3, ears: 0.06, antlers: 0.5 },
  deer: { leg: 0.8, long: 0.85, thick: 0.34, foot: 0.07, head: 0.42, ears: 0.1, antlers: 0.28 },
  moose: { leg: 1.2, long: 1.35, thick: 0.6, foot: 0.14, head: 0.2, ears: 0.1, antlers: 0.35 },
};
/** The person's shoe, m; a sole `k` times as large is drawn √k times as long. */
const SHOE = 0.28;

/** Where the soles are, each its middle and its length, in the drawing's units. */
function solesOf(middle: number, body: Body | null, sole: number): [number, number][] {
  const per = SCENE.per * Math.sqrt(sole);
  if (!body) return [[middle, per * SHOE]];
  const half = (SCENE.per * body.long) / 2;
  return [
    [middle - half, per * body.foot],
    [middle + half, per * body.foot],
  ];
}

function Animal({ middle, y, body }: { middle: number; y: number; body: Body }) {
  const u = SCENE.per;
  const half = (u * body.long) / 2;
  const back = y - u * body.leg;
  const [rx, ry] = [half * 1.18, (u * body.thick) / 2];
  const neck: [number, number] = [middle + half * 0.95, back - ry * 0.4];
  const head: [number, number] = [middle + half * 1.35, back - ry * 0.6 - u * body.head];
  const size = u * (0.05 + 0.18 * body.thick);
  const antlers = u * body.antlers;
  const thick = Math.max(3, u * body.thick * 0.22);
  // A leg's round end stands on the sole, not through it into the snow.
  const foot = y - thick / 2;
  return (
    <g stroke="currentColor" fill="currentColor" strokeLinecap="round">
      <path
        d={`M${middle - half},${foot} L${middle - half * 0.85},${back} M${middle + half},${foot} L${middle + half * 0.85},${back}`}
        fill="none"
        strokeWidth={thick}
      />
      <ellipse cx={middle} cy={back} rx={rx} ry={ry} />
      <path d={`M${neck.join(",")} L${head.join(",")}`} fill="none" strokeWidth={size * 1.5} />
      <ellipse cx={head[0] + size * 0.6} cy={head[1]} rx={size * 1.5} ry={size * 0.85} />
      <path
        d={`M${head.join(",")} l${-size * 0.6},${-u * body.ears} M${head.join(",")} l${size * 0.2},${-u * body.ears}`}
        fill="none"
        strokeWidth={3}
      />
      {antlers > 0 && (
        <path
          d={`M${head.join(",")} q${-antlers * 0.7},${-antlers * 0.3} ${-antlers * 0.3},${-antlers} M${head.join(",")} q${antlers * 0.5},${-antlers * 0.3} ${antlers * 0.3},${-antlers}`}
          fill="none"
          strokeWidth={2.5}
        />
      )}
    </g>
  );
}

function Person({ middle, y }: { middle: number; y: number }) {
  const u = SCENE.per;
  // The leg's round end, 5.5 high, stands on the sole, not through it into the snow.
  return (
    <g stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={`M${middle},${y - 5.5} L${middle + 3},${y - 0.42 * u} L${middle},${y - 0.85 * u}`} strokeWidth={11} />
      <path d={`M${middle},${y - 0.88 * u} V${y - 1.36 * u}`} strokeWidth={20} />
      <path d={`M${middle},${y - 1.38 * u} l12,${0.3 * u} l12,${0.2 * u}`} strokeWidth={6} />
      <circle cx={middle + 1} cy={y - 1.63 * u} r={0.12 * u} fill="currentColor" stroke="none" />
    </g>
  );
}

/** The snow cut open: undisturbed between the soles, open above them, and pressed together under them. */
function Snow({ walk, prints }: { walk: Walk; prints: { sole: [number, number]; sink: number }[] }) {
  const hue = useChartHue();
  const top = SCENE.ground - (SCENE.per * walk.depth_cm) / 100;
  const deep = SCENE.ground - top;
  const edges = prints.map(({ sole: [x, long] }) => [x - long / 2, x + long / 2]);
  const starts = [0, ...edges.map(([, right]) => right)];
  const ends = [...edges.map(([left]) => left), SCENE.width];
  const shade = (density: number) => Math.min(0.85, density / 550);
  return (
    <g fill={hue(0)}>
      {starts.map((x, k) => (
        <rect
          key={`between ${k}`}
          x={x}
          y={top}
          width={Math.max(0, ends[k] - x)}
          height={deep}
          fillOpacity={shade(walk.density)}
        />
      ))}
      {prints.map(({ sink }, k) => {
        const down = (SCENE.per * sink) / 100;
        const [left, right] = edges[k];
        return (
          <rect
            key={`pressed ${k}`}
            data-testid="pressed"
            x={left}
            y={top + down}
            width={right - left}
            height={deep - down}
            // The same snow in less room.
            fillOpacity={shade((walk.density * deep) / (deep - down))}
          />
        );
      })}
    </g>
  );
}

/** The snow from the side, cut open, the walker in it and the hare beside it, to one scale. */
export function SnowView({ walk, shown }: { walk: Walk; shown: SnowshoeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const top = SCENE.ground - (SCENE.per * walk.depth_cm) / 100;
  const body = walk.walker === "person" ? null : BODIES[walk.walker];
  const at = (cm: number) => top + (SCENE.per * cm) / 100;
  const own = solesOf(SCENE.walker, body, walk.sole).map((sole) => ({ sole, sink: shown.sink_cm }));
  const hares = solesOf(SCENE.hare, HARE_BODY, 1).map((sole) => ({ sole, sink: shown.hare_cm }));
  const label = (who: string, cm: number) => `${t(`experiments.snowshoe.who.${who}`)}: ${cmText(cm, locale)}`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.snowshoe.view_snow")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Snow walk={walk} prints={[...own, ...hares]} />
      <path d={`M0,${SCENE.ground} H${SCENE.width}`} stroke="currentColor" strokeWidth={3} />
      {body ? (
        <Animal middle={SCENE.walker} y={at(shown.sink_cm)} body={body} />
      ) : (
        <Person middle={SCENE.walker} y={at(shown.sink_cm)} />
      )}
      <Animal middle={SCENE.hare} y={at(shown.hare_cm)} body={HARE_BODY} />
      {[...own, ...hares].map(({ sole: [x, long], sink }) => (
        <path key={x} d={`M${x - long / 2},${at(sink)} h${long}`} stroke={hue(1)} strokeWidth={5} data-testid="sole" />
      ))}
      <text x={SCENE.walker} y={24} fontSize={16} textAnchor="middle" className="fill-current">
        {label(walk.walker, shown.sink_cm)}
      </text>
      <text x={SCENE.hare} y={24} fontSize={16} textAnchor="middle" className="fill-current">
        {label("hare", shown.hare_cm)}
      </text>
    </svg>
  );
}

/** The chart in its own units: the snow's density along, 50 to 400 kg/m³, the depth sunk downwards from the surface. */
const CHART = { width: 340, height: 232, left: 44, right: 326, top: 34, base: 184, from: 50, to: 400 } as const;
const SAMPLES = 70;

/** How far the walker, as a line, and the hare, dashed, sink in snow of every density; dots at the snow set. */
export function SinkChart({ walk, shown }: { walk: Walk; shown: SnowshoeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (density: number) =>
    CHART.left + ((density - CHART.from) / (CHART.to - CHART.from)) * (CHART.right - CHART.left);
  const y = (cm: number) => CHART.top + (cm / walk.depth_cm) * (CHART.base - CHART.top);
  const curve = (load: number) =>
    Array.from({ length: SAMPLES + 1 }, (_, k) => {
      const density = CHART.from + ((CHART.to - CHART.from) * k) / SAMPLES;
      return `${k ? "L" : "M"}${x(density).toFixed(2)},${y(sinkCm(load, density, walk.depth_cm)).toFixed(2)}`;
    }).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.snowshoe.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={16} fontSize={12} className="fill-current">
        {t("experiments.snowshoe.chart.sink")}
      </text>
      <path
        d={`M${CHART.left},${CHART.top} V${CHART.base} M${CHART.left},${CHART.top} H${CHART.right}`}
        stroke="currentColor"
      />
      <path d={curve(shown.load)} fill="none" stroke={hue(0)} strokeWidth={2.5} />
      <path d={curve(HARE)} fill="none" stroke={hue(1)} strokeWidth={2.5} strokeDasharray="6 4" />
      <circle cx={x(walk.density)} cy={y(shown.sink_cm)} r={5} fill={hue(0)} stroke="currentColor" />
      <circle cx={x(walk.density)} cy={y(shown.hare_cm)} r={3.5} fill={hue(1)} stroke="currentColor" />
      {[0, 0.5, 1].map((share) => (
        <text
          key={share}
          x={CHART.left - 7}
          y={y(share * walk.depth_cm) + 4}
          fontSize={12}
          textAnchor="end"
          className="fill-current"
        >
          {formatNumber(share * walk.depth_cm, walk.depth_cm % 2 && share === 0.5 ? 1 : 0, locale)}
        </text>
      ))}
      {[100, 200, 300, 400].map((density) => (
        <text
          key={density}
          x={x(density)}
          y={CHART.base + 18}
          fontSize={12}
          textAnchor="middle"
          className="fill-current"
        >
          {formatNumber(density, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 38} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.snowshoe.chart.density")}
      </text>
    </svg>
  );
}

/** The comparison in its own units: the density along, 150 to 460 kg/m³, a row for each animal. */
const ROWS = { width: 340, height: 214, left: 96, right: 326, top: 24, row: 28, from: 150, to: 460 } as const;

/** From what density on five animals hardly sink: measured, a dot on its range, and in the model, a ring. */
export function MeasuredChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (density: number) => ROWS.left + ((density - ROWS.from) / (ROWS.to - ROWS.from)) * (ROWS.right - ROWS.left);
  const animals = Object.keys(MEASURED) as (keyof typeof MEASURED)[];
  const foot = ROWS.top + ROWS.row * animals.length;
  return (
    <svg
      viewBox={`0 0 ${ROWS.width} ${ROWS.height}`}
      role="img"
      aria-label={t("experiments.snowshoe.view_measured")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {animals.map((animal, k) => {
        const [value, low, high] = MEASURED[animal];
        const middle = ROWS.top + ROWS.row * k;
        return (
          <g key={animal}>
            <text x={8} y={middle + 4} fontSize={12} className="fill-current">
              {t(`experiments.snowshoe.who.${animal}`)}
            </text>
            <path d={`M${x(low)},${middle} H${x(high)}`} stroke={hue(0)} strokeWidth={5} strokeOpacity={0.45} />
            <circle cx={x(value)} cy={middle} r={5} fill={hue(0)} />
            <circle cx={x(carries(LOADS[animal]))} cy={middle} r={7} fill="none" stroke={hue(1)} strokeWidth={2.5} />
          </g>
        );
      })}
      <path d={`M${ROWS.left},${foot - 6} H${ROWS.right}`} stroke="currentColor" />
      {[200, 300, 400].map((density) => (
        <text key={density} x={x(density)} y={foot + 12} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(density, 0, locale)}
        </text>
      ))}
      <text x={ROWS.right} y={foot + 34} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.snowshoe.chart.density")}
      </text>
    </svg>
  );
}

/** The ladder in its own units: a name and its number over each bar, the bars' length in tens of tens from 1 to 10 000 kPa. */
const LADDER = { width: 340, height: 292, left: 10, long: 320, row: 31, tens: 4 } as const;
const STEPS: readonly (readonly [string, number])[] = [
  ["hare", KPA * HARE],
  ["snowshoes", (KPA * LOADS.person) / SNOWSHOES],
  ["coyote", KPA * LOADS.coyote],
  ["person", KPA * LOADS.person],
  ["wolf", KPA * LOADS.wolf],
  ["deer", KPA * LOADS.deer],
  ["moose", KPA * LOADS.moose],
  ["elephant", HEAVY_KPA.elephant],
  ["stiletto", HEAVY_KPA.stiletto],
];

/** How hard nine feet press on the ground, every fourth of the bar ten times as hard. */
export function LadderChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${LADDER.width} ${LADDER.height}`}
      role="img"
      aria-label={t("experiments.snowshoe.view_ladder")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {STEPS.map(([who, kpa], k) => (
        <g key={who} transform={`translate(${LADDER.left} ${8 + LADDER.row * k})`}>
          <text y={11} fontSize={12} className="fill-current">
            {`${t(`experiments.snowshoe.who.${who}`)}: ${formatNumber(kpa, kpa < 10 ? 1 : 0, locale)}${NBSP}kPa`}
          </text>
          <rect
            y={16}
            width={(LADDER.long * Math.log10(kpa)) / LADDER.tens}
            height={7}
            rx={2}
            fill={hue(k < 2 ? 1 : 0)}
          />
        </g>
      ))}
    </svg>
  );
}
