/**
 * The drawings of the page "How big is the earth?": `EarthView`, `GirthView`, `ShadowChart`.
 *
 * `eratosthenes-page.tsx` holds the state and the play, `eratosthenes-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/eratosthenes.ts`).
 */

import { useRef, type PointerEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  discShadowM,
  meridianM,
  MOST_LAT_DEG,
  shadowM,
  type EratosthenesFigures,
  type Trial,
} from "./simulate/eratosthenes";
import { STAGE, VIEW_FRAME } from "./stage";

/** What the sun shines on: a ball under a far sun, or a disc under a near one. */
export type World = "ball" | "disc";
/** The three sticks, by the field of the trial that holds their latitude. */
export type StickName = "south_deg" | "north_deg" | "third_deg";
const STICKS: readonly StickName[] = ["south_deg", "north_deg", "third_deg"];

const SUN_HUE = 1;
const STICK_HUE = 0;
const THIRD_HUE = 2;
const hueOf = (stick: StickName) => (stick === "third_deg" ? THIRD_HUE : STICK_HUE);
const radians = (deg: number) => (deg * Math.PI) / 180;

/** The scene in its own units: the world on the left, the three sticks close up on the right. */
const SCENE = { width: 560, height: 320, divide: 292 } as const;
/** The globe: its middle and radius, a stick's length on it, where the rays come in. */
const GLOBE = { cx: 122, cy: 172, r: 100, stick: 26, sun: 284 } as const;
/** The disc: its ground, a stick's length, the room for the ground and for the sun's height. */
const DISC = { ground: 286, stick: 24, left: 22, wide: 238, high: 232 } as const;
/** A close-up: where its stick stands, a metre's length, the first ground line, the rows' spacing. */
const CLOSE = { x: 350, metre: 50, ground: 90, row: 104, right: 548, left: 304 } as const;

type Xy = readonly [number, number];
const onGlobe = (deg: number, r: number): Xy => [
  GLOBE.cx + r * Math.cos(radians(deg)),
  GLOBE.cy - r * Math.sin(radians(deg)),
];
const points = (at: readonly Xy[]) => at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The latitude under the pointer: its angle at the globe's middle, from the sun's side. */
function latitudeAt(svg: SVGSVGElement, e: PointerEvent, sun: number): number | null {
  const p = svgPoint(svg, e.clientX, e.clientY);
  return p && (Math.atan2(GLOBE.cy - p[1], p[0] - GLOBE.cx) * 180) / Math.PI + sun;
}

/** The angle at the earth's middle between the two sticks, filled and lettered. */
function Wedge({ trial, apart }: { trial: Trial; apart: string }) {
  const hue = useChartHue();
  const [from, to] = [trial.south_deg - trial.sun_deg, trial.north_deg - trial.sun_deg];
  const [x1, y1] = onGlobe(from, GLOBE.r);
  const [x2, y2] = onGlobe(to, GLOBE.r);
  const wide = to - from > 180 ? 1 : 0;
  // Opposite the wedge's middle, where no ray, stick or line runs.
  const [tx, ty] = onGlobe((from + to) / 2 + 180, 26);
  return (
    <g>
      <path
        d={`M${GLOBE.cx},${GLOBE.cy} L${x1},${y1} A${GLOBE.r},${GLOBE.r} 0 ${wide} 0 ${x2},${y2} Z`}
        fill={hue(STICK_HUE)}
        fillOpacity={0.25}
        stroke={hue(STICK_HUE)}
        strokeDasharray="4 3"
      />
      <text x={tx} y={ty + 5} fontSize={15} fontWeight={600} textAnchor="middle" fill={hue(STICK_HUE)}>
        {apart}
      </text>
    </g>
  );
}

/** The ball in section, the subsolar point facing right: parallel rays, the axis, the sticks upright on it. */
function Ball({ trial, apart }: { trial: Trial; apart: string }) {
  const hue = useChartHue();
  const axis = 90 - trial.sun_deg;
  const [north, south] = [onGlobe(axis, GLOBE.r + 14), onGlobe(axis + 180, GLOBE.r + 14)];
  const rays = Array.from({ length: 9 }, (_, k) => GLOBE.cy + (k - 4) * 23);
  return (
    <g>
      {rays.map((y) => {
        const x = GLOBE.cx + Math.sqrt(Math.max(0, GLOBE.r ** 2 - (y - GLOBE.cy) ** 2));
        return (
          <line
            key={y}
            x1={GLOBE.sun}
            y1={y}
            x2={x + 2}
            y2={y}
            stroke={hue(SUN_HUE)}
            strokeWidth={1.2}
            markerEnd="url(#eratosthenes-ray)"
          />
        );
      })}
      <circle
        cx={GLOBE.cx}
        cy={GLOBE.cy}
        r={GLOBE.r}
        className="fill-current"
        fillOpacity={0.08}
        stroke="currentColor"
      />
      <line x1={north[0]} y1={north[1]} x2={south[0]} y2={south[1]} stroke="currentColor" strokeOpacity={0.5} />
      <Wedge trial={trial} apart={apart} />
      {STICKS.map((stick, k) => {
        const at = trial[stick] - trial.sun_deg;
        const [foot, tip, label] = [0, GLOBE.stick, GLOBE.stick + 11].map((out) => onGlobe(at, GLOBE.r + out));
        return (
          <g key={stick}>
            <line
              x1={foot[0]}
              y1={foot[1]}
              x2={tip[0]}
              y2={tip[1]}
              stroke={hue(hueOf(stick))}
              strokeWidth={4}
              strokeLinecap="round"
            />
            <text
              x={label[0]}
              y={label[1] + 4.5}
              fontSize={15}
              fontWeight={600}
              textAnchor="middle"
              className="fill-current"
            >
              {k + 1}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** The disc in section: flat ground, the sticks as far apart as on the ball, and
 *  the near sun that throws the first two sticks' shadows. */
function Disc({ trial, shown }: { trial: Trial; shown: EratosthenesFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // Metres north of the southern stick: the sticks and the point under the sun.
  const sticks = STICKS.map((stick) => meridianM(trial.south_deg, trial[stick]));
  const sun = -shown.south_shadow_m * shown.disc_sun_m;
  const [low, high] = [Math.min(sun, ...sticks), Math.max(sun, ...sticks)];
  const scale = Math.min(DISC.wide / (high - low), DISC.high / shown.disc_sun_m);
  const x = (m: number) => DISC.left + (DISC.wide - (high - low) * scale) / 2 + (m - low) * scale;
  const at: Xy = [x(sun), DISC.ground - shown.disc_sun_m * scale];
  const height = `${formatNumber(shown.disc_sun_m / 1000, 0, locale)} km`;
  const right = at[0] < 150;
  return (
    <g>
      <line x1={10} y1={DISC.ground} x2={SCENE.divide - 14} y2={DISC.ground} stroke="currentColor" strokeWidth={3} />
      <line x1={at[0]} y1={at[1]} x2={at[0]} y2={DISC.ground} stroke="currentColor" strokeOpacity={0.4} />
      {STICKS.map((stick, k) => (
        <g key={stick}>
          <line
            x1={at[0]}
            y1={at[1]}
            x2={x(sticks[k])}
            y2={DISC.ground}
            stroke={hue(SUN_HUE)}
            strokeDasharray={stick === "third_deg" ? "4 3" : undefined}
          />
          <line
            x1={x(sticks[k])}
            y1={DISC.ground}
            x2={x(sticks[k])}
            y2={DISC.ground - DISC.stick}
            stroke={hue(hueOf(stick))}
            strokeWidth={4}
            strokeLinecap="round"
          />
          <text
            x={x(sticks[k])}
            y={DISC.ground + 17}
            fontSize={15}
            fontWeight={600}
            textAnchor="middle"
            className="fill-current"
          >
            {k + 1}
          </text>
        </g>
      ))}
      <circle cx={at[0]} cy={at[1]} r={11} fill={hue(SUN_HUE)} />
      <text x={at[0] + (right ? 17 : -17)} y={at[1] + 5} fontSize={15} textAnchor={right ? "start" : "end"}>
        <tspan className="fill-current">{t("experiments.eratosthenes.scene.sun_height", { height })}</tspan>
      </text>
    </g>
  );
}

/** One stick close up, a metre long, its shadow to scale on level ground: north
 *  to the right, cut with an arrow where it runs out of the picture; on the disc
 *  the third stick has the shadow the disc expects under the one that is there. */
function CloseUp({ row, name, shadow, z, expected }: CloseUpProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.eratosthenes.scene.${key}`, o);
  const cm = (m: number) => `${formatNumber(100 * Math.abs(m), 1, locale)} cm`;
  const ground = CLOSE.ground + row * CLOSE.row;
  const end = (m: number) => Math.min(CLOSE.right, Math.max(CLOSE.left, CLOSE.x + m * CLOSE.metre));
  const cut = end(shadow) !== CLOSE.x + shadow * CLOSE.metre;
  // Where the ray over the stick's tip leaves the picture or meets the ground.
  const drop = cut ? (CLOSE.metre * (end(shadow) - CLOSE.x)) / (shadow * CLOSE.metre) : CLOSE.metre;
  return (
    <g>
      <text x={CLOSE.left - 2} y={ground - CLOSE.metre - 23} fontSize={15} fontWeight={600} className="fill-current">
        {`${row + 1} · ${name}`}
      </text>
      <text x={CLOSE.left - 2} y={ground - CLOSE.metre - 6} fontSize={14} className="fill-current">
        {`${s("shadow", { length: cm(shadow) })} · ${formatNumber(Math.abs(z), 1, locale)}°`}
      </text>
      <line x1={CLOSE.left} y1={ground} x2={CLOSE.right} y2={ground} stroke="currentColor" strokeOpacity={0.6} />
      <line
        x1={CLOSE.x}
        y1={ground - CLOSE.metre}
        x2={end(shadow)}
        y2={ground - CLOSE.metre + drop}
        stroke={hue(SUN_HUE)}
        strokeWidth={1.2}
      />
      <line x1={CLOSE.x} y1={ground} x2={end(shadow)} y2={ground} stroke="currentColor" strokeWidth={6} />
      <line
        x1={CLOSE.x}
        y1={ground}
        x2={CLOSE.x}
        y2={ground - CLOSE.metre}
        stroke={hue(row === 2 ? THIRD_HUE : STICK_HUE)}
        strokeWidth={4}
      />
      {expected !== undefined && (
        <g>
          <line
            x1={CLOSE.x}
            y1={ground + 7}
            x2={end(expected)}
            y2={ground + 7}
            stroke={hue(SUN_HUE)}
            strokeWidth={4}
            strokeDasharray="5 3"
          />
          <text x={CLOSE.right} y={ground - CLOSE.metre - 23} fontSize={14} textAnchor="end" fill={hue(SUN_HUE)}>
            {s("expected", { length: cm(expected) })}
          </text>
        </g>
      )}
    </g>
  );
}

interface CloseUpProps {
  row: number;
  name: string;
  shadow: number;
  z: number;
  expected?: number;
}

/**
 * The world in section and its three sticks at noon. On the ball the sun's
 * parallel rays come from the right, the earth's axis stands as that day's sun
 * finds it, and the angle between the first two sticks is filled at the middle;
 * a stick follows the pointer along the ground. On the disc a near sun stands
 * where it throws the same first two shadows. On the right each stick close up,
 * its shadow to scale.
 */
export function EarthView({
  trial,
  shown,
  world,
  onStick,
}: {
  trial: Trial;
  shown: EratosthenesFigures;
  world: World;
  /** The reader's drag: which stick, and the latitude it was put at. */
  onStick?: (stick: StickName, latitude: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const held = useRef<StickName | null>(null);
  const e = (key: string) => t(`experiments.eratosthenes.${key}`);
  const north = (lat: number) => `${formatNumber(Math.abs(lat), 1, locale)}° ${lat < 0 ? e("scene.s") : e("scene.n")}`;
  const drags = world === "ball" && onStick !== undefined;

  const grab = (event: PointerEvent<SVGGElement>) => {
    const svg = event.currentTarget.ownerSVGElement;
    const lat = svg && latitudeAt(svg, event, trial.sun_deg);
    if (!svg || lat === null || !onStick) return;
    svg.setPointerCapture?.(event.pointerId);
    held.current = STICKS.reduce((a, b) => (Math.abs(trial[b] - lat) < Math.abs(trial[a] - lat) ? b : a));
  };
  const move = (event: PointerEvent<SVGSVGElement>) => {
    if (!held.current || !onStick) return;
    const lat = latitudeAt(event.currentTarget, event, trial.sun_deg);
    if (lat !== null) onStick(held.current, lat);
  };
  const release = () => {
    held.current = null;
  };

  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={e(world === "ball" ? "view_ball" : "view_disc")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      onPointerMove={drags ? move : undefined}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <defs>
        <marker
          id="eratosthenes-ray"
          viewBox="0 0 8 8"
          refX={7}
          refY={4}
          markerWidth={5}
          markerHeight={5}
          orient="auto"
        >
          <path d="M0,0 L8,4 L0,8 Z" fill={hue(SUN_HUE)} />
        </marker>
      </defs>
      <text x={10} y={20} fontSize={15} className="fill-current">
        {e(world === "ball" ? "scene.far_sun" : "scene.near_sun")}
      </text>
      {world === "ball" ? (
        <Ball trial={trial} apart={`${formatNumber(shown.apart_deg, 1, locale)}°`} />
      ) : (
        <Disc trial={trial} shown={shown} />
      )}
      {drags && (
        <g ref={holdTouch} className="cursor-grab" onPointerDown={grab}>
          {/* A band along the ground and the sticks: wide enough for a finger. */}
          <circle cx={GLOBE.cx} cy={GLOBE.cy} r={GLOBE.r + 14} fill="none" stroke="transparent" strokeWidth={46} />
        </g>
      )}
      <line
        x1={SCENE.divide}
        y1={10}
        x2={SCENE.divide}
        y2={SCENE.height - 10}
        stroke="currentColor"
        strokeOpacity={0.2}
      />
      <CloseUp row={0} name={north(trial.south_deg)} shadow={shown.south_shadow_m} z={shown.south_z_deg} />
      <CloseUp row={1} name={north(trial.north_deg)} shadow={shown.north_shadow_m} z={shown.north_z_deg} />
      <CloseUp
        row={2}
        name={north(trial.third_deg)}
        shadow={shown.third_shadow_m}
        z={shown.third_z_deg}
        expected={world === "disc" ? shown.disc_third_m : undefined}
      />
    </svg>
  );
}

/** The girth's scale in its own units, and what it runs over, in thousands of km. */
const SCALE = { width: 320, height: 74, left: 22, right: 298, line: 46, from: 30, to: 50 } as const;

/** The reader's girth on a scale from 30,000 to 50,000 km: a dot, the range its
 *  reading leaves as a bar, and the meridian as it is as a line. */
export function GirthView({ shown }: { shown: EratosthenesFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (m: number) => {
    const share = (m / 1e6 - SCALE.from) / (SCALE.to - SCALE.from);
    return SCALE.left + Math.min(1.02, Math.max(-0.02, share)) * (SCALE.right - SCALE.left);
  };
  const km = (m: number) => `${formatNumber(m / 1000, 0, locale)} km`;
  const [low, high] = [x(shown.girth_low_m), x(shown.girth_high_m ?? 1e9)];
  return (
    <svg
      viewBox={`0 0 ${SCALE.width} ${SCALE.height}`}
      role="img"
      aria-label={t("experiments.eratosthenes.view_girth")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={SCALE.left} y1={SCALE.line} x2={SCALE.right} y2={SCALE.line} stroke="currentColor" />
      {[30, 35, 40, 45, 50].map((v) => (
        <g key={v}>
          <line x1={x(v * 1e6)} y1={SCALE.line - 3} x2={x(v * 1e6)} y2={SCALE.line + 3} stroke="currentColor" />
          <text x={x(v * 1e6)} y={SCALE.line + 16} fontSize={10} textAnchor="middle" className="fill-current">
            {formatNumber(v * 1000, 0, locale)}
          </text>
        </g>
      ))}
      <rect
        x={low}
        y={SCALE.line - 6}
        width={Math.max(1, high - low)}
        height={12}
        fill={hue(STICK_HUE)}
        fillOpacity={0.3}
      />
      <line
        x1={x(shown.meridian_m)}
        y1={SCALE.line - 16}
        x2={x(shown.meridian_m)}
        y2={SCALE.line + 5}
        stroke={hue(THIRD_HUE)}
        strokeWidth={2}
      />
      <circle cx={x(shown.girth_m)} cy={SCALE.line} r={4.5} fill={hue(STICK_HUE)} />
      <text x={SCALE.width / 2} y={16} fontSize={11} fontWeight={600} textAnchor="middle" fill={hue(STICK_HUE)}>
        {t("experiments.eratosthenes.scene.girth", { girth: km(shown.girth_m) })}
      </text>
    </svg>
  );
}

/** The trick's chart in its own units: latitudes across, shadows up to 1.2 m. */
const CHART = { width: 340, height: 214, left: 40, right: 326, base: 178, top: 26, most: 1.2 } as const;
const TICKS: readonly number[] = [0, 0.4, 0.8, 1.2];

/**
 * The noon shadow of a metre's stick over its latitude, from the equator to
 * 65° north: on the ball a curve that steepens, on the disc nearly a straight
 * line, laid through the page's first two sticks; there the two meet, and at the
 * third stick they part. Shadows to the south lie below naught.
 */
export function ShadowChart({ trial }: { trial: Trial }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (lat: number) => CHART.left + (lat / MOST_LAT_DEG) * (CHART.right - CHART.left);
  const zero = CHART.base - 34;
  const y = (s: number) => zero - (s / CHART.most) * (zero - CHART.top);
  const lats = Array.from({ length: MOST_LAT_DEG + 1 }, (_, lat) => lat);
  const ball = (lat: number) => shadowM(lat - trial.sun_deg);
  const disc = (lat: number) => discShadowM(trial, lat);
  const seen = (s: number) => s >= -0.28 && s <= CHART.most;
  const line = (of: (lat: number) => number) =>
    points(lats.filter((lat) => seen(of(lat))).map((lat) => [x(lat), y(of(lat))]));
  const label = (key: string, at: number, of: (lat: number) => number, dy: number, color: string): ReactNode => (
    <text x={x(at)} y={y(of(at)) + dy} fontSize={11} fontWeight={600} textAnchor="end" fill={color}>
      {t(`experiments.eratosthenes.chart.${key}`)}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.eratosthenes.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {TICKS.map((s) => (
        <g key={s}>
          <line
            x1={CHART.left}
            y1={y(s)}
            x2={CHART.right}
            y2={y(s)}
            stroke="currentColor"
            strokeOpacity={s === 0 ? 0.8 : 0.2}
          />
          <text x={CHART.left - 5} y={y(s) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(100 * s, 0, locale)}
          </text>
        </g>
      ))}
      {[0, 20, 40, 60].map((lat) => (
        <text key={lat} x={x(lat)} y={CHART.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {`${formatNumber(lat, 0, locale)}°`}
        </text>
      ))}
      <polyline points={line(disc)} fill="none" stroke={hue(SUN_HUE)} strokeWidth={2} strokeDasharray="6 4" />
      <polyline points={line(ball)} fill="none" stroke={hue(STICK_HUE)} strokeWidth={2.2} />
      {[trial.south_deg, trial.north_deg].map((lat) => (
        <circle key={lat} cx={x(lat)} cy={y(ball(lat))} r={4.5} fill={hue(STICK_HUE)} />
      ))}
      <circle cx={x(trial.third_deg)} cy={y(ball(trial.third_deg))} r={4.5} fill={hue(THIRD_HUE)} />
      {label("ball", 57, ball, -8, hue(STICK_HUE))}
      {label("disc", 65, disc, 28, hue(SUN_HUE))}
      <text x={CHART.right} y={CHART.height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.eratosthenes.chart.axis_lat")}
      </text>
      <text x={6} y={13} fontSize={10} className="fill-current">
        {t("experiments.eratosthenes.chart.axis_shadow")}
      </text>
    </svg>
  );
}
