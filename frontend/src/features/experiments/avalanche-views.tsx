/**
 * The drawings of the page on when a slope lets go: `SlopeView` (the slope in
 * section with the slab on its weak layer, and the three forces as bars),
 * `SpeedChart` (the avalanche's speed along its way) and `TrickView` (how a
 * cracked slab gathers speed over the slope's angle, with the angles measured).
 *
 * Apart from `avalanche-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `avalanche-sections.tsx`
 * the text below it. Every number drawn is the port's (`simulate/avalanche.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  angleAt,
  BLOCK_M,
  CRACK,
  CRACK_LEAST,
  CRACK_MOST,
  LOOSE_DEG,
  OBSERVED_DEG,
  SLOPE_M,
  startMs2,
  stateAt,
  type AvalancheFigures,
  type Run,
  type Snowpack,
} from "./simulate/avalanche";
import { STAGE, VIEW_FRAME } from "./stage";

const SNOW_HUE = 0;
const GRIP_HUE = 1;
const GLUE_HUE = 3;
/** Words over a line stay readable: the frame's colour round the letters. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke", strokeLinejoin: "round" } as const;

/** A speed in km/h as the page says it. */
export const kmh = (ms: number, locale: string) => formatNumber(ms * 3.6, 0, locale);

/** The scene in its own units: 420 wide, the flat ground at `base`, `scale` units to the metre. */
const SCENE = { width: 420, height: 304, left: 8, base: 258, scale: 0.92, bars: 208, right: 410 };
/** The slope drawn goes on this far above the slab's middle, m; the slab and the flow are this long. */
const ABOVE_M = 40;
const HALF_M = 30;
/** The ground is worked out every so many metres. */
const GROUND_M = 5;

interface Point {
  x: number;
  y: number;
}

/** The ground in the scene's units, from the crest to the right edge, every {@link GROUND_M} metres. */
function groundOf(slope: number): Point[] {
  const steps: Point[] = [{ x: 0, y: 0 }];
  const reach = (SCENE.width - SCENE.left) / SCENE.scale;
  for (let k = 1; steps[k - 1].x < reach; k += 1) {
    const angle = angleAt(slope, (k - 0.5) * GROUND_M - ABOVE_M);
    const last = steps[k - 1];
    steps.push({ x: last.x + GROUND_M * Math.cos(angle), y: last.y + GROUND_M * Math.sin(angle) });
  }
  const foot = steps[steps.length - 1].y;
  return steps.map((p) => ({
    x: SCENE.left + p.x * SCENE.scale,
    y: SCENE.base - (foot - p.y) * SCENE.scale,
  }));
}

/** The place `way` metres on, lifted `up` units square to the ground. */
function placeAt(ground: readonly Point[], slope: number, way: number, up = 0): Point {
  const at = Math.min(ground.length - 1.001, Math.max(0, (way + ABOVE_M) / GROUND_M));
  const i = Math.floor(at);
  const f = at - i;
  const angle = angleAt(slope, way);
  return {
    x: ground[i].x + f * (ground[i + 1].x - ground[i].x) + up * Math.sin(angle),
    y: ground[i].y + f * (ground[i + 1].y - ground[i].y) - up * Math.cos(angle),
  };
}

const pathOf = (points: readonly Point[]) => points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

/** Units a slab's thickness is drawn at: far thicker than to scale. */
const thick = (slab: number) => 5 + 3 * slab;

/** The slab, whole while it slides as a block, in lumps once it is broken up. */
function SnowMass({
  ground,
  snow,
  way,
  settled,
}: {
  ground: readonly Point[];
  snow: Snowpack;
  way: number;
  /** Units the slab has sunk since its layer cracked. */
  settled: number;
}) {
  const hue = useChartHue();
  const height = thick(snow.slab_m);
  const spots = Array.from({ length: 13 }, (_, k) => way - HALF_M + (k * HALF_M) / 6);
  if (way <= BLOCK_M) {
    const under = spots.map((s) => placeAt(ground, snow.slope_deg, s, 3 - settled));
    const over = spots.map((s) => placeAt(ground, snow.slope_deg, s, 3 - settled + height));
    return (
      <polygon
        points={pathOf([...under, ...over.reverse()])}
        fill={hue(SNOW_HUE)}
        fillOpacity={0.75}
        stroke={hue(SNOW_HUE)}
      />
    );
  }
  return (
    <g fill={hue(SNOW_HUE)}>
      {spots.flatMap((s, k) =>
        [0, 1].map((row) => {
          const place = placeAt(ground, snow.slope_deg, s + row * 2.3, 3 + height * (row ? 0.75 : 0.25));
          return (
            <circle
              key={`${k}-${row}`}
              cx={place.x}
              cy={place.y}
              r={2.2 + 0.32 * height + ((k * 7 + row * 3) % 5) * 0.35}
              fillOpacity={0.75}
            />
          );
        }),
      )}
    </g>
  );
}

/** The pull along the slope over what holds the slab, to one scale; the glue an empty box once it is gone. */
function ForceBars({ f, cracked }: { f: AvalancheFigures; cracked: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const k = (key: string, pa: number) =>
    t(`experiments.avalanche.scene.${key}`, { kpa: formatNumber(pa / 1000, 2, locale) });
  const room = SCENE.right - SCENE.bars;
  const unit = room / Math.max(f.pull_pa, f.grip_pa + f.glue_pa);
  const grip = f.grip_pa * unit;
  return (
    <g>
      <text x={SCENE.bars} y={18} fontSize={12} className="fill-current">
        {k("pull", f.pull_pa)}
      </text>
      <rect x={SCENE.bars} y={23} width={f.pull_pa * unit} height={9} rx={2} fill={hue(SNOW_HUE)} />
      <text x={SCENE.bars} y={50} fontSize={12} className="fill-current">
        {k("grip", f.grip_pa)}
      </text>
      <rect x={SCENE.bars} y={55} width={grip} height={9} rx={2} fill={hue(GRIP_HUE)} />
      <rect
        x={SCENE.bars + grip + 1}
        y={55}
        width={f.glue_pa * unit - 1}
        height={9}
        rx={2}
        fill={cracked ? "none" : hue(GLUE_HUE)}
        stroke={hue(GLUE_HUE)}
        strokeDasharray={cracked ? "3 2" : undefined}
      />
      <text x={SCENE.right} y={80} fontSize={12} textAnchor="end" className="fill-current">
        {k("glue", cracked ? 0 : f.glue_pa)}
      </text>
    </g>
  );
}

/**
 * The slope in section, lengths and angles to scale, the snow's thickness not:
 * the slab in colour on its weak layer (a line, dashed where it is cracked),
 * its scar once it has gone, the slope's angle, and above the flat the pull
 * along the slope over what holds against it.
 */
export function SlopeView({
  snow,
  f,
  crack,
  way,
  speed,
  film,
}: {
  snow: Snowpack;
  f: AvalancheFigures;
  /** How much of the weak layer is cracked, naught to one. */
  crack: number;
  /** How far the snow has come, m, and how fast it is, m/s. */
  way: number;
  speed: number;
  /** How the picture's clock runs, in words. */
  film: string;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const ground = groundOf(snow.slope_deg);
  const layer = (from: number, to: number) =>
    pathOf([0, 1, 2, 3, 4].map((k) => placeAt(ground, snow.slope_deg, from + ((to - from) * k) / 4, 1.5)));
  const tip = -HALF_M + 2 * HALF_M * crack;
  // Where the straight slope, drawn on, would meet the flat: the angle's corner.
  const angle = angleAt(snow.slope_deg, 0);
  const corner = ground[0].x + (SCENE.base - ground[0].y) / Math.tan(angle);
  const arc = 30;
  const mass = placeAt(ground, snow.slope_deg, way, thick(snow.slab_m) + 14);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.avalanche.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={`${pathOf(ground)} ${ground[ground.length - 1].x},${SCENE.base + 8} ${SCENE.left},${SCENE.base + 8}`}
        className="fill-current"
        fillOpacity={0.14}
      />
      <polyline points={pathOf(ground)} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <line
        x1={corner - 48}
        y1={SCENE.base}
        x2={corner}
        y2={SCENE.base}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="3 3"
      />
      <path
        d={`M${corner - arc},${SCENE.base} A${arc},${arc} 0 0 1 ${corner - arc * Math.cos(angle)},${SCENE.base - arc * Math.sin(angle)}`}
        fill="none"
        stroke="currentColor"
      />
      <text x={corner - arc} y={SCENE.base + 22} fontSize={13} textAnchor="middle" className="fill-current">
        {`${formatNumber(snow.slope_deg, Number.isInteger(snow.slope_deg) ? 0 : 1, locale)}°`}
      </text>
      <polyline points={layer(-HALF_M, HALF_M)} fill="none" stroke={hue(GLUE_HUE)} strokeOpacity={0.35} />
      {crack < 1 && (
        <polyline
          points={layer(tip, HALF_M)}
          fill="none"
          stroke={hue(GLUE_HUE)}
          strokeWidth={3}
          strokeLinecap="round"
        />
      )}
      {crack > 0 && (
        <polyline
          points={layer(-HALF_M, tip)}
          fill="none"
          stroke={hue(GRIP_HUE)}
          strokeWidth={3}
          strokeDasharray="2 3"
        />
      )}
      <SnowMass ground={ground} snow={snow} way={way} settled={2 * crack} />
      {speed > 0 && (
        <text x={mass.x} y={mass.y} fontSize={12} className="fill-current" {...HALO}>
          {`${kmh(speed, locale)} km/h`}
        </text>
      )}
      <ForceBars f={f} cracked={crack >= 1} />
      <text x={SCENE.left} y={SCENE.height - 6} fontSize={11} className="fill-current">
        {film}
      </text>
      <line
        x1={SCENE.right - 100 * SCENE.scale}
        y1={SCENE.height - 18}
        x2={SCENE.right}
        y2={SCENE.height - 18}
        stroke="currentColor"
        strokeWidth={2}
      />
      <text x={SCENE.right} y={SCENE.height - 6} fontSize={11} textAnchor="end" className="fill-current">
        100 m
      </text>
    </svg>
  );
}

/** The speed chart's frame, its way, m, and the speeds its scale may end at, km/h. */
const CHART = { width: 320, height: 178, left: 28, right: 308, top: 22, base: 140 };
const CHART_M = 440;
const CHART_TOPS = [60, 120, 180] as const;

/**
 * How fast the avalanche is along its way: the slope's foot as a dotted line,
 * dashed the speed the slope would end at if it were long enough, the snow now
 * as a dot. A slab that stays draws no line.
 */
export function SpeedChart({
  way,
  f,
  seconds,
  started,
}: {
  way: Run;
  f: AvalancheFigures;
  seconds: number;
  /** Whether the slab has been let go; the dot stands from then on. */
  started: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.avalanche.chart.${key}`);
  const highest = CHART_TOPS.find((v) => v >= 1.08 * 3.6 * Math.max(f.top_ms, f.slides ? f.end_ms : 0)) ?? 180;
  const x = (s: number) => CHART.left + (Math.min(s, CHART_M) / CHART_M) * (CHART.right - CHART.left);
  const y = (ms: number) => CHART.base - ((ms * 3.6) / highest) * (CHART.base - CHART.top);
  const [s, v] = stateAt(way, seconds);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.avalanche.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0, 100, 200, 300, 400].map((m) => (
        <text key={m} x={x(m)} y={CHART.base + 14} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(m, 0, locale)}
        </text>
      ))}
      {[0, highest / 3, (2 * highest) / 3, highest].map((k) => (
        <text key={k} x={CHART.left - 4} y={y(k / 3.6) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(k, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_way")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {c("axis_speed")}
      </text>
      <line
        x1={x(SLOPE_M)}
        y1={CHART.top}
        x2={x(SLOPE_M)}
        y2={CHART.base}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="1 3"
      />
      <text x={x(SLOPE_M) - 4} y={CHART.base - 5} fontSize={9} textAnchor="end" className="fill-current" {...HALO}>
        {c("foot")}
      </text>
      {f.slides ? (
        <>
          <line
            x1={CHART.left}
            y1={y(f.end_ms)}
            x2={CHART.right}
            y2={y(f.end_ms)}
            stroke="currentColor"
            strokeOpacity={0.7}
            strokeDasharray="4 3"
          />
          <text x={CHART.right} y={y(f.end_ms) - 4} fontSize={9} textAnchor="end" className="fill-current" {...HALO}>
            {c("end")}
          </text>
          <polyline
            points={way.ways.map((m, i) => `${x(m).toFixed(1)},${y(way.speeds[i]).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={hue(SNOW_HUE)}
            strokeWidth={2.5}
          />
          {started && <circle cx={x(s)} cy={y(v)} r={4.5} fill={hue(SNOW_HUE)} stroke="currentColor" />}
        </>
      ) : (
        <text x={(CHART.left + x(SLOPE_M)) / 2} y={76} fontSize={11} textAnchor="middle" className="fill-current">
          {c("stays")}
        </text>
      )}
    </svg>
  );
}

/** The trick's frame in its own units, its angles, degrees, and what it says of the start, m/s². */
const TRICK = { width: 320, height: 236, left: 28, right: 308, top: 22, base: 200 };
const TRICK_DEG = [15, 60] as const;
const TRICK_MS2 = [-4, 7] as const;
const TRICK_ANGLES = Array.from({ length: 46 }, (_, i) => TRICK_DEG[0] + i);

const trickX = (deg: number) =>
  TRICK.left + ((deg - TRICK_DEG[0]) / (TRICK_DEG[1] - TRICK_DEG[0])) * (TRICK.right - TRICK.left);
const trickY = (a: number) =>
  TRICK.base - ((a - TRICK_MS2[0]) / (TRICK_MS2[1] - TRICK_MS2[0])) * (TRICK.base - TRICK.top);
const curveOf = (friction: number, angles: readonly number[] = TRICK_ANGLES) =>
  angles.map((deg) => `${trickX(deg).toFixed(1)},${trickY(startMs2(deg, friction)).toFixed(1)}`);

/** What was counted on real slopes: half of people's avalanches, and where loose powder runs by itself. */
function TrickMeasured() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [first, middle, third] = OBSERVED_DEG;
  return (
    <g>
      <rect
        x={trickX(first)}
        y={trickY(-1.3)}
        width={trickX(third) - trickX(first)}
        height={8}
        rx={2}
        fill={hue(GLUE_HUE)}
      />
      <line
        x1={trickX(middle)}
        y1={trickY(-1.3) - 3}
        x2={trickX(middle)}
        y2={trickY(-1.3) + 11}
        stroke="currentColor"
        strokeWidth={2}
      />
      <text x={trickX(third) + 6} y={trickY(-1.3) + 8} fontSize={9} className="fill-current">
        {t("experiments.avalanche.trick.half")}
      </text>
      <line
        x1={trickX(LOOSE_DEG)}
        y1={trickY(-3.3)}
        x2={trickX(TRICK_DEG[1])}
        y2={trickY(-3.3)}
        stroke={hue(GRIP_HUE)}
        strokeWidth={3}
      />
      <text x={trickX(TRICK_DEG[1])} y={trickY(-3.3) - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.avalanche.trick.loose")}
      </text>
    </g>
  );
}

/**
 * The trick: how a cracked slab gathers speed over the slope's angle, a band
 * for the friction measured, a line for its mean. Below naught it stays, above
 * it slides; the reader's slab as a ring. Under it the angles at which people's
 * avalanches were measured.
 */
export function TrickView({ snow }: { snow: Snowpack }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.avalanche.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.avalanche.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={trickY(0)} x2={TRICK.right} y2={trickY(0)} stroke="currentColor" strokeOpacity={0.6} />
      {[20, 30, 40, 50, 60].map((deg) => (
        <text key={deg} x={trickX(deg)} y={TRICK.base + 14} fontSize={9} textAnchor="middle" className="fill-current">
          {`${formatNumber(deg, 0, locale)}°`}
        </text>
      ))}
      {[-4, -2, 0, 2, 4, 6].map((a) => (
        <text key={a} x={TRICK.left - 4} y={trickY(a) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(a, 0, locale)}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_slope")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {c("axis_start")}
      </text>
      <polygon
        points={[...curveOf(CRACK_LEAST), ...curveOf(CRACK_MOST).reverse()].join(" ")}
        fill={hue(SNOW_HUE)}
        fillOpacity={0.22}
      />
      <polyline points={curveOf(CRACK).join(" ")} fill="none" stroke={hue(SNOW_HUE)} strokeWidth={2} />
      <text x={trickX(16)} y={trickY(0) - 6} fontSize={10} className="fill-current">
        {c("slides")}
      </text>
      <text x={trickX(22)} y={trickY(-3.3)} fontSize={10} className="fill-current">
        {c("stays")}
      </text>
      <TrickMeasured />
      <circle
        cx={trickX(snow.slope_deg)}
        cy={trickY(startMs2(snow.slope_deg, snow.friction))}
        r={6}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
    </svg>
  );
}
