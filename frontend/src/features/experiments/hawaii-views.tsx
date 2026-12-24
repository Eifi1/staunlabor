/**
 * The drawings of the page on the island that drifts away: `PlateView` (the
 * plate over the hot spot, from above as a map and from the side), `AgesChart`
 * (the volcanoes' distances over their ages) and `SpeedsChart` (how fast the
 * ground goes, beside a fingernail).
 *
 * Apart from `hawaii-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `hawaii-sections.tsx`
 * the text below it. Every number drawn is the port's (`simulate/hawaii.ts`);
 * the coasts are Natural Earth's 1:10m land (public domain), thinned to some
 * eighty points.
 */

import { useId, useMemo, useRef, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  FASTEST,
  inside,
  LEAST_AZIMUTH,
  line,
  MOST_AZIMUTH,
  NAIL_MM_YR,
  oldestMa,
  onMap,
  place,
  satellite,
  SLOWEST,
  summitM,
  TURN_MA,
  type Km,
  type Slide,
} from "./simulate/hawaii";
import { STAGE, VIEW_FRAME } from "./stage";

const PLATE_HUE = 0;
const FIRE_HUE = 4;
const SEA_HUE = 2;
/** Words over a line stay readable: the frame's colour round the letters. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke", strokeLinejoin: "round" } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The drawing in its own units: the map down to `split`, below it the plate from the side. */
const SCENE = { width: 420, height: 352, split: 232, sea: 268, floor: 298, base: 314 } as const;
/** Units a kilometre of height takes in the side view. */
const UP = 6;

/** How each stretch is framed: units a kilometre, where the hot spot lies, the bar's and the seams' km. */
const FRAMES = {
  islands: { scale: 0.5, x: 352, y: 194, bar: 100, seam: 50, dot: 5.5, foot: 24 },
  hawaiian: { scale: 0.105, x: 372, y: 210, bar: 500, seam: 250, dot: 3.6, foot: 7 },
  whole: { scale: 0.052, x: 300, y: 214, bar: 1000, seam: 500, dot: 3, foot: 5 },
} as const;
type Frame = (typeof FRAMES)[keyof typeof FRAMES];

/** The names on the map: by stretch, the word, its place and the letters' shift from it. */
const NAMES = {
  islands: [
    ["hawaii", 19.6, -155.5, -66, 26],
    ["maui", 20.8, -156.4, 42, 0],
    ["oahu", 21.45, -157.95, 6, -22],
    ["kauai", 22.05, -159.55, 36, 2],
  ],
  hawaiian: [
    ["hawaii", 19.6, -155.5, -30, 16],
    ["kauai", 22.05, -159.55, -12, 18],
    ["midway", 28.2, -177.35, -10, 20],
  ],
  whole: [
    ["hawaii", 19.6, -155.5, -20, 12],
    ["midway", 28.2, -177.35, -22, 14],
    ["suiko", 44.58, 170.33, -30, 2],
  ],
} as const;

type Coast = readonly (readonly [west: number, north: number])[];
/** The main islands' coasts, degrees west and north. */
const COASTS: readonly Coast[] = [
  [
    [154.9, 19.57],
    [154.81, 19.51],
    [154.87, 19.41],
    [155.5, 19.14],
    [155.67, 18.91],
    [155.88, 19.03],
    [155.92, 19.14],
    [155.89, 19.36],
    [156.06, 19.73],
    [155.84, 19.98],
    [155.88, 20.25],
    [155.74, 20.24],
    [155.59, 20.12],
    [155.17, 19.95],
    [155.09, 19.86],
    [155.09, 19.73],
    [154.99, 19.73],
  ],
  [
    [156.0, 20.8],
    [155.98, 20.72],
    [156.05, 20.65],
    [156.41, 20.59],
    [156.46, 20.78],
    [156.62, 20.81],
    [156.7, 20.92],
    [156.6, 21.03],
    [156.48, 20.9],
    [156.28, 20.95],
  ],
  [
    [157.71, 21.35],
    [157.65, 21.31],
    [157.7, 21.26],
    [157.81, 21.25],
    [157.89, 21.33],
    [158.09, 21.29],
    [158.28, 21.58],
    [158.12, 21.59],
    [157.97, 21.71],
    [157.84, 21.53],
    [157.84, 21.46],
    [157.73, 21.46],
  ],
  [
    [159.3, 22.15],
    [159.33, 21.96],
    [159.44, 21.87],
    [159.6, 21.89],
    [159.79, 22.02],
    [159.72, 22.16],
    [159.56, 22.23],
    [159.36, 22.22],
  ],
  [
    [156.75, 21.17],
    [156.72, 21.12],
    [156.87, 21.05],
    [157.3, 21.11],
    [157.26, 21.22],
  ],
  [
    [156.85, 20.88],
    [156.83, 20.76],
    [156.96, 20.73],
    [156.99, 20.85],
    [157.06, 20.89],
    [156.99, 20.93],
  ],
  [
    [160.11, 22.0],
    [160.05, 21.98],
    [160.07, 21.91],
    [160.21, 21.78],
    [160.25, 21.85],
  ],
  [
    [156.56, 20.6],
    [156.54, 20.51],
    [156.7, 20.53],
  ],
];

type Xy = readonly [x: number, y: number];
const drawn = (frame: Frame, [east, north]: Km): Xy => [frame.x + east * frame.scale, frame.y - north * frame.scale];
const path = (points: readonly Xy[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The islands as they lie today: the coasts, a ring for each volcano of the table, some names. */
function Today({ reach }: { reach: Slide["reach"] }) {
  const { t } = useTranslation();
  const frame = FRAMES[reach];
  const rings = inside(reach).flatMap(([name, , , , lat, lon]) =>
    lat === null || lon === null ? [] : [{ name, at: drawn(frame, onMap(lat, lon)) }],
  );
  return (
    <>
      {COASTS.map((coast) => (
        <polygon
          key={coast[0].join()}
          points={path(coast.map(([west, north]) => drawn(frame, onMap(north, -west))))}
          className="fill-current"
          fillOpacity={0.25}
        />
      ))}
      {rings.map(({ name, at }) => (
        <circle
          key={name}
          cx={at[0]}
          cy={at[1]}
          r={frame.dot + 1.5}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.3}
        />
      ))}
      {NAMES[reach].map(([name, lat, lon, dx, dy]) => {
        const at = drawn(frame, onMap(lat, lon));
        return (
          <text
            key={name}
            x={at[0] + dx}
            y={at[1] + dy}
            fontSize={11}
            textAnchor="middle"
            className="fill-current"
            {...HALO}
          >
            {t(`experiments.hawaii.scene.${name}`)}
          </text>
        );
      })}
    </>
  );
}

/** The reader's row: a dot for each volcano made by now, and a thin line to where it ought to be. */
function Row({ slide, now }: { slide: Slide; now: number }) {
  const hue = useChartHue();
  const frame = FRAMES[slide.reach];
  const oldest = oldestMa(slide.reach);
  const way = Array.from({ length: 33 }, (_, k) => now + ((oldest - now) * k) / 32);
  const made = inside(slide.reach).filter(([, , age]) => age >= now);
  return (
    <>
      <polyline
        points={path(way.map((age) => drawn(frame, place(slide, age, now))))}
        fill="none"
        stroke={hue(PLATE_HUE)}
        strokeWidth={1.5}
        strokeOpacity={0.5}
      />
      {made.map(([name, , age, , lat, lon]) => {
        if (lat === null || lon === null) return null;
        const [at, real] = [drawn(frame, place(slide, age, now)), drawn(frame, onMap(lat, lon))];
        return (
          <g key={name}>
            {now === 0 && (
              <line
                x1={at[0]}
                y1={at[1]}
                x2={real[0]}
                y2={real[1]}
                stroke={hue(PLATE_HUE)}
                strokeWidth={1}
                strokeOpacity={0.6}
              />
            )}
            <circle cx={at[0]} cy={at[1]} r={frame.dot} fill={hue(PLATE_HUE)} />
          </g>
        );
      })}
    </>
  );
}

/** The plate from the side: the volcanoes on it, wearing down and sinking, and the hot spot under it. */
function FromTheSide({ slide, now }: { slide: Slide; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.hawaii.scene.${key}`, o);
  const frame = FRAMES[slide.reach];
  const { width, height, split, sea, floor, base } = SCENE;
  const seam = frame.seam * frame.scale;
  const gone = ((oldestMa(slide.reach) - now) * slide.speed_mm_yr * frame.scale) % seam;
  const seams = Array.from({ length: Math.ceil(width / seam) + 1 }, (_, k) => width - gone - k * seam);
  return (
    <>
      <rect x={0} y={split} width={width} height={height - split} fill="var(--bg-surface-2)" />
      <line x1={0} y1={split} x2={width} y2={split} stroke="currentColor" strokeOpacity={0.4} />
      <rect x={0} y={sea} width={width} height={floor - sea} fill={hue(SEA_HUE)} fillOpacity={0.2} />
      <path
        d={`M${frame.x - 9},${height} L${frame.x - 6},${base + 12} Q${frame.x - 22},${base + 2} ${frame.x - 24},${base} L${frame.x + 24},${base} Q${frame.x + 22},${base + 2} ${frame.x + 6},${base + 12} L${frame.x + 9},${height} Z`}
        fill={hue(FIRE_HUE)}
      />
      <rect x={0} y={floor} width={width} height={base - floor} className="fill-current" fillOpacity={0.25} />
      {seams.map((x) => (
        <line key={x} x1={x} y1={base - 5} x2={x} y2={base} stroke="currentColor" strokeWidth={1.2} />
      ))}
      <line x1={0} y1={base} x2={width} y2={base} stroke="currentColor" />
      {inside(slide.reach)
        .filter(([, , age]) => age >= now)
        .map(([name, , age]) => {
          const x = frame.x - slide.speed_mm_yr * (age - now) * frame.scale;
          const top = sea - (summitM(age - now) / 1000) * UP;
          return (
            <path
              key={name}
              d={`M${(x - frame.foot).toFixed(1)},${floor} L${x.toFixed(1)},${top.toFixed(1)} L${(x + frame.foot).toFixed(1)},${floor} Z`}
              fill={hue(PLATE_HUE)}
              fillOpacity={0.75}
            />
          );
        })}
      <line x1={0} y1={sea} x2={width} y2={sea} stroke={hue(SEA_HUE)} strokeWidth={1.2} />
      <text x={6} y={split + 14} fontSize={11} className="fill-current">
        {w("side")}
      </text>
      <text x={8} y={base - 4} fontSize={11} fontWeight={600} className="fill-current" {...HALO}>
        {w("pace", { v: formatNumber(slide.speed_mm_yr, 0, locale) })}
      </text>
      <text x={frame.x - 28} y={height - 12} fontSize={11} textAnchor="end" className="fill-current">
        {w("fire")}
      </text>
    </>
  );
}

/** Where the reader takes hold of the row: at its oldest volcano, or at the bend; at the edge where that lies outside. */
function gripAt(slide: Slide): { at: Xy; age: number } {
  const frame = FRAMES[slide.reach];
  const age = Math.min(oldestMa(slide.reach), TURN_MA);
  const [x, y] = drawn(frame, place(slide, age));
  const [dx, dy] = [x - frame.x, y - frame.y];
  const share = Math.min(1, dx < 0 ? (frame.x - 16) / -dx : 1, dy < 0 ? (frame.y - 16) / -dy : 1);
  return { at: [frame.x + share * dx, frame.y + share * dy], age };
}

/** The speed and the direction that bring the row's grip under a point of the map. */
function pulledTo([x, y]: Xy, slide: Slide): Slide {
  const frame = FRAMES[slide.reach];
  const [east, north] = [(x - frame.x) / frame.scale, (frame.y - y) / frame.scale];
  const deg = (Math.atan2(east, north) * 180) / Math.PI;
  return {
    ...slide,
    speed_mm_yr: clamp(Math.round(Math.hypot(east, north) / gripAt(slide).age), SLOWEST, FASTEST),
    // To the right of north there is no direction of the page's: straight north is the nearest.
    azimuth_deg: deg >= 0 ? MOST_AZIMUTH : clamp(Math.round(deg + 360), LEAST_AZIMUTH, MOST_AZIMUTH),
  };
}

/**
 * The plate over the hot spot: above, the map with today's volcanoes as rings
 * and the reader's as dots, which are made over the hot spot and ride away as
 * the clock runs down to today; below, the same plate from the side. A drag of
 * the row's end sets how fast the plate goes and where.
 */
export function PlateView({ slide, now, onSlide }: { slide: Slide; now: number; onSlide?: (next: Slide) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const held = useRef(false);
  // A fast plate carries its row out of the drawing, and a wide screen leaves room beside it.
  const clip = useId();
  const frame = FRAMES[slide.reach];
  const grip = gripAt(slide);
  const bar = frame.bar * frame.scale;

  const move = (event: PointerEvent<SVGSVGElement>) => {
    if (!held.current || !onSlide) return;
    const at = svgPoint(event.currentTarget, event.clientX, event.clientY);
    if (at) onSlide(pulledTo([at[0], at[1]], slide));
  };
  const grab = (event: PointerEvent<SVGGElement>) => {
    event.currentTarget.ownerSVGElement?.setPointerCapture?.(event.pointerId);
    held.current = true;
  };
  const release = () => {
    held.current = false;
  };
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.hawaii.view_plate")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      onPointerMove={onSlide ? move : undefined}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <clipPath id={clip}>
        <rect width={SCENE.width} height={SCENE.height} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <circle cx={frame.x} cy={frame.y} r={11} fill={hue(FIRE_HUE)} fillOpacity={0.35} />
        <circle cx={frame.x} cy={frame.y} r={6} fill={hue(FIRE_HUE)} />
        <Today reach={slide.reach} />
        <Row slide={slide} now={now} />
        <FromTheSide slide={slide} now={now} />
      </g>
      <text x={6} y={15} fontSize={11} className="fill-current" {...HALO}>
        {t("experiments.hawaii.scene.above")}
      </text>
      <path d={`M${SCENE.width - 10 - bar},12 v5 h${bar} v-5`} fill="none" stroke="currentColor" strokeWidth={1.2} />
      <text x={SCENE.width - 10 - bar / 2} y={29} fontSize={11} textAnchor="middle" className="fill-current" {...HALO}>
        {`${formatNumber(frame.bar, 0, locale)} km`}
      </text>
      {onSlide && now === 0 && (
        <g ref={holdTouch} className="cursor-grab" onPointerDown={grab}>
          <circle cx={grip.at[0]} cy={grip.at[1]} r={26} fill="transparent" />
          <circle
            cx={grip.at[0]}
            cy={grip.at[1]}
            r={9}
            fill={hue(PLATE_HUE)}
            fillOpacity={0.3}
            stroke={hue(PLATE_HUE)}
            strokeWidth={2}
          />
        </g>
      )}
    </svg>
  );
}

/** The chart's frame in its own units, and by stretch the ends and the steps of its axes, Ma and km. */
const CHART = { width: 420, height: 216, left: 42, right: 408, top: 24, base: 178 } as const;
const AXES = {
  islands: { ma: 6, km: 800, by_ma: 1, by_km: 200 },
  hawaiian: { ma: 45, km: 4000, by_ma: 10, by_km: 1000 },
  whole: { ma: 70, km: 5000, by_ma: 10, by_km: 1000 },
} as const;

/** How far the volcanoes lie along the chain over how old they are, and the reader's plate as a line. */
export function AgesChart({ slide }: { slide: Slide }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const axes = AXES[slide.reach];
  const x = (ma: number) => CHART.left + (ma / axes.ma) * (CHART.right - CHART.left);
  const y = (km: number) => CHART.base - (km / axes.km) * (CHART.base - CHART.top);
  const steps = (most: number, by: number) => Array.from({ length: Math.floor(most / by) + 1 }, (_, k) => k * by);
  const end = Math.min(axes.ma, axes.km / slide.speed_mm_yr);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.hawaii.view_ages")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {steps(axes.km, axes.by_km).map((km) => (
        <g key={km}>
          <line x1={CHART.left} y1={y(km)} x2={CHART.right} y2={y(km)} stroke="currentColor" opacity={0.15} />
          <text x={CHART.left - 5} y={y(km) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(km, 0, locale)}
          </text>
        </g>
      ))}
      {steps(axes.ma, axes.by_ma).map((ma) => (
        <text key={ma} x={x(ma)} y={CHART.base + 15} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(ma, 0, locale)}
        </text>
      ))}
      <text x={6} y={13} fontSize={11} className="fill-current">
        {t("experiments.hawaii.ages.axis_km")}
      </text>
      <text x={CHART.right} y={CHART.height - 7} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.hawaii.ages.axis_ma")}
      </text>
      <line x1={x(0)} y1={y(0)} x2={x(end)} y2={y(end * slide.speed_mm_yr)} stroke={hue(PLATE_HUE)} strokeWidth={2.5} />
      {inside(slide.reach).map(([name, km, ma, error]) => (
        <g key={name} stroke="currentColor">
          <line x1={x(Math.max(0, ma - error))} y1={y(km)} x2={x(ma + error)} y2={y(km)} strokeWidth={1.2} />
          <circle cx={x(ma)} cy={y(km)} r={3} fill="var(--bg-surface-2)" strokeWidth={1.3} />
        </g>
      ))}
    </svg>
  );
}

/** The trick's frame in its own units: a bar a row, its words above it. */
const BARS = { width: 420, left: 10, unit: 2.1, row: 38, top: 8, thick: 12 } as const;

/**
 * How far the ground goes in a year: near Bern and on Hawaii by satellite,
 * beside a fingernail's growth, the speed the row of islands gives with its
 * error, and the reader's plate.
 */
export function SpeedsChart({ slide }: { slide: Slide | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => {
    const chain = line("hawaiian");
    return [
      { key: "bern", v: satellite("ZIMM")[0], error: 0, hue: SEA_HUE },
      { key: "nail", v: NAIL_MM_YR, error: 0, hue: null },
      { key: "mauna_kea", v: satellite("MKEA")[0], error: 0, hue: SEA_HUE },
      { key: "chain", v: chain.speed_mm_yr, error: chain.error_mm_yr, hue: FIRE_HUE },
      ...(slide ? [{ key: "yours", v: slide.speed_mm_yr, error: 0, hue: PLATE_HUE }] : []),
    ];
  }, [slide]);
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.top + rows.length * BARS.row}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.hawaii.view_speeds")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, v, error, hue: colour }, i) => {
        const y = BARS.top + i * BARS.row;
        const [end, middle] = [BARS.left + v * BARS.unit, y + 16 + BARS.thick / 2];
        return (
          <g key={key}>
            <text x={BARS.left} y={y + 11} fontSize={11} className="fill-current">
              {t(`experiments.hawaii.speeds.${key}`)}
            </text>
            <rect
              x={BARS.left}
              y={y + 16}
              width={v * BARS.unit}
              height={BARS.thick}
              rx={2}
              fill={colour === null ? "currentColor" : hue(colour)}
              fillOpacity={colour === null ? 0.5 : 1}
            />
            {error > 0 && (
              <path
                d={`M${end - error * BARS.unit},${middle - 4} v8 M${end - error * BARS.unit},${middle} H${end + error * BARS.unit} M${end + error * BARS.unit},${middle - 4} v8`}
                stroke="currentColor"
                strokeWidth={1.5}
              />
            )}
            <text
              x={end + error * BARS.unit + 6}
              y={middle + 4}
              fontSize={12}
              fontWeight={600}
              className="fill-current"
            >
              {`${formatNumber(v, 0, locale)}${error > 0 ? ` ± ${formatNumber(error, 0, locale)}` : ""} mm`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
