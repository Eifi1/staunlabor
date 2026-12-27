/**
 * The drawings of the page on the bird that keeps its home clock: `GlobeView`, `MapView`, `ClockView`.
 *
 * Apart from `migrationbird-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `migrationbird-sections.tsx` the text. Every place and course is the port's (`simulate/migrationbird.ts`); the coasts
 * are the world map's (Natural Earth, public domain), for the picture alone.
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  greatCircle,
  JOURNEYS,
  sight,
  type Journey,
  type Place,
  type Route,
  type Setup,
} from "./simulate/migrationbird";
import { OUTLINES } from "./simulate/worldmap-outlines";
import { STAGE, VIEW_FRAME } from "./stage";
import { LAND } from "./worldmap-land";

const BIRD_HUE = 1;
const SUN_HUE = 4;

const rad = (deg: number) => (deg * Math.PI) / 180;
type Point = readonly [number, number];
/** A point of the ball seen from afar: right, up and towards the eye. */
type Seen = readonly [number, number, number];

const COASTS: readonly (readonly Place[])[] = [...LAND, ...Object.values(OUTLINES).flat()].map((flat) =>
  Array.from({ length: flat.length / 2 }, (_, i): Place => [flat[2 * i], flat[2 * i + 1]]),
);
const SHORTEST: Record<Journey, Place[]> = {
  greenland: greatCircle("greenland", 80),
  alaska: greatCircle("alaska", 80),
};

/** Words over the coasts: a ground of the frame's own colour round every letter. */
const HALO = {
  stroke: "var(--bg-surface-2)",
  strokeWidth: 4,
  paintOrder: "stroke" as const,
  strokeLinejoin: "round" as const,
};
const TEXT = { fontSize: 13, className: "fill-current", ...HALO };

const line = (points: readonly Point[]) =>
  points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("");

/** The places flown over by `night`, the last one between two evenings. */
function flownBy(way: Route, night: number): Place[] {
  const whole = Math.floor(night);
  const past = way.places.slice(0, whole + 1);
  const [from, to] = [way.places[whole], way.places[whole + 1]];
  if (!from || !to) return past;
  // The last night is flown in part only, so it is over sooner.
  const part = Math.min(1, (night - whole) / Math.min(1, way.nights - whole || 1));
  return [...past, [from[0] + part * (to[0] - from[0]), from[1] + part * (to[1] - from[1])]];
}

/** The globe in its frame, and the map: its size, and for each journey the longitude at its left edge, the latitudes at its foot
 *  and top. */
const GLOBE = { width: 360, height: 344, x: 180, y: 160, r: 146 };
const MAP = { width: 360, height: 300 };
const WINDOWS: Record<Journey, { left: number; south: number; north: number }> = {
  greenland: { left: -95, south: -5, north: 76 },
  alaska: { left: -337, south: -5, north: 84 },
};

/** The globe seen from above the middle of the shortest way, north up. */
function seer(journey: Journey): (place: Place) => Seen {
  const [lon0, lat0] = SHORTEST[journey][40];
  const [sin0, cos0] = [Math.sin(rad(lat0)), Math.cos(rad(lat0))];
  return ([lon, lat]) => {
    const [lam, sin, cos] = [rad(lon - lon0), Math.sin(rad(lat)), Math.cos(rad(lat))];
    return [cos * Math.sin(lam), cos0 * sin - sin0 * cos * Math.cos(lam), sin0 * sin + cos0 * cos * Math.cos(lam)];
  };
}

const onGlobe = ([x, y]: Seen): Point => [GLOBE.x + GLOBE.r * x, GLOBE.y - GLOBE.r * y];

/** A coast as the near half shows it: what lies behind is drawn along the rim, so that the land stays a closed shape. */
function landOnGlobe(ring: readonly Seen[]): string {
  if (ring.every(([, , z]) => z < 0)) return "";
  const points = ring.map(([x, y, z]): Point => {
    const far = z < 0 ? Math.hypot(x, y) || 1 : 1;
    return onGlobe([x / far, y / far, 0]);
  });
  return `${line(points)}Z`;
}

/** A way on the globe, its near part and the part that lies behind. */
function wayOnGlobe(points: readonly Seen[]): { near: string; far: string } {
  const parts = { near: "", far: "" };
  let last = "";
  points.slice(1).forEach((to, i) => {
    const from = points[i];
    const side = from[2] + to[2] >= 0 ? "near" : "far";
    // One stroke as long as the way stays on a side: a dashed line begun anew at every step would look whole.
    parts[side] += side === last ? line([from, to].map(onGlobe)).replace(/^M[^L]*/, "") : line([from, to].map(onGlobe));
    last = side;
  });
  return parts;
}

/** Where a place is on Mercator's map of the journey. */
function mapper(journey: Journey): (place: Place) => Point {
  const { left, south, north } = WINDOWS[journey];
  const high = (lat: number) => Math.asinh(Math.tan(rad(Math.max(-85, Math.min(89.5, lat)))));
  const unit = MAP.height / (high(north) - high(south));
  return ([lon, lat]) => [rad(lon - left) * unit, (high(north) - high(lat)) * unit];
}

/** The bird from above, flying towards the way's end. */
function Bird({ way }: { way: readonly Point[] }) {
  const hue = useChartHue();
  const [x, y] = way[way.length - 1];
  // From the last place a little way off, so that a bird just set off points somewhere too.
  const back = [...way].reverse().find(([u, v]) => Math.hypot(x - u, y - v) > 1) ?? [x, y + 1];
  const turn = (Math.atan2(y - back[1], x - back[0]) * 180) / Math.PI + 90;
  return (
    <path
      d="M0,-10C1.8,-8.6 2.2,-6.8 2.2,-5C6,-9 10.5,-7.5 14,-1C10,-3.4 6,-1.8 2.4,2.5L3.8,9.5L0,8L-3.8,9.5L-2.4,2.5C-6,-1.8 -10,-3.4 -14,-1C-10.5,-7.5 -6,-9 -2.2,-5C-2.2,-6.8 -1.8,-8.6 0,-10Z"
      transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${turn.toFixed(1)})`}
      fill={hue(BIRD_HUE)}
      stroke="var(--bg-surface-2)"
      strokeWidth={1.2}
      paintOrder="stroke"
    />
  );
}

/** Home and goal: a dot each, home's name above its dot, the goal's below, both held inside the drawing. */
function Ends({ journey, at }: { journey: Journey; at: (place: Place) => Point }) {
  const { t } = useTranslation();
  return (
    <>
      {(["home", "goal"] as const).map((end, i) => {
        const [x, y] = at(JOURNEYS[journey][i]);
        // The goal's longitude may be told the other way round the globe.
        const [side, anchor] =
          x < 80 ? [6, "start" as const] : x > 280 ? [354, "end" as const] : [x, "middle" as const];
        return (
          <g key={end}>
            <circle cx={x} cy={y} r={4.5} fill="var(--bg-surface)" stroke="currentColor" strokeWidth={2} />
            <text x={side} y={end === "home" ? y - 12 : y + 25} textAnchor={anchor} {...TEXT}>
              {t(`experiments.migrationbird.view.${end}.${journey}`)}
            </text>
          </g>
        );
      })}
    </>
  );
}

const SHORT_LINE = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeDasharray: "6 4" };
const BIRD_LINE = { fill: "none", strokeWidth: 3.2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

/** The globe from above the middle of the shortest way: land, the shortest way dashed and the bird's by `night`. */
export function GlobeView({ setup, way, night }: { setup: Setup; way: Route; night: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { journey } = setup;
  const see = useMemo(() => seer(journey), [journey]);
  const land = useMemo(() => COASTS.map((ring) => landOnGlobe(ring.map(see))).join(""), [see]);
  const short = useMemo(() => wayOnGlobe(SHORTEST[journey].map(see)), [journey, see]);
  const seen = flownBy(way, night).map(see);
  const flown = wayOnGlobe(seen);
  const pole = see([0, 90]);
  const [px, py] = onGlobe(pole);
  const v = (key: string) => t(`experiments.migrationbird.view.${key}`);
  const foot = GLOBE.height - 12;
  return (
    <svg
      viewBox={`0 0 ${GLOBE.width} ${GLOBE.height}`}
      role="img"
      aria-label={t("experiments.migrationbird.view_globe")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={GLOBE.x} cy={GLOBE.y} r={GLOBE.r} fill="var(--bg-surface)" />
      <path d={land} fill="currentColor" fillOpacity={0.3} fillRule="evenodd" />
      <circle cx={GLOBE.x} cy={GLOBE.y} r={GLOBE.r} fill="none" stroke="currentColor" />
      <path d={`M${px - 4},${py}h8M${px},${py - 4}v8`} stroke="currentColor" strokeWidth={1.6} />
      <path d={short.near} {...SHORT_LINE} />
      <path d={flown.far} {...BIRD_LINE} stroke={hue(BIRD_HUE)} strokeOpacity={0.35} />
      <path d={flown.near} {...BIRD_LINE} stroke={hue(BIRD_HUE)} />
      <Ends journey={journey} at={(place) => onGlobe(see(place))} />
      <Bird way={seen.map(onGlobe)} />
      <line x1={12} y1={foot - 4} x2={36} y2={foot - 4} stroke={hue(BIRD_HUE)} strokeWidth={3.2} />
      <text x={42} y={foot} {...TEXT}>
        {v("bird")}
      </text>
      <line x1={186} y1={foot - 4} x2={210} y2={foot - 4} {...SHORT_LINE} />
      <text x={216} y={foot} {...TEXT}>
        {v("shortest")}
      </text>
    </svg>
  );
}

/** The same on Mercator's map, where one course is a straight line and the shortest way a bow. */
export function MapView({ setup, way, night }: { setup: Setup; way: Route; night: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const clip = useId().replace(/:/g, "");
  const { journey } = setup;
  const at = useMemo(() => mapper(journey), [journey]);
  const land = useMemo(
    () =>
      [-360, 0]
        .flatMap((shift) => COASTS.map((ring) => `${line(ring.map(([lon, lat]) => at([lon + shift, lat])))}Z`))
        .join(""),
    [at],
  );
  const flown = flownBy(way, night).map(at);
  const goalLon = SHORTEST[journey][80][0];
  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role="img"
      aria-label={t("experiments.migrationbird.view_map")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect width={MAP.width} height={MAP.height} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <path d={land} fill="currentColor" fillOpacity={0.3} fillRule="evenodd" />
        <path d={line(SHORTEST[journey].map(at))} {...SHORT_LINE} />
        <path d={line(flown)} {...BIRD_LINE} stroke={hue(BIRD_HUE)} />
        <Ends journey={journey} at={(place) => at(place === JOURNEYS[journey][1] ? [goalLon, place[1]] : place)} />
        <Bird way={flown} />
      </g>
    </svg>
  );
}

/** The two dials of the trick: their middles and radius. */
const DIAL = { width: 360, height: 200, y: 104, r: 58, left: 92, right: 268 };

/** The end of a hand `far` long that points `deg` from north through east. */
const hand = (x: number, deg: number, far: number): Point => [
  x + far * Math.sin(rad(deg)),
  DIAL.y - far * Math.cos(rad(deg)),
];

/** A compass dial with north on top, the sun at its edge and the course as an arrow. */
function Dial({ x, sun, course, before }: { x: number; sun: number; course: number; before?: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [sx, sy] = hand(x, sun, DIAL.r);
  const [cx, cy] = hand(x, course, DIAL.r - 12);
  return (
    <g>
      <circle cx={x} cy={DIAL.y} r={DIAL.r} fill="var(--bg-surface)" stroke="currentColor" />
      <line x1={x} y1={DIAL.y - DIAL.r} x2={x} y2={DIAL.y - DIAL.r + 8} stroke="currentColor" strokeWidth={2} />
      <text x={x} y={DIAL.y - DIAL.r - 5} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.migrationbird.view.north")}
      </text>
      <line x1={x} y1={DIAL.y} x2={sx} y2={sy} stroke={hue(SUN_HUE)} strokeWidth={2} strokeDasharray="3 3" />
      <circle cx={sx} cy={sy} r={8} fill={hue(SUN_HUE)} stroke="var(--bg-surface-2)" strokeWidth={1.5} />
      {before !== undefined && (
        <path d={line([[x, DIAL.y], hand(x, before, DIAL.r - 6)])} stroke="currentColor" strokeDasharray="4 3" />
      )}
      <line x1={x} y1={DIAL.y} x2={cx} y2={cy} stroke={hue(BIRD_HUE)} strokeWidth={3.2} />
      <path
        d="M0,-10L6,3H-6Z"
        transform={`translate(${cx.toFixed(1)},${cy.toFixed(1)}) rotate(${course.toFixed(1)})`}
        fill={hue(BIRD_HUE)}
      />
    </g>
  );
}

/**
 * Why the course turns: on the left what the bird knows from home for the hour its clock shows, on the right the evening
 * `east` degrees further on, where the sun stands elsewhere and the course has turned with it; there the course of home is
 * dashed.
 */
export function ClockView({ setup, east }: { setup: Setup; east: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [lon, lat] = JOURNEYS[setup.journey][0];
  const seen = sight({ ...setup, compass: "home_clock" }, [lon + east, lat], 0);
  const v = (key: string, course: number) =>
    t(`experiments.migrationbird.view.${key}`, { course: formatNumber(course, 0, locale) });
  return (
    <svg
      viewBox={`0 0 ${DIAL.width} ${DIAL.height}`}
      role="img"
      aria-label={t("experiments.migrationbird.view_clock")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Dial x={DIAL.left} sun={seen.meant_deg} course={setup.course_deg} />
      <Dial x={DIAL.right} sun={seen.sun_deg} course={seen.course_deg} before={setup.course_deg} />
      <g fontSize={13} textAnchor="middle" className="fill-current">
        <text x={DIAL.left} y={20}>
          {t("experiments.migrationbird.view.at_home")}
        </text>
        <text x={DIAL.right} y={20}>
          {t("experiments.migrationbird.view.further_east", { east: formatNumber(east, 0, locale) })}
        </text>
        <text x={DIAL.left} y={DIAL.height - 12}>
          {v("course", setup.course_deg)}
        </text>
        <text x={DIAL.right} y={DIAL.height - 12}>
          {v("course", seen.course_deg)}
        </text>
      </g>
    </svg>
  );
}
