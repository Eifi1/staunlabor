/**
 * The drawings of the page "What ruler and compass cannot do": `HalveView` (the lines found by halving), `ApproachView` (their angles
 * closing in on a third), `RulerView` (the marked ruler at the circle), `PaperView` (the folded sheet) and `DialView` (the whole degrees
 * that can be cut in three).
 *
 * Apart from `rulercompass-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every angle and length drawn is the
 * port's (`simulate/rulercompass.ts`); here are only the scale, the construction's arcs and the paper's outline.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { canThird, CREASE_CM, figures, RADIUS_CM, secondPoint, STEPS, type Setup } from "./simulate/rulercompass";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours: the angle's own lines, and what is found. */
const LEGS = 0;
const FOUND = 1;

type Point = readonly [x: number, y: number];

const at = (value: number) => value.toFixed(2);
const rad = (degrees: number) => (degrees * Math.PI) / 180;
/** From a point so far in a direction, up being positive in the angle and negative on the drawing. */
const from = ([x, y]: Point, long: number, degrees: number): Point => [
  x + long * Math.cos(rad(degrees)),
  y - long * Math.sin(rad(degrees)),
];
const line = (a: Point, b: Point) => `M${at(a[0])} ${at(a[1])}L${at(b[0])} ${at(b[1])}`;
/** A piece of a circle about `centre`, from one direction to another (less than half a turn, against the clock). */
const arc = (centre: Point, radius: number, low: number, high: number) => {
  const [a, b] = [from(centre, radius, low), from(centre, radius, high)];
  return `M${at(a[0])} ${at(a[1])}A${at(radius)} ${at(radius)} 0 0 0 ${at(b[0])} ${at(b[1])}`;
};
const shape = (points: readonly Point[]) => `M${points.map(([x, y]) => `${at(x)} ${at(y)}`).join("L")}Z`;

const useWords = () => {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.rulercompass.${key}`);
};

function Picture({
  label,
  height,
  dock = true,
  children,
}: {
  label: string;
  height: number;
  dock?: boolean;
  children: ReactNode;
}) {
  return (
    <svg
      viewBox={`0 0 400 ${height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      {...(dock ? {} : { "data-no-dock": true })}
    >
      {children}
    </svg>
  );
}

/** The angle and the angle found, in the drawing's upper left corner. */
function Readout({ angle, found, digits }: { angle: number; found: number; digits: number }) {
  const w = useWords();
  const locale = useLocale();
  const lines = [
    { key: "angle", value: `${formatNumber(angle, 0, locale)}°` },
    { key: "found", value: `${formatNumber(found, digits, locale)}°` },
  ];
  return (
    <g className="fill-current" fontSize={14}>
      {lines.map(({ key, value }, n) => (
        <g key={key}>
          <text x={8} y={20 + 42 * n}>
            {w(`names.${key}`)}
          </text>
          <text x={8} y={38 + 42 * n} fontWeight={700} data-testid={`readout-${key}`}>
            {value}
          </text>
        </g>
      ))}
    </g>
  );
}

/** Once it fits, the lines at a third and at two thirds of the angle. */
function Thirds({ vertex, long, third }: { vertex: Point; long: number; third: number }) {
  const hue = useChartHue();
  return (
    <path
      data-testid="thirds"
      d={line(vertex, from(vertex, long, third)) + line(vertex, from(vertex, long, 2 * third))}
      stroke={hue(FOUND)}
      strokeWidth={3}
    />
  );
}

/** The halvings: the picture's height, the vertex, the legs' length, the compass's first circle, and where "1/3" stands. */
const HALVE = { height: 300, vertex: [110, 284], leg: 246, first: 150, third: 274 } as const;

/** The lines found by halving, each half way between the two before it, with the compass's last arcs. */
export function HalveView({ setup }: { setup: Setup }) {
  const w = useWords();
  const hue = useChartHue();
  const { vertex, leg, first } = HALVE;
  const { angle_deg, steps } = setup;
  const shown = figures({ ...setup, way: "halve" });
  // The upper leg, the lower one, and each line found: the next halves the angle between the last two.
  const lines = [angle_deg, 0];
  for (let n = 1; n <= steps; n++) lines.push(figures({ ...setup, way: "halve", steps: n }).found_deg);
  const [a, b] = lines.slice(-3, -1);
  const between = Math.abs(a - b);
  const chord = 2 * first * Math.sin(rad(between / 2));
  const far = first * Math.cos(rad(between / 2)) + (chord * Math.sqrt(3)) / 2;
  const crossing = from(vertex, far, shown.found_deg);
  const compass = [a, b].map((degrees) => {
    const centre = from(vertex, first, degrees);
    const towards = (Math.atan2(centre[1] - crossing[1], crossing[0] - centre[0]) * 180) / Math.PI;
    return arc(centre, chord, towards - 14, towards + 14);
  });
  const mark = from(vertex, HALVE.third, shown.third_deg);
  return (
    <Picture label={w("view_halve")} height={HALVE.height}>
      <g fill="none" stroke="currentColor" strokeLinecap="round">
        <path d={arc(vertex, first, 0, angle_deg)} strokeOpacity={0.6} />
        {lines.slice(2, -1).map((degrees) => (
          <path
            key={degrees}
            data-testid="earlier"
            d={line(vertex, from(vertex, leg, degrees))}
            strokeOpacity={0.45}
            strokeWidth={1.5}
          />
        ))}
        <path d={line(vertex, from(vertex, leg + 14, shown.third_deg))} strokeDasharray="5 4" strokeWidth={1.5} />
        <path
          d={line(vertex, from(vertex, leg, 0)) + line(vertex, from(vertex, leg, angle_deg))}
          stroke={hue(LEGS)}
          strokeWidth={3}
        />
        <path
          data-testid="found"
          d={line(vertex, from(vertex, Math.max(leg, far), shown.found_deg))}
          stroke={hue(FOUND)}
          strokeWidth={3}
        />
        <path data-testid="compass" d={compass.join("")} strokeWidth={1.5} />
      </g>
      <circle cx={at(crossing[0])} cy={at(crossing[1])} r={3.5} className="fill-current" />
      <text x={at(mark[0])} y={at(mark[1] + 5)} fontSize={14} textAnchor="middle" className="fill-current">
        1/3
      </text>
      <Readout angle={angle_deg} found={shown.found_deg} digits={2} />
    </Picture>
  );
}

/** The chart of the halvings: the picture, the frame in it, the lines of words, and the shares of the angle at its foot and top. */
const APPROACH = {
  height: 214,
  left: 64,
  right: 384,
  top: 14,
  foot: 158,
  ticks: 178,
  name: 202,
  shares: [0.2, 0.55],
} as const;

/** The angle found after every halving, jumping over the third and back, ever closer. */
export function ApproachView({ setup }: { setup: Setup }) {
  const w = useWords();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, foot, shares } = APPROACH;
  const x = (step: number) => left + ((right - left) * (step - 0.5)) / STEPS[1];
  const y = (degrees: number) =>
    foot - ((foot - top) * (degrees / setup.angle_deg - shares[0])) / (shares[1] - shares[0]);
  const found = Array.from({ length: STEPS[1] }, (_, n) => ({
    step: n + 1,
    degrees: figures({ ...setup, way: "halve", steps: n + 1 }).found_deg,
  }));
  const third = setup.angle_deg / 3;
  const ticks = [setup.angle_deg / 4, third, setup.angle_deg / 2];
  return (
    <Picture label={w("view_approach")} height={APPROACH.height} dock={false}>
      <g fill="none" stroke="currentColor">
        <path d={`M${left} ${top}V${foot}H${right}`} strokeOpacity={0.6} />
        <path d={`M${left} ${at(y(third))}H${right}`} strokeDasharray="5 4" strokeWidth={1.5} />
        <path d={`M${found.map((one) => `${at(x(one.step))} ${at(y(one.degrees))}`).join("L")}`} strokeOpacity={0.45} />
      </g>
      {found.map(({ step, degrees }) => (
        <circle
          key={step}
          data-testid={step <= setup.steps ? "reached" : "ahead"}
          cx={at(x(step))}
          cy={at(y(degrees))}
          r={step === setup.steps ? 6 : 4}
          fill={step <= setup.steps ? hue(FOUND) : "var(--bg-surface-2)"}
          stroke="currentColor"
        />
      ))}
      <g className="fill-current" fontSize={14}>
        {ticks.map((degrees) => (
          <text key={degrees} x={left - 8} y={at(y(degrees) + 5)} textAnchor="end">
            {`${formatNumber(degrees, 1, locale)}°`}
          </text>
        ))}
        {found.map(({ step }) => (
          <text key={step} x={at(x(step))} y={APPROACH.ticks} textAnchor="middle">
            {step}
          </text>
        ))}
        <text x={(left + right) / 2} y={APPROACH.name} textAnchor="middle">
          {w("names.halvings")}
        </text>
      </g>
    </Picture>
  );
}

/** The ruler at the circle: the picture's height, the vertex, how many units a centimetre is, and the ruler's width and overhang. */
const RULER = { height: 226, vertex: [292, 118], scale: 18.4, wide: 15, over: 10 } as const;

/** The marked ruler through the upper leg's point on the circle, its first mark on the lower leg's extension. */
export function RulerView({ setup }: { setup: Setup }) {
  const w = useWords();
  const hue = useChartHue();
  const { vertex, scale, wide, over } = RULER;
  const shown = figures({ ...setup, way: "ruler" });
  const r = RADIUS_CM * scale;
  const tilt = shown.found_deg;
  const first: Point = [vertex[0] - setup.mark_cm * scale, vertex[1]];
  const second = from(first, r, tilt);
  const crossing = from(first, r + shown.miss_cm * scale, tilt);
  const point = from(vertex, r, setup.angle_deg);
  const edge = [from(first, -over, tilt), from(point, over, tilt)] as const;
  const across = (p: Point): Point => from(p, wide, tilt + 90);
  const tick = (p: Point) => line(p, from(p, wide, tilt + 90));
  return (
    <Picture label={w("view_ruler")} height={RULER.height}>
      <path
        d={shape([edge[0], edge[1], across(edge[1]), across(edge[0])])}
        fill="currentColor"
        fillOpacity={0.14}
        stroke="currentColor"
        strokeOpacity={0.7}
      />
      <g fill="none" stroke="currentColor" strokeLinecap="round">
        <circle cx={vertex[0]} cy={vertex[1]} r={r} strokeOpacity={0.7} strokeWidth={1.5} />
        <path d={`M4 ${vertex[1]}H${vertex[0]}`} strokeOpacity={0.7} strokeWidth={1.5} />
        {shown.fits && <Thirds vertex={vertex} long={r} third={shown.third_deg} />}
        <path
          d={line(vertex, from(vertex, r + 10, 0)) + line(vertex, from(vertex, r + 10, setup.angle_deg))}
          stroke={hue(LEGS)}
          strokeWidth={3}
        />
        <path data-testid="between" d={line(first, second)} stroke={hue(FOUND)} strokeWidth={3} />
        <path d={tick(first) + tick(second)} strokeWidth={2.5} />
      </g>
      <g stroke="currentColor" strokeWidth={1.5}>
        <circle cx={at(point[0])} cy={at(point[1])} r={4} fill={hue(LEGS)} />
        <circle data-testid="crossing" cx={at(crossing[0])} cy={at(crossing[1])} r={5} fill="var(--bg-surface-2)" />
        <circle data-testid="second-mark" cx={at(second[0])} cy={at(second[1])} r={3} fill={hue(FOUND)} />
        <circle cx={at(first[0])} cy={at(first[1])} r={3} fill={hue(FOUND)} />
      </g>
      <Readout angle={setup.angle_deg} found={tilt} digits={1} />
    </Picture>
  );
}

/** The sheet: the picture's height, the corner's old place, how many units a centimetre is, and the sheet's side in centimetres. */
const PAPER = { height: 346, corner: [104, 334], scale: 14.2, side: 20 } as const;

/** A shape (convex, in centimetres) cut along the fold: the part nearer to the corner's old place, or the other. */
function cut(points: readonly Point[], side: (p: Point) => number, near: boolean): Point[] {
  const keep = (p: Point) => (near ? side(p) <= 0 : side(p) >= 0);
  return points.flatMap((p, n) => {
    const next = points[(n + 1) % points.length];
    const kept: Point[] = keep(p) ? [p] : [];
    if (keep(p) === keep(next)) return kept;
    const share = side(p) / (side(p) - side(next));
    return [...kept, [p[0] + share * (next[0] - p[0]), p[1] + share * (next[1] - p[1])] as const];
  });
}

/** The sheet with its two creases, folded so that the corner lies on the first of them. */
export function PaperView({ setup }: { setup: Setup }) {
  const w = useWords();
  const hue = useChartHue();
  const { corner, scale, side } = PAPER;
  const shown = figures({ ...setup, way: "paper" });
  const draw = ([x, y]: Point): Point => [corner[0] + x * scale, corner[1] - y * scale];
  const landed: Point = [setup.corner_cm, CREASE_CM];
  const second = secondPoint(setup.corner_cm);
  const away = landed[0] ** 2 + landed[1] ** 2;
  // The fold is every place as far from the corner's old place as from its new one; below naught is the corner's side.
  const beyond = ([x, y]: Point) => (2 * (x * landed[0] + y * landed[1])) / away - 1;
  const folded = (p: Point): Point => [p[0] - beyond(p) * landed[0], p[1] - beyond(p) * landed[1]];
  const sheet: Point[] = [
    [0, 0],
    [side, 0],
    [side, side],
    [0, side],
  ];
  const near = cut(sheet, beyond, true);
  const steep = setup.angle_deg > 45;
  const slope = Math.tan(rad(setup.angle_deg));
  const end: Point = steep ? [side / slope, side] : [side, side * slope];
  const creases = [1, 2].map((n) => n * CREASE_CM);
  const dots = [
    { key: "corner", old: [0, 0] as Point, now: landed },
    { key: "second", old: [0, 2 * CREASE_CM] as Point, now: second },
  ];
  return (
    <Picture label={w("view_paper")} height={PAPER.height}>
      <g stroke="currentColor" strokeLinejoin="round">
        <path d={shape(near.map(draw))} fill="none" strokeOpacity={0.6} strokeDasharray="3 4" />
        <path d={shape(cut(sheet, beyond, false).map(draw))} fill="var(--bg-surface)" strokeWidth={1.5} />
        {creases.map((up) => (
          <path key={up} d={line(draw([0, up]), draw([side, up]))} strokeOpacity={0.6} strokeDasharray="7 4" />
        ))}
        <path
          data-testid="flap"
          d={shape(near.map(folded).map(draw))}
          fill="currentColor"
          fillOpacity={0.22}
          strokeWidth={1.5}
        />
      </g>
      <g fill="none" strokeLinecap="round">
        {shown.fits && <Thirds vertex={corner} long={side * scale} third={shown.third_deg} />}
        <path
          d={line(corner, draw([side, 0])) + line(corner, draw(end))}
          stroke={hue(LEGS)}
          strokeWidth={3}
          strokeOpacity={0.9}
        />
      </g>
      <g stroke="currentColor" strokeWidth={1.5}>
        {dots.map(({ key, old, now }) => {
          const [a, b] = [draw(old), draw(now)];
          return (
            <g key={key}>
              <circle cx={at(a[0])} cy={at(a[1])} r={4} fill="var(--bg-surface-2)" />
              <circle data-testid={`landed-${key}`} cx={at(b[0])} cy={at(b[1])} r={5} fill={hue(FOUND)} />
            </g>
          );
        })}
      </g>
      <Readout angle={setup.angle_deg} found={shown.found_deg} digits={1} />
    </Picture>
  );
}

/** The dial: the picture's height, its centre, its radius, the ticks' inner ends (a degree that can be cut, one that cannot) and the figures'
 *  circle. */
const DIAL = { height: 236, vertex: [104, 220], radius: 178, inner: [64, 164], figures: 197 } as const;
const DEGREES = Array.from({ length: 90 }, (_, n) => n + 1);

/** Every whole degree up to 90: a long line for one that ruler and compass can cut in three, a short one for the others. */
export function DialView() {
  const w = useWords();
  const locale = useLocale();
  const hue = useChartHue();
  const { vertex, radius, inner } = DIAL;
  const tick = (degrees: number, low: number) => line(from(vertex, low, degrees), from(vertex, radius, degrees));
  const can = DEGREES.filter(canThird);
  const cannot = DEGREES.filter((degrees) => !canThird(degrees));
  return (
    <Picture label={w("view_dial")} height={DIAL.height} dock={false}>
      <g fill="none" stroke="currentColor">
        <path d={cannot.map((degrees) => tick(degrees, inner[1])).join("")} strokeOpacity={0.6} />
        <path d={line(vertex, from(vertex, radius, 0)) + arc(vertex, radius, 0, 90)} />
        {can.map((degrees) => (
          <path key={degrees} data-testid="can" d={tick(degrees, inner[0])} stroke={hue(FOUND)} strokeWidth={3} />
        ))}
      </g>
      <g className="fill-current" fontSize={14}>
        {can.map((degrees) => {
          const [x, y] = from(vertex, DIAL.figures, degrees);
          return (
            <text key={degrees} x={at(x)} y={at(y + 5)} textAnchor="middle">
              {`${formatNumber(degrees, 0, locale)}°`}
            </text>
          );
        })}
      </g>
    </Picture>
  );
}
