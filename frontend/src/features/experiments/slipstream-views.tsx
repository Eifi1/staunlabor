/**
 * The drawings of the riders in the slipstream: `LineView`, `GapChart`, `GroupChart`.
 *
 * The page (`slipstream-page.tsx`) holds the state and the play, `slipstream-sections.tsx` the text below it, and this file the
 * drawings. Each view's own comment says what it shows. Every number drawn is the port's (`simulate/slipstream.ts`).
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, GAPS_M, type Figures, type Setup } from "./simulate/slipstream";
import { STAGE, VIEW_FRAME } from "./stage";

const RIDER_HUE = 0;
const MARKED_HUE = 1;
const AIR_HUE = 2;

/** The scene in its own units: the road, the widest line and scale, a bar for 100 % and where the bars stand. */
const SCENE = { width: 560, height: 320, road: 292, line: 520, perMetre: 76, bar: 100, base: 138 };
/** The bicycle from tyre to tyre, m; how high the slipstream is drawn at the first rider and from the fifth on, m. */
const BIKE_M = 1.68;
const WAKE_M = { first: 1.35, fifth: 1.6 };
/** The last part of a turn, in which the first rider drops back to the end of the line. */
const CHANGE = 0.35;
/** How far to the far side of the road he is drawn meanwhile, m. */
const ASIDE_M = 0.25;
/** The rider's joints, m from the front tyre and up from the road; the crank, and half a leg. */
const BODY = { hip: [0.98, 0.97], shoulder: [0.48, 1.2], elbow: [0.35, 0.96], hand: [0.12, 1.0] } as const;
const CRANK = { x: 0.8, y: 0.28, long: 0.17, half: 0.45 };
/** The ground's dashes, one with its gap, in the scene's units. */
const DASH = 60;

/** The marked rider starts at the front. */
const MARKED = 0;

type Point = readonly [number, number];
const line = (points: readonly Point[]) => points.map(([x, y]) => `${x.toFixed(3)},${y.toFixed(3)}`).join(" ");

/** Hip, knee and foot with the crank at `angle`; the knee is bent forward, to the left. */
function legAt(angle: number): Point[] {
  const [hx, hy] = BODY.hip;
  const foot: Point = [CRANK.x + CRANK.long * Math.cos(angle), CRANK.y + CRANK.long * Math.sin(angle)];
  const [dx, dy] = [foot[0] - hx, foot[1] - hy];
  const long = Math.hypot(dx, dy);
  const out = Math.sqrt(Math.max(CRANK.half ** 2 - (long * long) / 4, 0));
  return [BODY.hip, [(hx + foot[0]) / 2 + (out * dy) / long, (hy + foot[1]) / 2 - (out * dx) / long], foot];
}

/** A rider on a bicycle, heading left, in metres; the caller scales it. */
function Rider({ colour, angle }: { colour: string; angle: number }) {
  const limb = { fill: "none", stroke: colour, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <g>
      <polyline points={line(legAt(angle + Math.PI))} {...limb} strokeWidth={0.1} strokeOpacity={0.55} />
      <g fill="none" stroke="currentColor" strokeWidth={0.04} strokeLinejoin="round">
        <circle cx={0.34} cy={0.34} r={0.32} />
        <circle cx={1.34} cy={0.34} r={0.32} />
        <polyline points="0.34,0.34 0.42,0.88 0.8,0.28 1.34,0.34 0.96,0.86 0.42,0.8" />
        <polyline points="0.96,0.86 0.8,0.28" />
      </g>
      <polyline points={line(legAt(angle))} {...limb} strokeWidth={0.11} />
      <polyline points={line([BODY.hip, BODY.shoulder])} {...limb} strokeWidth={0.2} />
      <polyline points={line([BODY.shoulder, BODY.elbow, BODY.hand])} {...limb} strokeWidth={0.08} />
      <circle cx={0.28} cy={1.31} r={0.12} fill={colour} />
    </g>
  );
}

/** Where rider `rider` is after `turns` turns at the front: his place from the front, counted from 0, and whether he is dropping back. */
function placeOf(rider: number, riders: number, turns: number) {
  const done = Math.floor(turns);
  const place = (((rider - done) % riders) + riders) % riders;
  const part = Math.max(0, (turns - done - (1 - CHANGE)) / CHANGE);
  const smooth = part * part * (3 - 2 * part);
  if (place > 0) return { at: place - smooth, back: false };
  return { at: smooth * (riders - 1), back: part > 0 };
}

/**
 * The line from the side, heading left, gaps and riders to one scale; over each place its drag as a bar, against a lone rider's (dashed).
 * After each turn the first rider drops back to the end; the bars belong to the places. The pale ground is the slipstream, only sketched.
 */
export function LineView({
  setup,
  shown,
  turns,
  pedalled,
  riddenM,
}: {
  setup: Setup;
  shown: Figures;
  /** Turns at the front so far; the crank's angle, rad; how far the ground has gone by, m. */
  turns: number;
  pedalled: number;
  riddenM: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, road, base, bar } = SCENE;
  const { riders, gap_m } = setup;
  const long = riders * BIKE_M + (riders - 1) * gap_m;
  const scale = Math.min(SCENE.perMetre, SCENE.line / long);
  const pitch = (BIKE_M + gap_m) * scale;
  const left = (width - long * scale) / 2;
  const middle = (place: number) => left + place * pitch + (BIKE_M * scale) / 2;
  const thick = Math.min(44, 0.55 * pitch);
  const wake = { from: left + 0.5 * scale, full: left + 4 * pitch };
  const bikes = Array.from({ length: riders }, (_, rider) => ({ rider, ...placeOf(rider, riders, turns) }));
  // Who drops back rides on the far side: drawn first.
  bikes.sort((a, b) => Number(b.back) - Number(a.back));
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.slipstream.view_line")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={12} y={24} fontSize={15} className="fill-current">
        {t("experiments.slipstream.scene.drag")}
      </text>
      {shown.drag_pct.map((pct, place) => (
        <g key={place}>
          <rect
            x={middle(place) - thick / 2}
            y={base - (bar * pct) / 100}
            width={thick}
            height={(bar * pct) / 100}
            fill={hue(AIR_HUE)}
          />
          <text x={middle(place)} y={base + 17} fontSize={15} textAnchor="middle" className="fill-current tabular-nums">
            {`${formatNumber(pct, 0, locale)}\u00a0%`}
          </text>
          <text x={middle(place)} y={road + 21} fontSize={15} textAnchor="middle" className="fill-current">
            {formatNumber(place + 1, 0, locale)}
          </text>
        </g>
      ))}
      <line x1={0} y1={base - bar} x2={width} y2={base - bar} stroke="currentColor" strokeDasharray="6 4" />
      <path
        d={`M${wake.from},${road} V${road - WAKE_M.first * scale} L${wake.full},${road - WAKE_M.fifth * scale} H${Math.max(width, wake.full)} V${road} Z`}
        fill={hue(AIR_HUE)}
        fillOpacity={0.18}
      />
      <line x1={0} y1={road} x2={width} y2={road} stroke="currentColor" />
      <line
        x1={0}
        y1={road + 4}
        x2={width}
        y2={road + 4}
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray={`${0.4 * DASH} ${0.6 * DASH}`}
        strokeDashoffset={-((riddenM * scale) % DASH)}
      />
      {bikes.map(({ rider, at, back }) => (
        <g
          key={rider}
          transform={`translate(${left + at * pitch} ${road - (back ? ASIDE_M * scale : 0)}) scale(${scale} ${-scale})`}
          opacity={back ? 0.55 : 1}
        >
          {/* Each a little further round with the pedals than the one before. */}
          <Rider colour={hue(rider === MARKED ? MARKED_HUE : RIDER_HUE)} angle={pedalled + 1.9 * rider} />
        </g>
      ))}
    </svg>
  );
}

/** The charts' frame, in their own units; the lines' names stand above it. */
const CHART = { width: 320, height: 200, left: 38, right: 306, top: 28, base: 162 };

interface Mark {
  at: number;
  name: string;
}

/** A chart's two axes with their marks, what they show below, and in it its curves. */
function Frame({
  label,
  axes,
  across,
  up,
  children,
}: {
  label: string;
  axes: string;
  across: readonly Mark[];
  up: readonly Mark[];
  children: ReactNode;
}) {
  const { left, right, top, base } = CHART;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      {up.map(({ at, name }) => (
        <g key={name}>
          <line x1={left - 3} y1={at} x2={left} y2={at} stroke="currentColor" />
          <text x={left - 5} y={at + 3.5} fontSize={10.5} textAnchor="end" className="fill-current">
            {name}
          </text>
        </g>
      ))}
      {across.map(({ at, name }) => (
        <g key={name}>
          <line x1={at} y1={base} x2={at} y2={base + 3} stroke="currentColor" />
          <text x={at} y={base + 14} fontSize={10.5} textAnchor="middle" className="fill-current">
            {name}
          </text>
        </g>
      ))}
      <text x={right} y={base + 30} fontSize={10.5} textAnchor="end" className="fill-current">
        {axes}
      </text>
      {children}
    </svg>
  );
}

/** The curves run through this many gaps between two computed ones. */
const BETWEEN = 8;
/** The drag at the foot of the gap chart, %. */
const LOWEST_PCT = 30;

/** The gaps along the chart: the computed ones, and some between, m. */
const ALONG = GAPS_M.slice(1).flatMap((far, i) =>
  Array.from({ length: BETWEEN + 1 }, (_, k) => Math.min(far, GAPS_M[i] * (far / GAPS_M[i]) ** (k / BETWEEN))),
);

/** The drag of the first, the second and the last rider over the gap; the dots are the computed ones, the upright line the gap set. */
export function GapChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const { riders } = setup;
  const x = (gap: number) => left + (Math.log(gap / GAPS_M[0]) / Math.log(100)) * (right - left);
  const y = (pct: number) => base - ((pct - LOWEST_PCT) / (100 - LOWEST_PCT)) * (base - top);
  const places = riders === 2 ? [1, 2] : [1, 2, riders];
  const of = useMemo(() => {
    const lineOf = (gap_m: number) => ({ gap_m, pct: figures({ gap_m, riders, speed_km_h: 40 }).drag_pct });
    return { curve: ALONG.map(lineOf), dots: GAPS_M.map(lineOf) };
  }, [riders]);
  const looks = [
    { colour: hue(RIDER_HUE), dash: undefined },
    { colour: hue(MARKED_HUE), dash: "7 3" },
    { colour: hue(AIR_HUE), dash: "2 3" },
  ];
  const widthOf = (gap: number) =>
    gap < 1 ? `${formatNumber(100 * gap, 0, locale)}\u00a0cm` : `${formatNumber(gap, 0, locale)}\u00a0m`;
  return (
    <Frame
      label={t("experiments.slipstream.view_gap")}
      axes={t("experiments.slipstream.chart.gap_axes")}
      across={GAPS_M.map((gap) => ({ at: x(gap), name: widthOf(gap) }))}
      up={[40, 60, 80, 100].map((pct) => ({ at: y(pct), name: `${formatNumber(pct, 0, locale)}\u00a0%` }))}
    >
      {places.map((place, i) => (
        <g key={place}>
          <line
            x1={6 + 104 * i}
            y1={11}
            x2={30 + 104 * i}
            y2={11}
            stroke={looks[i].colour}
            strokeWidth={2.5}
            strokeDasharray={looks[i].dash}
          />
          <text x={35 + 104 * i} y={14.5} fontSize={10.5} className="fill-current">
            {t("experiments.slipstream.chart.place", { n: String(place) })}
          </text>
          <polyline
            points={line(of.curve.map(({ gap_m, pct }) => [x(gap_m), y(pct[place - 1])]))}
            fill="none"
            stroke={looks[i].colour}
            strokeWidth={2.5}
            strokeDasharray={looks[i].dash}
          />
          {of.dots.map(({ gap_m, pct }) => (
            <circle key={gap_m} cx={x(gap_m)} cy={y(pct[place - 1])} r={3} fill={looks[i].colour} />
          ))}
        </g>
      ))}
      <line x1={x(setup.gap_m)} y1={top} x2={x(setup.gap_m)} y2={base} stroke="currentColor" strokeWidth={1.5} />
    </Frame>
  );
}

/** How fast a group rides that takes turns, by its number, each giving on average the power a lone rider needs for the set speed. */
export function GroupChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const speeds = useMemo(
    () => [setup.speed_km_h, ...Array.from({ length: 8 }, (_, i) => figures({ ...setup, riders: i + 2 }).group_km_h)],
    [setup],
  );
  const low = 5 * Math.floor(setup.speed_km_h / 5);
  const high = 5 * Math.ceil(Math.max(...speeds) / 5);
  const x = (n: number) => left + ((n - 0.5) / 9) * (right - left);
  const y = (v: number) => base - ((v - low) / (high - low)) * (base - top);
  const points = speeds.map((v, i): Point => [x(i + 1), y(v)]);
  return (
    <Frame
      label={t("experiments.slipstream.view_group")}
      axes={t("experiments.slipstream.chart.group_axes")}
      across={speeds.map((_, i) => ({ at: x(i + 1), name: formatNumber(i + 1, 0, locale) }))}
      up={Array.from({ length: 6 }, (_, k) => low + (k * (high - low)) / 5).map((v) => ({
        at: y(v),
        name: formatNumber(v, 0, locale),
      }))}
    >
      <polyline points={line(points)} fill="none" stroke={hue(RIDER_HUE)} strokeWidth={2} />
      {points.map(([cx, cy]) => (
        <circle key={cx} cx={cx} cy={cy} r={3.5} fill={hue(RIDER_HUE)} />
      ))}
    </Frame>
  );
}
