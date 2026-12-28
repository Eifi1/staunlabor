/**
 * The drawings of the page of a rope round the Earth: `RopeView`, `HeightChart` and `CornerView`.
 *
 * Apart from `ropeearth-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `ropeearth-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/ropeearth.ts`).
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { lengthText } from "./ropeearth-length";
import {
  COMPANIONS_M,
  figures,
  pulled,
  RADIUS_M,
  type Companion,
  type Lift,
  type RopeearthFigures,
  type Setup,
} from "./simulate/ropeearth";
import { STAGE, VIEW_FRAME } from "./stage";

const ROPE_HUE = 1;
const EVEN_HUE = 0;

/** The view in its own units: the whole ball on the left, its highest point to scale in the middle, the thing for comparison on the right. */
const VIEW = {
  width: 360,
  height: 250,
  whole: 60,
  middle: 122,
  scene: 170,
  edge: 218,
  beside: 289,
  base: 205,
} as const;
/** The whole ball: its largest radius, how far the rope may reach, and the least height at which the rope is drawn. */
const WHOLE = { radius: 44, around: 54, tall: 168, even: 10, point: 22, y: 122 } as const;
/** How high the rope or the thing beside it stands at most, and how wide that thing may be. */
const ROOM = { height: 133, width: 126 } as const;
/** A ball larger than this is drawn flat: within the scene it falls by less than a unit. */
const FLAT = 5000;

/** The things beside the rope, one high and standing on naught, y downwards; and how wide each is. */
const SHAPES: Readonly<Record<Companion, { wide: number; path: string }>> = {
  die: { wide: 1, path: "M-.5 0V-1H.5V0ZM-.08 -.5a.08 .08 0 1 0 .16 0a.08 .08 0 1 0 -.16 0Z" },
  cat: {
    wide: 2.1,
    path:
      "M-.7 0L-.74 -.5Q-.8 -.95 -.55 -1L.5 -1Q.6 -1.02 .66 -1.15L.7 -1.42L.8 -1.28L.92 -1.28L1 -1.42L1.04 -1.15Q1.05 -.88 .8 -.86" +
      "Q.66 -.7 .62 -.5L.62 0L.5 0L.46 -.45L.38 -.45L.36 0L.24 0L.22 -.45L-.4 -.45L-.42 0L-.54 0L-.56 -.4L-.58 0Z" +
      "M-.7 -.98Q-.98 -1.05 -.95 -1.42L-1.05 -1.42Q-1.08 -.88 -.74 -.82Z",
  },
  person: {
    wide: 0.45,
    path:
      "M-.08 -.92a.08 .08 0 1 0 .16 0a.08 .08 0 1 0 -.16 0Z" +
      "M-.12 -.81H.12Q.17 -.81 .17 -.75V-.44H.11V0H.015V-.42H-.015V0H-.11V-.44H-.17V-.75Q-.17 -.81 -.12 -.81Z",
  },
  house: { wide: 1.1, path: "M-.45 0V-.6H-.55L0 -1L.55 -.6H.45V0ZM-.08 0V-.25H.08V0Z" },
  minster: {
    wide: 0.7,
    path: "M-.3 0V-.6L-.27 -.62V-.74L-.2 -1L-.13 -.74V-.62L-.1 -.6V-.34H.25L.35 -.2V0Z",
  },
  eiffel: {
    wide: 0.4,
    path: "M-.19 0Q-.06 -.3 -.045 -.5Q-.01 -.8 -.01 -1H.01Q.01 -.8 .045 -.5Q.06 -.3 .19 0H.11Q0 -.18 -.11 0Z",
  },
};

/** The rope round a ball of radius `r` whose top is at `x`, `y`, raised by `gap`: a wider circle, or two straight pieces and the rest on the ball. */
function ropeRound(x: number, y: number, r: number, gap: number, lift: Lift): string {
  const n = (value: number) => value.toFixed(2);
  if (lift === "even") {
    const [wide, across] = [n(r + gap), n(2 * (r + gap))];
    return `M${n(x)} ${n(y - gap)}a${wide} ${wide} 0 1 1 0 ${across}a${wide} ${wide} 0 1 1 0 -${across}Z`;
  }
  const down = r / (r + gap);
  const [side, foot] = [r * Math.sqrt(1 - down * down), y + r - r * down];
  return `M${n(x)} ${n(y - gap)}L${n(x + side)} ${n(foot)}A${n(r)} ${n(r)} 0 1 1 ${n(x - side)} ${n(foot)}Z`;
}

/** The rope over a ball too large to show its curve: level, or falling by the slope on both sides of the highest point. */
function ropeOver(x: number, y: number, shown: RopeearthFigures, lift: Lift): string {
  const reach = 60;
  const fall = lift === "even" ? 0 : reach * Math.tan((shown.slope_deg * Math.PI) / 180);
  return `M${x - reach} ${(y + fall).toFixed(2)}L${x} ${y.toFixed(2)}L${x + reach} ${(y + fall).toFixed(2)}`;
}

/** The whole ball with the rope, true to scale where its height is large enough there, else enlarged to the least height in `WHOLE`. */
function WholeBall({ shown, lift }: { shown: RopeearthFigures; lift: Lift }) {
  const hue = useChartHue();
  const ratio = shown.height_m / shown.radius_m;
  const room = lift === "even" ? WHOLE.around / (1 + ratio) : WHOLE.tall / (2 + ratio);
  const r = Math.min(WHOLE.radius, room);
  const gap = Math.max(lift === "even" ? WHOLE.even : WHOLE.point, ratio * r);
  const top = lift === "even" ? WHOLE.y - r : WHOLE.y - (2 * r + gap) / 2 + gap;
  return (
    <>
      <circle cx={VIEW.whole} cy={top + r} r={r} fill="currentColor" fillOpacity={0.18} stroke="currentColor" />
      <path
        d={ropeRound(VIEW.whole, top, r, gap, lift)}
        fill="none"
        stroke={hue(ROPE_HUE)}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
    </>
  );
}

/** The rope round the ball: the whole of it, and beside it the place where it stands highest, to scale, with something to compare. */
export function RopeView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const shown = figures(setup);
  const beside = COMPANIONS_M[shown.companion];
  const shape = SHAPES[shown.companion];
  const scale = Math.min(ROOM.height / Math.max(shown.height_m, beside), ROOM.width / (shape.wide * beside));
  const [r, gap] = [shown.radius_m * scale, shown.height_m * scale];
  const rope = VIEW.base - gap;
  const flat = r > FLAT;
  const words = (key: string) => t(`experiments.ropeearth.${key}`);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={words("view_rope")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect x={VIEW.middle} y={24} width={VIEW.edge - VIEW.middle} height={VIEW.height - 32} />
      </clipPath>
      <WholeBall shown={shown} lift={setup.lift} />
      <line x1={VIEW.middle} y1={8} x2={VIEW.middle} y2={VIEW.height - 8} stroke="currentColor" strokeOpacity={0.3} />
      <g clipPath={`url(#${clip})`}>
        {flat ? (
          <path
            d={`M0 ${VIEW.base}H${VIEW.width}V${VIEW.height}H0Z`}
            fill="currentColor"
            fillOpacity={0.18}
            stroke="currentColor"
          />
        ) : (
          <circle
            cx={VIEW.scene}
            cy={VIEW.base + r}
            r={r}
            fill="currentColor"
            fillOpacity={0.18}
            stroke="currentColor"
          />
        )}
        <path
          d={
            flat ? ropeOver(VIEW.scene, rope, shown, setup.lift) : ropeRound(VIEW.scene, VIEW.base, r, gap, setup.lift)
          }
          fill="none"
          stroke={hue(ROPE_HUE)}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
      </g>
      <line x1={VIEW.scene} y1={VIEW.base} x2={VIEW.scene} y2={rope} stroke={hue(ROPE_HUE)} strokeWidth={1.2} />
      <path
        d={shape.path}
        transform={`translate(${VIEW.beside} ${VIEW.base}) scale(${(beside * scale).toFixed(3)})`}
        fill="currentColor"
        fillOpacity={0.6}
        fillRule="evenodd"
      />
      <line x1={VIEW.edge + 4} y1={VIEW.base} x2={VIEW.width - 4} y2={VIEW.base} stroke="currentColor" />
      <line
        x1={VIEW.scene}
        y1={rope}
        x2={VIEW.width - 4}
        y2={rope}
        stroke={hue(ROPE_HUE)}
        strokeWidth={1.2}
        strokeDasharray="4 4"
      />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={VIEW.whole} y={17}>
          {words("rope.whole")}
        </text>
        <text x={(VIEW.middle + VIEW.width) / 2} y={17}>
          {words("rope.scale")}
        </text>
        <text x={VIEW.whole} y={VIEW.height - 10}>
          {words(`play.balls.${setup.ball}`)}
        </text>
        <text x={VIEW.scene} y={rope - 9} fontSize={13} fontWeight={700}>
          {lengthText(shown.height_m, locale)}
        </text>
        <text x={VIEW.beside} y={VIEW.base + 17}>
          {words(`rope.beside.${shown.companion}`)}
        </text>
        <text x={VIEW.beside} y={VIEW.base + 32}>
          {beside < 1 ? `${formatSig(100 * beside, locale)}\u00a0cm` : `${formatSig(beside, locale)}\u00a0m`}
        </text>
      </g>
    </svg>
  );
}

/** The chart's frame in its own units, and its two scales as powers of ten of a metre. */
const CHART = { width: 360, height: 208, left: 48, right: 346, top: 28, base: 164, x: [-1, 9], y: [-4, 4] } as const;

/** How high the added rope comes over the ball's radius, from a football to the Sun, raised evenly and pulled up at one point. */
export function HeightChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.ropeearth.chart.${key}`);
  const x = (radius: number) =>
    CHART.left + ((Math.log10(radius) - CHART.x[0]) / (CHART.x[1] - CHART.x[0])) * (CHART.right - CHART.left);
  const y = (height: number) =>
    CHART.base - ((Math.log10(height) - CHART.y[0]) / (CHART.y[1] - CHART.y[0])) * (CHART.base - CHART.top);
  const even = y(figures(setup).even_m);
  const point = (radius: number) => y(pulled(radius, setup.extra_m).height_m);
  const curve = Array.from({ length: 41 }, (_, i) => 10 ** (CHART.x[0] + i / 4))
    .map((radius) => `${x(radius).toFixed(1)},${point(radius).toFixed(1)}`)
    .join(" ");
  const here = RADIUS_M[setup.ball];
  const labelled = 10 ** 4.5;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.ropeearth.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={even} x2={CHART.right} y2={even} stroke={hue(EVEN_HUE)} strokeWidth={2.5} />
      <polyline points={curve} fill="none" stroke={hue(ROPE_HUE)} strokeWidth={2.5} />
      {Object.entries(RADIUS_M).map(([ball, radius]) => (
        <g key={ball}>
          <circle cx={x(radius)} cy={even} r={3.5} fill={hue(EVEN_HUE)} />
          <circle cx={x(radius)} cy={point(radius)} r={3.5} fill={hue(ROPE_HUE)} />
        </g>
      ))}
      <circle
        cx={x(here)}
        cy={setup.lift === "even" ? even : point(here)}
        r={6.5}
        fill={hue(setup.lift === "even" ? EVEN_HUE : ROPE_HUE)}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <g fontSize={12} className="fill-current">
        <text x={6} y={16}>
          {w("axis_height")}
        </text>
        {[
          { at: 0.001, name: "1\u00a0mm" },
          { at: 1, name: "1\u00a0m" },
          { at: 1000, name: "1\u00a0km" },
        ].map(({ at, name }) => (
          <text key={name} x={CHART.left - 6} y={y(at) + 4} textAnchor="end">
            {name}
          </text>
        ))}
        {[
          { at: 1, name: "1\u00a0m" },
          { at: 1000, name: "1\u00a0km" },
          { at: 1e6, name: "1000\u00a0km" },
        ].map(({ at, name }) => (
          <text key={name} x={x(at)} y={CHART.base + 16} textAnchor="middle">
            {name}
          </text>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 8} textAnchor="middle">
          {w("axis_radius")}
        </text>
        <text x={x(labelled)} y={point(labelled) - 26} textAnchor="middle">
          {w("point")}
        </text>
        <text x={CHART.right - 2} y={even - 10} textAnchor="end">
          {w("even")}
        </text>
      </g>
    </svg>
  );
}

/** The square's middle, the rope's distance from it, and where its corners' arcs come together. */
const CORNERS = { width: 360, height: 220, x: 122, y: 110, gap: 30, circle: 298 } as const;

/** A rope at one distance round a square `side` wide: straight beside the sides, a quarter circle at each corner; the four quarters make one circle. */
export function CornerView({ side }: { side: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { gap, x, y } = CORNERS;
  const half = side / 2;
  const quarters = [
    { name: "ne", at: [1, -1] },
    { name: "se", at: [1, 1] },
    { name: "sw", at: [-1, 1] },
    { name: "nw", at: [-1, -1] },
  ] as const;
  const quarter = (cx: number, cy: number, [right, down]: readonly [number, number]) =>
    `M${cx} ${cy}L${cx + right * gap} ${cy}A${gap} ${gap} 0 0 ${right * down > 0 ? 1 : 0} ${cx} ${cy + down * gap}Z`;
  return (
    <svg
      viewBox={`0 0 ${CORNERS.width} ${CORNERS.height}`}
      role="img"
      aria-label={t("experiments.ropeearth.view_corner")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={x - half}
        y={y - half}
        width={side}
        height={side}
        fill="currentColor"
        fillOpacity={0.18}
        stroke="currentColor"
      />
      <path
        d={
          `M${x - half} ${y - half - gap}h${side}M${x - half} ${y + half + gap}h${side}` +
          `M${x - half - gap} ${y - half}v${side}M${x + half + gap} ${y - half}v${side}`
        }
        stroke="currentColor"
        strokeWidth={2.5}
      />
      {quarters.map(({ name, at }) => (
        <g key={name} fill={hue(ROPE_HUE)} fillOpacity={0.25} stroke={hue(ROPE_HUE)} strokeWidth={2.5}>
          <path d={quarter(x + at[0] * half, y + at[1] * half, at)} />
          <path d={quarter(CORNERS.circle, y, at)} />
        </g>
      ))}
    </svg>
  );
}
