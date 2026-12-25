/**
 * The drawings of the dune's page: `ChaseView`, `SpeedChart`, `SlicesView`.
 *
 * Apart from `dunes-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `dunes-sections.tsx` the text below it. Every number drawn is the port's (`simulate/dunes.ts`).
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  crossing,
  figures,
  FINKEL,
  GAP_M,
  grain,
  HASTENRATH,
  HORNS,
  length,
  slices,
  slip,
  speed,
  width,
  type Chase,
  type Wind,
} from "./simulate/dunes";
import { STAGE, VIEW_FRAME } from "./stage";

/** Which of the two dunes is cut open. */
export type Which = "rear" | "front";

/** How many years go by in a second of the drawing. */
export const YEARS_PER_SECOND = 0.4;

const HUES: Record<Which, number> = { rear: 0, front: 1 };
const GRAIN_HUE = 2;

const SCENE = { width: 600, height: 346 } as const;
/** From above: the strip's ends, its middle line, the greatest width of a dune, px, and the line of the marks. */
const PLAN = { left: 12, right: 588, middle: 98, tall: 124, marks: 172 } as const;
/** Cut open: where the back's foot stands, the dune's length, the ground's line, px; where the figure stands. */
const CUT = { left: 24, long: 500, ground: 330, person: 562 } as const;
/** The marks on the ground of the section, and the layers a dune's length holds. */
const EVERY_M = 5;
const LAYERS = 10;
const PERSON_M = 1.7;
/** The marked grains' levels, as shares of the height. */
const LEVELS = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9] as const;
/** A grain's way over the crest: how long it is drawn, s, or which part of its round at most; its hops, and their height. */
const FLIGHT = { seconds: 0.9, part: 0.4, back: 0.75, hops: 3, high: 7 } as const;

const p1 = (v: number) => v.toFixed(1);

/** A dune from above, its back's foot at `x`: the outline, and its steep front between the crest's line and the hollow. */
function Crescent({ x, height, scale, which }: { x: number; height: number; scale: number; which: Which }) {
  const hue = useChartHue();
  const [long, horn, half] = [length(height) * scale, HORNS * height * scale, (width(height) * scale) / 2];
  const at = (dx: number, dy: number) => `${p1(x + dx)},${p1(PLAN.middle + dy * half)}`;
  const tip = long + horn;
  /** From the upper horn round to the lower one, `on` px from the foot at the middle. */
  const hollow = (on: number) =>
    `C${at(on + 0.45 * horn, -0.72)} ${at(on, -0.42)} ${at(on, 0)} C${at(on, 0.42)} ${at(on + 0.45 * horn, 0.72)} ${at(tip, 0.8)}`;
  const brink = long - slip(height) * scale;
  return (
    <g>
      <path
        d={`M${at(0, 0)} C${at(0, -0.55)} ${at(0.35 * long, -1)} ${at(0.85 * long, -1)} C${at(long + 0.2 * horn, -1)} ${at(long + 0.7 * horn, -0.92)} ${at(tip, -0.8)} ${hollow(long)} C${at(long + 0.7 * horn, 0.92)} ${at(long + 0.2 * horn, 1)} ${at(0.85 * long, 1)} C${at(0.35 * long, 1)} ${at(0, 0.55)} ${at(0, 0)} Z`}
        fill={hue(HUES[which])}
        fillOpacity={0.3}
        stroke={hue(HUES[which])}
      />
      <path d={`M${at(tip, -0.8)} ${hollow(brink)}`} fill="none" stroke={hue(HUES[which])} strokeWidth={2} />
    </g>
  );
}

/** The marks along the ground: how far apart, m, so that their numbers keep clear of one another. */
const markStep = (span: number) => (span > 700 ? 200 : span > 300 ? 100 : span > 150 ? 50 : 20);

/** Both dunes from above, on the ground; once the front one has come to the edge, the picture goes along with it. */
function Plan({ chase, years }: { chase: Chase; years: number }) {
  const locale = useLocale();
  const reach = (height: number) => length(height) + HORNS * height;
  const frontFrom = reach(chase.rear_m) + GAP_M;
  const wide = PLAN.right - PLAN.left;
  const scale = Math.min(
    wide / (1.12 * (frontFrom + reach(chase.front_m))),
    PLAN.tall / width(Math.max(chase.rear_m, chase.front_m)),
  );
  const span = wide / scale;
  const rear = speed(chase.wind, chase.rear_m) * years;
  const front = frontFrom + speed(chase.wind, chase.front_m) * years;
  const camera = Math.max(0, front + reach(chase.front_m) - 0.98 * span);
  const x = (metres: number) => PLAN.left + (metres - camera) * scale;
  const step = markStep(span);
  const first = Math.ceil((camera + 0.04 * span) / step);
  const marks = Array.from({ length: Math.floor((camera + 0.96 * span) / step) - first + 1 }, (_, k) => first + k);
  return (
    <g>
      <Crescent x={x(front)} height={chase.front_m} scale={scale} which="front" />
      {x(rear + reach(chase.rear_m)) > 0 && <Crescent x={x(rear)} height={chase.rear_m} scale={scale} which="rear" />}
      <line x1={PLAN.left} y1={PLAN.marks} x2={PLAN.right} y2={PLAN.marks} stroke="currentColor" strokeOpacity={0.6} />
      {marks.map((mark) => (
        <g key={mark}>
          <line x1={x(mark * step)} y1={PLAN.marks} x2={x(mark * step)} y2={PLAN.marks + 5} stroke="currentColor" />
          <text x={x(mark * step)} y={PLAN.marks + 18} fontSize={13} textAnchor="middle" className="fill-current">
            {`${formatNumber(mark * step, 0, locale)} m`}
          </text>
        </g>
      ))}
    </g>
  );
}

/** Where a marked grain is drawn: at rest in the dune, or for a moment on its way over the crest; m from the back's foot, m
 *  above the ground, and px above the surface. */
function placed(height: number, level: number, travelled: number, pace: number): [number, number, number] {
  const [x, since] = grain(height, level, travelled);
  const round = length(height) - level * slip(height) - crossing(height, level);
  const flight = Math.min(FLIGHT.seconds * pace, FLIGHT.part * round);
  // Not yet moved since the start, or arrived: it lies still.
  if (since > travelled || since >= flight) return [x, level * height, 0];
  const way = since / flight;
  if (way < FLIGHT.back) {
    const part = way / FLIGHT.back;
    const up = level + (1 - level) * part;
    return [crossing(height, up), up * height, FLIGHT.high * Math.abs(Math.sin(FLIGHT.hops * Math.PI * part))];
  }
  const down = ((way - FLIGHT.back) / (1 - FLIGHT.back)) * (1 - level);
  return [length(height) - (1 - down) * slip(height), (1 - down) * height, 0];
}

/** One dune cut open along the wind; the picture walks with it, so the ground and the layers drift backwards. */
function Section({ chase, years, look }: { chase: Chase; years: number; look: Which }) {
  const clip = useId();
  const hue = useChartHue();
  const height = look === "rear" ? chase.rear_m : chase.front_m;
  const pace = speed(chase.wind, height);
  const travelled = pace * years;
  const long = length(height);
  const scale = CUT.long / long;
  const x = (metres: number) => CUT.left + metres * scale;
  const y = (metres: number) => CUT.ground - metres * scale;
  const back = Array.from({ length: 25 }, (_, k) => `${p1(x(crossing(height, k / 24)))},${p1(y((height * k) / 24))}`);
  const outline = `M${back.join(" L")} L${p1(x(long))},${CUT.ground} Z`;
  const layer = long / LAYERS;
  const ticks = Math.ceil(SCENE.width / (EVERY_M * scale)) + 1;
  const color = hue(HUES[look]);
  const head = PERSON_M * scale * 0.13;
  return (
    <g>
      <clipPath id={clip}>
        <path d={outline} />
      </clipPath>
      <path d={outline} fill={color} fillOpacity={0.22} stroke={color} strokeWidth={1.5} strokeLinejoin="round" />
      <g clipPath={`url(#${clip})`} stroke={color} strokeOpacity={0.75}>
        {Array.from({ length: LAYERS + 1 }, (_, k) => {
          const brink = long - slip(height) - (travelled % layer) - k * layer;
          return <line key={k} x1={x(brink)} y1={y(height)} x2={x(brink + slip(height))} y2={CUT.ground} />;
        })}
      </g>
      {LEVELS.map((level) => {
        const [along, up, hop] = placed(height, level, travelled, pace * YEARS_PER_SECOND);
        return <circle key={level} cx={p1(x(along))} cy={p1(y(up) - hop)} r={3.6} fill={hue(GRAIN_HUE)} />;
      })}
      <line x1={0} y1={CUT.ground} x2={SCENE.width} y2={CUT.ground} stroke="currentColor" />
      {Array.from({ length: ticks }, (_, k) => {
        const tick = (k * EVERY_M - (travelled % EVERY_M)) * scale;
        return <line key={k} x1={tick} y1={CUT.ground} x2={tick} y2={CUT.ground + 6} stroke="currentColor" />;
      })}
      <g stroke="currentColor" strokeWidth={Math.max(1.6, head)} strokeLinecap="round">
        <line x1={CUT.person} y1={CUT.ground - 1} x2={CUT.person} y2={y(PERSON_M) + 2.4 * head} />
        <circle cx={CUT.person} cy={y(PERSON_M) + head} r={head} fill="currentColor" stroke="none" />
      </g>
    </g>
  );
}

/** The two dunes from above and one of them cut open, `years` after the start. */
export function ChaseView({ chase, years, look }: { chase: Chase; years: number; look: Which }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(chase);
  const w = (key: string, o?: Record<string, string>) => t(`experiments.dunes.scene.${key}`, o);
  const pace = (value: number) => ({ speed: formatNumber(value, 1, locale) });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.dunes.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Plan chase={chase} years={years} />
      <Section chase={chase} years={years} look={look} />
      <text x={12} y={23} fontSize={16} fontWeight={600} fill={hue(HUES.rear)}>
        {w("rear", pace(shown.rear_speed))}
      </text>
      <text x={588} y={23} fontSize={16} fontWeight={600} textAnchor="end" fill={hue(HUES.front)}>
        {w("front", pace(shown.front_speed))}
      </text>
      <text x={12} y={216} fontSize={15} className="fill-current">
        {w(`cut_${look}`)}
      </text>
      <text x={588} y={216} fontSize={15} textAnchor="end" className="fill-current">
        {w("years", { years: formatNumber(years, 1, locale) })}
      </text>
      <g stroke="currentColor" strokeWidth={1.6} fill="none">
        <path d="M12,244 h52 m-7,-5 l7,5 l-7,5" />
      </g>
      <text x={72} y={249} fontSize={14} className="fill-current">
        {w("wind")}
      </text>
    </svg>
  );
}

/** The chart: its frame, px, its axes' ends and marks. */
const CHART = { width: 320, height: 240, left: 28, right: 310, top: 42, base: 204 } as const;
const AXES = { x: 16, y: 36, ticksX: [0, 5, 10, 15], ticksY: [0, 10, 20, 30] } as const;
/** The heights, m, between which the curves are drawn. */
const DRAWN = { from: 1, to: 15 } as const;
const POINTS: Record<Wind, typeof FINKEL> = { finkel: FINKEL, hastenrath: HASTENRATH };
/** The lowest and the highest dunes of a count, m: beyond them its curve is dashed. */
const measured = (wind: Wind) => {
  const heights = POINTS[wind].map(([height]) => height);
  return { from: Math.min(...heights), to: Math.max(...heights) };
};
const WIND_HUES: Record<Wind, number> = { finkel: 0, hastenrath: 1 };

/** Speed against height, measured and by the formula, for the two counts of years; dashed outside each count's own heights. */
export function SpeedChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (height: number) => CHART.left + (height / AXES.x) * (CHART.right - CHART.left);
  const y = (pace: number) => CHART.base - (pace / AXES.y) * (CHART.base - CHART.top);
  const curve = (wind: Wind, from: number, to: number) =>
    Array.from({ length: 41 }, (_, k) => {
      const height = from + ((to - from) * k) / 40;
      return `${p1(x(height))},${p1(y(speed(wind, height)))}`;
    }).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.dunes.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {(["finkel", "hastenrath"] as const).map((wind, k) => (
        <g key={wind} stroke={hue(WIND_HUES[wind])} fill="none" strokeWidth={1.8}>
          <polyline points={curve(wind, measured(wind).from, measured(wind).to)} />
          <polyline points={curve(wind, DRAWN.from, measured(wind).from)} strokeDasharray="5 4" />
          <polyline points={curve(wind, measured(wind).to, DRAWN.to)} strokeDasharray="5 4" />
          <g fill={hue(WIND_HUES[wind])} stroke="none">
            {POINTS[wind].map(([height, pace]) => (
              <circle key={`${height} ${pace}`} cx={p1(x(height))} cy={p1(y(pace))} r={2.8} />
            ))}
            <circle cx={184} cy={11 + 14 * k} r={2.8} />
            <text x={192} y={14.5 + 14 * k} fontSize={10} fontWeight={600}>
              {t(`experiments.dunes.play.${wind}`)}
            </text>
          </g>
        </g>
      ))}
      <text x={6} y={32} fontSize={10} className="fill-current">
        {t("experiments.dunes.chart.axis")}
      </text>
      {AXES.ticksY.map((pace) => (
        <text key={pace} x={CHART.left - 5} y={y(pace) + 3} fontSize={10} textAnchor="end" className="fill-current">
          {formatNumber(pace, 0, locale)}
        </text>
      ))}
      {AXES.ticksX.map((height) => (
        <text key={height} x={x(height)} y={CHART.base + 13} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(height, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 8} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.dunes.chart.foot")}
      </text>
    </svg>
  );
}

/** The cone from above, whole and after nine months: px a metre, the two middles, and how thick a slice is drawn. */
const CONE = {
  width: 340,
  height: 142,
  scale: 5.2,
  start: 56,
  later: 164,
  middle: 82,
  thick: 3.8,
  years: 0.75,
} as const;

/** A cone of sand cut into slices along the wind, each going at the speed of its own height: it becomes a crescent. */
export function SlicesView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.dunes.cone.${key}`);
  const bars = (years: number, middle: number) =>
    slices(years).map(([aside, from, to]) => (
      <line
        key={aside}
        x1={middle + from * CONE.scale}
        x2={middle + to * CONE.scale}
        y1={CONE.middle + aside * CONE.scale}
        y2={CONE.middle + aside * CONE.scale}
      />
    ));
  return (
    <svg
      viewBox={`0 0 ${CONE.width} ${CONE.height}`}
      role="img"
      aria-label={t("experiments.dunes.view_cone")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle
        cx={CONE.later}
        cy={CONE.middle}
        r={slices(0)[(slices(0).length - 1) / 2][2] * CONE.scale}
        fill="none"
        stroke="currentColor"
        strokeDasharray="4 4"
        strokeOpacity={0.6}
      />
      <g stroke={hue(HUES.front)} strokeWidth={CONE.thick}>
        {bars(0, CONE.start)}
        {bars(CONE.years, CONE.later)}
      </g>
      <text x={8} y={20} fontSize={11} className="fill-current">
        {w("start")}
      </text>
      <text x={332} y={20} fontSize={11} textAnchor="end" className="fill-current">
        {w("later")}
      </text>
    </svg>
  );
}
