/**
 * The drawings of the joint that jerks: `ShaftsView`, `SpeedChart`, `LeadChart`.
 *
 * The page (`cardanjoint-page.tsx`) holds the state and the play, `cardanjoint-sections.tsx` the text below it, and this file the
 * drawings. Each view's own comment says what it shows. Every angle and speed drawn is the port's (`simulate/cardanjoint.ts`).
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { moment, type Moment, type Setup } from "./simulate/cardanjoint";
import { STAGE, VIEW_FRAME } from "./stage";

/** The three shafts: their word in the catalogue and their colour. */
const SHAFTS = [
  { key: "drive", hue: 0 },
  { key: "middle", hue: 1 },
  { key: "last", hue: 2 },
] as const;

/** The scene in its own units: the shafts' room above, the three dials below. */
const SCENE = { width: 480, height: 326, middle: 100, room: { width: 400, height: 128 }, font: 14 };
const DIAL = { r: 31, x: [80, 240, 400], y: 262, name: 220, speed: 312 } as const;
/** The shafts' lengths, a fork's half width and depth, how far a pointer stands out. */
const LONG = [112, 150, 112] as const;
const FORK = { half: 23, deep: 25 };
const POINTER = 30;
/** From where it is seen: turned to the drive's end and from a little above. */
const AZIMUTH = (28 * Math.PI) / 180;
const ELEVATION = (18 * Math.PI) / 180;

type Vec = readonly [number, number, number];
const UP: Vec = [0, 0, 1];
const ASIDE: Vec = [0, 1, 0];
/** `a·p + b·q`. */
const mix = (a: number, p: Vec, b: number, q: Vec): Vec => [
  a * p[0] + b * q[0],
  a * p[1] + b * q[1],
  a * p[2] + b * q[2],
];
const add = (p: Vec, k: number, d: Vec) => mix(1, p, k, d);
/** Across and down on the paper, and how near it is to the eye. */
const seen = ([x, y, z]: Vec) => ({
  across: x * Math.cos(AZIMUTH) + y * Math.sin(AZIMUTH),
  down: (y * Math.cos(AZIMUTH) - x * Math.sin(AZIMUTH)) * Math.sin(ELEVATION) - z * Math.cos(ELEVATION),
  near: (y * Math.cos(AZIMUTH) - x * Math.sin(AZIMUTH)) * Math.cos(ELEVATION) + z * Math.sin(ELEVATION),
});

/** A shaft's direction when it falls by `angle`, and the upright to it in the plane of the bends. */
const along = (angle: number): Vec => [Math.cos(angle), 0, -Math.sin(angle)];
const upright = (angle: number): Vec => [Math.sin(angle), 0, Math.cos(angle)];
/** `angle` round from the upright towards the eye. */
const round = (angle: number, up: Vec) => mix(Math.cos(angle), up, Math.sin(angle), ASIDE);

/** A stroke of the drawing: from, to, how thick, in which colour; `ball` puts a dot of that size at its end. */
interface Stroke {
  id: string;
  from: Vec;
  to: Vec;
  thick: number;
  colour: string;
  ball?: number;
}

/** A fork at `joint`: two prongs, the bar between them; `back` points into its own shaft, `arm` along the cross's arm. */
function forkOf(id: string, joint: Vec, back: Vec, arm: Vec, colour: string): Stroke[] {
  const foot = add(joint, FORK.deep, back);
  return [1, -1].flatMap((side) => {
    const tip = add(joint, side * FORK.half, arm);
    const corner = add(foot, side * FORK.half, arm);
    return [
      { id: `${id}-prong${side}`, from: corner, to: tip, thick: 6, colour },
      { id: `${id}-bar${side}`, from: foot, to: corner, thick: 6, colour },
      { id: `${id}-arm${side}`, from: joint, to: tip, thick: 4, colour: "currentColor", ball: 4 },
    ];
  });
}

/** The three shafts with their forks and pointers after `turns` turns of the drive, as strokes in space. */
function strokesOf(s: Setup, turns: number, now: Moment, colours: readonly string[]): Stroke[] {
  const rad = Math.PI / 180;
  const drive = 2 * Math.PI * turns;
  const middle = drive + now.middle_lead_deg * rad;
  const last = drive + now.last_lead_deg * rad;
  const quarter = s.twist_deg * rad + Math.PI / 2;
  const down = [0, s.first_deg * rad, (s.first_deg - s.second_deg) * rad];
  const ways = down.map(along);
  const ups = down.map(upright);
  const first: Vec = [0, 0, 0];
  const second = add(first, LONG[1], ways[1]);
  const starts = [add(first, -LONG[0], ways[0]), add(first, FORK.deep, ways[1]), add(second, FORK.deep, ways[2])];
  const ends = [add(first, -FORK.deep, ways[0]), add(second, -FORK.deep, ways[1]), add(second, LONG[2], ways[2])];
  const middles = [
    add(first, -0.65 * LONG[0], ways[0]),
    add(first, LONG[1] / 2, ways[1]),
    add(second, 0.65 * LONG[2], ways[2]),
  ];
  const back = (i: number): Vec => mix(-1, ways[i], 0, ways[i]);
  return [
    ...starts.map((from, i) => ({ id: `shaft${i}`, from, to: ends[i], thick: 10, colour: colours[i] })),
    ...[drive, middle, last].map((angle, i) => ({
      id: `pointer${i}`,
      from: middles[i],
      to: add(middles[i], POINTER, round(angle, ups[i])),
      thick: 3,
      colour: colours[i],
      ball: 6,
    })),
    ...forkOf("drive", first, back(0), round(drive, ups[0]), colours[0]),
    // The driven fork stands a quarter turn on: at the start along the line towards the eye.
    ...forkOf("middle1", first, ways[1], round(middle + Math.PI / 2, ups[1]), colours[1]),
    ...forkOf("middle2", second, back(1), round(middle + quarter, ups[1]), colours[1]),
    ...forkOf("last", second, ways[2], round(last + quarter + Math.PI / 2, ups[2]), colours[2]),
  ];
}

/** The three shafts in space, the farther strokes first, fitted into the scene's room. */
function Shafts({ setup, turns, now, colours }: { setup: Setup; turns: number; now: Moment; colours: string[] }) {
  const strokes = strokesOf(setup, turns, now, colours).map((stroke) => {
    const [from, to] = [seen(stroke.from), seen(stroke.to)];
    return { ...stroke, from, to, near: from.near + to.near };
  });
  // Fitted by the shafts alone: the pointers going round must not shake the picture.
  const ends = strokes.filter(({ id }) => id.startsWith("shaft")).flatMap(({ from, to }) => [from, to]);
  const [left, right] = [Math.min(...ends.map((p) => p.across)), Math.max(...ends.map((p) => p.across))];
  const [top, foot] = [Math.min(...ends.map((p) => p.down)), Math.max(...ends.map((p) => p.down))];
  const scale = Math.min(1.25, SCENE.room.width / (right - left), SCENE.room.height / (foot - top));
  const place = (p: { across: number; down: number }) => ({
    x: SCENE.width / 2 + scale * (p.across - (left + right) / 2),
    y: SCENE.middle + scale * (p.down - (top + foot) / 2),
  });
  strokes.sort((a, b) => a.near - b.near);
  return (
    <g strokeLinecap="round">
      {strokes.map(({ id, from, to, thick, colour, ball }) => {
        const [a, b] = [place(from), place(to)];
        return (
          <g key={id}>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={colour} strokeWidth={thick * scale} />
            {ball && <circle cx={b.x} cy={b.y} r={ball * scale} fill={colour} />}
          </g>
        );
      })}
    </g>
  );
}

/** One shaft's dial: its pointer, the grey one that turns evenly, its name above and its speed at this moment below. */
function Dial({
  x,
  name,
  speed,
  angle,
  even,
  colour,
}: Record<"x" | "angle" | "even", number> & Record<"name" | "speed" | "colour", string>) {
  const { r, y } = DIAL;
  const tip = (turned: number, long: number) => ({ x2: x + long * Math.sin(turned), y2: y - long * Math.cos(turned) });
  const hand = tip(angle, r);
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="none" stroke="currentColor" strokeOpacity={0.5} />
      <line x1={x} y1={y} {...tip(even, r)} stroke="currentColor" strokeWidth={2} strokeDasharray="4 3" />
      <line x1={x} y1={y} {...hand} stroke={colour} strokeWidth={4} strokeLinecap="round" />
      <circle cx={hand.x2} cy={hand.y2} r={5} fill={colour} />
      <text x={x} y={DIAL.name} fontSize={SCENE.font} textAnchor="middle" className="fill-current">
        {name}
      </text>
      <text x={x} y={DIAL.speed} fontSize={SCENE.font} textAnchor="middle" className="fill-current tabular-nums">
        {speed}
      </text>
    </g>
  );
}

/**
 * The three shafts seen at a slant, forks and crosses at the joints, a pointer on each; under them each shaft's pointer seen along its
 * axis, against one that turns evenly.
 */
export function ShaftsView({ setup, turns }: { setup: Setup; turns: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const now = moment(setup, turns);
  const colours = SHAFTS.map((shaft) => hue(shaft.hue));
  const leads = [0, now.middle_lead_deg, now.last_lead_deg];
  const ratios = [1, now.middle_ratio, now.last_ratio];
  const even = 2 * Math.PI * turns;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.cardanjoint.view_shafts")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Shafts setup={setup} turns={turns} now={now} colours={colours} />
      {SHAFTS.map(({ key }, i) => (
        <Dial
          key={key}
          x={DIAL.x[i]}
          name={t(`experiments.cardanjoint.shafts.${key}`)}
          speed={`${formatNumber(setup.rpm * ratios[i], 0, locale)}\u00a01/min`}
          angle={even + (leads[i] * Math.PI) / 180}
          even={even}
          colour={colours[i]}
        />
      ))}
    </svg>
  );
}

/** The charts' frame, in their own units; the lines' names stand above it. */
const CHART = { width: 340, height: 206, left: 42, right: 324, top: 34, base: 160, font: 12 };
/** A turn of the drive is drawn in this many steps. */
const STEPS = 144;

type Curve = { name: string; colour: string; dash?: string; values: readonly number[] };

/** Curves over one turn of the drive, from `lowest` to `highest`, with their names in a row above. */
function TurnChart({
  label,
  axes,
  up,
  ends: [lowest, highest],
  curves,
  children,
}: {
  label: string;
  axes: string;
  up: readonly (readonly [number, string])[];
  ends: readonly [number, number];
  curves: readonly Curve[];
  children?: ReactNode;
}) {
  const { left, right, top, base, font } = CHART;
  const y = (v: number) => base - ((v - lowest) / (highest - lowest)) * (base - top);
  const pitch = (CHART.width - 12) / curves.length;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      <g fontSize={font} className="fill-current">
        {up.map(([v, name]) => (
          <g key={name}>
            <line x1={left} y1={y(v)} x2={right} y2={y(v)} stroke="currentColor" strokeOpacity={0.2} />
            <text x={left - 5} y={y(v) + 4} textAnchor="end">
              {name}
            </text>
          </g>
        ))}
        {[0, 90, 180, 270, 360].map((deg) => (
          <text key={deg} x={left + (deg / 360) * (right - left)} y={base + 15} textAnchor="middle">
            {`${deg}°`}
          </text>
        ))}
        <text x={right} y={base + 34} textAnchor="end">
          {axes}
        </text>
      </g>
      {curves.map(({ name, colour, dash, values }, i) => (
        <g key={name}>
          <line
            x1={8 + pitch * i}
            y1={14}
            x2={28 + pitch * i}
            y2={14}
            stroke={colour}
            strokeWidth={2.5}
            strokeDasharray={dash}
          />
          <text x={32 + pitch * i} y={18} fontSize={font} className="fill-current">
            {name}
          </text>
          <polyline
            points={values
              .map((v, k) => `${(left + (k / STEPS) * (right - left)).toFixed(1)},${y(v).toFixed(1)}`)
              .join(" ")}
            fill="none"
            stroke={colour}
            strokeWidth={2.5}
            strokeDasharray={dash}
          />
        </g>
      ))}
      {children}
    </svg>
  );
}

/** The shafts at every step of one turn of the drive. */
const useTurn = (setup: Setup) =>
  useMemo(() => Array.from({ length: STEPS + 1 }, (_, k) => moment(setup, k / STEPS)), [setup]);

/** How fast each shaft turns over one turn of the drive, as a multiple of the drive's speed; the upright line is this moment. */
export function SpeedChart({ setup, turns }: { setup: Setup; turns: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const whole = useTurn(setup);
  const values = [whole.map(() => 1), whole.map((m) => m.middle_ratio), whole.map((m) => m.last_ratio)];
  const x = CHART.left + (turns - Math.floor(turns)) * (CHART.right - CHART.left);
  return (
    <TurnChart
      label={t("experiments.cardanjoint.view_speed")}
      axes={t("experiments.cardanjoint.chart.axes")}
      up={[0.5, 1, 1.5, 2].map((v) => [v, `${formatNumber(v, 1, locale)}×`] as const)}
      ends={[0.4, 2.1]}
      curves={SHAFTS.map(({ key, hue: at }, i) => ({
        name: t(`experiments.cardanjoint.shafts.${key}`),
        colour: hue(at),
        dash: [undefined, undefined, "7 4"][i],
        values: values[i],
      }))}
    >
      <line x1={x} y1={CHART.top} x2={x} y2={CHART.base} stroke="currentColor" strokeWidth={1.5} />
    </TurnChart>
  );
}

/** How far each joint puts its shaft ahead of the one before, and both together, over one turn of the drive. */
export function LeadChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const whole = useTurn(setup);
  const c = (key: string) => t(`experiments.cardanjoint.trick.${key}`);
  return (
    <TurnChart
      label={t("experiments.cardanjoint.view_lead")}
      axes={t("experiments.cardanjoint.chart.axes")}
      up={[-10, -5, 0, 5, 10].map((v) => [v, `${v < 0 ? "\u2212" : ""}${Math.abs(v)}°`] as const)}
      ends={[-11, 11]}
      curves={[
        { name: c("first"), colour: hue(SHAFTS[1].hue), values: whole.map((m) => m.middle_lead_deg) },
        {
          name: c("second"),
          colour: hue(3),
          dash: "3 3",
          values: whole.map((m) => m.last_lead_deg - m.middle_lead_deg),
        },
        { name: c("both"), colour: hue(SHAFTS[2].hue), dash: "9 4", values: whole.map((m) => m.last_lead_deg) },
      ]}
    />
  );
}
