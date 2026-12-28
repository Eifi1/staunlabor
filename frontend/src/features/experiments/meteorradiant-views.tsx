/**
 * The drawings of the page on the Perseids' radiant: `SkyView`, `SideView`, `BackView`, `RateChart`.
 *
 * Apart from `meteorradiant-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `meteorradiant-sections.tsx` the text below it. Every path and every star's place is the port's (`simulate/meteorradiant.ts`). The night
 * keeps its colours in light and dark: it is night in the picture.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  apartDeg,
  CAMERA_DEG,
  figures,
  FRAME,
  GLOW_KM,
  HOURS,
  LOWEST_DEG,
  paths,
  picture,
  RADIANT_DEC_DEG,
  RADIANT_RA_DEG,
  star,
  streaks,
  type Path,
  type Point,
  type Setup,
  type Streak,
} from "./simulate/meteorradiant";
import { STAGE, VIEW_FRAME } from "./stage";

const NIGHT = {
  sky: "#0b1020",
  ink: "#e8ecf5",
  star: "#fff6dc",
  back: "#7fa3ff",
  mark: "#ff8a3d",
  land: "#1d2333",
} as const;
const NEAR_HUE = 4;
const RATE_HUE = 0;
const DIM_HUE = 1;
const RAD = Math.PI / 180;

/** The picture in its own units: its middle, and how many stand for the camera's distance one. */
const SKY = { width: 480, height: 352, cx: 240, cy: 170, unit: 200 };
/** The horizon is a level line in the picture of a camera that is not tilted sideways. */
const HORIZON = SKY.cy + SKY.unit * Math.tan(CAMERA_DEG * RAD);
/** How far a line is drawn on backwards where its point is not in the picture: across the whole of it. */
const ACROSS = 600;

type Star = readonly [ra: number, dec: number];
/** The brightest stars of the two figures beside the radiant, degrees (Wikipedia's articles on each star). */
const CASSIOPEIA: readonly Star[] = [
  [2.29, 59.15],
  [10.13, 56.54],
  [14.18, 60.72],
  [21.45, 60.24],
  [28.6, 63.67],
];
const PERSEUS: readonly (readonly Star[])[] = [
  [
    [42.67, 55.9],
    [46.2, 53.51],
    [51.08, 49.86],
    [55.73, 47.79],
    [59.46, 40.01],
    [58.53, 31.88],
  ],
  [
    [51.08, 49.86],
    [47.37, 44.86],
    [47.04, 40.96],
  ],
];
/** Where each figure's name stands: clear of its lines and of the radiant. */
const NAMES: readonly (readonly ["cassiopeia" | "perseus", Star])[] = [
  ["cassiopeia", [20, 75]],
  ["perseus", [70, 42]],
];
const WINDS = ["n", "ne", "e", "se", "s", "sw", "w", "nw"] as const;

const place = ([x, y]: Point): Point => [SKY.cx + SKY.unit * x, SKY.cy - SKY.unit * y];
const spot = ([x, y]: Point) => `${x.toFixed(1)},${y.toFixed(1)}`;
const within = ([x, y]: Point, edge = 0) => Math.abs(x) <= FRAME[0] - edge && Math.abs(y) <= FRAME[1] - edge;

/** Words on the night sky, with a ground of their own that keeps lines off them. */
function Label({
  at,
  children,
  anchor = "middle",
}: {
  at: Point;
  children: string;
  anchor?: "start" | "middle" | "end";
}) {
  return (
    <text
      x={at[0]}
      y={at[1]}
      fontSize={14}
      textAnchor={anchor}
      fill={NIGHT.ink}
      stroke={NIGHT.sky}
      strokeWidth={4}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

/** Cassiopeia and Perseus where they stand at this hour, with their names. */
function Figures({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const seen = ([ra, dec]: Star) => picture(star(ra, dec, setup.hours), setup.look_deg);
  const lines = [CASSIOPEIA, ...PERSEUS].flatMap((figure) =>
    figure.slice(1).flatMap((to, i) => {
      const [a, b] = [seen(figure[i]), seen(to)];
      return a && b ? [`M${spot(place(a))}L${spot(place(b))}`] : [];
    }),
  );
  const dots = [CASSIOPEIA, ...PERSEUS].flat().flatMap((one) => {
    const at = seen(one);
    return at ? [`M${spot(place(at))}h0.01`] : [];
  });
  return (
    <>
      <path d={lines.join("")} stroke={NIGHT.ink} strokeOpacity={0.35} strokeWidth={1} fill="none" />
      <path d={dots.join("")} stroke={NIGHT.star} strokeWidth={4} strokeLinecap="round" />
      {NAMES.map(([key, at]) => {
        const flat = seen(at);
        return (
          flat &&
          within(flat, 0.12) &&
          flat[1] < FRAME[1] - 0.24 && (
            <Label key={key} at={place(flat)}>
              {t(`experiments.meteorradiant.sky.${key}`)}
            </Label>
          )
        );
      })}
    </>
  );
}

/** How much of its path a meteor has flown, as a share; null before it comes. `clock` is the share of the hour gone by. */
function flown(streak: Streak, path: Path, clock: number, seconds: number, setup: Setup): number | null {
  if (clock >= 1) return 1;
  if (clock < streak.at) return null;
  const { trail_km, flight_s } = figures(setup);
  const [dn, de, du] = path.start.map((v, i) => v - path.end[i]);
  const lasts = (flight_s * Math.hypot(dn, de, du)) / trail_km;
  return Math.min(1, ((clock - streak.at) * seconds) / lasts);
}

/** One meteor: thin where it lights up, wide where it goes out, with a bright head while it flies. */
function Meteor({ streak, path, share, look }: { streak: Streak; path: Path; share: number; look: number }) {
  const [n, e, u] = path.start.map((v, i) => v + share * (path.end[i] - v));
  const head = picture([n, e, u], look);
  if (!head) return null;
  const [x1, y1] = place(streak.start);
  const [x2, y2] = place(head);
  const long = Math.hypot(x2 - x1, y2 - y1);
  if (long < 0.1) return null;
  const [sx, sy] = [(-(y2 - y1) / long) * 1.7, ((x2 - x1) / long) * 1.7];
  return (
    <>
      <path d={`M${spot([x1, y1])}L${spot([x2 + sx, y2 + sy])}L${spot([x2 - sx, y2 - sy])}Z`} fill={NIGHT.star} />
      {share < 1 && <circle cx={x2} cy={y2} r={4} fill={NIGHT.mark} />}
    </>
  );
}

/** A streak drawn on backwards: to the common point where that is in the picture, else out of it. */
function wayBack(streak: Streak, common: Point | null): string {
  const from = place(streak.start);
  if (common) return `M${spot(from)}L${spot(place(common))}`;
  return `M${spot(from)}l${spot([ACROSS * streak.back[0], -ACROSS * streak.back[1]])}`;
}

/** The compass points along the horizon that stand in the picture. */
function Winds({ look }: { look: number }) {
  const { t } = useTranslation();
  const letters = WINDS.map((wind, k) => {
    const flat = picture([Math.cos(k * 45 * RAD), Math.sin(k * 45 * RAD), 0], look);
    if (!flat || Math.abs(flat[0]) > FRAME[0] - 0.08) return null;
    const [x] = place(flat);
    return (
      <text key={wind} x={x} y={HORIZON + 18} fontSize={14} fontWeight={600} textAnchor="middle" fill={NIGHT.ink}>
        {t(`experiments.meteorradiant.sky.winds.${wind}`)}
      </text>
    );
  });
  return <>{letters}</>;
}

/**
 * What a camera sees that looks 38 degrees high: the hour's meteors up to `clock`, Perseus and Cassiopeia, the horizon with its compass
 * points; with `lines`, every path drawn on backwards and the point where the Perseids' paths meet.
 */
export function SkyView({
  setup,
  clock,
  seconds,
  lines,
}: {
  setup: Setup;
  /** The share of the hour gone by, and how many seconds the page takes for the whole. */
  clock: number;
  seconds: number;
  lines: boolean;
}) {
  const { t } = useTranslation();
  const all = paths(setup);
  const shown = streaks(setup).flatMap((streak) => {
    const share = flown(streak, all[streak.number], clock, seconds, setup);
    return share === null || !(within(streak.start) || within(streak.end)) ? [] : [{ streak, share }];
  });
  const radiant = picture(star(RADIANT_RA_DEG, RADIANT_DEC_DEG, setup.hours), setup.look_deg);
  const common = setup.flight === "parallel" && radiant && within(radiant) ? radiant : null;
  const ring = common && place(common);
  return (
    <svg
      viewBox={`0 0 ${SKY.width} ${SKY.height}`}
      role="img"
      aria-label={t("experiments.meteorradiant.view_sky")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id="meteorradiant-sky">
          <rect width={SKY.width} height={HORIZON} />
        </clipPath>
      </defs>
      <rect width={SKY.width} height={SKY.height} fill={NIGHT.sky} />
      <g clipPath="url(#meteorradiant-sky)">
        {lines && (
          <path
            d={shown.map(({ streak }) => wayBack(streak, common)).join("")}
            stroke={NIGHT.back}
            strokeOpacity={0.45}
            strokeWidth={1}
            fill="none"
          />
        )}
        <Figures setup={setup} />
        {shown.map(({ streak, share }) => (
          <Meteor key={streak.number} streak={streak} path={all[streak.number]} share={share} look={setup.look_deg} />
        ))}
        {lines && ring && (
          <>
            <circle cx={ring[0]} cy={ring[1]} r={9} fill="none" stroke={NIGHT.mark} strokeWidth={2.5} />
            <Label
              at={[ring[0] + (ring[0] > 330 ? -15 : 15), ring[1] + (ring[0] > 330 ? 22 : -10)]}
              anchor={ring[0] > 330 ? "end" : "start"}
            >
              {t("experiments.meteorradiant.sky.point")}
            </Label>
          </>
        )}
      </g>
      <rect y={HORIZON} width={SKY.width} height={SKY.height - HORIZON} fill={NIGHT.land} />
      <Winds look={setup.look_deg} />
    </svg>
  );
}

/** The view from the side, height and width to one scale: the ground's line, and the units for a kilometre. */
const SIDE_VIEW = { width: 480, height: 124, cx: 240, ground: 98, km: 0.645 };
/** How far off, km, the lowest meteor drawn is. */
const FARTHEST = GLOW_KM[0] / Math.tan(LOWEST_DEG * RAD);

/**
 * The same meteors from the side, looking across the way the Perseids come: the ground with the visitor, the layer in which they glow, and
 * every path in it; those that stand in the picture above are coloured.
 */
export function SideView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, cx, ground, km } = SIDE_VIEW;
  const turn = figures(setup).azimuth_deg * RAD;
  const at = ([north, east, up]: Path["start"]): Point => [
    cx + km * (north * Math.cos(turn) + east * Math.sin(turn)),
    ground - km * up,
  ];
  const pictured = new Set(
    streaks(setup)
      .filter((streak) => within(streak.start) || within(streak.end))
      .map((streak) => streak.number),
  );
  const [top, foot] = GLOW_KM.map((up) => ground - km * up);
  const n = (value: number) => formatNumber(value, 0, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.meteorradiant.side.${key}`, values);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.meteorradiant.view_side")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={cx - km * FARTHEST}
        y={top}
        width={2 * km * FARTHEST}
        height={foot - top}
        fill={hue(NEAR_HUE)}
        fillOpacity={0.12}
      />
      {paths(setup).map((path, number) => {
        const [x1, y1] = at(path.start);
        const [x2, y2] = at(path.end);
        const near = pictured.has(number);
        return (
          <g key={number} stroke={near ? hue(NEAR_HUE) : "currentColor"} strokeOpacity={near ? 1 : 0.45}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={1.6} />
            <circle cx={x2} cy={y2} r={1.1} />
          </g>
        );
      })}
      <line x1={8} y1={ground} x2={width - 8} y2={ground} stroke="currentColor" strokeWidth={2} />
      <circle cx={cx} cy={ground - 9} r={3} className="fill-current" />
      <line x1={cx} y1={ground - 6} x2={cx} y2={ground} stroke="currentColor" strokeWidth={3} />
      <text x={12} y={20} fontSize={13} className="fill-current">
        {s("layer", { top: n(GLOW_KM[0]), foot: n(GLOW_KM[1]) })}
      </text>
      <text x={cx} y={ground + 18} fontSize={13} textAnchor="middle" className="fill-current">
        {s("you")}
      </text>
      {setup.flight === "parallel" && (
        <text x={width - 10} y={20} fontSize={13} textAnchor="end" className="fill-current">
          {`${s("from")} →`}
        </text>
      )}
    </svg>
  );
}

/** The path seen from the eye: the eye, the units for a kilometre, and how far back the three places lie. */
const BACK = { width: 360, height: 184, eyeX: 66, eyeY: 144, km: 0.64, nearest: 100, places: [100, 200, 400] };

/** One path that passes the eye at 100 km, and the lines of sight to three places ever further back along it. */
export function BackView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, eyeX, eyeY, km, nearest, places } = BACK;
  const y = eyeY - km * nearest;
  const length = (value: number) => `${formatNumber(value, 0, locale)}\u00a0km`;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.meteorradiant.view_back")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={eyeX} y1={eyeY} x2={width - 10} y2={eyeY} stroke="currentColor" strokeDasharray="5 4" />
      <line x1={eyeX} y1={eyeY} x2={eyeX} y2={y} stroke="currentColor" strokeOpacity={0.5} />
      <line x1={width - 10} y1={y} x2={24} y2={y} stroke={hue(NEAR_HUE)} strokeWidth={3} />
      <path d={`M14,${y}l12,-6v12Z`} fill={hue(NEAR_HUE)} />
      {places.map((back) => {
        const x = eyeX + km * back;
        return (
          <g key={back}>
            <line x1={eyeX} y1={eyeY} x2={x} y2={y} stroke={hue(RATE_HUE)} strokeWidth={1.6} />
            <circle cx={x} cy={y} r={4} fill={hue(RATE_HUE)} />
            <text x={x} y={y - 28} fontSize={12} textAnchor="middle" className="fill-current">
              {length(back)}
            </text>
            <text x={x} y={y - 12} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
              {`${formatNumber(apartDeg(nearest, back), 0, locale)}°`}
            </text>
          </g>
        );
      })}
      <circle cx={eyeX} cy={eyeY} r={5} className="fill-current" />
      <text x={eyeX - 6} y={(y + eyeY) / 2 + 4} fontSize={12} textAnchor="end" className="fill-current">
        {length(nearest)}
      </text>
      <text x={width - 10} y={eyeY + 20} fontSize={12} textAnchor="end" className="fill-current">
        {`${t("experiments.meteorradiant.back.from")} →`}
      </text>
    </svg>
  );
}

const CHART = { width: 360, height: 196, left: 38, right: 344, top: 30, base: 158, most: 100 };
/** The two skies compared: the faintest star seen, magnitudes. */
const SKIES = [6.5, 5] as const;
const POINTS = 48;

/** The time by the Sun, as a clock writes it. */
export function clockOf(hours: number): string {
  const minutes = Math.round(((hours + 24) % 24) * 60) % 1440;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/** The Perseids one person sees in an hour, through the night, under a dark sky and under a brighter one. */
export function RateChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, base, most } = CHART;
  const [first, last] = HOURS;
  const rate = (hours: number, limit: number) =>
    figures({ hours, look_deg: 0, limit_mag: limit, flight: "parallel" }).rate_h;
  const x = (hours: number) => left + ((hours - first) / (last - first)) * (right - left);
  const y = (value: number) => base - (value / most) * (base - top);
  const curve = (limit: number) =>
    Array.from({ length: POINTS + 1 }, (_, i) => first + ((last - first) * i) / POINTS)
      .map((hours) => `${x(hours).toFixed(1)},${y(rate(hours, limit)).toFixed(1)}`)
      .join(" ");
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.meteorradiant.view_rate")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top}V${base}H${right}`} fill="none" stroke="currentColor" />
      {[0, 50, 100].map((value) => (
        <text key={value} x={left - 6} y={y(value) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {formatNumber(value, 0, locale)}
        </text>
      ))}
      {[first, 0, last].map((hours) => (
        <text key={hours} x={x(hours)} y={base + 16} fontSize={12} textAnchor="middle" className="fill-current">
          {clockOf(hours)}
        </text>
      ))}
      {SKIES.map((limit, i) => (
        <g key={limit}>
          <polyline points={curve(limit)} fill="none" stroke={hue(i ? DIM_HUE : RATE_HUE)} strokeWidth={2.5} />
          <text
            x={right}
            y={y(rate(last, limit)) + (i ? -8 : 42)}
            fontSize={12}
            textAnchor="end"
            className="fill-current"
          >
            {t("experiments.meteorradiant.chart.star", { mag: formatNumber(limit, 1, locale) })}
          </text>
        </g>
      ))}
      <text x={6} y={16} fontSize={12} className="fill-current">
        {t("experiments.meteorradiant.chart.rate")}
      </text>
      <text x={right} y={height - 6} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.meteorradiant.chart.time")}
      </text>
    </svg>
  );
}
