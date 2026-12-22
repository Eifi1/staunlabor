/**
 * The drawings of the machine that learns from its mistakes: `PlaneView` (the
 * dots, the line and its two sides), `SumView` (the sum behind the last answer)
 * and `LayersView` (what two layers say to the four corners).
 *
 * Apart from `perceptron-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `perceptron-charts.tsx`
 * the charts, `perceptron-sections.tsx` the text. Every number drawn is the
 * port's (`simulate/perceptron.ts`). A kind of dot has a shape beside its
 * colour, so the drawings read without the colours, in any palette.
 */

import { useRef, type KeyboardEvent, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  FIRST,
  SECOND,
  layered,
  rightOn,
  shown,
  type Board,
  type BoardName,
  type Dot,
  type Lesson,
} from "./simulate/perceptron";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues of the two kinds, +1 a circle and −1 a square. */
export const CIRCLE_HUE = 0;
export const SQUARE_HUE = 3;
const hueOf = (colour: number) => (colour > 0 ? CIRCLE_HUE : SQUARE_HUE);

type Place = readonly [number, number];
type Triple = readonly [number, number, number];

const PLANE = { width: 400, height: 320, left: 46, right: 388, top: 10, foot: 284 } as const;

/** What each board shows of the plane, in its units, and where its ticks stand. */
interface Window {
  x: Place;
  y: Place;
  xs: readonly number[];
  ys: readonly number[];
  /** The dots' size on the drawing, and how solid they are where flowers lie on one another. */
  size: number;
  solid: number;
}
const SQUARE: Window = {
  x: [-1.95, 1.95],
  y: [-1.56, 1.56],
  xs: [-1.5, 0, 1.5],
  ys: [-1.5, 0, 1.5],
  size: 5,
  solid: 0.95,
};
const WINDOWS: Record<BoardName, Window> = {
  rule: SQUARE,
  own: SQUARE,
  corners: { x: [-0.7, 1.7], y: [-0.46, 1.46], xs: [0, 1], ys: [0, 1], size: 9, solid: 0.95 },
  iris: { x: [4, 7.3], y: [0.6, 5.5], xs: [4, 5, 6, 7], ys: [1, 2, 3, 4, 5], size: 4, solid: 0.55 },
  mixed: { x: [1.8, 4], y: [0.8, 2.7], xs: [2, 3, 4], ys: [1, 1.5, 2, 2.5], size: 4, solid: 0.55 },
};

const xAt = (w: Window, v: number) => PLANE.left + ((v - w.x[0]) / (w.x[1] - w.x[0])) * (PLANE.right - PLANE.left);
const yAt = (w: Window, v: number) => PLANE.foot - ((v - w.y[0]) / (w.y[1] - w.y[0])) * (PLANE.foot - PLANE.top);

/** The part of the window where `s(x, y) · side` is not below nought, and the edge where `s` is nought. */
function halfOf(w: Window, [w1, w2, b]: Triple, side: 1 | -1) {
  const s = ([x, y]: Place) => side * (w1 * x + w2 * y + b);
  const corners: Place[] = [
    [w.x[0], w.y[0]],
    [w.x[1], w.y[0]],
    [w.x[1], w.y[1]],
    [w.x[0], w.y[1]],
  ];
  const area: Place[] = [];
  const edge: Place[] = [];
  corners.forEach((p, k) => {
    const q = corners[(k + 1) % 4];
    if (s(p) >= 0) area.push(p);
    if (s(p) >= 0 !== s(q) >= 0) {
      const f = s(p) / (s(p) - s(q));
      const cut: Place = [p[0] + f * (q[0] - p[0]), p[1] + f * (q[1] - p[1])];
      area.push(cut);
      edge.push(cut);
    }
  });
  return { area, edge };
}

const pathOf = (w: Window, places: readonly Place[]) =>
  places.map(([x, y]) => `${xAt(w, x).toFixed(1)},${yAt(w, y).toFixed(1)}`).join(" ");

/** One dot in the shape and colour of its kind. */
function Mark({
  colour,
  x,
  y,
  size,
  solid = 1,
  rim = false,
}: {
  colour: number;
  x: number;
  y: number;
  size: number;
  solid?: number;
  /** A thick rim: the machine has this one wrong now. */
  rim?: boolean;
}) {
  const hue = useChartHue();
  const look = {
    fill: hue(hueOf(colour)),
    fillOpacity: solid,
    stroke: rim ? "var(--text-primary)" : "var(--bg-surface)",
    strokeWidth: rim ? 2 : 0.8,
  };
  if (colour > 0) return <circle cx={x} cy={y} r={size} {...look} />;
  const half = 0.89 * size;
  return <rect x={x - half} y={y - half} width={2 * half} height={2 * half} {...look} />;
}

/** The two sides of the line, the line itself and, dashed, the one before it. */
function Sides({ w, now, before }: { w: Window; now: Triple; before: Triple | null }) {
  const hue = useChartHue();
  const { area, edge } = halfOf(w, now, 1);
  // Weights of nought call the whole plane "circle", though their sum is nought on either side.
  const rest = area.length && !edge.length ? [] : halfOf(w, now, -1).area;
  const old = before && halfOf(w, before, 1).edge;
  return (
    <g>
      {area.length > 2 && <polygon points={pathOf(w, area)} fill={hue(CIRCLE_HUE)} fillOpacity={0.16} />}
      {rest.length > 2 && <polygon points={pathOf(w, rest)} fill={hue(SQUARE_HUE)} fillOpacity={0.16} />}
      {old && old.length === 2 && (
        <polyline points={pathOf(w, old)} fill="none" stroke="currentColor" strokeWidth={1.4} strokeDasharray="5 4" />
      )}
      {edge.length === 2 && (
        <polyline points={pathOf(w, edge)} fill="none" stroke="var(--text-primary)" strokeWidth={2.6} />
      )}
    </g>
  );
}

/** Two lines set by hand: between them the second layer says "circle". */
function Band({ w }: { w: Window }) {
  const hue = useChartHue();
  const [first, second] = [halfOf(w, FIRST, 1), halfOf(w, SECOND, 1)];
  return (
    <g>
      <rect
        x={PLANE.left}
        y={PLANE.top}
        width={PLANE.right - PLANE.left}
        height={PLANE.foot - PLANE.top}
        fill={hue(CIRCLE_HUE)}
        fillOpacity={0.16}
      />
      {([-1, 1] as const).map((k) => {
        const weights = k < 0 ? FIRST : SECOND;
        const { area } = halfOf(w, weights, -1);
        return (
          <g key={k}>
            <polygon points={pathOf(w, area)} fill="var(--bg-surface-2)" />
            <polygon points={pathOf(w, area)} fill={hue(SQUARE_HUE)} fillOpacity={0.16} />
          </g>
        );
      })}
      {[first, second].map(({ edge }, k) => (
        <polyline key={k} points={pathOf(w, edge)} fill="none" stroke="var(--text-primary)" strokeWidth={2.6} />
      ))}
    </g>
  );
}

/** The frame's ticks and, for the flowers, what is measured along it. */
function Ticks({ name, w }: { name: BoardName; w: Window }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const flowers = name === "iris" || name === "mixed";
  const word = (axis: "x" | "y") =>
    flowers ? t(`experiments.perceptron.axes.${name}_${axis}`) : axis === "x" ? "x₁" : "x₂";
  const digits = (v: number) => (Number.isInteger(v) ? 0 : 1);
  return (
    <g fontSize={11} className="fill-current" pointerEvents="none">
      <rect
        x={PLANE.left}
        y={PLANE.top}
        width={PLANE.right - PLANE.left}
        height={PLANE.foot - PLANE.top}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      {w.xs.map((v) => (
        <text key={v} x={xAt(w, v)} y={PLANE.foot + 14} textAnchor="middle">
          {formatNumber(v, digits(v), locale)}
        </text>
      ))}
      {w.ys.map((v) => (
        <text key={v} x={PLANE.left - 5} y={yAt(w, v) + 4} textAnchor="end">
          {formatNumber(v, digits(v), locale)}
        </text>
      ))}
      <text x={PLANE.right} y={PLANE.height - 7} textAnchor="end">
        {word("x")}
      </text>
      <text transform={`translate(12 ${PLANE.top}) rotate(-90)`} textAnchor="end">
        {word("y")}
      </text>
    </g>
  );
}

/** A dot the reader can press: its place, its name and what the press does. */
function Pressable({ x, y, label, onPress }: { x: number; y: number; label: string; onPress: () => void }) {
  const press = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onPress();
  };
  return (
    <circle
      cx={x}
      cy={y}
      r={13}
      role="button"
      tabIndex={0}
      aria-label={label}
      fill="transparent"
      strokeWidth={2.4}
      strokeDasharray="4 3"
      className="cursor-pointer stroke-transparent outline-none focus-visible:stroke-current"
      onClick={(e) => {
        e.stopPropagation();
        onPress();
      }}
      onKeyDown={press}
    />
  );
}

/**
 * The plane: every dot in the shape of its kind, the side the machine calls
 * "circle" and the one it calls "square", the line between them, dashed the one
 * before the last mistake; a ring round the dot just shown, a thick rim round
 * those that stand wrong. `onPlace` sets a dot, `onPress` takes one.
 */
export function PlaneView({
  name,
  at,
  lesson,
  two = false,
  reveal = false,
  onPlace,
  onPress,
}: {
  name: BoardName;
  at: Board;
  lesson: Lesson;
  /** The two layers set by hand instead of the machine. */
  two?: boolean;
  /** Whether the hidden rule is drawn. */
  reveal?: boolean;
  onPlace?: (x: number, y: number) => void;
  onPress?: (dot: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  const w = WINDOWS[name];
  const wrong = (dot: Dot) =>
    two ? layered(dot[0] / at.per, dot[1] / at.per)[2] !== Number(dot[2] > 0) : !rightOn(at, lesson.weights, [dot]);
  const place = (e: MouseEvent) => {
    const p = svg.current && svgPoint(svg.current, e.clientX, e.clientY);
    if (!p || !onPlace) return;
    const x = w.x[0] + ((p[0] - PLANE.left) / (PLANE.right - PLANE.left)) * (w.x[1] - w.x[0]);
    const y = w.y[0] + ((PLANE.foot - p[1]) / (PLANE.foot - PLANE.top)) * (w.y[1] - w.y[0]);
    onPlace(x, y);
  };
  const places = at.dots.map(([x, y]): Place => [xAt(w, x / at.per), yAt(w, y / at.per)]);
  const shownNow = two || lesson.last === null ? null : places[lesson.last];
  const kind = (colour: number) => t(`experiments.perceptron.kinds.${colour > 0 ? "circle" : "square"}`);
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${PLANE.width} ${PLANE.height}`}
      role="group"
      aria-label={t("experiments.perceptron.view_plane")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none ${onPlace ? "cursor-crosshair" : ""}`}
      onClick={onPlace && place}
    >
      {two ? (
        <Band w={w} />
      ) : (
        <Sides w={w} now={shown(at, lesson.weights, 1)} before={lesson.missed ? shown(at, lesson.before, 1) : null} />
      )}
      {reveal && at.rule && (
        <polyline
          points={pathOf(w, halfOf(w, shown(at, at.rule, 0.01), 1).edge)}
          fill="none"
          stroke={hue(2)}
          strokeWidth={2.4}
          strokeDasharray="2 4"
        />
      )}
      {at.dots.map((dot, k) => (
        <Mark
          key={k}
          colour={dot[2]}
          x={places[k][0]}
          y={places[k][1]}
          size={w.size}
          solid={w.solid}
          rim={wrong(dot)}
        />
      ))}
      {shownNow && (
        <circle
          cx={shownNow[0]}
          cy={shownNow[1]}
          r={w.size + 5}
          fill="none"
          stroke="var(--text-primary)"
          strokeWidth={1.6}
        />
      )}
      <Ticks name={name} w={w} />
      {onPress &&
        at.dots.map((dot, k) => (
          <Pressable
            key={k}
            x={places[k][0]}
            y={places[k][1]}
            label={t("experiments.perceptron.dot", { k: String(k + 1), kind: kind(dot[2]) })}
            onPress={() => onPress(k)}
          />
        ))}
    </svg>
  );
}

const SUM = { width: 400, height: 176, from: 118, node: 286, rows: [34, 82, 130] } as const;

/**
 * The sum behind the last answer: the dot's two numbers and a 1, each times its
 * weight as it was then (the thicker the line, the more it counts), what comes
 * out, what the machine said for it, and what it was.
 */
export function SumView({ at, lesson, step }: { at: Board; lesson: Lesson; step: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string) => t(`experiments.perceptron.sum.${key}`);
  const n = (value: number) => formatNumber(value, 2, locale);
  const dot = lesson.last === null ? null : at.dots[lesson.last];
  const weights = shown(at, dot ? lesson.before : lesson.weights, step);
  const inputs = dot ? [dot[0] / at.per, dot[1] / at.per, 1] : [null, null, 1];
  const parts = weights.map((weight, k) => weight * (inputs[k] ?? 0));
  const largest = Math.max(1e-9, ...parts.map(Math.abs));
  const sum = parts[0] + parts[1] + parts[2];
  // The sum's sign from the whole parts: a nought that is one stays one.
  const says = dot && rightOn(at, lesson.before, [[dot[0], dot[1], 1]]) ? 1 : -1;
  const middle = SUM.rows[1];
  return (
    <svg
      viewBox={`0 0 ${SUM.width} ${SUM.height}`}
      role="img"
      aria-label={t("experiments.perceptron.view_sum")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {SUM.rows.map((y, k) => (
        <g key={y}>
          <line
            x1={SUM.from}
            y1={y}
            x2={SUM.node}
            y2={middle}
            stroke={dot && parts[k] !== 0 ? hue(hueOf(parts[k])) : "currentColor"}
            strokeWidth={dot ? 1 + 7 * (Math.abs(parts[k]) / largest) : 1}
            strokeOpacity={0.75}
          />
          <text x={12} y={y - 3} fontSize={13} fill="var(--text-primary)">
            {k < 2 ? `x${"₁₂"[k]} = ${inputs[k] === null ? "–" : n(inputs[k] ?? 0)}` : "1"}
          </text>
          <text x={12} y={y + 14} fontSize={12} className="fill-current">
            {`× ${["w₁", "w₂", "b"][k]} = ${n(weights[k])}`}
          </text>
        </g>
      ))}
      <circle cx={SUM.node} cy={middle} r={30} fill="var(--bg-surface)" stroke="currentColor" strokeWidth={1.6} />
      <text x={SUM.node} y={middle + 5} fontSize={14} fontWeight={600} textAnchor="middle" fill="var(--text-primary)">
        {dot ? n(sum) : "–"}
      </text>
      <text x={SUM.node} y={middle + 46} fontSize={11} textAnchor="middle" className="fill-current">
        {v("sum")}
      </text>
      <g fontSize={11} textAnchor="middle" className="fill-current">
        <text x={360} y={30}>
          {v("says")}
        </text>
        <text x={360} y={106}>
          {v("is")}
        </text>
      </g>
      {dot && (
        <g>
          <Mark colour={says} x={360} y={52} size={12} />
          <Mark colour={dot[2]} x={360} y={128} size={12} />
        </g>
      )}
      {dot && (
        <text x={360} y={162} fontSize={12} fontWeight={600} textAnchor="middle" fill="var(--text-primary)">
          {v(lesson.missed ? "wrong" : "right")}
        </text>
      )}
    </svg>
  );
}

const TABLE = { width: 400, height: 176, row: 30, top: 40, columns: [62, 170, 262, 354] } as const;

/** What the two layers set by hand say to each corner: the first two machines, then the one that looks at them. */
export function LayersView({ at }: { at: Board }) {
  const { t } = useTranslation();
  const v = (key: string) => t(`experiments.perceptron.table.${key}`);
  return (
    <svg
      viewBox={`0 0 ${TABLE.width} ${TABLE.height}`}
      role="img"
      aria-label={t("experiments.perceptron.view_layers")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} textAnchor="middle" className="fill-current">
        {(["corner", "first", "second", "last"] as const).map((key, k) => (
          <text key={key} x={TABLE.columns[k]} y={20}>
            {v(key)}
          </text>
        ))}
      </g>
      <line x1={12} y1={30} x2={TABLE.width - 12} y2={30} stroke="currentColor" />
      {at.dots.map(([x, y], k) => {
        const [first, second, last] = layered(x, y);
        const line = TABLE.top + k * TABLE.row + 12;
        return (
          <g key={k} fontSize={14} textAnchor="middle" fill="var(--text-primary)">
            <text x={TABLE.columns[0]} y={line + 5}>{`${x}, ${y}`}</text>
            <text x={TABLE.columns[1]} y={line + 5}>
              {first}
            </text>
            <text x={TABLE.columns[2]} y={line + 5}>
              {second}
            </text>
            <Mark colour={last ? 1 : -1} x={TABLE.columns[3]} y={line} size={9} />
          </g>
        );
      })}
    </svg>
  );
}
