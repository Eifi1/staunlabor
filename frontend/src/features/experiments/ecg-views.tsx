/**
 * The drawings of the page "One heart, three views": `HeartView`, `LeadsView`, `ShadowsView`.
 *
 * Apart from `ecg-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `ecg-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/ecg.ts`).
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { arrow, BEAT_MS, figures, leads, PLUGS, potentials, shares, type Setup } from "./simulate/ecg";
import { STAGE, VIEW_FRAME } from "./stage";

const LEADS = [0, 1, 2] as const;
export const LEAD_NAMES = ["I", "II", "III"] as const;
/** The cables' names on a device: right arm, left arm, foot. */
const CABLES = ["R", "L", "F"] as const;
/** Between which cables each lead measures: from minus to plus. */
const ENDS = [
  [0, 1],
  [0, 2],
  [1, 2],
] as const;
/** The curves are drawn through a point every so many ms. */
const STEP_MS = 2;
const TIMES = Array.from({ length: BEAT_MS / STEP_MS + 1 }, (_, i) => i * STEP_MS);

/** Rounded before it is written: a naught has no sign. */
const millivolts = (v: number, locale: string) => `${formatNumber(Math.round(100 * v) / 100, 2, locale)}\u00a0mV`;

type Point = readonly [number, number];

/** Words in a drawing, in its ink; 12 units are 10 px on a phone. */
function Words({
  x,
  y,
  children,
  anchor = "start",
  size = 12,
  colour,
}: {
  x: number;
  y: number;
  children: ReactNode;
  anchor?: "start" | "middle" | "end";
  size?: number;
  /** A lead's own, bold; else the drawing's ink. */
  colour?: string;
}) {
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontWeight={colour ? 700 : undefined}
      textAnchor={anchor}
      fill={colour ?? "currentColor"}
    >
      {children}
    </text>
  );
}

/** The scene: the person faces the reader, so the right arm is at the left; the triangle's corners, its middle. */
const SCENE = { width: 400, height: 322 };
const LIMBS: readonly Point[] = [
  [80, 86],
  [320, 86],
  [200, 293.8],
];
const MIDDLE: Point = [200, 155.3];
/** The triangle's side and how long its longest arrow is drawn. */
const SIDE_LONG = 240;
const REACH = 66;

const moved = ([x, y]: Point, [dx, dy]: Point, by: number): Point => [x + dx * by, y + dy * by];

/** The person, faint: head, trunk, arms held out, legs. */
function Person() {
  return (
    <g opacity={0.12} stroke="currentColor" strokeLinecap="round" aria-hidden>
      <circle cx={200} cy={32} r={22} className="fill-current" stroke="none" />
      <rect x={156} y={64} width={88} height={172} rx={22} className="fill-current" stroke="none" />
      <path d="M170,80 L80,86 M230,80 L320,86" strokeWidth={24} />
      <path d="M178,222 L168,306 M222,222 L204,306" strokeWidth={30} />
    </g>
  );
}

/** One side of the triangle: the lead measured along it, its signs, and the arrow's shadow with the line that casts it. */
function LeadSide({ from, to, name, colour, value, tip }: Side) {
  const along: Point = [(to[0] - from[0]) / SIDE_LONG, (to[1] - from[1]) / SIDE_LONG];
  const middle: Point = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  const away = Math.hypot(middle[0] - MIDDLE[0], middle[1] - MIDDLE[1]);
  const out: Point = [(middle[0] - MIDDLE[0]) / away, (middle[1] - MIDDLE[1]) / away];
  const shadow = moved(middle, along, value);
  const minus = moved(moved(from, along, 34), out, 13);
  const plus = moved(moved(to, along, -34), out, 13);
  const label = moved(middle, out, 19);
  return (
    <g>
      <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={colour} strokeWidth={1.5} />
      <line x1={tip[0]} y1={tip[1]} x2={shadow[0]} y2={shadow[1]} stroke={colour} strokeDasharray="3 3" />
      <line
        data-testid={`shadow-${name}`}
        x1={middle[0]}
        y1={middle[1]}
        x2={shadow[0]}
        y2={shadow[1]}
        stroke={colour}
        strokeWidth={7}
      />
      <Words x={minus[0]} y={minus[1] + 5} anchor="middle" size={15}>
        −
      </Words>
      <Words x={plus[0]} y={plus[1] + 5} anchor="middle" size={15}>
        +
      </Words>
      <Words x={label[0]} y={label[1] + 6} anchor="middle" size={16} colour={colour}>
        {name}
      </Words>
    </g>
  );
}

interface Side {
  from: Point;
  to: Point;
  name: string;
  colour: string;
  /** The shadow's length with its sign, in the drawing's units. */
  value: number;
  tip: Point;
}

/** The heart's arrow now, from the triangle's middle. */
function HeartArrow({ tip }: { tip: Point }) {
  const [dx, dy] = [tip[0] - MIDDLE[0], tip[1] - MIDDLE[1]];
  const long = Math.hypot(dx, dy);
  if (long < 1.5) return null;
  const [ux, uy] = [dx / long, dy / long];
  const head = Math.min(13, long);
  const [bx, by] = [tip[0] - head * ux, tip[1] - head * uy];
  const half = head / 2;
  return (
    <g data-testid="heart-arrow">
      <line x1={MIDDLE[0]} y1={MIDDLE[1]} x2={bx} y2={by} stroke="currentColor" strokeWidth={4.5} />
      <path
        d={`M${tip[0]},${tip[1]} L${bx - half * uy},${by + half * ux} L${bx + half * uy},${by - half * ux} Z`}
        className="fill-current"
      />
    </g>
  );
}

/** The person with the three cables, the heart's arrow and its shadow on the triangle's three sides. */
export function HeartView({ setup, ms }: { setup: Setup; ms: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const scale = useMemo(() => REACH / figures(setup).longest_mv, [setup]);
  const place = ([x, y]: Point): Point => [MIDDLE[0] + scale * x, MIDDLE[1] + scale * y];
  const loop = useMemo(() => TIMES.map((time) => arrow(setup, time)), [setup]);
  const tip = place(arrow(setup, ms));
  const now = leads(setup, ms);
  const limbs = potentials(setup, ms).map((v) => millivolts(v, locale));
  const plugs = PLUGS[setup.cables];
  const words = (key: string) => t(`experiments.ecg.scene.${key}`);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.ecg.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Person />
      <path
        d="M27,0 C15,11 5,20 -8,20 C-21,20 -25,8 -19,0 C-25,-8 -21,-20 -8,-20 C5,-20 15,-11 27,0 Z"
        transform={`translate(${MIDDLE[0]},${MIDDLE[1]}) rotate(${setup.axis_deg})`}
        fill="#ef4444"
        fillOpacity={0.3}
      />
      <polyline
        points={loop
          .map(place)
          .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
          .join(" ")}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.45}
      />
      {LEADS.map((k) => {
        const [minus, plus] = ENDS[k];
        return (
          <LeadSide
            key={k}
            from={LIMBS[plugs[minus]]}
            to={LIMBS[plugs[plus]]}
            name={LEAD_NAMES[k]}
            colour={hue(k)}
            value={scale * now[k]}
            tip={tip}
          />
        );
      })}
      <HeartArrow tip={tip} />
      {CABLES.map((cable, k) => {
        const [x, y] = LIMBS[plugs[k]];
        return (
          <g key={cable} data-testid={`cable-${cable}`} data-limb={plugs[k]}>
            <circle cx={x} cy={y} r={12} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2} />
            <Words x={x} y={y + 5} anchor="middle" size={14}>
              {cable}
            </Words>
          </g>
        );
      })}
      {(
        [
          ["right_arm", 80, 57, "middle"],
          ["left_arm", 320, 57, "middle"],
          ["left_leg", 224, 311, "start"],
        ] as const
      ).map(([limb, x, y, anchor], k) => (
        <g key={limb}>
          <Words x={x} y={y - 15} anchor={anchor}>
            {words(limb)}
          </Words>
          <Words x={x} y={y} anchor={anchor} size={13}>
            {limbs[k]}
          </Words>
        </g>
      ))}
    </svg>
  );
}

/** The three curves under each other: a millivolt is so many units high. */
const CHART = { width: 400, height: 322, left: 40, right: 312, top: 20, base: 300, mv: 36 };
const ROWS = [66, 160, 254] as const;
/** The waves' letters over the first curve, at their middle, ms. */
const LETTERS = [
  ["P", 110],
  ["QRS", 256],
  ["T", 500],
] as const;

/** One beat in the three leads on the paper's boxes, how far it has come, and the voltages now. */
export function LeadsView({ setup, ms }: { setup: Setup; ms: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, mv } = CHART;
  const beat = useMemo(() => TIMES.map((time) => leads(setup, time)), [setup]);
  const now = leads(setup, ms);
  const x = (time: number) => left + (time / BEAT_MS) * (right - left);
  const curve = (k: number, until: number) =>
    TIMES.filter((time) => time <= until)
      .map((time, i) => `${x(time).toFixed(1)},${(ROWS[k] - mv * beat[i][k]).toFixed(1)}`)
      .join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.ecg.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g stroke="currentColor" strokeOpacity={0.15}>
        {[0, 200, 400, 600, 800, 1000].map((time) => (
          <line key={time} x1={x(time)} y1={top} x2={x(time)} y2={base} />
        ))}
        {ROWS.flatMap((row) =>
          [-1, -0.5, 0.5, 1].map((level) => (
            <line key={row + level} x1={left} y1={row - mv * level} x2={right} y2={row - mv * level} />
          )),
        )}
      </g>
      {LETTERS.map(([letter, time]) => (
        <Words key={letter} x={x(time)} y={14} anchor="middle" size={13}>
          {letter}
        </Words>
      ))}
      {LEADS.map((k) => (
        <g key={k}>
          <line x1={left} y1={ROWS[k]} x2={right} y2={ROWS[k]} stroke="currentColor" strokeOpacity={0.5} />
          <polyline points={curve(k, BEAT_MS)} fill="none" stroke={hue(k)} strokeOpacity={0.4} strokeWidth={2} />
          <polyline points={curve(k, ms)} fill="none" stroke={hue(k)} strokeWidth={2.6} />
          <circle cx={x(ms)} cy={ROWS[k] - mv * now[k]} r={4.5} fill={hue(k)} />
          <Words x={8} y={ROWS[k] + 6} size={16} colour={hue(k)}>
            {LEAD_NAMES[k]}
          </Words>
          <Words x={right + 10} y={ROWS[k] + 5} size={13}>
            {millivolts(now[k], locale)}
          </Words>
        </g>
      ))}
      {[0, 500, 1000].map((time) => (
        <Words key={time} x={x(time)} y={base + 16} anchor="middle">
          {formatNumber(time, 0, locale)}
        </Words>
      ))}
      <Words x={right + 22} y={base + 16}>
        ms
      </Words>
    </svg>
  );
}

const TRICK = { width: 400, height: 252, left: 54, right: 384, middle: 124, high: 78 };
const DIRECTIONS = Array.from({ length: 73 }, (_, i) => -180 + 5 * i);

/** How much each lead shows on the mean, over the arrow's direction: three cosines, a sixth of a turn apart. */
export function ShadowsView({ axis_deg }: { axis_deg: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, middle, high } = TRICK;
  const curves = useMemo(() => DIRECTIONS.map((axis) => shares({ axis_deg: axis, cables: "right" })), []);
  const here = useMemo(() => shares({ axis_deg, cables: "right" }), [axis_deg]);
  const x = (axis: number) => left + ((axis + 180) / 360) * (right - left);
  const y = (share: number) => middle - high * share;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.ecg.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[1, 0, -1].map((share) => (
        <g key={share}>
          <line
            x1={left}
            y1={y(share)}
            x2={right}
            y2={y(share)}
            stroke="currentColor"
            strokeOpacity={share === 0 ? 0.6 : 0.2}
          />
          <Words x={left - 5} y={y(share) + 4} anchor="end">
            {`${formatNumber(100 * share, 0, locale)}\u00a0%`}
          </Words>
        </g>
      ))}
      <line
        x1={x(axis_deg)}
        y1={y(1)}
        x2={x(axis_deg)}
        y2={y(-1)}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="4 3"
      />
      {LEADS.map((k) => (
        <g key={k}>
          <polyline
            points={DIRECTIONS.map((axis, i) => `${x(axis).toFixed(1)},${y(curves[i][k]).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={hue(k)}
            strokeWidth={2.4}
          />
          <circle cx={x(axis_deg)} cy={y(here[k])} r={4.5} fill={hue(k)} />
          <Words x={x(60 * k)} y={y(1) - 10} anchor="middle" size={16} colour={hue(k)}>
            {LEAD_NAMES[k]}
          </Words>
        </g>
      ))}
      {[-180, -90, 0, 90, 180].map((axis) => (
        <Words key={axis} x={x(axis)} y={y(-1) + 19} anchor="middle">
          {`${formatNumber(axis, 0, locale)}°`}
        </Words>
      ))}
      <Words x={(left + right) / 2} y={TRICK.height - 9} anchor="middle">
        {t("experiments.ecg.chart.axis_direction")}
      </Words>
    </svg>
  );
}
