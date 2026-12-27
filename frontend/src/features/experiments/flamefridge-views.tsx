/**
 * The drawings of the page of the fridge without a motor: `RingScene` (the fridge from the side, the ring of pipes behind it,
 * the flame under the boiler and the ammonia on its way round), `PressureBars` (who makes up the ring's pressure in the
 * condenser and in the evaporator), `LimitChart` (heat from the cold for each joule of the flame, against the boiler's temperature)
 * and `MinibarBars` (a silent minibar's electricity beside a humming one's).
 *
 * Apart from `flamefridge-page.tsx` (the size limits): the page holds the state and the play, `flamefridge-sections.tsx` the
 * text below it. Every number drawn is the port's (`simulate/flamefridge.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { HOT_C, MINIBARS, figures, type Fridge } from "./simulate/flamefridge";
import { STAGE, VIEW_FRAME } from "./stage";

type Point = readonly [number, number];
const path = (points: readonly Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

const HOT_HUE = 1;
const COLD_HUE = 2;
const GAS_HUE = 4;

/** Watts small enough to need it get a decimal; all of one fridge's alike, so that what is shown adds up. */
export const wattDigits = (drawn: number) => (drawn < 10 ? 1 : 0);

const SCENE = { width: 380, height: 270 } as const;
/** The ammonia's way: up from the boiler, through the condenser, the evaporator inside and the absorber, back to the boiler. */
const RISE: readonly Point[] = [
  [318, 176],
  [318, 30],
  [216, 34],
];
const CONDENSER: readonly Point[] = [
  [216, 34],
  [216, 46],
  [296, 50],
  [296, 62],
  [206, 66],
];
const EVAPORATOR: readonly Point[] = [
  [206, 66],
  [66, 68],
  [66, 81],
  [168, 83],
  [168, 96],
  [66, 98],
  [66, 111],
  [212, 114],
];
const ABSORBER: readonly Point[] = [
  [212, 114],
  [212, 138],
  [258, 142],
  [258, 154],
  [212, 158],
  [212, 170],
  [258, 174],
  [258, 186],
  [212, 190],
  [212, 214],
  [304, 218],
];
/** The water's way back from the boiler to the absorber's top. */
const WATER: readonly Point[] = [
  [304, 198],
  [278, 198],
  [278, 126],
  [220, 126],
];
const ROUTE: readonly Point[] = [...RISE, ...CONDENSER.slice(1), ...EVAPORATOR.slice(1), ...ABSORBER.slice(1)];

const lengthOf = (points: readonly Point[]) =>
  points.slice(1).reduce((sum, [x, y], k) => sum + Math.hypot(x - points[k][0], y - points[k][1]), 0);
/** Where on the way, in the drawing's units, the ammonia is liquid, vapour again, and in the water. */
const LIQUID_FROM = lengthOf(RISE) + 60;
const VAPOUR_FROM = lengthOf([...RISE, ...CONDENSER.slice(1)]) + 150;
const DISSOLVED_FROM = lengthOf([...RISE, ...CONDENSER.slice(1), ...EVAPORATOR.slice(1)]) + 40;
const WHOLE = lengthOf(ROUTE);
const DROPS = 26;

/** The place `along` units from the boiler. */
function placeAt(along: number): Point {
  let left = along;
  for (let k = 1; k < ROUTE.length; k++) {
    const [[x0, y0], [x1, y1]] = [ROUTE[k - 1], ROUTE[k]];
    const long = Math.hypot(x1 - x0, y1 - y0);
    if (left <= long) return [x0 + ((x1 - x0) * left) / long, y0 + ((y1 - y0) * left) / long];
    left -= long;
  }
  return ROUTE[ROUTE.length - 1];
}

type State = "vapour" | "liquid" | "dissolved";
const stateAt = (along: number): State => {
  if (along >= DISSOLVED_FROM) return "dissolved";
  return along >= LIQUID_FROM && along < VAPOUR_FROM ? "liquid" : "vapour";
};

/** One bit of ammonia: a ring as vapour, full as a liquid, small and full in the water. */
function Drop({ at: [x, y], state, colour }: { at: Point; state: State; colour: string }) {
  return (
    <circle
      cx={x}
      cy={y}
      r={state === "dissolved" ? 2.6 : 4}
      fill={state === "vapour" ? "var(--bg-surface-2)" : colour}
      stroke={colour}
      strokeWidth={1.8}
    />
  );
}

/** A station's number in a circle. */
function Station({ at: [x, y], number }: { at: Point; number: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={9} fill="var(--bg-surface)" stroke="currentColor" strokeWidth={1.4} />
      <text x={x} y={y + 4} fontSize={12} textAnchor="middle" className="fill-current font-medium">
        {number}
      </text>
    </g>
  );
}

/** The fridge itself, cut open, with a bottle and a box in it. */
function Cabinet({ colour }: { colour: string }) {
  return (
    <g stroke="currentColor">
      <rect x={12} y={44} width={184} height={212} rx={6} fill="currentColor" fillOpacity={0.18} strokeOpacity={0.6} />
      <rect x={24} y={56} width={160} height={188} rx={3} fill="var(--bg-surface-2)" strokeOpacity={0.6} />
      <rect x={24} y={56} width={160} height={188} rx={3} fill={colour} fillOpacity={0.12} stroke="none" />
      <line x1={24} y1={194} x2={184} y2={194} strokeOpacity={0.4} />
      <path
        d="M46,244 V222 L50,214 V204 H58 V214 L62,222 V244 Z"
        fill="currentColor"
        fillOpacity={0.25}
        strokeOpacity={0.6}
      />
      <rect x={96} y={220} width={44} height={24} rx={2} fill="currentColor" fillOpacity={0.15} strokeOpacity={0.6} />
    </g>
  );
}

/** The boiler over its burner; the flame is larger for more heat and flickers with the lap. */
function Boiler({ heat, lap, colour }: { heat: number; lap: number; colour: string }) {
  const high = 12 + (10 * heat) / 400 + Math.sin(2 * Math.PI * 10 * lap);
  const top = 252 - high;
  return (
    <g>
      <rect
        x={304}
        y={176}
        width={28}
        height={48}
        rx={4}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth={2}
      />
      <rect x={307} y={190} width={22} height={31} rx={2} fill={colour} fillOpacity={0.3} />
      <path
        d={`M318,${top} C326,${top + high * 0.5} 327,252 318,252 C309,252 310,${top + high * 0.5} 318,${top} Z`}
        fill={colour}
        data-testid="flame"
      />
      <line x1={304} y1={255} x2={332} y2={255} stroke="currentColor" strokeWidth={3} />
    </g>
  );
}

/** The heat in and out: an arrow each from the food to the evaporator and from the pipes to the room, with their watts. */
function HeatArrows({ fridge }: { fridge: Fridge }) {
  const locale = useLocale();
  const hue = useChartHue();
  const { drawn_w, out_w, condenses_c } = figures(fridge);
  const digits = wattDigits(drawn_w);
  const watts = (value: number) => `${formatNumber(value, digits, locale)}\u00a0W`;
  const degrees = (value: number) => `${formatNumber(value, 0, locale)}\u00a0°C`;
  const texts = [
    { key: "drawn", x: 72, y: 168, value: watts(drawn_w) },
    { key: "cold", x: 90, y: 134, value: degrees(fridge.cold_c) },
    { key: "condenses", x: 272, y: 18, value: degrees(condenses_c) },
    { key: "out", x: 376, y: 82, value: watts(out_w), end: true },
    { key: "room", x: 376, y: 114, value: degrees(fridge.room_c), end: true },
    { key: "hot", x: 298, y: 239, value: degrees(fridge.hot_c), end: true },
    { key: "heat", x: 298, y: 255, value: watts(fridge.heat_w), end: true },
  ];
  return (
    <g>
      <g strokeWidth={4} fill="none" strokeLinejoin="round">
        <path d="M58,184 V126 M51,134 L58,125 L65,134" stroke={hue(COLD_HUE)} />
        <path d="M328,92 H368 M360,85 L369,92 L360,99" stroke={hue(HOT_HUE)} />
      </g>
      {texts.map(({ key, x, y, value, end }) => (
        <text key={key} x={x} y={y} fontSize={12} textAnchor={end ? "end" : "start"} className="fill-current">
          {value}
        </text>
      ))}
    </g>
  );
}

/** The fridge from the side. `lap` is how much of its way round the ammonia has gone, 0 to 1. */
export function RingScene({ fridge, lap }: { fridge: Fridge; lap: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [hot, cold] = [hue(HOT_HUE), hue(COLD_HUE)];
  const pipe = (points: readonly Point[], colour: string) => (
    <polyline points={path(points)} fill="none" stroke={colour} strokeWidth={5} strokeOpacity={0.45} />
  );
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.flamefridge.view_ring")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Cabinet colour={cold} />
      {pipe(RISE, hot)}
      {pipe(CONDENSER, hot)}
      {pipe(EVAPORATOR, cold)}
      {pipe(ABSORBER, "currentColor")}
      <polyline points={path(WATER)} fill="none" stroke="currentColor" strokeWidth={2} strokeDasharray="4 4" />
      <Boiler heat={fridge.heat_w} lap={lap} colour={hot} />
      {Array.from({ length: DROPS }, (_, k) => {
        const along = ((k / DROPS + lap) % 1) * WHOLE;
        const state = stateAt(along);
        const colour = state === "dissolved" ? "currentColor" : cold;
        return <Drop key={k} at={placeAt(along)} state={state} colour={colour} />;
      })}
      <HeatArrows fridge={fridge} />
      <Station at={[350, 200]} number={1} />
      <Station at={[258, 14]} number={2} />
      <Station at={[44, 90]} number={3} />
      <Station at={[298, 150]} number={4} />
    </svg>
  );
}

/** What the drawing's signs mean, and what happens at its four stations. */
export function RingKey() {
  const { t } = useTranslation();
  const cold = useChartHue()(COLD_HUE);
  const p = (key: string) => t(`experiments.flamefridge.scene.${key}`);
  const signs: readonly [State, string][] = [
    ["liquid", cold],
    ["vapour", cold],
    ["dissolved", "currentColor"],
  ];
  return (
    <>
      <span className="flex flex-wrap justify-center gap-x-4 gap-y-1">
        {signs.map(([state, colour]) => (
          <span key={state} className="inline-flex items-center gap-1.5">
            <svg aria-hidden width={12} height={12} className="shrink-0">
              <Drop at={[6, 6]} state={state} colour={colour} />
            </svg>
            {p(state)}
          </span>
        ))}
      </span>
      <ol className="mx-auto grid list-inside list-decimal grid-cols-1 gap-x-4 gap-y-1 text-left sm:grid-cols-2">
        {["boiler", "condenser", "evaporator", "absorber"].map((station) => (
          <li key={station}>{p(station)}</li>
        ))}
      </ol>
    </>
  );
}

/** What colours and lines mean: a stroke of each one's colour and its name. */
export function LineKey({ names }: { names: readonly { name: string; colour: string; dashed?: boolean }[] }) {
  return (
    <span className="flex flex-wrap justify-center gap-x-4 gap-y-1">
      {names.map(({ name, colour, dashed }) => (
        <span key={name} className="inline-flex items-center gap-1.5">
          <svg aria-hidden width={22} height={6} className="shrink-0">
            <line x1={0} y1={3} x2={22} y2={3} stroke={colour} strokeWidth={4} strokeDasharray={dashed ? "5 3" : ""} />
          </svg>
          {name}
        </span>
      ))}
    </span>
  );
}

const BARS = { width: 360, height: 92, left: 34, right: 350, high: 14, most: 21 } as const;

/** The ring's one pressure at stations 2 and 3: all ammonia's in the condenser, mostly hydrogen's in the evaporator. */
export function PressureBars({ fridge }: { fridge: Fridge }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { total_bar, ammonia_bar, hydrogen_bar } = figures(fridge);
  const p = (key: string) => t(`experiments.flamefridge.pressure.${key}`);
  const { left, high } = BARS;
  const long = (bar: number) => ((BARS.right - left) * bar) / BARS.most;
  const label = (bar: number) => `${formatNumber(bar, 1, locale)}\u00a0bar`;
  const split = left + long(ammonia_bar);
  const end = left + long(total_bar);
  return (
    <figure className="space-y-1" data-no-dock>
      <svg
        viewBox={`0 0 ${BARS.width} ${BARS.height}`}
        role="img"
        aria-label={t("experiments.flamefridge.view_pressure")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
      >
        <Station at={[16, 31]} number={2} />
        <Station at={[16, 73]} number={3} />
        <rect x={left} y={24} width={long(total_bar)} height={high} fill={hue(COLD_HUE)} />
        <rect x={left} y={66} width={long(ammonia_bar)} height={high} fill={hue(COLD_HUE)} />
        <rect x={split} y={66} width={end - split} height={high} fill={hue(GAS_HUE)} />
        <g fontSize={12} className="fill-current">
          <text x={left} y={18}>
            {label(total_bar)}
          </text>
          <text x={left} y={60}>
            {label(ammonia_bar)}
          </text>
          <text x={end} y={60} textAnchor="end">
            {label(hydrogen_bar)}
          </text>
        </g>
      </svg>
      <figcaption className="space-y-1 text-center text-caption text-muted">
        <LineKey
          names={[
            { name: p("ammonia"), colour: hue(COLD_HUE) },
            { name: p("hydrogen"), colour: hue(GAS_HUE) },
          ]}
        />
        <span className="block">{p("caption")}</span>
      </figcaption>
    </figure>
  );
}

const CHART = { width: 360, height: 196, left: 36, right: 348, top: 32, foot: 152 } as const;
const STEPS = 64;
/** The axis's end: the first of these at least as high as the curve. */
const TOPS = [2, 3, 4, 6, 8, 10, 14, 20] as const;

/** Heat from the cold for each joule of the flame, against the boiler's temperature: the limit and what the machine reaches. */
export function LimitChart({ fridge }: { fridge: Fridge }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.flamefridge.chart.${key}`);
  const { left, right, top, foot } = CHART;
  const courses = Array.from({ length: STEPS + 1 }, (_, k) => {
    const hot_c = HOT_C[0] + ((HOT_C[1] - HOT_C[0]) * k) / STEPS;
    const { limit, ratio } = figures({ ...fridge, hot_c });
    return { hot_c, limit, ratio };
  });
  const here = figures(fridge);
  const highest = courses[STEPS].limit;
  const most = TOPS.find((end) => end >= highest) ?? TOPS[TOPS.length - 1];
  const x = (hot: number) => left + ((right - left) * (hot - HOT_C[0])) / (HOT_C[1] - HOT_C[0]);
  const y = (ratio: number) => foot - ((foot - top) * ratio) / most;
  return (
    <figure className="space-y-1" data-no-dock>
      <svg
        viewBox={`0 0 ${CHART.width} ${CHART.height}`}
        role="img"
        aria-label={t("experiments.flamefridge.view_limit")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
      >
        <text x={8} y={17} fontSize={11.5} className="fill-current">
          {p("ratio")}
        </text>
        {[0, most / 2, most].map((value) => (
          <g key={value}>
            <line
              x1={left}
              y1={y(value)}
              x2={right}
              y2={y(value)}
              stroke="currentColor"
              strokeOpacity={value ? 0.2 : 0.6}
            />
            <text x={left - 5} y={y(value) + 4} fontSize={11} textAnchor="end" className="fill-current">
              {formatNumber(value, most < 6 ? 1 : 0, locale)}
            </text>
          </g>
        ))}
        {[60, 100, 140, 180, 220].map((hot) => (
          <text key={hot} x={x(hot)} y={foot + 16} fontSize={11} textAnchor="middle" className="fill-current">
            {hot}
          </text>
        ))}
        <polyline
          points={path(courses.map((c): Point => [x(c.hot_c), y(c.limit)]))}
          fill="none"
          stroke={hue(HOT_HUE)}
          strokeWidth={2.6}
          strokeDasharray="6 4"
        />
        <polyline
          points={path(courses.map((c): Point => [x(c.hot_c), y(c.ratio)]))}
          fill="none"
          stroke={hue(COLD_HUE)}
          strokeWidth={2.6}
        />
        <circle cx={x(fridge.hot_c)} cy={y(here.limit)} r={4.5} fill={hue(HOT_HUE)} />
        <circle cx={x(fridge.hot_c)} cy={y(here.ratio)} r={4.5} fill={hue(COLD_HUE)} />
        <text x={(left + right) / 2} y={foot + 34} fontSize={11.5} textAnchor="middle" className="fill-current">
          {p("boiler")}
        </text>
      </svg>
      <figcaption className="space-y-1 text-center text-caption text-muted">
        <LineKey
          names={[
            { name: p("limit"), colour: hue(HOT_HUE), dashed: true },
            { name: p("reached"), colour: hue(COLD_HUE) },
          ]}
        />
        <span className="block">{p("caption")}</span>
      </figcaption>
    </figure>
  );
}

/** The trick's two minibars: electricity in a day, as bars, with the noise and the room inside. */
export function MinibarBars() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const most = MINIBARS.absorption[0];
  const rows = [
    { key: "absorption", bar: MINIBARS.absorption, colour: hue(HOT_HUE) },
    { key: "compressor", bar: MINIBARS.compressor, colour: hue(GAS_HUE) },
  ] as const;
  return (
    <svg
      viewBox="0 0 360 116"
      role="img"
      aria-label={t("experiments.flamefridge.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, bar: [kwh, decibels, litres], colour }, row) => (
        <g key={key}>
          <text x={14} y={22 + 50 * row} fontSize={11} className="fill-current">
            {t(`experiments.flamefridge.trick.${key}`, {
              kwh: formatNumber(kwh, 2, locale),
              db: formatNumber(decibels, 0, locale),
              litres: formatNumber(litres, 0, locale),
            })}
          </text>
          <rect x={14} y={30 + 50 * row} width={(332 * kwh) / most} height={16} fill={colour} />
        </g>
      ))}
    </svg>
  );
}
