/**
 * The drawings of the boat that is fastest while nobody pulls: `BoatView`, `StrokeChart`, `StillChart`.
 *
 * The page (`rowingboat-page.tsx`) holds the state and the play, `rowingboat-sections.tsx` the text below it, and this file the
 * drawings. Each view's own comment says what it shows. Every number drawn is the port's (`simulate/rowingboat.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { run, type Moment, type Run, type Setup } from "./simulate/rowingboat";
import { STAGE, VIEW_FRAME } from "./stage";

const BOAT_HUE = 0;
const ROWER_HUE = 1;
const WATER_HUE = 2;

/** The scene in its own units, 110 to a metre: where a boat of the mean speed would be, the water's top, half the drawn hull. */
const SCENE = { width: 560, height: 320, metre: 110, x: 290, water: 238, half: 250 };
/** The two bars of speed: where they begin, how long a metre a second is, their two heights. */
const BARS = { left: 200, perSpeed: 26, boat: 24, rower: 50 };
/** The buoys on the water stand this far apart, m. */
const BUOYS_M = 5;
/** The rower, m: thigh and shin, trunk, upper arm and forearm; how far his trunk leans to each side, rad. */
const BODY = { leg: 0.42, trunk: 0.5, arm: 0.3, lean: 0.44 };
/** The share of the way back in which the blades come out of the water, and go down to it again. */
const LIFT = 0.12;

interface Point {
  x: number;
  y: number;
}

/** Where a limb of two equal parts bends between `a` and `b`, on the side `side` of the way from one to the other. */
function joint(a: Point, b: Point, part: number, side: 1 | -1): Point {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const long = Math.max(Math.hypot(dx, dy), 1e-6);
  const out = Math.sqrt(Math.max(part * part - (long * long) / 4, 0));
  return { x: (a.x + b.x) / 2 - (side * out * dy) / long, y: (a.y + b.y) / 2 + (side * out * dx) / long };
}

/** The rower's joints, m from the rowlock towards the bow and up from the water, when he has come `reach` of his way. */
function postureOf(travel: number, reach: number) {
  // How far the hips are from the ankles with the blades just in: so that the legs are nearly straight at the other end.
  const bent = Math.min(0.55 - travel / 2, 0.83 - travel);
  const ankle = { x: -bent, y: 0.2 };
  const hip = { x: travel * reach, y: 0.26 };
  // Who sits still pulls with his arms alone.
  const most = BODY.lean * Math.min(1, travel / 0.5);
  const shoulderAt = (r: number) => {
    const lean = most * (2 * r - 1);
    return { x: travel * r + BODY.trunk * Math.sin(lean), y: hip.y + BODY.trunk * Math.cos(lean) };
  };
  const shoulder = shoulderAt(reach);
  const [far, near] = [shoulderAt(0).x - 0.54, shoulderAt(1).x - 0.12];
  const hand = { x: far + (near - far) * reach, y: 0.52 };
  return {
    ankle,
    hip,
    shoulder,
    hand,
    knee: joint(ankle, hip, BODY.leg, 1),
    elbow: joint(hand, shoulder, BODY.arm, -1),
  };
}

/** How far the blades are out of the water, 0 to 1: `back` is the share of the way back that is over, below 0 while they pull. */
function lifted(back: number): number {
  if (back <= 0 || back >= 1) return 0;
  const edge = Math.min(back, 1 - back) / LIFT;
  return edge >= 1 ? 1 : (1 - Math.cos(Math.PI * edge)) / 2;
}

const line = (points: readonly Point[]) => points.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The rower and the oar on this side, in the hull's own place. */
function Rower({ travel, now, back, x }: { travel: number; now: Moment; back: number; x: number }) {
  const hue = useChartHue();
  const body = postureOf(travel, now.reach);
  const place = (p: Point): Point => ({ x: x + SCENE.metre * p.x, y: SCENE.water - SCENE.metre * p.y });
  const { ankle, knee, hip, shoulder, elbow, hand } = body;
  // The oar turns about the rowlock: the blade goes the other way than the hand, and lies in the water or over it.
  const blade = place({ x: -1.25 * hand.x, y: -0.1 + 0.3 * lifted(back) });
  const grip = place(hand);
  const head = place({ x: shoulder.x + (shoulder.x - hip.x) * 0.45, y: shoulder.y + 0.2 });
  const limb = { fill: "none", stroke: hue(ROWER_HUE), strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <g>
      <polyline points={line([ankle, knee, hip].map(place))} {...limb} strokeWidth={11} />
      <polyline points={line([hip, shoulder].map(place))} {...limb} strokeWidth={17} />
      <circle cx={head.x} cy={head.y} r={12} fill={hue(ROWER_HUE)} />
      <line x1={grip.x} y1={grip.y} x2={blade.x} y2={blade.y} stroke="currentColor" strokeWidth={3.5} />
      <ellipse cx={blade.x} cy={blade.y} rx={15} ry={6} fill="currentColor" />
      <polyline points={line([hand, elbow, shoulder].map(place))} {...limb} strokeWidth={8} />
    </g>
  );
}

/** One speed as a bar: its name, the bar, the number at the right. */
function SpeedBar({ y, name, speed, colour }: { y: number; name: string; speed: number; colour: string }) {
  const locale = useLocale();
  return (
    <g>
      <text x={12} y={y + 5} fontSize={16} className="fill-current">
        {name}
      </text>
      <rect x={BARS.left} y={y - 8} width={BARS.perSpeed * speed} height={16} rx={3} fill={colour} />
      <text x={SCENE.width - 12} y={y + 5} fontSize={16} textAnchor="end" className="fill-current tabular-nums">
        {`${formatNumber(speed, 1, locale)}\u00a0m/s`}
      </text>
    </g>
  );
}

/**
 * The boat from the side, bow to the right, seen from a boat that goes alongside at the mean speed: that one's place is the dashed line,
 * the triangle on the hull is the rowlock. Above it how fast boat and rower go over the water, and the mean speed as a dashed mark.
 */
export function BoatView({ setup, shown, now, metres }: { setup: Setup; shown: Run; now: Moment; metres: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { width, height, metre, water, half } = SCENE;
  const s = (key: string) => t(`experiments.rowingboat.scene.${key}`);
  const x = SCENE.x + metre * (now.way_m - setup.speed_m_s * now.t_s);
  const whole = shown.moments[shown.moments.length - 1].t_s;
  const back = (now.t_s - shown.drive_s) / (whole - shown.drive_s);
  const mean = BARS.left + BARS.perSpeed * setup.speed_m_s;
  const buoy = width - metre * (metres % BUOYS_M);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.rowingboat.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <SpeedBar y={BARS.boat} name={s("boat")} speed={now.hull_m_s} colour={hue(BOAT_HUE)} />
      <SpeedBar y={BARS.rower} name={s("rower")} speed={now.crew_m_s} colour={hue(ROWER_HUE)} />
      <line x1={mean} y1={8} x2={mean} y2={66} stroke="currentColor" strokeWidth={2} strokeDasharray="4 3" />
      <rect x={0} y={water} width={width} height={height - water} fill={hue(WATER_HUE)} fillOpacity={0.22} />
      <line x1={0} y1={water} x2={width} y2={water} stroke={hue(WATER_HUE)} strokeWidth={1.5} />
      {[buoy, buoy - metre * BUOYS_M].map((cx, i) => (
        <circle key={i} cx={cx} cy={water - 3} r={7} fill={hue(WATER_HUE)} stroke="currentColor" />
      ))}
      <line
        x1={SCENE.x}
        y1={84}
        x2={SCENE.x}
        y2={water + 34}
        stroke="currentColor"
        strokeOpacity={0.7}
        strokeDasharray="5 4"
      />
      <path
        d={`M${x - half},${water - 12} H${x + half - 40} L${x + half},${water - 8} Q${x + half - 60},${water + 9} ${x + half - 120},${water + 10} H${x - half + 60} Q${x - half + 20},${water + 8} ${x - half},${water - 12} Z`}
        fill={hue(BOAT_HUE)}
        stroke="currentColor"
      />
      <path d={`M${x},${water - 9} l-8,16 h16 Z`} fill="var(--bg-surface-2)" stroke="currentColor" />
      <Rower travel={setup.travel_m} now={now} back={back} x={x} />
      <text x={12} y={height - 14} fontSize={16} className="fill-current">
        {back < 0 ? s("pull") : s("glide")}
      </text>
    </svg>
  );
}

/** The charts' frame, in their own units; the lines' names stand above it. */
const CHART = { width: 320, height: 212, left: 30, right: 312, top: 52, base: 178 };

interface Curve {
  name: string;
  colour: string;
  dashed?: boolean;
  of: readonly { t_s: number; v: number }[];
}

/** A round step for marks: about four over `span`. */
const stepOf = (span: number, steps: readonly number[]) => steps.find((s) => span / s <= 5) ?? steps[steps.length - 1];

/** The names above a chart: a piece of each line, and the ground of the drive. */
function Names({ curves, drive }: { curves: readonly Curve[]; drive: string }) {
  const hue = useChartHue();
  return (
    <g>
      {curves.map(({ name, colour, dashed }, i) => (
        <g key={name}>
          <line
            x1={6}
            y1={9 + 13 * i}
            x2={26}
            y2={9 + 13 * i}
            stroke={colour}
            strokeWidth={2.5}
            strokeDasharray={dashed ? "5 3" : undefined}
          />
          <text x={32} y={12.5 + 13 * i} fontSize={10.5} className="fill-current">
            {name}
          </text>
        </g>
      ))}
      <rect x={6} y={30} width={20} height={10} fill={hue(WATER_HUE)} fillOpacity={0.25} />
      <text x={32} y={38.5} fontSize={10.5} className="fill-current">
        {drive}
      </text>
    </g>
  );
}

/** Two speeds over one stroke, the time in which the blades pull on a ground of its own, the mean speed dotted. */
function SpeedChart({
  label,
  shown,
  mean,
  curves,
  clock,
}: {
  label: string;
  shown: Run;
  mean: number;
  curves: readonly Curve[];
  clock?: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const whole = shown.moments[shown.moments.length - 1].t_s;
  const speeds = curves.flatMap(({ of }) => of.map(({ v }) => v));
  const low = Math.floor(2 * Math.min(...speeds)) / 2;
  const high = Math.ceil(2 * Math.max(...speeds)) / 2;
  const x = (s: number) => left + (s / whole) * (right - left);
  const y = (v: number) => base - ((v - low) / (high - low)) * (base - top);
  const speedStep = stepOf(high - low, [0.5, 1, 2]);
  const timeStep = stepOf(whole, [0.25, 0.5, 1]);
  const first = Math.ceil(low / speedStep);
  const marks = Array.from({ length: Math.floor(high / speedStep) - first + 1 }, (_, k) => (first + k) * speedStep);
  const seconds = Array.from({ length: Math.floor(whole / timeStep) + 1 }, (_, k) => k * timeStep);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Names curves={curves} drive={t("experiments.rowingboat.chart.drive")} />
      <rect
        x={left}
        y={top}
        width={x(shown.drive_s) - left}
        height={base - top}
        fill={hue(WATER_HUE)}
        fillOpacity={0.25}
      />
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      {marks.map((v) => (
        <g key={v}>
          <line x1={left - 3} y1={y(v)} x2={left} y2={y(v)} stroke="currentColor" />
          <text x={left - 5} y={y(v) + 3.5} fontSize={10.5} textAnchor="end" className="fill-current">
            {formatNumber(v, speedStep < 1 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      {seconds.map((s) => (
        <g key={s}>
          <line x1={x(s)} y1={base} x2={x(s)} y2={base + 3} stroke="currentColor" />
          <text x={x(s)} y={base + 14} fontSize={10.5} textAnchor="middle" className="fill-current">
            {formatNumber(s, timeStep < 0.5 ? 2 : timeStep < 1 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      <text x={right} y={base + 28} fontSize={10.5} textAnchor="end" className="fill-current">
        {t("experiments.rowingboat.chart.axes")}
      </text>
      <line x1={left} y1={y(mean)} x2={right} y2={y(mean)} stroke="currentColor" strokeDasharray="2 3" />
      {curves.map(({ name, colour, dashed, of }) => (
        <polyline
          key={name}
          points={line(of.map(({ t_s, v }) => ({ x: x(t_s), y: y(v) })))}
          fill="none"
          stroke={colour}
          strokeWidth={2.5}
          strokeDasharray={dashed ? "5 3" : undefined}
        />
      ))}
      {clock !== undefined && (
        <line x1={x(clock)} y1={top} x2={x(clock)} y2={base} stroke="currentColor" strokeWidth={1.5} />
      )}
    </svg>
  );
}

/** Every fifth moment of a run, for a line: a hundred points are smooth. */
const curveOf = (r: Run, of: (m: Moment) => number) =>
  r.moments.filter((_, i) => i % 5 === 0).map((m) => ({ t_s: m.t_s, v: of(m) }));

/** How fast boat and rower go over the water through one stroke; a line marks the moment in the picture. */
export function StrokeChart({ setup, shown, clock }: { setup: Setup; shown: Run; clock: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const curves = useMemo(
    () => [curveOf(shown, (m) => m.hull_m_s), curveOf(shown, (m) => m.crew_m_s)] as const,
    [shown],
  );
  const c = (key: string) => t(`experiments.rowingboat.chart.${key}`);
  return (
    <SpeedChart
      label={t("experiments.rowingboat.view_stroke")}
      shown={shown}
      mean={setup.speed_m_s}
      clock={clock}
      curves={[
        { name: c("boat"), colour: hue(BOAT_HUE), of: curves[0] },
        { name: c("rower"), colour: hue(ROWER_HUE), of: curves[1], dashed: true },
      ]}
    />
  );
}

/** The trick's chart: the boat's speed with a rower who slides, and with one who sits still, at the same mean speed. */
export function StillChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { shown, slides, sits } = useMemo(() => {
    const r = run(setup);
    const still = run({ ...setup, travel_m: 0 });
    return { shown: r, slides: curveOf(r, (m) => m.hull_m_s), sits: curveOf(still, (m) => m.hull_m_s) };
  }, [setup]);
  const c = (key: string) => t(`experiments.rowingboat.chart.${key}`);
  return (
    <SpeedChart
      label={t("experiments.rowingboat.view_still")}
      shown={shown}
      mean={setup.speed_m_s}
      curves={[
        { name: c("slides"), colour: hue(BOAT_HUE), of: slides },
        { name: c("sits"), colour: hue(ROWER_HUE), of: sits, dashed: true },
      ]}
    />
  );
}
