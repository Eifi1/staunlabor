/**
 * The drawings of the page on the circles round the pole star: `SkyView`, `DomeView`, `LatitudeView`.
 *
 * Apart from `startrails-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `startrails-sections.tsx` the text below it. Every star's place is the port's (`simulate/startrails.ts`). The
 * night keeps its colours in light and dark: it is night in the picture.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { direction, figures, picture, PLACES, type Direction, type Watch } from "./simulate/startrails";
import { STAGE, VIEW_FRAME } from "./stage";

/** Where the marked star stands as the shutter opens: a quarter turn before its highest place, in the eastern sky. */
export const START_HOUR_DEG = -90;
/** How far the pole star stood from the pole in 2018, degrees (Wikipedia, "Polaris"). */
const POLARIS_OFF_DEG = 0.66;

/** The four ways to look, by the angle from north over east. */
export const LOOKS = { north: 0, east: 90, south: 180, west: 270 } as const;
export type Look = keyof typeof LOOKS;
const LOOK_KEYS = Object.keys(LOOKS) as Look[];
/** The way one looks a quarter turn further to the right. */
const turned = (look: Look, quarters: number): Look => LOOK_KEYS[(LOOK_KEYS.indexOf(look) + quarters) % 4];

const NIGHT = { sky: "#0b1020", ink: "#e8ecf5", star: "#fff6dc", mark: "#ff8a3d" } as const;
const STAR_HUE = 4;
const POLE_HUE = 0;
/** The points along a trail, degrees apart, and how far under the horizon a point may lie before the trail breaks off:
 *  more than one step, so that the picture's edge cuts it and not the sampling. */
const STEP_DEG = 5;
const UNDER = -0.1;

/** The picture in its own units: the half disc's middle on the horizon, and its radius. */
const SKY = { width: 480, height: 264, cx: 240, cy: 232, r: 216 };

interface FieldStar {
  declination: number;
  hour: number;
  /** 0 bright, 1 middling, 2 faint. */
  size: number;
}

/** A number from 0 to 1 that looks drawn by lot, always the same for the same `k`. */
function scattered(k: number): number {
  const v = Math.sin(k * 12.9898) * 43758.5453;
  return v - Math.floor(v);
}

const STARS = 90;
/** Stars scattered evenly over the whole sky, none of them real, and the pole star at its real distance from the pole. */
const FIELD: FieldStar[] = [
  { declination: 90 - POLARIS_OFF_DEG, hour: 0, size: 0 },
  ...Array.from({ length: STARS }, (_, k) => ({
    declination: (Math.asin(1 - (2 * (k + scattered(k + 500))) / STARS) * 180) / Math.PI,
    hour: 360 * scattered(k + 1),
    size: k % 7 === 0 ? 0 : (k % 2) + 1,
  })),
];
const WIDTHS = [2, 1.4, 0.9] as const;

const spot = ([x, y]: readonly [number, number]) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** The angles a trail is drawn through, from where the star stood as the shutter opened to where it stands now. */
function hoursOf(from: number, turnedDeg: number): number[] {
  const steps = Math.ceil(turnedDeg / STEP_DEG);
  return Array.from({ length: steps + 1 }, (_, i) => from + Math.min(turnedDeg, i * STEP_DEG));
}

/** A star's place in the drawing; `null` where it is behind the camera or well under the horizon. */
function seenAt(latitude: number, declination: number, hour: number, look: Look): [number, number] | null {
  const at = direction(latitude, declination, hour);
  const flat = at[2] < UNDER ? null : picture(at, LOOKS[look]);
  return flat && [SKY.cx + SKY.r * flat[0], SKY.cy - SKY.r * flat[1]];
}

/** A trail as an SVG path, broken where the star is out of sight. */
function trailPath(latitude: number, declination: number, from: number, turnedDeg: number, look: Look): string {
  let path = "";
  let drawing = false;
  for (const hour of hoursOf(from, turnedDeg)) {
    const at = seenAt(latitude, declination, hour, look);
    if (at) path += `${drawing ? "L" : "M"}${spot(at)}`;
    drawing = at !== null;
  }
  return path;
}

/** The scattered stars of one size: their trails, and each where it stands now. */
function StarField({ watch, size, look }: { watch: Watch; size: number; look: Look }) {
  const turnedDeg = figures(watch).turned_deg;
  let trails = "";
  let heads = "";
  for (const star of FIELD) {
    if (star.size !== size) continue;
    trails += trailPath(watch.latitude_deg, star.declination, star.hour, turnedDeg, look);
    const now = seenAt(watch.latitude_deg, star.declination, star.hour + turnedDeg, look);
    if (now) heads += `M${spot(now)}h0.01`;
  }
  return (
    <g fill="none" stroke={NIGHT.star} strokeLinecap="round">
      <path d={trails} strokeWidth={WIDTHS[size]} strokeOpacity={0.6} />
      <path d={heads} strokeWidth={WIDTHS[size] + 1.6} />
    </g>
  );
}

/** The celestial pole that stands over the horizon, as a cross with its name, where it lies ahead. */
function PoleMark({ latitude, look }: { latitude: number; look: Look }) {
  const { t } = useTranslation();
  const flat = picture(direction(latitude, latitude < 0 ? -90 : 90, 0), LOOKS[look]);
  if (!flat || Math.hypot(...flat) > 1.001) return null;
  const [x, y] = [SKY.cx + SKY.r * flat[0], SKY.cy - SKY.r * flat[1]];
  const overhead = flat[1] > 0.9 && Math.abs(flat[0]) < 0.2;
  const anchor = overhead ? "middle" : flat[0] > 0.3 ? "end" : "start";
  const beside = { middle: 0, end: -10, start: 10 }[anchor];
  const lower = overhead ? 24 : flat[1] < 0.08 ? -8 : 4;
  return (
    <g>
      <path d={`M${x - 6},${y}h12M${x},${y - 6}v12`} stroke={NIGHT.ink} strokeWidth={1.5} />
      <text
        x={x + beside}
        y={y + lower}
        fontSize={13}
        textAnchor={anchor}
        fill={NIGHT.ink}
        stroke={NIGHT.sky}
        strokeWidth={4}
        strokeLinejoin="round"
        paintOrder="stroke"
      >
        {t("experiments.startrails.drawing.pole")}
      </text>
    </g>
  );
}

/** The marked star's trail and the star itself, in the picture. */
function MarkedStar({ watch, look }: { watch: Watch; look: Look }) {
  const { latitude_deg: latitude, declination_deg: declination } = watch;
  const turnedDeg = figures(watch).turned_deg;
  const now = seenAt(latitude, declination, START_HOUR_DEG + turnedDeg, look);
  return (
    <>
      <path
        d={trailPath(latitude, declination, START_HOUR_DEG, turnedDeg, look)}
        fill="none"
        stroke={NIGHT.mark}
        strokeWidth={3}
        strokeLinecap="round"
      />
      {now && <circle cx={now[0]} cy={now[1]} r={5} fill={NIGHT.mark} />}
    </>
  );
}

/** What the camera sees: the half of the sky ahead as a half disc, the horizon its level edge, the zenith at its top. */
export function SkyView({ watch, look }: { watch: Watch; look: Look }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { width, height, cx, cy, r } = SKY;
  const disc = `M${cx - r},${cy}A${r},${r} 0 0 1 ${cx + r},${cy}Z`;
  // At the poles themselves there is no east and no west.
  const bearings = Math.abs(watch.latitude_deg) < 90 ? [3, 0, 1] : [];
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.startrails.view_sky")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id="startrails-sky">
          <path d={disc} />
        </clipPath>
      </defs>
      <path d={disc} fill={NIGHT.sky} />
      <g clipPath="url(#startrails-sky)">
        {WIDTHS.map((_, size) => (
          <StarField key={size} watch={watch} size={size} look={look} />
        ))}
        <MarkedStar watch={watch} look={look} />
      </g>
      <PoleMark latitude={watch.latitude_deg} look={look} />
      <line x1={8} y1={cy} x2={width - 8} y2={cy} stroke="currentColor" strokeWidth={2} />
      {bearings.map((quarters) => (
        <text
          key={quarters}
          x={cx + (quarters === 3 ? -1 : quarters) * (r - 8)}
          y={cy + 20}
          fontSize={14}
          fontWeight={600}
          textAnchor="middle"
          className="fill-current"
        >
          {t(`experiments.startrails.drawing.${turned(look, quarters)}`)}
        </text>
      ))}
      <text x={12} y={24} fontSize={14} className="fill-current">
        {t("experiments.startrails.drawing.open", { hours: n(watch.open_h, 1) })}
      </text>
      <text x={width - 12} y={24} fontSize={14} textAnchor="end" className="fill-current">
        {t("experiments.startrails.drawing.turned", { deg: n(figures(watch).turned_deg, 0) })}
      </text>
    </svg>
  );
}

/** The sky from outside, seen from the west and a little from above: north at the left, south at the right. */
const DOME = { width: 440, height: 268, cx: 220, cy: 150, r: 108, from: (20 * Math.PI) / 180 };
/** The declinations of the circles drawn beside the marked star's. */
const CIRCLES = [-60, -30, 0, 30, 60] as const;
/** The points along such a circle: closer than a trail's, so that it meets the ground. */
const ROUND = Array.from({ length: 181 }, (_, i) => i * 2);

function onDome([north, east, up]: Direction, stretch = 1): [number, number] {
  const { cx, cy, r, from } = DOME;
  return [cx - stretch * r * north, cy - stretch * r * (up * Math.cos(from) + east * Math.sin(from))];
}

/** A star's whole circle, the part over the horizon or the part under it. */
function circlePath(latitude: number, declination: number, over: boolean): string {
  let path = "";
  let drawing = false;
  for (const hour of ROUND) {
    const at = direction(latitude, declination, hour);
    const shown = over ? at[2] >= -1e-9 : at[2] <= 1e-9;
    if (shown) path += `${drawing ? "L" : "M"}${spot(onDome(at))}`;
    drawing = shown;
  }
  return path;
}

/** The same sky from outside: the ground as a disc, the axis to the pole, and the circles of a few stars. */
export function DomeView({ watch, look }: { watch: Watch; look: Look }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { width, height, cx, cy, r, from } = DOME;
  const { latitude_deg: latitude, declination_deg: declination } = watch;
  const south = latitude < 0;
  const pole = direction(latitude, south ? -90 : 90, 0);
  const [px, py] = onDome(pole, 1.12);
  const [bx, by] = onDome(pole, -1);
  const [sx, sy] = onDome(direction(latitude, declination, START_HOUR_DEG + figures(watch).turned_deg));
  const way = (LOOKS[look] * Math.PI) / 180;
  const [ax, ay] = onDome([Math.cos(way), Math.sin(way), 0], 0.55);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.startrails.view_dome")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ellipse cx={cx} cy={cy} rx={r} ry={r * Math.sin(from)} fill="currentColor" fillOpacity={0.2} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="currentColor" strokeOpacity={0.3} />
      <line x1={bx} y1={by} x2={cx} y2={cy} stroke={hue(POLE_HUE)} strokeWidth={1.5} strokeDasharray="4 4" />
      <line x1={cx} y1={cy} x2={px} y2={py} stroke={hue(POLE_HUE)} strokeWidth={2} />
      {CIRCLES.map((dec) => (
        <path key={dec} d={circlePath(latitude, dec, true)} fill="none" stroke="currentColor" strokeOpacity={0.7} />
      ))}
      <path
        d={circlePath(latitude, declination, false)}
        fill="none"
        stroke={hue(STAR_HUE)}
        strokeWidth={1.5}
        strokeDasharray="3 4"
      />
      <path d={circlePath(latitude, declination, true)} fill="none" stroke={hue(STAR_HUE)} strokeWidth={2.5} />
      <line x1={cx} y1={cy} x2={ax} y2={ay} stroke="currentColor" strokeWidth={3} />
      <circle cx={ax} cy={ay} r={4} fill="currentColor" />
      <circle cx={cx} cy={cy} r={5} fill="currentColor" />
      <circle cx={sx} cy={sy} r={5} fill={hue(STAR_HUE)} />
      {Math.abs(latitude) < 90 &&
        [-1, 1].map((side) => (
          <text
            key={side}
            x={cx + side * (r + 10)}
            y={cy + 20}
            fontSize={13}
            fontWeight={600}
            textAnchor="middle"
            className="fill-current"
          >
            {t(`experiments.startrails.drawing.${side < 0 ? "north" : "south"}`)}
          </text>
        ))}
      <text
        x={px + (south ? 6 : -6)}
        y={py - 6}
        fontSize={12}
        textAnchor={south ? "start" : "end"}
        className="fill-current"
      >
        {t("experiments.startrails.drawing.pole")}
      </text>
    </svg>
  );
}

/** The Earth from the side, its axis upright: the middle, the radius, how far the horizon and the sight lines reach. */
const EARTH = { width: 360, height: 232, cx: 130, cy: 142, r: 72, tangent: 85, top: 18 };

/** Why the pole stands as high as the latitude: the same angle at the Earth's middle and at the visitor's horizon. */
export function LatitudeView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const d = (key: string) => t(`experiments.startrails.drawing.${key}`);
  const { width, height, cx, cy, r, tangent, top } = EARTH;
  const latitude = PLACES.middle;
  const angle = (latitude * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const [x, y] = [cx + r * cos, cy - r * sin];
  const half = angle / 2;
  const word = { fontSize: 12, className: "fill-current" };
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.startrails.view_latitude")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={cx} cy={cy} r={r} fill="currentColor" fillOpacity={0.12} stroke="currentColor" />
      <line x1={cx} y1={top} x2={cx} y2={height - 8} stroke={hue(POLE_HUE)} strokeWidth={2} />
      <line x1={x} y1={top} x2={x} y2={y} stroke={hue(POLE_HUE)} strokeWidth={2} />
      <line x1={cx} y1={cy} x2={cx + r + 14} y2={cy} stroke="currentColor" strokeDasharray="4 3" />
      <line x1={cx} y1={cy} x2={x} y2={y} stroke="currentColor" />
      <line
        x1={x - tangent * sin}
        y1={y - tangent * cos}
        x2={x + tangent * sin}
        y2={y + tangent * cos}
        stroke="currentColor"
        strokeWidth={2}
      />
      <path
        d={`M${cx + 28},${cy}A28,28 0 0 0 ${cx + 28 * cos},${cy - 28 * sin}`}
        fill="none"
        stroke={hue(STAR_HUE)}
        strokeWidth={2.5}
      />
      <path
        d={`M${x},${y - 32}A32,32 0 0 0 ${x - 32 * sin},${y - 32 * cos}`}
        fill="none"
        stroke={hue(STAR_HUE)}
        strokeWidth={2.5}
      />
      <circle cx={x} cy={y} r={4.5} fill={hue(STAR_HUE)} />
      <text x={cx + 43 * Math.cos(half)} y={cy - 43 * Math.sin(half) + 4} textAnchor="middle" {...word}>
        {`${latitude}°`}
      </text>
      <text x={x - 48 * Math.sin(half)} y={y - 48 * Math.cos(half) + 4} textAnchor="middle" {...word}>
        {`${latitude}°`}
      </text>
      <text x={x + 8} y={top + 10} {...word}>
        {d("to_pole")}
      </text>
      <text x={x + tangent * sin + 6} y={y + tangent * cos + 2} {...word}>
        {d("horizon")}
      </text>
      <text x={cx + r + 6} y={cy + 20} {...word}>
        {d("equator")}
      </text>
    </svg>
  );
}
