/**
 * The drawings of the page of the slope after the rain: `SceneView` (a piece of the slope, the water in its soil, and pull and hold as
 * bars), `FactorChart` (hold over pull through the fortnight) and `WaterChart` (hold over pull against the water in the soil); and
 * how a factor is written (`factorText`).
 *
 * Apart from `landslide-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `landslide-sections.tsx` the text. Every number drawn is the port's (`simulate/landslide.ts`); how far the soil slides is not.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  END_DAYS,
  levelM,
  moment,
  RAIN_DAYS,
  RAIN_MM,
  type Moment,
  type Setup,
  type SlopeFigures,
} from "./simulate/landslide";
import { STAGE, VIEW_FRAME } from "./stage";

/** Soil, rock, water, and what grows: the same in both themes. */
const SOIL = "rgb(150 112 74)";
const ROCK = "rgb(128 132 140)";
const WATER = "rgb(58 134 202)";
const GREEN = "rgb(74 146 82)";
const PULL = "rgb(222 98 48)";

/** The page's words and the language numbers are written in. */
export function useSlopeWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, values: Record<string, string> = {}) => t(`experiments.landslide.${key}`, values);
  return { say, locale };
}

/** Hold over pull with two digits; just short of one it reads 0.99, never 1.00. */
export const factorText = (factor: number, locale: string) =>
  formatNumber(factor < 1 ? Math.min(factor, 0.99) : factor, 2, locale);

/** The scene's scale, units a metre, and its middle; the rock's half width and half drop at most. */
const PER_M = 26;
const MIDDLE = { x: 200, y: 181 } as const;
const HALF = { wide: 170, drop: 68 } as const;
const FOOT = 302;
/** How far to the right the soil has gone when it lies still again, units. */
const SLIPPED = 26;

type Point = readonly [number, number];
const points = (list: readonly Point[]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** Where the piece of slope lies in the drawing: the rock's line, and how deep the soil is. */
function layout(setup: Setup) {
  const fall = Math.tan((setup.slope_deg * Math.PI) / 180);
  const wide = Math.min(HALF.wide, HALF.drop / fall);
  const deep = setup.soil_m * PER_M;
  const bed = (x: number) => MIDDLE.y + deep / 2 + (x - MIDDLE.x) * fall;
  return { fall, deep, bed, left: MIDDLE.x - wide, right: MIDDLE.x + wide };
}
type Layout = ReturnType<typeof layout>;

/** A layer from the rock's line up, `high` units thick. */
const band = ({ bed, left, right }: Layout, high: number): Point[] => [
  [left, bed(left)],
  [right, bed(right)],
  [right, bed(right) - high],
  [left, bed(left) - high],
];

const SHRUBS = [0.3, 0.55, 0.8] as const;

/** Shrubs whose roots reach through the soil into the rock's cracks: the more they add, the thicker. */
function Shrubs({ place, kpa }: { place: Layout; kpa: number }) {
  const width = 1 + kpa / 5;
  return (
    <g data-testid="roots" stroke={GREEN} strokeWidth={width} fill="none" strokeLinecap="round">
      {SHRUBS.map((share) => {
        const x = place.left + share * (place.right - place.left);
        const top = place.bed(x) - place.deep;
        const down = place.deep + 3;
        return (
          <g key={share}>
            <path d={`M${x} ${top - 7}V${top + down}M${x} ${top}l-7 ${0.8 * down}M${x} ${top}l7 ${0.95 * down}`} />
            <circle cx={x} cy={top - 11} r={7} fill={GREEN} stroke="none" />
          </g>
        );
      })}
    </g>
  );
}

/** Rain above the ground, the denser the more falls a day. */
function Rain({ place, mm }: { place: Layout; mm: number }) {
  const count = Math.ceil((60 * mm) / RAIN_MM[1]);
  const strokes = Array.from({ length: count }, (_, i) => {
    const x = place.left + ((i * 0.618 + 0.1) % 1) * (place.right - place.left);
    return { x, y: place.bed(x) - place.deep - 28 - ((i * 17) % 34) };
  }).filter(({ x, y }) => y > (x > 170 ? 112 : 74));
  return (
    <g stroke={WATER} strokeWidth={1.6} strokeLinecap="round" data-testid="rain">
      {strokes.map(({ x, y }) => (
        <line key={x} x1={x} y1={y} x2={x} y2={y + 9} />
      ))}
    </g>
  );
}

/** Pull and hold as bars to one scale; the dashed frame is what held before the rain. */
function Bars({ now, dry, roots }: { now: Moment; dry: Moment; roots: number }) {
  const { say, locale } = useSlopeWords();
  const start = 168;
  const scale = 222 / Math.max(dry.hold_kpa, now.pull_kpa);
  const row = (key: "pull" | "hold", kpa: number, y: number) => (
    <text x={8} y={y} fontSize={12} fontWeight={600} className="fill-current">
      {say(`scene.${key}`, { kpa: formatNumber(kpa, 1, locale) })}
    </text>
  );
  return (
    <g>
      {row("pull", now.pull_kpa, 21)}
      <rect x={start} y={10} width={now.pull_kpa * scale} height={14} fill={PULL} />
      {row("hold", now.hold_kpa, 43)}
      <rect x={start} y={32} width={roots * scale} height={14} fill={GREEN} />
      <rect x={start + roots * scale} y={32} width={(now.hold_kpa - roots) * scale} height={14} fill={SOIL} />
      <rect
        x={start}
        y={32}
        width={dry.hold_kpa * scale}
        height={14}
        fill="none"
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <text x={8} y={64} fontSize={12} className="fill-current">
        {say("scene.carried", { percent: formatNumber(100 * now.carried, 0, locale) })}
      </text>
    </g>
  );
}

/** A piece of the slope on a day; `slip` is how much of its slide the soil has behind it, naught to one. */
export function SceneView({ setup, day, now, slip }: { setup: Setup; day: number; now: Moment; slip: number }) {
  const { say, locale } = useSlopeWords();
  const place = layout(setup);
  const raining = day < RAIN_DAYS && setup.rain_mm > 0;
  const by = slip * SLIPPED;
  return (
    <svg viewBox="0 0 400 310" role="img" aria-label={say("view_scene")} className={`${VIEW_FRAME} ${STAGE.wide}`}>
      <defs>
        <clipPath id="landslide-piece">
          <rect x={place.left} y={66} width={place.right - place.left} height={FOOT - 66} />
        </clipPath>
      </defs>
      <Bars now={now} dry={moment(setup, 0)} roots={setup.cohesion_kpa} />
      {raining && <Rain place={place} mm={setup.rain_mm} />}
      <polygon
        points={points([
          [place.left, place.bed(place.left)],
          [place.right, place.bed(place.right)],
          [place.right, FOOT],
          [place.left, FOOT],
        ])}
        fill={ROCK}
      />
      {slip > 0 && (
        <polygon points={points(band(place, place.deep))} fill="none" stroke="currentColor" strokeDasharray="4 3" />
      )}
      <g clipPath="url(#landslide-piece)">
        <g data-testid="soil" data-slid={slip > 0} transform={`translate(${by} ${by * place.fall})`}>
          <polygon points={points(band(place, place.deep))} fill={SOIL} />
          <polygon points={points(band(place, now.level_m * PER_M))} fill={WATER} />
          {setup.cohesion_kpa > 0 && <Shrubs place={place} kpa={setup.cohesion_kpa} />}
        </g>
      </g>
      <g className="fill-current" textAnchor="end" fontSize={12}>
        <text x={392} y={84} fontWeight={600}>
          {say(raining ? "scene.day_rain" : "scene.day", { day: formatNumber(day, 1, locale) })}
        </text>
        <text x={392} y={101}>
          {say("scene.level", { level: formatNumber(now.level_m, 2, locale) })}
        </text>
      </g>
    </svg>
  );
}

/** The charts' frame in their own units. */
const CHART = { width: 330, height: 216, left: 42, right: 312, top: 58, base: 174 } as const;
const across = (share: number) => CHART.left + share * (CHART.right - CHART.left);
const up = (share: number) => CHART.base - share * (CHART.base - CHART.top);
/** The top of the scale for hold over pull: two, or the next whole number above the dry slope's. */
const topOf = (dry: number) => Math.max(2, Math.ceil(dry));

/** Both axes with their figures, the line at one where hold and pull are equal, and what stands along each. */
function Axes({ xs, top, along }: { xs: readonly { at: number; name: string }[]; top: number; along: string }) {
  const { say, locale } = useSlopeWords();
  return (
    <g className="fill-current" fontSize={11}>
      <text x={8} y={46}>
        {say("chart.up")}
      </text>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={up(1 / top)} x2={CHART.right} y2={up(1 / top)} stroke={PULL} strokeDasharray="2 3" />
      {/* On a tall scale naught and one would stand on each other. */}
      {(top > 6 ? [1, top] : [0, 1, top]).map((value) => (
        <text key={value} x={CHART.left - 5} y={up(value / top) + 4} textAnchor="end">
          {formatNumber(value, 0, locale)}
        </text>
      ))}
      {xs.map(({ at, name }) => (
        <text key={at} x={across(at)} y={CHART.base + 15} textAnchor="middle">
          {name}
        </text>
      ))}
      <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 33} textAnchor="middle">
        {along}
      </text>
    </g>
  );
}

/** A line's name above the chart, beside a piece of it. */
function Key({ row, name, colour, dash }: { row: number; name: string; colour: string; dash?: string }) {
  const y = 12 + 15 * row;
  return (
    <g>
      <line x1={10} y1={y} x2={30} y2={y} stroke={colour} strokeWidth={2.5} strokeDasharray={dash} />
      <text x={36} y={y + 4} fontSize={11} className="fill-current">
        {name}
      </text>
    </g>
  );
}

const SAMPLES = 70;

/** Hold over pull through the fortnight, until the soil slides; the dot is now, the blue band the days of rain. */
export function FactorChart({ setup, f, day }: { setup: Setup; f: SlopeFigures; day: number }) {
  const { say, locale } = useSlopeWords();
  const hue = useChartHue();
  const top = topOf(f.dry);
  const end = f.slide_day ?? END_DAYS;
  const at = (d: number): Point => [across(d / END_DAYS), up(moment(setup, levelM(setup, d)).factor / top)];
  const line = Array.from({ length: SAMPLES + 1 }, (_, i) => at((end * i) / SAMPLES));
  const [x, y] = at(Math.min(day, end));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={say("view_factor")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Key row={0} name={say("chart.factor")} colour={hue(0)} />
      <Key row={1} name={say("chart.even")} colour={PULL} dash="2 3" />
      {setup.rain_mm > 0 && (
        <rect
          x={CHART.left}
          y={CHART.top}
          width={across(RAIN_DAYS / END_DAYS) - CHART.left}
          height={CHART.base - CHART.top}
          fill={WATER}
          opacity={0.16}
        />
      )}
      <Axes
        xs={[0, RAIN_DAYS, END_DAYS].map((d) => ({ at: d / END_DAYS, name: formatNumber(d, 0, locale) }))}
        top={top}
        along={say("chart.days")}
      />
      <polyline points={points(line)} fill="none" stroke={hue(0)} strokeWidth={2.5} />
      <circle cx={x} cy={y} r={4.5} fill={hue(0)} stroke="currentColor" />
    </svg>
  );
}

/** Hold over pull against the water in the soil: as it is, and if the water did not press; the dot is where it slides. */
export function WaterChart({ setup, f }: { setup: Setup; f: SlopeFigures }) {
  const { say, locale } = useSlopeWords();
  const hue = useChartHue();
  const top = topOf(f.dry);
  const slides = f.critical_m === null || f.critical_m === 0 ? null : f.critical_m / setup.soil_m;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={say("view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Key row={0} name={say("chart.presses")} colour={hue(0)} />
      <Key row={1} name={say("chart.weighs")} colour={hue(1)} dash="6 3" />
      <Axes
        xs={[0, 50, 100].map((percent) => ({ at: percent / 100, name: formatNumber(percent, 0, locale) }))}
        top={top}
        along={say("chart.water")}
      />
      <polyline
        points={points([
          [across(0), up(f.dry / top)],
          [across(1), up(f.dry / top)],
        ])}
        fill="none"
        stroke={hue(1)}
        strokeWidth={2.5}
        strokeDasharray="6 3"
      />
      <polyline
        points={points([
          [across(0), up(f.dry / top)],
          [across(1), up(f.full / top)],
        ])}
        fill="none"
        stroke={hue(0)}
        strokeWidth={2.5}
      />
      {slides !== null && <circle cx={across(slides)} cy={up(1 / top)} r={4.5} fill={hue(0)} stroke="currentColor" />}
    </svg>
  );
}
