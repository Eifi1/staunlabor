/**
 * The drawings of the page on how fast rain falls: `SceneView` (the drops side
 * by side and the reader's drop magnified with its two forces), `SpeedChart`
 * (its speed over the depth fallen) and `TrickView` (the end speed over the
 * drop's size, with the measurements).
 *
 * Apart from `raindrop-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `raindrop-sections.tsx`
 * the text below it. Every number drawn is the port's (`simulate/raindrop.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { bareMs, braking, endMs, G, MEASURED, stateAt, timeTo, type Drop, type Fall } from "./simulate/raindrop";
import { STAGE, VIEW_FRAME } from "./stage";

const OWN_HUE = 0;
const DRAG_HUE = 1;
const BARE_HUE = 3;
/** Words over a line stay readable: the frame's colour round the letters. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke", strokeLinejoin: "round" } as const;

/** Decimals for three figures or so: 713, 24.1, 7.38, 0.043. */
export function digitsFor(value: number): number {
  if (!(value > 0)) return 0;
  return Math.min(4, Math.max(0, 2 - Math.floor(Math.log10(value))));
}

/** A speed in km/h with the decimals it bears. */
export const kmh = (ms: number, locale: string) => formatNumber(ms * 3.6, digitsFor(ms * 3.6), locale);

/** A drop on its way: its size, its fall, and what the lane is called. */
export interface Lane {
  key: string;
  label: string;
  diameter_m: number;
  way: Fall;
}

/** The scene in its own units: the lanes from the start to the ground, and the magnified drop. */
const SCENE = { width: 420, height: 304, left: 54, right: 286, top: 50, ground: 262, wall: 294, cx: 357, cy: 152 };
const laneX = (k: number) => SCENE.left + 30 + 58 * k;

/** One lane: its name, its trail, the drop (or its landing) and its speed now. */
function LaneView({
  x,
  label,
  depth,
  height,
  ms,
  radius,
  hue,
  bare,
}: {
  x: number;
  label: string;
  depth: number;
  height: number;
  ms: number;
  radius: number;
  hue: string;
  bare?: boolean;
}) {
  const locale = useLocale();
  const y = SCENE.top + (Math.min(depth, height) / height) * (SCENE.ground - SCENE.top);
  const landed = depth >= height;
  return (
    <g>
      <text x={x} y={16} fontSize={12} textAnchor="middle" className="fill-current">
        {label}
      </text>
      <line x1={x} y1={SCENE.top} x2={x} y2={y} stroke={hue} strokeOpacity={0.35} strokeWidth={2} />
      {landed ? (
        <path
          d={`M${x - 11},${SCENE.ground - 9} L${x - 5},${SCENE.ground - 1} L${x + 5},${SCENE.ground - 1} L${x + 11},${SCENE.ground - 9} M${x},${SCENE.ground - 12} L${x},${SCENE.ground - 1}`}
          fill="none"
          stroke={hue}
          strokeWidth={2}
          strokeLinecap="round"
        />
      ) : (
        <circle
          cx={x}
          cy={y}
          r={radius}
          fill={bare ? "none" : hue}
          stroke={hue}
          strokeWidth={bare ? 2 : 0}
          strokeDasharray={bare ? "3 2" : undefined}
        />
      )}
      <text x={x} y={SCENE.ground + 17} fontSize={12} textAnchor="middle" className="fill-current">
        {kmh(ms, locale)}
      </text>
    </g>
  );
}

/** The reader's drop as in a magnifying glass, as flat as the air presses it, its weight and the air's drag. */
function Magnified({ drop, ms, end, ratio }: { drop: Drop; ms: number; end: number; ratio: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { cx, cy } = SCENE;
  const share = braking(drop.diameter_m, ms) / G;
  // The page has the shape at the end speed; on the way there it is drawn flatter as the air's pressure grows.
  const now = 1 - (1 - ratio) * Math.min(1, (ms / end) ** 2);
  const r = 13 + 3.6 * drop.diameter_m * 1000;
  const [rx, ry] = [r * now ** (-1 / 3), r * now ** (2 / 3)];
  const arrow = 58;
  return (
    <g>
      <line x1={SCENE.wall} y1={8} x2={SCENE.wall} y2={SCENE.height - 8} stroke="currentColor" strokeOpacity={0.25} />
      <defs>
        {[OWN_HUE, DRAG_HUE].map((h) => (
          <marker
            key={h}
            id={`raindrop-head-${h}`}
            viewBox="0 0 8 8"
            refX={7}
            refY={4}
            markerWidth={4}
            markerHeight={4}
            orient="auto"
          >
            <path d="M0,0 L8,4 L0,8 Z" fill={hue(h)} />
          </marker>
        ))}
      </defs>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={hue(OWN_HUE)} fillOpacity={0.35} stroke={hue(OWN_HUE)} />
      <line
        x1={cx}
        y1={cy + ry + 2}
        x2={cx}
        y2={cy + ry + 2 + arrow}
        stroke={hue(OWN_HUE)}
        strokeWidth={4}
        markerEnd={`url(#raindrop-head-${OWN_HUE})`}
      />
      {share > 0.05 && (
        <line
          x1={cx}
          y1={cy - ry - 2}
          x2={cx}
          y2={cy - ry - 2 - arrow * share}
          stroke={hue(DRAG_HUE)}
          strokeWidth={4}
          markerEnd={`url(#raindrop-head-${DRAG_HUE})`}
        />
      )}
      <text x={cx} y={16} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.raindrop.scene.drag")}
      </text>
      <text x={cx} y={32} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.raindrop.scene.share", { share: formatNumber(100 * share, 0, locale) })}
      </text>
      <text x={cx} y={SCENE.ground + 17} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.raindrop.scene.weight")}
      </text>
    </g>
  );
}

/**
 * Four drops let go at the same moment from the same height: one without any
 * air, the reader's, and two to compare; each a mark in its lane with its speed
 * now, and at the ground its splash. Beside them the reader's drop magnified:
 * its weight down, the air's drag up, as long as it is strong.
 */
export function SceneView({
  drop,
  lanes,
  ratio,
  seconds,
  film,
}: {
  drop: Drop;
  /** The reader's drop first, then the two beside it. */
  lanes: readonly Lane[];
  /** How high to how broad the reader's drop is at its end speed. */
  ratio: number;
  seconds: number;
  /** How the picture's clock runs, in words. */
  film: string;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { height_m: h } = drop;
  const bare = Math.min(h, (G * seconds * seconds) / 2);
  /** Speed and depth now, held at the ground once there. */
  const at = (way: Fall) => stateAt(way, Math.min(seconds, timeTo(way, h)));
  const landed = (way: Fall) => seconds >= timeTo(way, h);
  const own = at(lanes[0].way)[0];
  const metres = (z: number) => `${formatNumber(z, digitsFor(z) > 1 ? 1 : 0, locale)} m`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.raindrop.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={SCENE.left}
        y1={SCENE.top}
        x2={SCENE.right}
        y2={SCENE.top}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="4 3"
      />
      <rect
        x={SCENE.left}
        y={SCENE.ground}
        width={SCENE.right - SCENE.left}
        height={3}
        className="fill-current"
        fillOpacity={0.6}
      />
      <text x={SCENE.left - 4} y={SCENE.top + 4} fontSize={11} textAnchor="end" className="fill-current">
        {metres(h)}
      </text>
      <text x={SCENE.left - 4} y={SCENE.ground + 3} fontSize={11} textAnchor="end" className="fill-current">
        0 m
      </text>
      <text x={SCENE.left - 4} y={SCENE.ground + 17} fontSize={11} textAnchor="end" className="fill-current">
        km/h
      </text>
      <LaneView
        x={laneX(0)}
        label={t("experiments.raindrop.scene.bare")}
        depth={bare}
        height={h}
        ms={bareMs(bare)}
        radius={radiusOf(drop.diameter_m)}
        hue={hue(BARE_HUE)}
        bare
      />
      {lanes.map((lane, k) => {
        const [ms, depth] = at(lane.way);
        return (
          <LaneView
            key={lane.key}
            x={laneX(k + 1)}
            label={lane.label}
            depth={landed(lane.way) ? h : Math.min(depth, h)}
            height={h}
            ms={ms}
            radius={radiusOf(lane.diameter_m)}
            hue={k === 0 ? hue(OWN_HUE) : "currentColor"}
          />
        );
      })}
      <text x={SCENE.left} y={SCENE.height - 7} fontSize={11} className="fill-current">
        {film}
      </text>
      <Magnified drop={drop} ms={own} end={lanes[0].way.end_ms} ratio={ratio} />
    </svg>
  );
}

/** A drop's mark in its lane: larger for a larger drop, not to the lane's scale. */
const radiusOf = (diameter: number) => 3 + 1.1 * diameter * 1000;

/** The speed chart's frame, its depths (a logarithmic scale, m) and its speeds, m/s. */
const CHART = { width: 320, height: 196, left: 28, right: 308, top: 22, base: 156 };
const CHART_DEPTHS = [0.01, 5000] as const;
const CHART_MS = 11;
const DEPTH_TICKS = [0.01, 0.1, 1, 10, 100, 1000];

const depthX = (z: number) =>
  CHART.left +
  (Math.log(Math.max(z, CHART_DEPTHS[0]) / CHART_DEPTHS[0]) / Math.log(CHART_DEPTHS[1] / CHART_DEPTHS[0])) *
    (CHART.right - CHART.left);
const speedY = (v: number) => CHART.base - (v / CHART_MS) * (CHART.base - CHART.top);
/** The depths a curve is read at, evenly along the logarithmic scale. */
const CURVE_DEPTHS = Array.from(
  { length: 141 },
  (_, i) => CHART_DEPTHS[0] * (CHART_DEPTHS[1] / CHART_DEPTHS[0]) ** (i / 140),
);

/**
 * How fast each drop is after falling how far, the depth on a logarithmic
 * scale: the drops without air run off the chart's top, the others level out
 * after a few metres. The reader's in colour, the height it falls as a line, the
 * drop now as a dot.
 */
export function SpeedChart({ drop, lanes, seconds }: { drop: Drop; lanes: readonly Lane[]; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const own = lanes[0].way;
  const curve = (way: Fall) =>
    CURVE_DEPTHS.map((z) => `${depthX(z).toFixed(1)},${speedY(stateAt(way, timeTo(way, z))[0]).toFixed(1)}`).join(" ");
  const bare = CURVE_DEPTHS.filter((z) => bareMs(z) <= CHART_MS)
    .map((z) => `${depthX(z).toFixed(1)},${speedY(bareMs(z)).toFixed(1)}`)
    .join(" ");
  const [ms, depth] = stateAt(own, Math.min(seconds, timeTo(own, drop.height_m)));
  // A drop to compare is named only where its line keeps clear of the reader's.
  const apart = (way: Fall) => Math.abs(way.end_ms - own.end_ms) > 0.8;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.raindrop.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {DEPTH_TICKS.map((z) => (
        <text key={z} x={depthX(z)} y={CHART.base + 14} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(z, z < 1 ? -Math.round(Math.log10(z)) : 0, locale)}
        </text>
      ))}
      {[0, 5, 10].map((v) => (
        <text key={v} x={CHART.left - 4} y={speedY(v) + 2} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 8} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.raindrop.chart.axis_depth")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.raindrop.chart.axis_speed")}
      </text>
      <line
        x1={depthX(drop.height_m)}
        y1={CHART.top}
        x2={depthX(drop.height_m)}
        y2={CHART.base}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="1 3"
      />
      <polyline points={bare} fill="none" stroke={hue(BARE_HUE)} strokeWidth={2} strokeDasharray="4 3" />
      <text x={depthX(3)} y={CHART.top + 4} fontSize={9} textAnchor="end" className="fill-current" {...HALO}>
        {t("experiments.raindrop.scene.bare")}
      </text>
      {lanes.slice(1).map((lane) => (
        <g key={lane.key}>
          <polyline points={curve(lane.way)} fill="none" stroke="currentColor" strokeOpacity={0.6} />
          {apart(lane.way) && (
            <text x={depthX(14)} y={speedY(lane.way.end_ms) - 4} fontSize={9} className="fill-current" {...HALO}>
              {lane.label}
            </text>
          )}
        </g>
      ))}
      <polyline points={curve(own)} fill="none" stroke={hue(OWN_HUE)} strokeWidth={2.5} />
      <text x={depthX(100)} y={speedY(own.end_ms) - 4} fontSize={9} className="fill-current" {...HALO}>
        {lanes[0].label}
      </text>
      <circle cx={depthX(depth)} cy={speedY(ms)} r={4.5} fill={hue(OWN_HUE)} stroke="currentColor" />
    </svg>
  );
}

/** The trick's frame in its own units, its sizes, mm, and speeds, m/s. */
const TRICK = { width: 320, height: 214, left: 28, right: 308, top: 22, base: 178 };
const TRICK_MM = 6;
const TRICK_MS = 18;
/** The sizes the model's two curves are read at, once for the page. */
const TRICK_SIZES = Array.from({ length: 61 }, (_, i) => Math.max(0.02, i * 0.1));
const MODEL_CURVE = TRICK_SIZES.map((d) => endMs(d / 1000));
/** Without the second factor: not a round drop's speed, for the first one alone brakes a large ball too little. */
const ONE_FACTOR_CURVE = TRICK_SIZES.map((d) => endMs(d / 1000, false));

/**
 * The trick: the end speed over the drop's size. The model's line through the
 * speeds Gunn and Kinzer measured (dots), which levels off near 9 m/s, and
 * dashed the same drop kept round, which would go on getting faster; the
 * reader's drop as a ring.
 */
export function TrickView({ drop }: { drop: Drop }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (mm: number) => TRICK.left + (mm / TRICK_MM) * (TRICK.right - TRICK.left);
  const y = (v: number) => TRICK.base - (v / TRICK_MS) * (TRICK.base - TRICK.top);
  const line = (speeds: number[]) =>
    speeds.map((v, i) => `${x(TRICK_SIZES[i]).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.raindrop.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      {[0, 1, 2, 3, 4, 5, 6].map((mm) => (
        <text key={mm} x={x(mm)} y={TRICK.base + 14} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(mm, 0, locale)}
        </text>
      ))}
      {[0, 5, 10, 15].map((v) => (
        <text key={v} x={TRICK.left - 4} y={y(v) + 2} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.raindrop.trick.axis_size")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.raindrop.trick.axis_speed")}
      </text>
      <polyline points={line(ONE_FACTOR_CURVE)} fill="none" stroke="currentColor" strokeDasharray="4 3" />
      <text x={x(4.2)} y={y(14.6)} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.raindrop.trick.one_factor")}
      </text>
      <polyline points={line(MODEL_CURVE)} fill="none" stroke={hue(OWN_HUE)} strokeWidth={2} />
      {MEASURED.map(([mm, cm]) => (
        <circle key={mm} cx={x(mm)} cy={y(cm / 100)} r={2} fill={hue(DRAG_HUE)} />
      ))}
      <text x={x(5.9)} y={y(7)} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.raindrop.trick.measured")}
      </text>
      <circle
        cx={x(drop.diameter_m * 1000)}
        cy={y(endMs(drop.diameter_m))}
        r={6}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
    </svg>
  );
}
