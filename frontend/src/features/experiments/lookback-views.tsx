/**
 * The drawings of the telescope that looks into the past: `LookView`, the thing, the age of its light and the Earth then;
 * `WayView`, the light's way through growing space; `HorizonChart`, how far away today the things are whose light we see.
 *
 * Apart from `lookback-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `lookback-sections.tsx` the text below it. Every number drawn is the port's (`simulate/lookback.ts`).
 */

import { useMemo, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ageYr, EVENTS, figures, horizon, TARGETS, way, YEAR_S, type LookbackFigures } from "./simulate/lookback";
import { STAGE, VIEW_FRAME } from "./stage";

const LIGHT_HUE = 1;
const THING_HUE = 0;
const EARTH_HUE = 2;

/** The units a light's time or way is told in, each up to two of the next one, in years. */
const UNITS = [
  { key: "s", years: 1 / YEAR_S, below: 2 },
  { key: "min", years: 60 / YEAR_S, below: 120 },
  { key: "h", years: 3600 / YEAR_S, below: 48 },
  { key: "yr", years: 1, below: 2e6 },
  { key: "million", years: 1e6, below: 2000 },
  { key: "billion", years: 1e9, below: Infinity },
] as const;

const unitOf = (years: number) => UNITS.find((unit) => years / unit.years < unit.below) ?? UNITS[UNITS.length - 1];

/** Three figures at most, without zeros at the end. */
function short(value: number): { value: number; digits: number } {
  const rounded = value >= 100 ? Number(value.toPrecision(3)) : Number(value.toFixed(value >= 10 ? 1 : 2));
  return { value: rounded, digits: String(rounded).split(".")[1]?.length ?? 0 };
}

/** A time in years, or a way in light-years, in the unit that suits it: for a tile, and as words. */
export function useAmounts() {
  const { t } = useTranslation();
  const locale = useLocale();
  const amount = (kind: "time" | "way", years: number) => {
    const unit = unitOf(years);
    return { ...short(years / unit.years), unit: t(`experiments.lookback.units.${kind}.${unit.key}`) };
  };
  const words = (kind: "time" | "way", years: number) => {
    const { value, digits, unit } = amount(kind, years);
    return `${formatNumber(value, digits, locale)}\u00a0${unit}`;
  };
  return { amount, words };
}

/** The night the things shine in, in light and dark alike. */
const NIGHT = { sky: "#0b1020", words: "#ffffff", quiet: "#c3cbe0" };
const LOOK = { width: 400, height: 290, sky: 150, x: 82, y: 75, text: 156, left: 20, right: 380, line: 184 };

/** An ellipse of a drawn thing: its middle from the thing's, its two radii, colour, strength, turn. */
type Shape = readonly [x: number, y: number, rx: number, ry: number, fill: string, opacity: number, turn?: number];

/** Seventy stars of a heap, thinning outwards, each a golden angle on from the last. */
const HEAP: readonly Shape[] = Array.from({ length: 70 }, (_, k) => {
  const [far, turn] = [46 * (k / 70) ** 0.9, 2.399963 * k];
  return [far * Math.cos(turn), far * Math.sin(turn), 1.8, 1.8, "#ffe6b0", 0.95];
});

/** What the telescope shows, sketched: signs, not pictures, and not to one scale. */
const SHAPES: Record<(typeof TARGETS)[number][0], readonly Shape[]> = {
  moon: [
    [0, 0, 40, 40, "#d5d3cb", 1],
    [-12, -10, 11, 9, "#a9a79f", 1],
    [12, 4, 8, 7, "#a9a79f", 1],
    [-8, 18, 6, 5, "#a9a79f", 1],
  ],
  sun: [
    [0, 0, 54, 54, "#ffd45e", 0.25],
    [0, 0, 40, 40, "#ffd45e", 1],
  ],
  neptune: [
    [0, 0, 28, 28, "#5b8def", 1],
    [-6, 8, 9, 3, "#3c67c0", 1],
  ],
  alpha: [
    [-13, 5, 20, 20, "#fff1c4", 0.2],
    [-13, 5, 10, 10, "#fff1c4", 1],
    [18, -8, 7, 7, "#ffcf8a", 1],
  ],
  pleiades: [
    [0, 0, 48, 34, "#7fa8ff", 0.18],
    [-28, 4, 4, 4, "#dbe7ff", 1],
    [-10, -14, 4, 4, "#dbe7ff", 1],
    [-6, 8, 5, 5, "#dbe7ff", 1],
    [10, -4, 4, 4, "#dbe7ff", 1],
    [12, 14, 4, 4, "#dbe7ff", 1],
    [30, 2, 5, 5, "#dbe7ff", 1],
    [32, -10, 3, 3, "#dbe7ff", 1],
  ],
  orion: [
    [0, 0, 50, 36, "#e06a9b", 0.45, -20],
    [6, 4, 30, 20, "#8fd6c8", 0.5, 25],
    [2, 2, 2.5, 2.5, "#ffffff", 1],
    [9, 0, 2.5, 2.5, "#ffffff", 1],
    [6, 9, 2.5, 2.5, "#ffffff", 1],
  ],
  omega: HEAP,
  magellan: [
    [0, 0, 50, 30, "#b9c8f5", 0.3, -15],
    [-4, 2, 32, 9, "#fff0d0", 0.7, -30],
    [24, -16, 6, 5, "#e06a9b", 0.9],
  ],
  andromeda: [
    [0, 0, 60, 18, "#9fb4f0", 0.45, -30],
    [0, 0, 40, 11, "#d9d3e8", 0.6, -30],
    [0, 0, 13, 9, "#fff0c8", 1, -30],
    [22, 24, 4, 3, "#fff0c8", 0.8],
  ],
  virgo: [
    [0, 0, 46, 42, "#ffe3b0", 0.3],
    [0, 0, 26, 24, "#ffe3b0", 0.5],
    [0, 0, 9, 9, "#fff6e0", 1],
    [24, -11, 20, 2, "#a9c4ff", 1, -25],
  ],
  merger: [
    [0, 0, 42, 32, "#ffe3b0", 0.35],
    [0, 0, 12, 10, "#fff0d0", 0.9],
    [22, -14, 10, 10, "#9ecbff", 0.35],
    [22, -14, 4, 4, "#ffffff", 1],
  ],
  quasar: [
    [0, 0, 44, 1.5, "#ffffff", 0.7],
    [0, 0, 1.5, 44, "#ffffff", 0.7],
    [0, 0, 11, 11, "#ffffff", 1],
    [26, 28, 16, 2, "#a9c4ff", 0.9, 47],
  ],
  twin: [
    [0, -20, 7, 7, "#dbe7ff", 1],
    [0, 20, 7, 7, "#dbe7ff", 1],
    [2, 13, 8, 6, "#ffc98a", 0.5],
  ],
  young: [
    [0, 0, 13, 9, "#ff6a4d", 0.4, 20],
    [0, 0, 6, 4, "#ff8b66", 1, 20],
  ],
  glow: [
    [0, 0, 56, 56, "#e8863a", 1],
    [-20, -22, 18, 12, "#f6b45c", 0.8],
    [24, -8, 14, 20, "#c9602a", 0.8],
    [-14, 22, 22, 12, "#c9602a", 0.7],
    [20, 30, 16, 10, "#f6b45c", 0.8],
  ],
};

/** Where a time stands on the line from one second to the age of the universe, each step a power of ten. */
const SPAN = Math.log10(ageYr() * YEAR_S);
const lineX = (years: number) =>
  LOOK.left + (Math.log10(Math.max(1, years * YEAR_S)) / SPAN) * (LOOK.right - LOOK.left);
const TICKS = [
  { key: "s", years: 1 / YEAR_S },
  { key: "h", years: 3600 / YEAR_S },
  { key: "yr", years: 1 },
  { key: "million", years: 1e6 },
  { key: "billion", years: 1e9 },
] as const;
/** Every thing with its light arrived, and how old that light is, years. */
const ARRIVED = TARGETS.map((_, target) => figures({ target, way_pct: 100 }));
const TRAVELS = ARRIVED.map((shown) => shown.travel_yr);

/** The line of all light times: the things above it, the Earth's dates below, filled if they had come. */
function TimeLine({ target, younger }: { target: number; younger: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const at = lineX(TRAVELS[target]);
  return (
    <>
      <line x1={LOOK.left} x2={LOOK.right} y1={LOOK.line} y2={LOOK.line} stroke="currentColor" />
      <line x1={at} x2={at} y1={LOOK.sky} y2={LOOK.line} stroke="var(--text-primary)" strokeWidth={2} />
      {TRAVELS.map((years, k) => (
        <circle key={TARGETS[k][0]} cx={lineX(years)} cy={LOOK.line - 9} r={4} fill={hue(THING_HUE)} />
      ))}
      <circle cx={at} cy={LOOK.line - 9} r={7} fill={hue(THING_HUE)} stroke="var(--text-primary)" strokeWidth={2} />
      {EVENTS.map(([key, years], k) => (
        <rect
          key={key}
          x={lineX(years) - 3.5}
          y={LOOK.line + 5}
          width={7}
          height={7}
          fill={k >= younger ? hue(EARTH_HUE) : "none"}
          stroke={hue(EARTH_HUE)}
          strokeWidth={1.5}
        />
      ))}
      {TICKS.map(({ key, years }) => (
        <g key={key}>
          <line x1={lineX(years)} x2={lineX(years)} y1={LOOK.line} y2={LOOK.line + 16} stroke="currentColor" />
          <text x={lineX(years)} y={LOOK.line + 31} fontSize={13} textAnchor="middle" className="fill-current">
            {t(`experiments.lookback.ticks.${key}`)}
          </text>
        </g>
      ))}
    </>
  );
}

/** What had already happened on Earth when the light left, the latest of it, and what came next. */
function EarthThen({ younger }: { younger: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const rows = [
    { key: "already", event: younger < EVENTS.length ? EVENTS[younger][0] : null, fill: hue(EARTH_HUE) },
    { key: "not_yet", event: younger > 0 ? EVENTS[younger - 1][0] : null, fill: "none" },
  ].filter(({ event }) => event);
  return (
    <>
      <text x={LOOK.left} y={238} fontSize={14} fontWeight={600} className="fill-current">
        {t("experiments.lookback.scene.earth")}
      </text>
      {rows.map(({ key, event, fill }, k) => (
        <g key={key}>
          <rect
            x={LOOK.left}
            y={249 + 20 * k}
            width={9}
            height={9}
            fill={fill}
            stroke={hue(EARTH_HUE)}
            strokeWidth={1.5}
          />
          <text x={LOOK.left + 17} y={258 + 20 * k} fontSize={14} className="fill-current">
            {`${t(`experiments.lookback.scene.${key}`)} ${t(`experiments.lookback.events.${event}`)}`}
          </text>
        </g>
      ))}
    </>
  );
}

/** Above, the thing in the telescope and how old its light is. Below, that age among those of all fifteen things, and what
 *  had happened on Earth when the light left. A tap on the line looks at the thing nearest to it. */
export function LookView({ target, onTarget }: { target: number; onTarget?: (target: number) => void }) {
  const { t } = useTranslation();
  const { words } = useAmounts();
  const travel = TRAVELS[target];
  const { younger } = ARRIVED[target];
  const name = TARGETS[target][0];
  const pick = (event: MouseEvent<SVGSVGElement>) => {
    const at = svgPoint(event.currentTarget, event.clientX, event.clientY);
    if (!at || !onTarget || at[1] < LOOK.sky) return;
    const far = (k: number) => Math.abs(lineX(TRAVELS[k]) - at[0]);
    onTarget(TRAVELS.reduce((best, _, k) => (far(k) < far(best) ? k : best), 0));
  };
  return (
    <svg
      viewBox={`0 0 ${LOOK.width} ${LOOK.height}`}
      role="img"
      aria-label={t("experiments.lookback.view_look")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none ${onTarget ? "cursor-pointer" : ""}`}
      onClick={onTarget ? pick : undefined}
    >
      <rect width={LOOK.width} height={LOOK.sky} fill={NIGHT.sky} />
      <g transform={`translate(${LOOK.x} ${LOOK.y})`}>
        {SHAPES[name].map(([x, y, rx, ry, fill, opacity, turn = 0], k) => (
          <ellipse
            key={k}
            rx={rx}
            ry={ry}
            fill={fill}
            opacity={opacity}
            transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${turn})`}
          />
        ))}
      </g>
      <text x={LOOK.text} y={50} fontSize={15} fontWeight={600} fill={NIGHT.words}>
        {t(`experiments.lookback.targets.${name}`)}
      </text>
      <text x={LOOK.text} y={82} fontSize={14} fill={NIGHT.quiet}>
        {t("experiments.lookback.scene.age")}
      </text>
      <text x={LOOK.text} y={105} fontSize={17} fontWeight={600} fill={NIGHT.words}>
        {words("time", travel)}
      </text>
      <TimeLine target={target} younger={younger} />
      <EarthThen younger={younger} />
    </svg>
  );
}

const WAY = { width: 400, height: 300, left: 60, right: 372, top: 58, base: 250 };

/** Round marks from naught to `most`, two to five of them above it, and the digits they need. */
function marks(most: number): { at: number[]; digits: number } {
  const power = 10 ** Math.floor(Math.log10(most / 5));
  const step = [1, 2, 5, 10].map((k) => k * power).find((size) => most / size <= 5) ?? most;
  const count = Math.floor(most / step + 1e-9);
  return {
    at: Array.from({ length: count + 1 }, (_, k) => k * step),
    digits: step < 1 ? -Math.floor(Math.log10(step) + 1e-9) : 0,
  };
}

const points = (at: readonly (readonly [number, number])[]) =>
  at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** A chart's two axes with round marks: across a time, up a distance, both in the units handed in. */
function Axes({ box, across, up }: { box: typeof WAY; across: number; up: number }) {
  const locale = useLocale();
  const [times, ways] = [marks(across), marks(up)];
  const x = (value: number) => box.left + (value / across) * (box.right - box.left);
  const y = (value: number) => box.base - (value / up) * (box.base - box.top);
  return (
    <>
      <line x1={box.left} x2={box.left} y1={box.top} y2={box.base} stroke="currentColor" />
      <line x1={box.left} x2={box.right} y1={box.base} y2={box.base} stroke="currentColor" />
      {ways.at.map((value) => (
        <g key={value}>
          <line x1={box.left} x2={box.right} y1={y(value)} y2={y(value)} stroke="currentColor" opacity={0.15} />
          <text x={box.left - 6} y={y(value) + 5} fontSize={13} textAnchor="end" className="fill-current">
            {formatNumber(value, value ? ways.digits : 0, locale)}
          </text>
        </g>
      ))}
      {times.at.map((value) => (
        <g key={value}>
          <line x1={x(value)} x2={x(value)} y1={box.base} y2={box.base + 5} stroke="currentColor" />
          <text x={x(value)} y={box.base + 19} fontSize={13} textAnchor="middle" className="fill-current">
            {formatNumber(value, value ? times.digits : 0, locale)}
          </text>
        </g>
      ))}
    </>
  );
}

/** How far the light and the thing that sent it are from us, from the light's leaving to its arrival. */
export function WayView({ target, shown }: { target: number; shown: LookbackFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const drawn = useMemo(() => way(target), [target]);
  const { now, travel_yr: travel } = shown;
  const most = Math.max(shown.distance_ly, shown.farthest_ly);
  const [time, reach] = [unitOf(travel), unitOf(most)];
  const x = (years: number) => WAY.left + (years / travel) * (WAY.right - WAY.left);
  const y = (far: number) => WAY.base - (far / most) * (WAY.base - WAY.top);
  const lines = [
    { key: "light", hue: LIGHT_HUE, now: now.light_ly, at: 10, way: drawn.map((m) => m.light_ly) },
    { key: "thing", hue: THING_HUE, now: now.thing_ly, at: 170, way: drawn.map((m) => m.thing_ly) },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${WAY.width} ${WAY.height}`}
      role="img"
      aria-label={t("experiments.lookback.view_way")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {lines.map(({ key, hue: colour, at }) => (
        <g key={key}>
          <line x1={at} x2={at + 20} y1={15} y2={15} stroke={hue(colour)} strokeWidth={3} />
          <text x={at + 27} y={20} fontSize={14} className="fill-current">
            {t(`experiments.lookback.way.${key}`)}
          </text>
        </g>
      ))}
      <text x={10} y={43} fontSize={14} className="fill-current">
        {t("experiments.lookback.way.distance", { unit: t(`experiments.lookback.units.way.${reach.key}`) })}
      </text>
      <Axes box={WAY} across={travel / time.years} up={most / reach.years} />
      <text x={390} y={WAY.height - 9} fontSize={14} textAnchor="end" className="fill-current">
        {t("experiments.lookback.way.time", { unit: t(`experiments.lookback.units.time.${time.key}`) })}
      </text>
      {lines.map(({ key, hue: colour, now: here, way: far }) => (
        <g key={key}>
          <polyline
            points={points(far.map((ly, k) => [x(drawn[k].elapsed_yr), y(ly)]))}
            fill="none"
            stroke={hue(colour)}
            strokeWidth={3}
          />
          <circle
            cx={x(now.elapsed_yr)}
            cy={y(here)}
            r={6}
            fill={hue(colour)}
            stroke="var(--text-primary)"
            strokeWidth={2}
          />
        </g>
      ))}
    </svg>
  );
}

const FAR = { width: 400, height: 320, left: 44, right: 376, top: 40, base: 270 };
/** The chart's top, thousand million light-years, and the things marked in it. */
const FAR_MOST = 50;
const FAR_THINGS = ["twin", "young", "glow"] as const;

/** For light of every age, how far away the thing that sent it is today, against the way it would be if space did not grow. */
export function HorizonChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const curve = useMemo(() => horizon(), []);
  const age = ageYr() / 1e9;
  const x = (gyr: number) => FAR.left + (gyr / age) * (FAR.right - FAR.left);
  const y = (gly: number) => FAR.base - (gly / FAR_MOST) * (FAR.base - FAR.top);
  const things = FAR_THINGS.map((key) => ARRIVED[TARGETS.findIndex(([name]) => name === key)]);
  return (
    <svg
      viewBox={`0 0 ${FAR.width} ${FAR.height}`}
      role="img"
      aria-label={t("experiments.lookback.view_horizon")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={10} y={22} fontSize={14} className="fill-current">
        {t("experiments.lookback.far.distance")}
      </text>
      <Axes box={FAR} across={age} up={FAR_MOST} />
      <text x={390} y={FAR.height - 9} fontSize={14} textAnchor="end" className="fill-current">
        {t("experiments.lookback.far.time")}
      </text>
      <line x1={x(0)} y1={y(0)} x2={x(age)} y2={y(age)} stroke={hue(LIGHT_HUE)} strokeWidth={2} strokeDasharray="6 4" />
      <text x={x(age) - 4} y={FAR.base - 9} fontSize={14} textAnchor="end" className="fill-current">
        {t("experiments.lookback.far.still")}
      </text>
      <polyline
        points={points(curve.map(([years, far]) => [x(years / 1e9), y(far / 1e9)]))}
        fill="none"
        stroke={hue(THING_HUE)}
        strokeWidth={3}
      />
      {things.map(({ travel_yr: travel, distance_ly: far }, k) => (
        <g key={FAR_THINGS[k]}>
          <circle cx={x(travel / 1e9)} cy={y(far / 1e9)} r={5} fill={hue(THING_HUE)} />
          {/* The nearest one stands where the curve is still flat: its name goes above the line. */}
          <text
            x={x(travel / 1e9) - 11}
            y={y(far / 1e9) + (k === 0 ? -4 : 5)}
            fontSize={14}
            textAnchor="end"
            className="fill-current"
          >
            {t(`experiments.lookback.targets.${FAR_THINGS[k]}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}
