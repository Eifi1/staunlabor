/**
 * The drawings of the shaking moon's page: `SceneView`, `MapView`, `SeenChart`, `FocusView`.
 *
 * Apart from `libration-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `libration-sections.tsx` the text below it, and this file the
 * drawings. Every angle and share is the port's (`simulate/libration.ts`). The seas are circles of
 * their catalogued place and size, and two long ones a few circles of our own: a sketch, no chart.
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ANOMALISTIC_D,
  ECCENTRICITY,
  LAST_D,
  MOON_RADIUS_KM,
  SEAS,
  earthOver,
  figures,
  unit,
  type LibrationFigures,
  type Setup,
  type Unit,
} from "./simulate/libration";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's amber for what the swaying brings into view, blue for the earth, red for the mean middle. */
const EXTRA_HUE = 3;
const EARTH_HUE = 2;
const MIDDLE_HUE = 4;
/** The moon's ground and its seas, the same in both themes, as the moon is. */
const GROUND = "#f4efe0";
const SEA = "#8f8b80";
const INK = "#33363f";

const RAD = Math.PI / 180;
const TURN = 2 * Math.PI;
const points = (list: readonly (readonly [number, number])[]) =>
  list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
/** Signed, with a true minus, as an angle is read; what is rounded to naught has no sign. */
const signed = (value: number, locale: string) => {
  const sign = Math.abs(value) < 0.05 ? "" : value < 0 ? "−" : "+";
  return `${sign}${formatNumber(Math.abs(value), 1, locale)}°`;
};

/** The Ocean of Storms and the Sea of Cold are no circles: latitude, longitude and diameter (km) of ours. */
const OWN_CIRCLES: readonly (readonly [number, number, number])[] = [
  [38, -58, 560],
  [22, -57, 720],
  [5, -50, 760],
  [-6, -40, 480],
  [57, -32, 260],
  [58, -14, 260],
  [58, 4, 260],
  [55, 21, 260],
];

/** A circle on the moon as directions from its middle. */
function circle([lat, lon, km]: readonly [number, number, number]): Unit[] {
  const [a, b, reach] = [lat * RAD, lon * RAD, km / 2 / MOON_RADIUS_KM];
  const middle = unit(b, a);
  const east: Unit = [-Math.sin(b), Math.cos(b), 0];
  const north: Unit = [-Math.sin(a) * Math.cos(b), -Math.sin(a) * Math.sin(b), Math.cos(a)];
  const mix = (angle: number, i: 0 | 1 | 2) =>
    Math.cos(reach) * middle[i] + Math.sin(reach) * (Math.cos(angle) * east[i] + Math.sin(angle) * north[i]);
  return Array.from({ length: 36 }, (_, k) => {
    const angle = (k * TURN) / 36;
    return [mix(angle, 0), mix(angle, 1), mix(angle, 2)] as const;
  });
}

const DARK = [...Object.values(SEAS), ...OWN_CIRCLES].map(circle);
const placeOf = (sea: keyof typeof SEAS) => unit(SEAS[sea][1] * RAD, SEAS[sea][0] * RAD);
/** Tycho, the bright crater in the south, and its place (Wikipedia, "Tycho"). */
const TYCHO = unit(-11.36 * RAD, -43.31 * RAD);

/** A direction on the moon as seen from the earth over `lon`, `lat`: right, up, and towards us. */
function turned([x, y, z]: Unit, lon: number, lat: number): [number, number, number] {
  const forward = x * Math.cos(lon) + y * Math.sin(lon);
  const right = y * Math.cos(lon) - x * Math.sin(lon);
  return [right, z * Math.cos(lat) - forward * Math.sin(lat), forward * Math.cos(lat) + z * Math.sin(lat)];
}

/** Where a direction is drawn on the disc; one behind the edge stands on the edge nearest it. */
function onDisc(place: Unit, lon: number, lat: number, disc: { x: number; y: number; r: number }): [number, number] {
  const [right, up, near] = turned(place, lon, lat);
  const k = near >= 0 ? 1 : 1 / Math.max(1e-6, Math.hypot(right, up));
  return [disc.x + disc.r * right * k, disc.y - disc.r * up * k];
}

/** The strip beyond the mean face's edge that is in view now: between that edge and the disc's. */
function extraStrip(lon: number, lat: number, disc: { x: number; y: number; r: number }): string | null {
  const [, east, north] = unit(lon, lat);
  if (Math.hypot(east, north) < 1e-4) return null;
  const towards = Math.atan2(north, east);
  const rim = (angle: number) => onDisc([0, Math.cos(angle), Math.sin(angle)], lon, lat, disc);
  const mean = Array.from({ length: 31 }, (_, k) => rim(towards + Math.PI * (k / 30 - 0.5)));
  const [sx, sy] = mean[mean.length - 1];
  const from = Math.atan2(disc.y - sy, sx - disc.x);
  // Back along the disc's own edge, clockwise by half a turn.
  const edge = Array.from({ length: 31 }, (_, k): [number, number] => {
    const angle = from - (Math.PI * k) / 30;
    return [disc.x + disc.r * Math.cos(angle), disc.y - disc.r * Math.sin(angle)];
  });
  return points([...mean, ...edge]);
}

/** The moon from above, its mean face pale and its back dark, and the line on which that face looks out. */
function MoonFromAbove({ x, y, facing, gaze }: { x: number; y: number; facing: number; gaze: number }) {
  const hue = useChartHue();
  const [dx, dy] = [Math.cos(facing), -Math.sin(facing)];
  const r = 11;
  return (
    <g>
      <line x1={x} y1={y} x2={x + gaze * dx} y2={y + gaze * dy} stroke={hue(MIDDLE_HUE)} strokeWidth={1.8} />
      <circle cx={x} cy={y} r={r} fill={INK} stroke="currentColor" />
      <path
        d={`M${x - r * dy},${y + r * dx} A${r},${r} 0 0 0 ${x + r * dy},${y - r * dx} Z`}
        fill={GROUND}
        stroke="currentColor"
      />
    </g>
  );
}

/** The scene in its own units: the path from above on the left, the moon's disc on the right. */
const SCENE = { width: 480, height: 300, cx: 97, cy: 112, path: 70 } as const;
const DISC = { x: 338, y: 150, r: 116 } as const;
const LINES = [222, 243, 264, 288] as const;
/** The trail's days and how many points draw it. */
const TRAIL_D = 28;
const TRAIL_STEPS = 56;

/** The named seas: where the word stands and where its line leaves it. */
const NAMED = [
  { sea: "imbrium", x: 205, y: 18, anchor: "start", from: [240, 23] },
  { sea: "crisium", x: 474, y: 18, anchor: "end", from: [445, 23] },
  { sea: "orientale", x: 205, y: 290, anchor: "start", from: [225, 277] },
] as const;

/** Where the moon stands on its ellipse at an angle from the nearest point, the earth in one focus, half its length `a`. */
function onPath(gone: number, eccentricity: number, a: number): [number, number] {
  const r = (a * (1 - eccentricity ** 2)) / (1 + eccentricity * Math.cos(gone));
  return [r * Math.cos(gone), -r * Math.sin(gone)];
}

function PathView({ setup, shown }: { setup: Setup; shown: LibrationFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { cx, cy, path } = SCENE;
  const e = setup.eccentricity;
  const [mx, my] = onPath(shown.gone_deg * RAD, e, path);
  const w = (key: string, o?: Record<string, string>) => t(`experiments.libration.scene.${key}`, o);
  const lines = [
    w("day", { n: formatNumber(Math.floor(setup.days), 0, locale) }),
    w("sideways", { deg: signed(shown.lon_deg, locale) }),
    w("up_down", { deg: signed(shown.lat_deg, locale) }),
  ];
  return (
    <g>
      <text x={cx} y={18} fontSize={12} textAnchor="middle" className="fill-current">
        {w("above")}
      </text>
      <ellipse
        cx={cx - e * path}
        cy={cy}
        rx={path}
        ry={path * Math.sqrt(1 - e * e)}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      <line x1={cx} y1={cy} x2={cx + mx} y2={cy + my} stroke="currentColor" strokeDasharray="3 3" />
      <circle cx={cx} cy={cy} r={8} fill={hue(EARTH_HUE)} stroke="currentColor" />
      <MoonFromAbove x={cx + mx} y={cy + my} facing={shown.turned_deg * RAD + Math.PI} gaze={path} />
      {lines.map((line, i) => (
        <text key={LINES[i]} x={cx} y={LINES[i]} fontSize={13} textAnchor="middle" className="fill-current">
          {line}
        </text>
      ))}
      <text x={cx} y={LINES[3]} fontSize={14} fontWeight={600} textAnchor="middle" className="fill-current">
        {w("seen", { percent: formatNumber(100 * shown.share_earth, 1, locale) })}
      </text>
    </g>
  );
}

/** The moon's disc as the earth's middle sees it, north up, all of it lit. */
function DiscView({ setup, shown }: { setup: Setup; shown: LibrationFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const clip = useId();
  const [lon, lat] = [shown.lon_deg * RAD, shown.lat_deg * RAD];
  const strip = extraStrip(lon, lat, DISC);
  const middle: Unit = [1, 0, 0];
  const [px, py] = onDisc(middle, lon, lat, DISC);
  const [tx, ty] = onDisc(TYCHO, lon, lat, DISC);
  const trail = Array.from({ length: TRAIL_STEPS + 1 }, (_, k) => {
    const [a, b] = earthOver(setup, Math.max(0, setup.days - (TRAIL_D * k) / TRAIL_STEPS));
    return onDisc(middle, a, b, DISC);
  });
  const named = NAMED.map((name) => ({
    ...name,
    to: onDisc(placeOf(name.sea), lon, lat, DISC),
    hidden: turned(placeOf(name.sea), lon, lat)[2] < 0,
  }));
  return (
    <g>
      <clipPath id={clip}>
        <circle cx={DISC.x} cy={DISC.y} r={DISC.r} />
      </clipPath>
      <circle cx={DISC.x} cy={DISC.y} r={DISC.r} fill={GROUND} stroke="currentColor" />
      {strip && <polygon points={strip} fill={hue(EXTRA_HUE)} fillOpacity={0.75} />}
      <g clipPath={`url(#${clip})`} fill={SEA} fillOpacity={0.85}>
        {DARK.filter((sea) => sea.some((place) => turned(place, lon, lat)[2] > 0)).map((sea, i) => (
          <polygon key={i} points={points(sea.map((place) => onDisc(place, lon, lat, DISC)))} />
        ))}
      </g>
      <circle cx={tx} cy={ty} r={3} fill="#ffffff" stroke={INK} strokeOpacity={0.6} />
      {named.map(({ sea, from, to, hidden }) => (
        <g key={sea} opacity={hidden ? 0.5 : 1}>
          <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke="currentColor" />
          <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={INK} clipPath={`url(#${clip})`} />
        </g>
      ))}
      {named.map(({ sea, x, y, anchor, hidden }) => (
        <text
          key={sea}
          x={x}
          y={y}
          fontSize={12}
          textAnchor={anchor}
          className="fill-current"
          opacity={hidden ? 0.6 : 1}
        >
          {t(`experiments.libration.seas.${sea}`)}
        </text>
      ))}
      <g stroke={INK} strokeWidth={1.2}>
        <line x1={DISC.x - 6} y1={DISC.y} x2={DISC.x + 6} y2={DISC.y} />
        <line x1={DISC.x} y1={DISC.y - 6} x2={DISC.x} y2={DISC.y + 6} />
      </g>
      <polyline points={points(trail)} fill="none" stroke={hue(MIDDLE_HUE)} strokeWidth={1.2} strokeOpacity={0.8} />
      <circle cx={px} cy={py} r={4} fill={hue(MIDDLE_HUE)} stroke={INK} />
    </g>
  );
}

/**
 * The moon twice: on the left from above its path's north, the line on which its mean face looks out
 * beside the dashed one to the earth; on the right as the earth sees it, swayed by the same angle, the
 * strip beyond the mean edge coloured, the mean face's middle with its way over the last 28 days
 * round the cross in the disc's middle.
 */
export function SceneView({ setup, shown }: { setup: Setup; shown: LibrationFigures }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.libration.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <PathView setup={setup} shown={shown} />
      <DiscView setup={setup} shown={shown} />
    </svg>
  );
}

/** The whole moon's map in its own units, and its legend's lines. */
const MAP = { width: 480, height: 270, x: 137, y: 135, r: 124, legend: 282 } as const;

/** A direction on the equal-area map of the whole moon: `2R·sin(θ/2)` from the mean face's middle. */
function onMap([x, y, z]: Unit): [number, number] {
  const away = Math.hypot(y, z);
  const r = MAP.r * Math.sqrt((1 - x) / 2);
  return away === 0 ? [MAP.x, MAP.y] : [MAP.x + (r * y) / away, MAP.y - (r * z) / away];
}

/**
 * The whole moon on one disc, every patch as large as its share of the surface: the mean face in the
 * middle, round it what the swaying has brought into view so far, outside what nobody on earth has seen.
 */
export function MapView({ shown }: { shown: LibrationFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const percent = (share: number) => `${formatNumber(100 * share, 1, locale)} %`;
  const edge = shown.edge_deg.map((theta, k): [number, number] => {
    const r = MAP.r * Math.sin((theta * RAD) / 2);
    const way = (k * TURN) / shown.edge_deg.length;
    return [MAP.x + r * Math.cos(way), MAP.y - r * Math.sin(way)];
  });
  const legend = [
    { key: "mean", y: 52, fill: GROUND, share: 0.5 },
    { key: "extra", y: 122, fill: hue(EXTRA_HUE), share: shown.share_earth - 0.5 },
    { key: "never", y: 192, fill: INK, share: 1 - shown.share_earth },
  ];
  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role="img"
      aria-label={t("experiments.libration.view_map")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={MAP.x} cy={MAP.y} r={MAP.r} fill={INK} stroke="currentColor" />
      <polygon points={points(edge)} fill={hue(EXTRA_HUE)} />
      <circle cx={MAP.x} cy={MAP.y} r={MAP.r * Math.SQRT1_2} fill={GROUND} />
      <g fill={SEA} fillOpacity={0.8}>
        {DARK.map((sea, i) => (
          <polygon key={i} points={points(sea.map(onMap))} />
        ))}
      </g>
      {legend.map(({ key, y, fill, share }) => (
        <g key={key}>
          <rect x={MAP.legend} y={y - 11} width={14} height={14} fill={fill} stroke="currentColor" />
          <text x={MAP.legend + 22} y={y} fontSize={13} className="fill-current">
            {t(`experiments.libration.map.${key}`)}
          </text>
          <text x={MAP.legend + 22} y={y + 22} fontSize={16} fontWeight={600} className="fill-current">
            {percent(share)}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 192, left: 34, right: 306, top: 22, base: 146 } as const;
const YEAR_D = 365.25;
/** The moments drawn: close together in the first month, then ten a year. */
const MOMENTS = [
  0,
  2,
  4,
  6,
  9,
  12,
  15,
  18,
  21,
  24,
  28,
  ...Array.from({ length: 60 }, (_, k) => ((k + 1) * LAST_D) / 60),
];

/** How much has been seen over the six years: from all over the earth, and from its middle (dashed). */
export function SeenChart({ setup, shown }: { setup: Setup; shown: LibrationFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { eccentricity, tilt_deg, sun } = setup;
  const course = useMemo(
    () => MOMENTS.map((days) => ({ days, seen: figures({ eccentricity, tilt_deg, sun, days }) })),
    [eccentricity, tilt_deg, sun],
  );
  const highest = 100 * course[course.length - 1].seen.share_earth;
  const top = Math.max(60, 5 * Math.ceil((highest + 0.5) / 5));
  const low = 45;
  const x = (days: number) => CHART.left + (days / LAST_D) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.base - ((100 * share - low) / (top - low)) * (CHART.base - CHART.top);
  const lines = [
    { key: "earth", of: (f: LibrationFigures) => f.share_earth, hue: hue(EXTRA_HUE), dash: undefined, at: 14 },
    { key: "middle", of: (f: LibrationFigures) => f.share_middle, hue: hue(EARTH_HUE), dash: "5 3", at: 168 },
  ];
  const ticks = Array.from({ length: (top - low) / 5 + 1 }, (_, k) => low + 5 * k);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.libration.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ticks.map((tick) => (
        <g key={tick}>
          <line
            x1={CHART.left}
            y1={y(tick / 100)}
            x2={CHART.right}
            y2={y(tick / 100)}
            stroke="currentColor"
            strokeOpacity={tick === low ? 1 : 0.15}
          />
          <text x={CHART.left - 5} y={y(tick / 100) + 3} fontSize={10} textAnchor="end" className="fill-current">
            {tick}
          </text>
        </g>
      ))}
      {[0, 1, 2, 3, 4, 5, 6].map((year) => (
        <text
          key={year}
          x={x(year * YEAR_D)}
          y={CHART.base + 13}
          fontSize={10}
          textAnchor="middle"
          className="fill-current"
        >
          {year}
        </text>
      ))}
      <text x={4} y={12} fontSize={10} className="fill-current">
        {t("experiments.libration.chart.axis_seen")}
      </text>
      <text x={CHART.right} y={CHART.base + 26} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.libration.chart.axis_years")}
      </text>
      {lines.map((line) => (
        <g key={line.key}>
          <polyline
            points={points(course.map(({ days, seen }) => [x(days), y(line.of(seen))]))}
            fill="none"
            stroke={line.hue}
            strokeWidth={2}
            strokeDasharray={line.dash}
          />
          <circle cx={x(setup.days)} cy={y(line.of(shown))} r={4} fill={line.hue} />
          <line
            x1={line.at}
            y1={184}
            x2={line.at + 18}
            y2={184}
            stroke={line.hue}
            strokeWidth={2}
            strokeDasharray={line.dash}
          />
          <text x={line.at + 23} y={187} fontSize={10} className="fill-current">
            {t(`experiments.libration.chart.${line.key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The trick's drawing in its own units: the earth, half the ellipse's length, and the words beside each moon. */
const FOCUS = { width: 460, height: 300, x: 236, y: 150, path: 100 } as const;
const QUARTERS = [
  { x: 346, y: 147, anchor: "start" },
  { x: 228, y: 18, anchor: "middle" },
  { x: 114, y: 147, anchor: "end" },
  { x: 228, y: 276, anchor: "middle" },
] as const;

/**
 * The moon on its ellipse, to scale, at four moments a quarter of its round apart: each time it has
 * turned by 90° more, and its face looks past the earth to the ellipse's other focus, where nothing is.
 */
export function FocusView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.libration.focus.${key}`, o);
  const { x, y, path } = FOCUS;
  const empty = x - 2 * ECCENTRICITY * path;
  return (
    <svg
      viewBox={`0 0 ${FOCUS.width} ${FOCUS.height}`}
      role="img"
      aria-label={t("experiments.libration.view_focus")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ellipse
        cx={x - ECCENTRICITY * path}
        cy={y}
        rx={path}
        ry={path * Math.sqrt(1 - ECCENTRICITY ** 2)}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      {QUARTERS.map((words, k) => {
        const at = figures({
          eccentricity: ECCENTRICITY,
          tilt_deg: 0,
          sun: false,
          days: (k * ANOMALISTIC_D) / 4,
        });
        const [mx, my] = onPath(at.gone_deg * RAD, ECCENTRICITY, path);
        const degrees = (value: number, digits: number) => ({ deg: formatNumber(value, digits, locale) });
        return (
          <g key={k}>
            <MoonFromAbove
              x={x + mx}
              y={y + my}
              facing={at.turned_deg * RAD + Math.PI}
              gaze={Math.hypot(x + mx - empty, my)}
            />
            <text x={words.x} y={words.y} fontSize={12} textAnchor={words.anchor} className="fill-current">
              {w("turned", degrees(at.turned_deg, 0))}
            </text>
            <text x={words.x} y={words.y + 14} fontSize={12} textAnchor={words.anchor} className="fill-current">
              {w("gone", degrees(at.gone_deg, 1))}
            </text>
          </g>
        );
      })}
      <circle cx={x} cy={y} r={5} fill={hue(EARTH_HUE)} stroke="currentColor" />
      <circle cx={empty} cy={y} r={3.5} className="fill-surface" stroke={hue(MIDDLE_HUE)} strokeWidth={1.8} />
      <text x={x + 8} y={y + 18} fontSize={12} className="fill-current">
        {w("earth")}
      </text>
      {/* Outside the path, on a line of its own: beside its focus the words would run over the path and the moon. */}
      <line x1={92} y1={70} x2={empty - 4} y2={y - 4} stroke="currentColor" strokeOpacity={0.6} />
      <text x={110} y={63} fontSize={12} textAnchor="end" className="fill-current">
        {w("empty")}
      </text>
    </svg>
  );
}
