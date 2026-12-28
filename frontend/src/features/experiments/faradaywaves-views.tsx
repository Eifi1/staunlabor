/**
 * The drawings of Faraday's waves: `SceneView`, `TracesView`, `ThresholdView`, `TrickView`.
 *
 * The page (`faradaywaves-page.tsx`) holds the state and the play, `faradaywaves-sections.tsx` the text below it, and this file the drawings.
 * Each view's own comment says what it shows. Every number drawn is the port's (`simulate/faradaywaves.ts`).
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  READ_OFF,
  dish,
  gain,
  ripple,
  thresholdG,
  type Pattern,
  type RippleFigures,
  type Setup,
} from "./simulate/faradaywaves";
import { STAGE, VIEW_FRAME } from "./stage";

const UP_HUE = 0;
const DOWN_HUE = 1;

const useWords = (part: string) => {
  const { t } = useTranslation();
  return (key: string, values?: Record<string, string>) => t(`experiments.faradaywaves.${part}.${key}`, values);
};

/** The points of a path as an SVG polyline wants them. */
const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The scene in its own units: 9 a millimetre in both halves; the dish's inside from the side, its floor at rest, and the piece seen from
 *  above. */
const SCENE = { width: 600, height: 312, mm: 9 };
const SIDE_BOX = { left: 26, right: 290, floor: 216, wall: 6 };
const TOP_BOX = { x: 326, y: 40, size: 256 };
/** How far the dish is drawn to move, not to scale; the ripples' greatest height as a share of their length (both chosen). */
const STROKE = 9;
const STEEPEST = 1 / 12;

/** The dish cut open: its floor and walls moving about the dashed line at rest, the liquid with its ripples. */
function SideView({ setup, shown, height, shakes }: SceneProps) {
  const hue = useChartHue();
  const { left, right, floor, wall } = SIDE_BOX;
  const bottom = floor - STROKE * dish(shakes);
  const surface = bottom - SCENE.mm * setup.depth_mm;
  const long = SCENE.mm * shown.wave_mm;
  const high = long * STEEPEST * height * ripple(0.5, shakes);
  const top = Array.from({ length: 133 }, (_, i) => {
    const x = left + (i * (right - left)) / 132;
    return [x, surface - high * Math.cos((2 * Math.PI * (x - left)) / long)] as const;
  });
  return (
    <g>
      <polygon
        points={`${line(top)} ${right},${bottom} ${left},${bottom}`}
        fill={hue(UP_HUE)}
        fillOpacity={0.35}
        stroke="none"
      />
      <polyline points={line(top)} fill="none" stroke={hue(UP_HUE)} strokeWidth={2.5} />
      <path
        d={`M${left - wall / 2},${surface - 34} V${bottom + wall / 2} H${right + wall / 2} V${surface - 34}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={wall}
      />
      <path
        d={`M${left - 12},${floor + wall / 2} H${left - 22} M${right + 12},${floor + wall / 2} H${right + 22}`}
        stroke="currentColor"
        strokeWidth={2}
      />
    </g>
  );
}

interface Spot {
  x: number;
  y: number;
  /** How high the pattern reaches there, −1 to 1. */
  high: number;
}

/** The hills and hollows of a pattern of ripples `long` apart, over the square from above. */
function spotsOf(pattern: Pattern, long: number): Spot[] {
  const { size } = TOP_BOX;
  const spots: Spot[] = [];
  if (pattern === "squares") {
    // Two sets of ridges at right angles: hills where ridges cross, hollows half a length on in both directions.
    const most = Math.ceil(size / long) + 1;
    for (let i = 0; i <= most; i++) {
      for (let j = 0; j <= most; j++) {
        spots.push({ x: i * long, y: j * long, high: 1 }, { x: (i + 0.5) * long, y: (j + 0.5) * long, high: -1 });
      }
    }
    return spots;
  }
  // Three sets at 60°: hills on a lattice of triangles, round each six hollows half as deep.
  const step = (2 * long) / Math.sqrt(3);
  const most = Math.ceil(size / step) + 1;
  for (let i = -most; i <= most; i++) {
    for (let j = 0; j <= Math.ceil(size / long) + 1; j++) {
      const [x, y] = [(i + j / 2) * step, j * long];
      spots.push({ x, y, high: 1 }, { x, y: y + (2 * long) / 3, high: -0.5 }, { x, y: y - (2 * long) / 3, high: -0.5 });
    }
  }
  return spots;
}

/** The pattern standing still at its fullest, each hill in the colour `up` names and each hollow in `down`'s. */
function PatternShape({ pattern, long, up, down }: { pattern: Pattern; long: number; up: string; down: string }) {
  const { size } = TOP_BOX;
  if (pattern === "stripes") {
    const ridges = Array.from({ length: Math.ceil((2 * size) / long) + 1 }, (_, i) => i);
    return (
      <>
        {ridges.map((i) => (
          <rect
            key={i}
            x={(i * long) / 2 - long / 4}
            width={long / 2}
            height={size}
            fill={`url(#${i % 2 ? down : up}-ridge)`}
          />
        ))}
      </>
    );
  }
  const reach = pattern === "squares" ? 0.48 * long : 0.5 * long;
  const seen = spotsOf(pattern, long).filter(
    ({ x, y }) => x > -reach && y > -reach && x < size + reach && y < size + reach,
  );
  return (
    <>
      {seen.map(({ x, y, high }) => (
        <circle
          key={`${x.toFixed(2)} ${y.toFixed(2)}`}
          cx={x}
          cy={y}
          r={reach * (high === -0.5 ? 0.75 : 1)}
          fill={`url(#${high > 0 ? up : down})`}
          fillOpacity={Math.abs(high)}
        />
      ))}
    </>
  );
}

/** A colour that fades out from a hill's middle, and one from a ridge's line. */
function Fades({ id, colour }: { id: string; colour: string }) {
  return (
    <>
      <radialGradient id={id}>
        <stop offset="0" stopColor={colour} />
        <stop offset="0.45" stopColor={colour} stopOpacity={0.75} />
        <stop offset="1" stopColor={colour} stopOpacity={0} />
      </radialGradient>
      <linearGradient id={`${id}-ridge`}>
        <stop offset="0" stopColor={colour} stopOpacity={0} />
        <stop offset="0.5" stopColor={colour} />
        <stop offset="1" stopColor={colour} stopOpacity={0} />
      </linearGradient>
    </>
  );
}

/** The same ripples from above: the hills in one colour, the hollows in the other, the fainter the flatter; a shake on, they have changed
 *  places. */
function FromAbove({ shown, height, shakes }: Omit<SceneProps, "setup">) {
  const hue = useChartHue();
  const id = useId();
  const now = height * ripple(0.5, shakes);
  const long = SCENE.mm * shown.wave_mm;
  const { x, y, size } = TOP_BOX;
  const [hill, hollow, clip] = [`${id}-hill`, `${id}-hollow`, `${id}-clip`];
  const turned = now < 0;
  const shape = useMemo(
    () => (
      <PatternShape pattern={shown.pattern} long={long} up={turned ? hollow : hill} down={turned ? hill : hollow} />
    ),
    [shown.pattern, long, turned, hill, hollow],
  );
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <Fades id={hill} colour={hue(UP_HUE)} />
        <Fades id={hollow} colour={hue(DOWN_HUE)} />
        <clipPath id={clip}>
          <rect width={size} height={size} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`} opacity={Math.abs(now)}>
        {shape}
      </g>
      <rect width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.5} />
    </g>
  );
}

interface SceneProps {
  setup: Setup;
  shown: RippleFigures;
  /** How high the ripples swing now, as a share of the page's highest. */
  height: number;
  shakes: number;
}

/**
 * The dish cut open, shaking, and a piece of its surface from above, at the same moment and the same scale. The dish's movement is drawn
 * larger than it is, since the real one is mostly too small to see.
 */
export function SceneView(props: SceneProps) {
  const s = useWords("scene");
  const v = useWords("views");
  const { left } = SIDE_BOX;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={v("scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={left - 3} y={27} fontSize={17} className="fill-current">
        {s("side")}
      </text>
      <text x={TOP_BOX.x} y={27} fontSize={17} className="fill-current">
        {s("above")}
      </text>
      <SideView {...props} />
      <FromAbove shown={props.shown} height={props.height} shakes={props.shakes} />
      <path d={`M${left},276 v6 H${left + 10 * SCENE.mm} v-6`} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <text x={left + 10 * SCENE.mm + 10} y={286} fontSize={17} className="fill-current">
        {"1\u00a0cm"}
      </text>
    </svg>
  );
}

const TRACES = { width: 340, height: 190, left: 16, right: 324, shakes: 4, high: 20 };
/** The dish's row and the ripples', each by its words, its middle line and where it stands after so many shakes. */
const ROWS = [
  { key: "dish", y: 56, at: dish, hue: DOWN_HUE },
  { key: "ripple", y: 142, at: (shakes: number) => ripple(0.5, shakes), hue: UP_HUE },
] as const;

/** Four shakes of the dish and, below, what a hill does in the same time: two swings. The dots stand where both are now. */
export function TracesView({ shakes }: { shakes: number }) {
  const w = useWords("traces");
  const v = useWords("views");
  const hue = useChartHue();
  const x = (s: number) => TRACES.left + (s / TRACES.shakes) * (TRACES.right - TRACES.left);
  const now = shakes % TRACES.shakes;
  return (
    <svg
      viewBox={`0 0 ${TRACES.width} ${TRACES.height}`}
      role="img"
      aria-label={v("traces")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ROWS.map(({ key, y, at, hue: index }) => (
        <g key={key}>
          <text x={TRACES.left} y={y - 32} fontSize={11.5} className="fill-current">
            {w(key)}
          </text>
          <path
            d={`M${TRACES.left},${y} H${TRACES.right} M${x(now)},${y - TRACES.high} V${y + TRACES.high}`}
            stroke="currentColor"
            strokeOpacity={0.4}
          />
          <polyline
            points={line(
              Array.from({ length: 161 }, (_, i) => {
                const s = (i * TRACES.shakes) / 160;
                return [x(s), y - TRACES.high * at(s)] as const;
              }),
            )}
            fill="none"
            stroke={hue(index)}
            strokeWidth={2.2}
          />
          <circle cx={x(now)} cy={y - TRACES.high * at(now)} r={5} fill={hue(index)} />
        </g>
      ))}
    </svg>
  );
}

/** The threshold's chart in its own units: across the shakes a second, up the shaking in g, by powers of ten. */
const CHART = { width: 340, height: 236, left: 42, right: 326, top: 30, base: 190, lowest: 0.03, highest: 30 };
const BEATS = [20, 40, 60, 80, 100] as const;
const PULLS = [0.1, 1, 10] as const;

/**
 * How hard one must shake for ripples to grow, over the beat, for the liquid and the depth chosen, and where the reader's shaking stands. For
 * the thinner oil at 3 mm also what was measured.
 */
export function ThresholdView({ setup }: { setup: Setup }) {
  const w = useWords("limit");
  const v = useWords("views");
  const locale = useLocale();
  const hue = useChartHue();
  const { liquid, depth_mm: depth } = setup;
  const x = (hz: number) => CHART.left + ((hz - 20) / 80) * (CHART.right - CHART.left);
  const y = (g: number) =>
    CHART.base - (Math.log(g / CHART.lowest) / Math.log(CHART.highest / CHART.lowest)) * (CHART.base - CHART.top);
  const curve = useMemo(
    () => Array.from({ length: 41 }, (_, i) => [20 + 2 * i, thresholdG(liquid, 20 + 2 * i, depth)] as const),
    [liquid, depth],
  );
  // Under a threshold the scale does not reach, the line runs along the axis.
  const points = curve.map(([hz, g]) => [x(hz), y(Math.max(g, CHART.lowest))] as const);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={v("limit")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={`${line(points)} ${CHART.right},${CHART.top} ${CHART.left},${CHART.top}`}
        fill={hue(UP_HUE)}
        fillOpacity={0.16}
      />
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <polyline points={line(points)} fill="none" stroke={hue(UP_HUE)} strokeWidth={2.4} />
      {PULLS.map((g) => (
        <g key={g}>
          <line x1={CHART.left - 4} x2={CHART.left} y1={y(g)} y2={y(g)} stroke="currentColor" />
          <text x={CHART.left - 7} y={y(g) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(g, g < 1 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      {BEATS.map((hz) => (
        <g key={hz}>
          <line x1={x(hz)} x2={x(hz)} y1={CHART.base} y2={CHART.base + 4} stroke="currentColor" />
          <text x={x(hz)} y={CHART.base + 17} fontSize={11} textAnchor="middle" className="fill-current">
            {formatNumber(hz, 0, locale)}
          </text>
        </g>
      ))}
      <text x={8} y={17} fontSize={11} className="fill-current">
        {w("up")}
      </text>
      <text x={CHART.right} y={CHART.base + 36} fontSize={11} textAnchor="end" className="fill-current">
        {w("across")}
      </text>
      {liquid === "thin" &&
        depth === 3 &&
        READ_OFF.map(([hz, g]) => (
          <rect
            key={hz}
            x={x(hz) - 4}
            y={y(g) - 4}
            width={8}
            height={8}
            fill="var(--bg-surface-2)"
            stroke="currentColor"
            strokeWidth={1.8}
          />
        ))}
      <circle
        cx={x(setup.hz)}
        cy={y(setup.shake_g)}
        r={6}
        fill={hue(DOWN_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={1.5}
      />
    </svg>
  );
}

const TRICK = { width: 340, height: 216, left: 16, right: 324, shakes: 2, high: 34 };
/** The two ripples compared: at half the beat and at the full beat. */
const SHARES = [
  { key: "half", share: 0.5, y: 74 },
  { key: "full", share: 1, y: 170 },
] as const;

/** What the shaking gives a ripple (above the line) and takes from it (below) over two shakes: for one at half the beat and one at the full
 *  beat. */
export function TrickView() {
  const w = useWords("trick");
  const v = useWords("views");
  const hue = useChartHue();
  const x = (s: number) => TRICK.left + (s / TRICK.shakes) * (TRICK.right - TRICK.left);
  const area = (share: number, y: number, sign: 1 | -1) => {
    const top = Array.from({ length: 201 }, (_, i) => {
      const s = (i * TRICK.shakes) / 200;
      return [x(s), y - TRICK.high * sign * Math.max(0, sign * gain(share, s))] as const;
    });
    return `${TRICK.left},${y} ${line(top)} ${TRICK.right},${y}`;
  };
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={v("trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {SHARES.map(({ key, share, y }) => (
        <g key={key}>
          <text x={TRICK.left} y={y - TRICK.high - 12} fontSize={11.5} className="fill-current">
            {w(key)}
          </text>
          <polygon points={area(share, y, 1)} fill={hue(UP_HUE)} />
          <polygon points={area(share, y, -1)} fill={hue(DOWN_HUE)} />
          <line x1={TRICK.left} x2={TRICK.right} y1={y} y2={y} stroke="currentColor" />
        </g>
      ))}
    </svg>
  );
}
