/**
 * The drawings of the phases of the moon's page: `SceneView`, `YearChart`, `TrickView`.
 *
 * Apart from `phases-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `phases-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every number drawn is the port's (`simulate/phases.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  anglesDeg,
  latitudeDeg,
  latitudeLimits,
  shadowDeg,
  syzygies,
  YEAR_D,
  type Orbit,
  type PhasesFigures,
} from "./simulate/phases";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's amber for the sun, purple for the moon's path, blue for the
 *  earth, red for an eclipse (the umbra on the moon as the eclipsed moon's red). */
const SUN_HUE = 3;
const MOON_HUE = 1;
const EARTH_HUE = 2;
const SHADOW_HUE = 4;

const RAD = Math.PI / 180;
/** The moon's night side and its lit side, the same in both themes, as the moon is. */
const NIGHT = "#454a56";
const DAY = "#f4efe0";

/** A point `r` from the middle at `angle` (rad) counterclockwise from the sun's
 *  direction, which points left: seen from above the north pole. */
function at(cx: number, cy: number, r: number, angle: number): [number, number] {
  return [cx - r * Math.cos(angle), cy + r * Math.sin(angle)];
}

/** The lit part of a disc of radius `r`: the bright limb on the side towards
 *  the sun (right while waxing, seen from the northern hemisphere), the
 *  terminator a half ellipse `r·|cos θ|` wide; its area is `(1 − cos θ)/2` of
 *  the disc. */
function litPath(x: number, y: number, r: number, elongation: number, waxing: boolean): string {
  const rx = r * Math.abs(Math.cos(elongation * RAD));
  const gibbous = elongation > 90;
  const [limb, back] = waxing ? [1, gibbous ? 1 : 0] : [0, gibbous ? 0 : 1];
  return `M${x},${y - r} A${r},${r} 0 0 ${limb} ${x},${y + r} A${rx.toFixed(2)},${r} 0 0 ${back} ${x},${y - r} Z`;
}

/** Within this many degrees of the sun or of the shadow's middle the face shows
 *  them: past the sun's eclipse limit, so every eclipse is drawn. */
const NEAR_DEG = 2;

/**
 * The moon as seen from the earth: its dark disc and the lit part, and in an
 * eclipse what covers it, each where the angles put it (east to the left,
 * north up, seen from the earth's middle): near full moon the earth's umbra
 * and penumbra on the disc, near new moon the sun behind it, in a window round
 * the moon half as wide again.
 */
function MoonFace({
  x,
  y,
  r,
  shown,
  id,
  eclipses = true,
}: {
  x: number;
  y: number;
  r: number;
  shown: PhasesFigures;
  id: string;
  eclipses?: boolean;
}) {
  const hue = useChartHue();
  const [, , rm, rs] = anglesDeg();
  const [umbra, penumbra] = shadowDeg();
  const k = r / rm;
  const nearNew = eclipses && shown.elongation_deg < NEAR_DEG;
  const nearFull = eclipses && 180 - shown.elongation_deg < NEAR_DEG;
  // The sun from the moon: west (right) by D; the shadow's middle: west by D − 180°; both on the ecliptic.
  const fromNew = shown.lon_deg > 180 ? shown.lon_deg - 360 : shown.lon_deg;
  const down = y + shown.latitude_deg * k;
  return (
    <g>
      <defs>
        <clipPath id={`${id}-disc`}>
          <circle cx={x} cy={y} r={r} />
        </clipPath>
        <clipPath id={`${id}-sky`}>
          <circle cx={x} cy={y} r={1.5 * r} />
        </clipPath>
      </defs>
      {nearNew && <circle cx={x + fromNew * k} cy={down} r={rs * k} fill={hue(SUN_HUE)} clipPath={`url(#${id}-sky)`} />}
      <circle cx={x} cy={y} r={r} fill={NIGHT} stroke="currentColor" />
      <path d={litPath(x, y, r, shown.elongation_deg, shown.waxing)} fill={DAY} />
      {nearFull && (
        <g clipPath={`url(#${id}-disc)`}>
          <circle cx={x + (shown.lon_deg - 180) * k} cy={down} r={penumbra * k} fill="#000" fillOpacity={0.25} />
          <circle cx={x + (shown.lon_deg - 180) * k} cy={down} r={umbra * k} fill={hue(SHADOW_HUE)} fillOpacity={0.8} />
        </g>
      )}
    </g>
  );
}

/** The scene in its own units: the earth's middle and radius, the moon's path
 *  as drawn, the face's place and size. */
const SCENE = { width: 360, height: 300, cx: 186, cy: 156, earth: 15, orbit: 104, faceX: 312, faceY: 48, face: 30 };

/** The sun at the drawing's left edge, with rays towards the earth. */
function SunGlyph({ y }: { y: number }) {
  const hue = useChartHue();
  return (
    <g aria-hidden>
      <circle cx={16} cy={y} r={12} fill={hue(SUN_HUE)} />
      {[-60, -30, 0, 30, 60].map((dy) => (
        <line
          key={dy}
          x1={36}
          y1={y + dy}
          x2={64}
          y2={y + dy}
          stroke={hue(SUN_HUE)}
          strokeOpacity={0.6}
          strokeDasharray="3 3"
        />
      ))}
    </g>
  );
}

/** The moon on its path, its left half lit: the sun's light comes from the left everywhere. */
function MoonGlyph({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={NIGHT} stroke="currentColor" />
      <path d={`M${x},${y - r} A${r},${r} 0 0 0 ${x},${y + r} Z`} fill={DAY} stroke="currentColor" />
    </g>
  );
}

/**
 * The sun, the earth and the moon from above the north pole, the sun's light
 * from the left: the moon's path with its northern half (above the earth's
 * path) solid and its southern half dashed, the line through the two nodes, the
 * moon with its lit half towards the sun, and in the corner the moon as seen
 * from the earth.
 */
export function SceneView({ shown }: { shown: PhasesFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { cx, cy, earth, orbit } = SCENE;
  const node = -shown.sun_node_deg * RAD;
  const [ax, ay] = at(cx, cy, orbit, node);
  const [dx, dy] = at(cx, cy, orbit, node + Math.PI);
  const [lx, ly] = at(cx, cy, orbit - 16, node);
  const [kx, ky] = at(cx, cy, orbit - 16, node + Math.PI);
  const [mx, my] = at(cx, cy, orbit, shown.lon_deg * RAD);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.phases.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <SunGlyph y={cy} />
      <text x={6} y={cy + 30} fontSize={11} className="fill-current">
        {t("experiments.phases.play.sun_short")}
      </text>
      {/* North of the earth's path from the ascending node on (counterclockwise), south after the other. */}
      <path
        d={`M${ax},${ay} A${orbit},${orbit} 0 1 0 ${dx},${dy}`}
        fill="none"
        stroke={hue(MOON_HUE)}
        strokeWidth={2}
      />
      <path
        d={`M${dx},${dy} A${orbit},${orbit} 0 1 0 ${ax},${ay}`}
        fill="none"
        stroke={hue(MOON_HUE)}
        strokeWidth={1.5}
        strokeDasharray="4 4"
        strokeOpacity={0.6}
      />
      <line x1={ax} y1={ay} x2={dx} y2={dy} stroke="currentColor" strokeOpacity={0.35} strokeDasharray="2 3" />
      <text x={lx} y={ly + 4} fontSize={11} textAnchor="middle" className="fill-current">
        ☊
      </text>
      <text x={kx} y={ky + 4} fontSize={11} textAnchor="middle" className="fill-current">
        ☋
      </text>
      <circle cx={cx} cy={cy} r={earth} fill={hue(EARTH_HUE)} fillOpacity={0.7} stroke="currentColor" />
      <path d={`M${cx},${cy - earth} A${earth},${earth} 0 0 1 ${cx},${cy + earth} Z`} fill="#000" fillOpacity={0.35} />
      <line x1={cx} y1={cy} x2={mx} y2={my} stroke="currentColor" strokeOpacity={0.3} strokeDasharray="1 3" />
      <MoonGlyph x={mx} y={my} r={9} />
      <text x={mx} y={my + (my > cy ? 22 : -14)} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.phases.play.moon_short")}
      </text>
      <MoonFace x={SCENE.faceX} y={SCENE.faceY} r={SCENE.face} shown={shown} id="phases-face" />
      <text
        x={SCENE.faceX}
        y={SCENE.faceY + SCENE.face + 14}
        fontSize={10}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.phases.play.seen_short")}
      </text>
    </svg>
  );
}

/** The year chart's frame, in its own units. */
const CHART = { width: 320, height: 186, left: 34, right: 312, top: 20, base: 160 };
/** How far back from now the year chart starts, days. */
const BACK_D = 30;

/**
 * The moon's latitude over a year from a month back: the curve, each new moon
 * as a filled dot and each full moon as a ring, larger where it brings an
 * eclipse; the bands where an eclipse happens (the sun's and the penumbra's
 * limit, lighter, the umbra's, darker); now as a line.
 */
export function YearChart({ orbit, t }: { orbit: Orbit; t: number }) {
  const { t: tr } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const start = Math.max(0, t - BACK_D);
  const most = Math.max(2, orbit.tilt_deg + 0.6);
  const x = (d: number) => CHART.left + ((d - start) / YEAR_D) * (CHART.right - CHART.left);
  const y = (b: number) => CHART.top + ((most - b) / (2 * most)) * (CHART.base - CHART.top);
  const days = Array.from({ length: 366 }, (_, k) => start + (k * YEAR_D) / 365);
  const curve = days.map((d) => `${x(d).toFixed(1)},${y(latitudeDeg(orbit, d)).toFixed(1)}`).join(" ");
  const limits = latitudeLimits();
  const band = (b: number, opacity: number) => (
    <rect
      x={CHART.left}
      y={y(b)}
      width={CHART.right - CHART.left}
      height={y(-b) - y(b)}
      fill={hue(SHADOW_HUE)}
      fillOpacity={opacity}
    />
  );
  // Whole degrees, two to five a side, never the frame's odd edge.
  const step = most > 8 ? 4 : most > 4 ? 2 : 1;
  const ticks = Array.from({ length: 2 * Math.floor(most / step) + 1 }, (_, k) => (k - Math.floor(most / step)) * step);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={tr("experiments.phases.view_year")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {band(limits.solar_partial, 0.16)}
      {band(limits.lunar_partial, 0.22)}
      {ticks.map((b) => (
        <g key={b}>
          <line
            x1={CHART.left}
            y1={y(b)}
            x2={CHART.right}
            y2={y(b)}
            stroke="currentColor"
            strokeOpacity={b === 0 ? 0.6 : 0.15}
          />
          <text x={CHART.left - 4} y={y(b) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {formatNumber(b, 0, locale)}
          </text>
        </g>
      ))}
      <polyline points={curve} fill="none" stroke={hue(MOON_HUE)} strokeWidth={1.2} strokeOpacity={0.7} />
      {syzygies(orbit, start, start + YEAR_D).map((z) => (
        <circle
          key={z.t_d}
          cx={x(z.t_d)}
          cy={y(z.latitude_deg)}
          r={z.kind ? 5 : 3}
          fill={z.new ? "currentColor" : "none"}
          stroke={z.kind ? hue(SHADOW_HUE) : "currentColor"}
          strokeWidth={z.kind ? 2 : 1}
        />
      ))}
      <line x1={x(t)} y1={CHART.top} x2={x(t)} y2={CHART.base} stroke="currentColor" strokeDasharray="2 2" />
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {tr("experiments.phases.chart.axis_days", {
          from: formatNumber(start, 0, locale),
          to: formatNumber(start + YEAR_D, 0, locale),
        })}
      </text>
      <text x={4} y={9} fontSize={9} className="fill-current">
        {tr("experiments.phases.chart.axis_latitude")}
      </text>
    </svg>
  );
}

/** The trick's drawing in its own units: the earth's middle, the moon's path and the faces' ring. */
const TRICK = { width: 360, height: 280, cx: 196, cy: 140, orbit: 72, faces: 112, moon: 9, face: 12 };

/**
 * Why the moon waxes and wanes: the moon at eight places round the earth, each
 * lit on the half towards the sun (from the left), and outside each the moon
 * as seen from the earth then, from new moon (towards the sun) round to the
 * waning crescent. The faces' lit shares are the port's.
 */
export function TrickView({ faces }: { faces: PhasesFigures[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { cx, cy, orbit } = TRICK;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.phases.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <SunGlyph y={cy} />
      <circle cx={cx} cy={cy} r={orbit} fill="none" stroke="currentColor" strokeOpacity={0.25} strokeDasharray="2 4" />
      <circle cx={cx} cy={cy} r={11} fill={hue(EARTH_HUE)} fillOpacity={0.7} stroke="currentColor" />
      {faces.map((shown, k) => {
        const angle = shown.lon_deg * RAD;
        const [mx, my] = at(cx, cy, orbit, angle);
        const [fx, fy] = at(cx, cy, TRICK.faces, angle);
        return (
          <g key={k}>
            <MoonGlyph x={mx} y={my} r={TRICK.moon} />
            <MoonFace x={fx} y={fy} r={TRICK.face} shown={shown} id={`phases-trick-${k}`} eclipses={false} />
          </g>
        );
      })}
      <text x={TRICK.width - 6} y={TRICK.height - 8} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.phases.trick.legend")}
      </text>
    </svg>
  );
}
