/**
 * The drawings of the spy hole's page: `EyeView`, `RaysView`, `SqueezeChart`.
 *
 * The page holds the state and the play, `doorviewer-sections.tsx` the text below it, `doorviewer-scene.tsx` the
 * hallway and the room, and this file the drawings. Every number drawn is the port's (`simulate/doorviewer.ts`):
 * the lenses' shapes are the patent's, to scale, and every line of sight is followed through them.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { DISC, HallwayScene, RoomScene } from "./doorviewer-scene";
import {
  PUPIL_MM,
  buildOf,
  figures,
  sight,
  type DoorviewerFigures,
  type Look,
  type Surface,
} from "./simulate/doorviewer";
import { STAGE, VIEW_FRAME } from "./stage";

const INNER_HUE = 0;
const EDGE_HUE = 4;
const degrees = (rad: number) => (rad * 180) / Math.PI;

/** Both circles in their own units; the left one shows 50° of what the eye sees, all to the same scale. */
const LOOK = { width: 400, height: 210, left: 100, right: 300, cy: 112, halfDeg: 25 } as const;
const PER_DEG = DISC / LOOK.halfDeg;

/**
 * What the eye sees: on the left as large as it stands before the eye, the door round the glass, the dark tube and
 * the picture in it; on the right the picture alone, enlarged to the whole circle.
 */
export function EyeView({ look, shown }: { look: Look; shown: DoorviewerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const id = useId();
  const v = (key: string, o?: Record<string, string>) => t(`experiments.doorviewer.view.${key}`, o);
  const inside = look.side === "inside";
  const { surfaces } = buildOf(look.build);
  const glass = surfaces[inside ? surfaces.length - 1 : 0].half;
  const rim = degrees(Math.atan(glass / look.eye_mm)) * PER_DEG;
  const picture = (shown.picture_deg / 2) * PER_DEG;
  const times = DISC / picture;
  const scene = inside ? <HallwayScene look={look} shown={shown} /> : <RoomScene shown={shown} />;
  return (
    <svg
      viewBox={`0 0 ${LOOK.width} ${LOOK.height}`}
      role="img"
      aria-label={t(`experiments.doorviewer.view_eye_${look.side}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={id}>
          <circle r={DISC} />
        </clipPath>
      </defs>
      <rect width={LOOK.width} height={LOOK.height} fill="#101216" />
      <g transform={`translate(${LOOK.left} ${LOOK.cy})`} clipPath={`url(#${id})`}>
        <circle r={DISC} fill="#6b5140" />
        <circle r={rim} fill="#07080a" stroke="#c9a24e" strokeWidth={3} />
        <g transform={`scale(${(picture / DISC).toFixed(4)})`} clipPath={`url(#${id})`}>
          {scene}
        </g>
      </g>
      <g transform={`translate(${LOOK.right} ${LOOK.cy})`} clipPath={`url(#${id})`}>
        {scene}
      </g>
      <circle cx={LOOK.right} cy={LOOK.cy} r={DISC} fill="none" stroke="#5b6478" />
      <g fontSize={11} textAnchor="middle" fill="#e6e8ee">
        <text x={LOOK.left} y={14}>
          {v("true")}
        </text>
        <text x={LOOK.right} y={14}>
          {v("larger", { times: formatNumber(times, times < 9.95 ? 1 : 0, locale) })}
        </text>
      </g>
    </svg>
  );
}

/** The cut through the door: units a millimetre, and where the front glass stands with the eye inside and outside. */
const RAYS = { width: 480, height: 206, cy: 103, perMm: 6.8, inside: 136, outside: 258, lines: 5, on: 90 } as const;

/** How deep a surface lies at the height `y`, mm: a sphere up to its opening, flat beyond. */
function profile(s: Surface, y: number): number {
  if (s.r === null) return s.at;
  const up = Math.min(Math.abs(y), s.half);
  return s.at + s.r - Math.sign(s.r) * Math.sqrt(s.r * s.r - up * up);
}

/** A lens between two surfaces, cut through the middle. */
function lensPath(front: Surface, back: Surface, x: (mm: number) => number): string {
  const half = Math.max(front.half, back.half);
  const heights = Array.from({ length: 41 }, (_, i) => -half + (2 * half * i) / 40);
  const spot = (s: Surface) => (y: number) => `${x(profile(s, y)).toFixed(1)},${(RAYS.cy - y * RAYS.perMm).toFixed(1)}`;
  return `M${[...heights.map(spot(front)), ...heights.reverse().map(spot(back))].join(" L")} Z`;
}

/** One line of sight as drawn, from the pupil through the glass and on. */
function linePoints(look: Look, deg: number, length: number, x: (mm: number) => number): string {
  const line = sight(look, deg);
  const last = line.points[line.points.length - 1];
  const way = (line.leaving_deg * Math.PI) / 180;
  const all = [...line.points, [last[0] + RAYS.on * Math.cos(way), last[1] + RAYS.on * Math.sin(way)] as const];
  return all
    .map(
      ([p, y]) => `${x(look.side === "inside" ? length - p : p).toFixed(1)},${(RAYS.cy - y * RAYS.perMm).toFixed(1)}`,
    )
    .join(" ");
}

/** The door cut open, to scale: the lenses, eleven lines of sight from the middle of the pupil, and the eye. */
export function RaysView({ look, shown }: { look: Look; shown: DoorviewerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string, o?: Record<string, string>) => t(`experiments.doorviewer.view.${key}`, o);
  const { surfaces: s, length_mm: length } = buildOf(look.build);
  const inside = look.side === "inside";
  const x = (mm: number) => RAYS[look.side] + mm * RAYS.perMm;
  const lenses = s.length === 6 ? [0, 2, 4].map((i) => lensPath(s[i], s[i + 1], x)) : [];
  // The door begins behind the front lens, its bore as wide as the second lens; the bare hole goes right through.
  const from = lenses.length > 0 ? profile(s[1], s[1].half) : 0;
  const bore = (lenses.length > 0 ? s[3].half : s[0].half) * RAYS.perMm;
  const eye = x(inside ? length + look.eye_mm : -look.eye_mm);
  const pupil = (PUPIL_MM / 2) * RAYS.perMm;
  // A hair inside the edge: at the edge itself the last bit decides.
  const edge = (shown.picture_deg / 2) * 0.9999;
  const lines = Array.from({ length: 2 * RAYS.lines + 1 }, (_, i) => i - RAYS.lines);
  const halo = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4 } as const;
  return (
    <svg
      viewBox={`0 0 ${RAYS.width} ${RAYS.height}`}
      role="img"
      aria-label={t("experiments.doorviewer.view_rays")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, RAYS.cy + bore].map((top) => (
        <rect
          key={top}
          x={x(from)}
          y={top}
          width={(length - from) * RAYS.perMm}
          height={RAYS.cy - bore}
          fill="#8a6a4f"
          fillOpacity={0.55}
        />
      ))}
      {lenses.map((d) => (
        <path key={d} d={d} fill="#7fb4d6" fillOpacity={0.4} stroke="currentColor" strokeWidth={1.2} />
      ))}
      {lines.map((i) => (
        <polyline
          key={i}
          points={linePoints(look, (edge * i) / RAYS.lines, length, x)}
          fill="none"
          stroke={hue(Math.abs(i) === RAYS.lines ? EDGE_HUE : INNER_HUE)}
          strokeWidth={1.2}
        />
      ))}
      <path
        d={`M${eye},${RAYS.cy - pupil - 16} V${RAYS.cy - pupil} M${eye},${RAYS.cy + pupil} V${RAYS.cy + pupil + 16}`}
        stroke="currentColor"
        strokeWidth={4}
      />
      <g fontSize={13} className="fill-current">
        <text x={6} y={16} style={halo}>
          {v("hall")}
        </text>
        <text x={RAYS.width - 6} y={16} textAnchor="end" style={halo}>
          {v("room")}
        </text>
        <text x={inside ? RAYS.width - 6 : 6} y={RAYS.height - 8} textAnchor={inside ? "end" : "start"} style={halo}>
          {v("eye", { mm: formatNumber(look.eye_mm, 0, locale) })}
        </text>
      </g>
    </svg>
  );
}

/** The chart's frame in its own units; how far its axes go, degrees; the page's eye, mm from the glass. */
const CHART = {
  width: 320,
  height: 190,
  left: 34,
  right: 300,
  base: 152,
  top: 26,
  inPicture: 12,
  outside: 90,
} as const;
const CHART_EYE_MM = 15;
const CHART_BUILDS = ["wide", "slim"] as const;

const chartX = (deg: number) => CHART.left + (deg / CHART.inPicture) * (CHART.right - CHART.left);
const chartY = (deg: number) => CHART.base - (deg / CHART.outside) * (CHART.base - CHART.top);

/** Where in the picture a direction outside is seen, for both viewers; dashed, a hallway shrunk evenly. */
export function SqueezeChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.doorviewer.chart.${key}`);
  const n = (value: number) => formatNumber(value, 0, locale);
  const curves = CHART_BUILDS.map((build) => {
    const look: Look = { build, side: "inside", eye_mm: CHART_EYE_MM, aside_m: 0, away_m: 1 };
    const { picture_deg, shrink } = figures(look);
    const edge = (picture_deg / 2) * 0.9999;
    const spots = Array.from({ length: 81 }, (_, i) => (edge * i) / 80);
    const line = spots.map((d) => `${chartX(d).toFixed(1)},${chartY(sight(look, d).leaving_deg).toFixed(1)}`);
    return { build, edge, shrink, points: line.join(" ") };
  });
  const wide = curves[0];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.doorviewer.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <g fontSize={10} className="fill-current">
        {[0, 2, 4, 6, 8, 10, 12].map((deg) => (
          <text key={deg} x={chartX(deg)} y={CHART.base + 13} textAnchor="middle">
            {`${n(deg)}°`}
          </text>
        ))}
        {[30, 60, 90].map((deg) => (
          <g key={deg}>
            <line x1={CHART.left - 3} y1={chartY(deg)} x2={CHART.left} y2={chartY(deg)} stroke="currentColor" />
            <text x={CHART.left - 6} y={chartY(deg) + 3} textAnchor="end">
              {`${n(deg)}°`}
            </text>
          </g>
        ))}
        <text x={6} y={13}>
          {c("axis_outside")}
        </text>
        <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
          {c("axis_picture")}
        </text>
      </g>
      <line
        x1={chartX(0)}
        y1={chartY(0)}
        x2={chartX(wide.edge)}
        y2={chartY(wide.edge * wide.shrink)}
        stroke="currentColor"
        strokeDasharray="4 4"
      />
      {curves.map(({ build, edge, points }) => (
        <g key={build}>
          <polyline points={points} fill="none" stroke={hue(build === "wide" ? INNER_HUE : EDGE_HUE)} strokeWidth={2} />
          <text
            x={chartX(edge) + (build === "wide" ? 7 : -9)}
            y={chartY(build === "wide" ? 80 : 84)}
            textAnchor={build === "wide" ? "start" : "end"}
            fontSize={10}
            className="fill-current"
          >
            {c(build)}
          </text>
        </g>
      ))}
    </svg>
  );
}
