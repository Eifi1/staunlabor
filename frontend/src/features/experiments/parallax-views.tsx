/**
 * The drawings of the page "How far is a star?": `SkyView`, `ReachView`,
 * `DriftChart`, and how their numbers are written (`dateText`, `figureText`).
 *
 * `parallax-page.tsx` holds the state and the play, `parallax-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every angle and distance drawn is the port's (`simulate/parallax.ts`);
 * how near the star stands to the earth's path is the drawing's own, or neither
 * would be seen.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  INSTRUMENTS,
  reachLy,
  seenMas,
  sunDeg,
  wobbleMas,
  type ParallaxFigures,
  type Shift,
  type Trial,
} from "./simulate/parallax";
import { STAGE, VIEW_FRAME } from "./stage";

const EARTH_HUE = 0;
const SUN_HUE = 1;
const STAR_HUE = 2;

type Xy = readonly [number, number];
type Xyz = readonly [number, number, number];

const radians = (deg: number) => (deg * Math.PI) / 180;
const points = (at: readonly Xy[]) => at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
/** The year in 72 steps, from the first photograph to the third. */
const YEAR: readonly number[] = Array.from({ length: 73 }, (_, k) => k / 72);
/** When the photographs are taken, in years after the first. */
const PHOTOS: readonly number[] = [0, 0.5, 1];

/** A day of the year as the reader's language writes it, in a year without a leap
 *  day; one past its end counts on from January, so the third photograph has the
 *  first one's date. */
export function dateText(day: number, locale: string): string {
  const at = Date.UTC(2027, 0, Math.round(day) % 365);
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" }).format(at);
}

/** A figure of any size to three digits: light-years, seconds of arc. */
export function figureText(value: number, locale: string): string {
  return formatSig(value, locale, 3);
}

/** The scene in its own units: the earth's path and the star on the left, the eyepiece on the right. */
const SCENE = { width: 560, height: 320, divide: 292 } as const;
/** Where the drawing of space may stand. */
const SPACE = { left: 16, right: 276, top: 40, bottom: 290 } as const;
/** Radii of the earth's path from the sun to the star and to the far stars as
 *  drawn, and how wide the patch of far stars is. In truth the nearest star
 *  stands 268,551 of them away. */
const DRAWN = { star: 2, far: 3.3, patch: 0.95 } as const;
/** The eyepiece: its middle and radius, the share of it the star's year fills. */
const EYEPIECE = { cx: 426, cy: 158, r: 112, fill: 0.7 } as const;
/** The far stars, in shares of the patch's and the eyepiece's radius. */
const FAR_STARS: readonly Xy[] = [
  [-0.82, 0.18],
  [-0.62, -0.55],
  [-0.4, 0.72],
  [-0.24, -0.86],
  [0.1, 0.88],
  [0.34, -0.72],
  [0.52, 0.66],
  [0.7, -0.44],
  [0.86, 0.2],
  [-0.9, -0.22],
  [0.02, -0.5],
  [-0.55, 0.42],
];

/** The camera's turn and tilt: from behind and above, the star going away to the upper right. */
const TURN = radians(65);
function onScreen([x, y, z]: Xyz, tilt: number): Xy {
  const depth = x * Math.sin(TURN) + y * Math.cos(TURN);
  return [x * Math.cos(TURN) - y * Math.sin(TURN), -(z * Math.cos(tilt) + depth * Math.sin(tilt))];
}
/** The higher the star, the flatter the look: from one tilt for all, the far
 *  stars' patch behind 61 Cygni and Proxima was seen edge on, its ellipse a line. */
const tiltFor = (latDeg: number) => radians(Math.max(10, 30 - 0.3 * Math.abs(latDeg)));

/** The drawing of space for one star: where everything stands on the screen,
 *  the first axis towards the star's longitude, the third to the ecliptic's pole. */
function spaceOf(trial: Trial) {
  const [cos, sin] = [Math.cos(radians(trial.lat_deg)), Math.sin(radians(trial.lat_deg))];
  const star: Xyz = [DRAWN.star * cos, 0, DRAWN.star * sin];
  /** The earth stands opposite the sun as it is seen that day. */
  const earth = (years: number): Xyz => {
    const at = radians(sunDeg(trial.first_day) + 360 * years - trial.lon_deg + 180);
    return [Math.cos(at), Math.sin(at), 0];
  };
  /** Where the line from the earth through the star meets the plane of the far stars. */
  const beyond = (years: number): Xyz => {
    const from = earth(years);
    const ahead = from[0] * cos + from[2] * sin;
    const reach = (DRAWN.far - ahead) / (DRAWN.star - ahead);
    return [0, 1, 2].map((k) => from[k] + (star[k] - from[k]) * reach) as unknown as Xyz;
  };
  /** A point of that plane, `east` and `north` of its middle. */
  const patch = (east: number, north: number): Xyz => [
    DRAWN.far * cos - north * sin,
    east,
    DRAWN.far * sin + north * cos,
  ];
  const rim = YEAR.map((k) => {
    const at = 2 * Math.PI * k;
    return patch(DRAWN.patch * Math.cos(at), DRAWN.patch * Math.sin(at));
  });
  /** A star south of the earth's path is seen from the south, the scene turned
   *  half round, or it hung below the path with its patch across it. */
  const tilt = tiltFor(trial.lat_deg);
  const seen = ([x, y, z]: Xyz): Xy => onScreen(trial.lat_deg < 0 ? [x, -y, -z] : [x, y, z], tilt);
  const all = [...rim, star, ...YEAR.map(earth)].map(seen);
  const [xs, ys] = [all.map(([x]) => x), all.map(([, y]) => y)];
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min((SPACE.right - SPACE.left) / (right - left), (SPACE.bottom - SPACE.top) / (bottom - top));
  const place = (p: Xyz): Xy => {
    const [x, y] = seen(p);
    return [
      (SPACE.left + SPACE.right) / 2 + (x - (left + right) / 2) * scale,
      (SPACE.top + SPACE.bottom) / 2 + (y - (top + bottom) / 2) * scale,
    ];
  };
  return { star, earth, beyond, patch, rim, place };
}

/** A photograph's number beside its place. */
function Numbered({ at, name, color, dx, dy }: { at: Xy; name: string; color: string; dx: number; dy: number }) {
  return (
    <g>
      <circle cx={at[0]} cy={at[1]} r={4.5} fill="none" stroke={color} strokeWidth={2} />
      <text x={at[0] + dx} y={at[1] + dy + 5} fontSize={14} fontWeight={600} textAnchor="middle" fill={color}>
        {name}
      </text>
    </g>
  );
}

/** The earth on its path round the sun, the near star, and the line of sight on
 *  to the far stars, whose foot walks round the star's ellipse. */
function Space({ trial, name, years }: { trial: Trial; name: string; years: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { star, earth, beyond, patch, rim, place } = spaceOf(trial);
  const [sun, near, now, hit] = [place([0, 0, 0]), place(star), place(earth(years)), place(beyond(years))];
  const orbit = YEAR.map((at) => place(earth(at)));
  const taken = PHOTOS.slice(0, 2).filter((at) => years >= at);
  const line = (from: Xy, to: Xy, dashed: boolean) => (
    <line
      x1={from[0]}
      y1={from[1]}
      x2={to[0]}
      y2={to[1]}
      stroke={dashed ? "currentColor" : hue(STAR_HUE)}
      strokeWidth={dashed ? 1 : 1.6}
      strokeDasharray={dashed ? "4 4" : undefined}
    />
  );
  const starRight = near[0] < 150;
  return (
    <g>
      <polygon points={points(rim.map(place))} className="fill-current" fillOpacity={0.08} stroke="currentColor" />
      {FAR_STARS.map(([x, y]) => {
        const at = place(patch(-x * DRAWN.patch * 0.95, y * DRAWN.patch * 0.95));
        return <circle key={`${x}/${y}`} cx={at[0]} cy={at[1]} r={1.6} className="fill-current" />;
      })}
      <polyline
        points={points(YEAR.map((at) => place(beyond(at))))}
        fill="none"
        stroke={hue(STAR_HUE)}
        strokeWidth={1.4}
      />
      <polyline points={points(orbit)} fill="none" stroke={hue(EARTH_HUE)} />
      <circle cx={sun[0]} cy={sun[1]} r={9} fill={hue(SUN_HUE)} />
      <text
        x={sun[0]}
        y={Math.max(...orbit.map(([, y]) => y)) + 18}
        fontSize={14}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.parallax.scene.sun")}
      </text>
      {taken.map((at) => (
        <g key={at}>
          {line(place(earth(at)), place(beyond(at)), true)}
          <Numbered
            at={place(earth(at))}
            name={at === 0 ? "1" : "2"}
            color={hue(EARTH_HUE)}
            {...outwards(place(earth(at)), sun)}
          />
        </g>
      ))}
      {line(now, hit, false)}
      <circle cx={hit[0]} cy={hit[1]} r={3.5} fill={hue(STAR_HUE)} />
      <circle cx={now[0]} cy={now[1]} r={5.5} fill={hue(EARTH_HUE)} />
      <circle cx={near[0]} cy={near[1]} r={6} fill={hue(STAR_HUE)} />
      <text
        x={near[0] + (starRight ? 13 : -13)}
        y={near[1] + 5}
        fontSize={15}
        fontWeight={600}
        textAnchor={starRight ? "start" : "end"}
        fill={hue(STAR_HUE)}
      >
        {name}
      </text>
    </g>
  );
}

/** Where a number stands so that it lies outside the ring it belongs to, a
 *  longer one further out. */
function outwards(at: Xy, middle: Xy, away = 14): { dx: number; dy: number } {
  const [x, y] = [at[0] - middle[0], at[1] - middle[1]];
  const far = Math.hypot(x, y) || 1;
  return { dx: (away * x) / far, dy: (away * y) / far };
}

/** Where a number stands beside a trail that runs from one place to another. */
function beside(from: Xy, to: Xy): { dx: number; dy: number } {
  const [x, y] = [to[0] - from[0], to[1] - from[1]];
  const far = Math.hypot(x, y) || 1;
  return { dx: (-16 * y) / far, dy: (16 * x) / far };
}

/** The longest bar of 1, 2 or 5 times a power of ten that is at most `most` long. */
function barOf(most: number): number {
  const power = 10 ** Math.floor(Math.log10(most));
  return [5, 2, 1].map((k) => k * power).find((v) => v <= most) ?? power;
}

/** The star's year in the eyepiece, east to the left: its trail so far, the
 *  photographs taken, the star with the instrument's error as a haze round it,
 *  and a bar for the size of it all. */
function Eyepiece({ trial, years, own }: { trial: Trial; years: number; own: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const at = (y: number): Shift => (own ? seenMas(trial, y) : wobbleMas(trial, y));
  const path = YEAR.map(at);
  const [xs, ys] = [path.map(([x]) => x), path.map(([, y]) => y)];
  const [midX, midY] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const half = Math.max(...path.map(([x, y]) => Math.hypot(x - midX, y - midY)));
  const scale = (EYEPIECE.fill * EYEPIECE.r) / half;
  const place = ([x, y]: Shift): Xy => [EYEPIECE.cx - (x - midX) * scale, EYEPIECE.cy - (y - midY) * scale];
  const now = place(at(years));
  const middle: Xy = [EYEPIECE.cx, EYEPIECE.cy];
  const bar = barOf((1.1 * EYEPIECE.r) / scale);
  const [from, to] = [EYEPIECE.cx - (bar * scale) / 2, EYEPIECE.cx + (bar * scale) / 2];
  const trail = [...YEAR.filter((y) => y < years), years].map((y) => place(at(y)));
  const taken = PHOTOS.filter((y) => years >= y && (own || y < 1));
  return (
    <g>
      <defs>
        <clipPath id="parallax-eyepiece">
          <circle cx={EYEPIECE.cx} cy={EYEPIECE.cy} r={EYEPIECE.r} />
        </clipPath>
      </defs>
      <circle
        cx={EYEPIECE.cx}
        cy={EYEPIECE.cy}
        r={EYEPIECE.r}
        className="fill-current"
        fillOpacity={0.08}
        stroke="currentColor"
        strokeWidth={2}
      />
      <g clipPath="url(#parallax-eyepiece)">
        <circle
          cx={now[0]}
          cy={now[1]}
          r={Math.min(3 * EYEPIECE.r, trial.error_mas * scale)}
          fill={hue(STAR_HUE)}
          fillOpacity={0.18}
        />
        {FAR_STARS.map(([x, y]) => (
          <circle
            key={`${x}/${y}`}
            cx={EYEPIECE.cx + 0.95 * x * EYEPIECE.r}
            cy={EYEPIECE.cy - 0.95 * y * EYEPIECE.r}
            r={1.8}
            className="fill-current"
          />
        ))}
        <polyline points={points(path.map(place))} fill="none" stroke="currentColor" strokeOpacity={0.35} />
        <polyline points={points(trail)} fill="none" stroke={hue(STAR_HUE)} strokeWidth={2} />
        {taken.map((y) => (
          <Numbered
            key={y}
            at={place(at(y))}
            name={y === 0 ? (own ? "1" : years >= 1 ? "1, 3" : "1") : y < 1 ? "2" : "3"}
            color={hue(EARTH_HUE)}
            {...(own
              ? beside(place(at(0)), place(at(1)))
              : outwards(place(at(y)), middle, y === 0 && years >= 1 ? 21 : 14))}
          />
        ))}
        <circle cx={now[0]} cy={now[1]} r={5} fill={hue(STAR_HUE)} />
      </g>
      <line x1={from} y1={300} x2={to} y2={300} stroke="currentColor" strokeWidth={2} />
      {[from, to].map((x) => (
        <line key={x} x1={x} y1={295} x2={x} y2={305} stroke="currentColor" strokeWidth={2} />
      ))}
      <text x={EYEPIECE.cx} y={290} fontSize={15} textAnchor="middle" className="fill-current">
        {`${figureText(bar / 1000, locale)}″`}
      </text>
      <text x={EYEPIECE.cx} y={24} fontSize={15} textAnchor="middle" className="fill-current">
        {t(`experiments.parallax.scene.${own ? "seen" : "still"}`)}
      </text>
    </g>
  );
}

/**
 * On the left the earth on its path round the sun, the near star and the far
 * ones behind it, not to scale: the line of sight swings round the star as the
 * year runs. On the right what the telescope shows: the star's trail against the
 * far stars, to the scale of the bar, the photographs numbered.
 */
export function SkyView({
  trial,
  name,
  years,
  own,
}: {
  trial: Trial;
  /** What the star is called in the drawing. */
  name: string;
  /** Since the first photograph. */
  years: number;
  /** Whether the eyepiece shows the star's own motion too. */
  own: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.parallax.view_sky")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={12} y={24} fontSize={15} fontWeight={600} fill={hue(EARTH_HUE)}>
        {t("experiments.parallax.scene.earth", { date: dateText(trial.first_day + 365 * years, locale) })}
      </text>
      <Space trial={trial} name={name} years={years} />
      <line
        x1={SCENE.divide}
        y1={10}
        x2={SCENE.divide}
        y2={SCENE.height - 10}
        stroke="currentColor"
        strokeOpacity={0.2}
      />
      <Eyepiece trial={trial} years={years} own={own} />
    </svg>
  );
}

/** The distances' scale in its own units: light-years, tenfold from mark to mark, 1 to 100,000. */
const REACH = { width: 340, height: 104, left: 20, right: 308, line: 66, decades: 5 } as const;

/** The star's distance on a scale of light-years that grows tenfold from mark to
 *  mark: a dot, the range the error leaves as a band, open to the right where the
 *  star could be endlessly far, and how far Bessel, Hipparcos and Gaia keep the
 *  error within a tenth. */
export function ReachView({ name, shown }: { name: string; shown: ParallaxFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (ly: number) => {
    const share = Math.log10(ly) / REACH.decades;
    return REACH.left + Math.min(1.03, Math.max(-0.03, share)) * (REACH.right - REACH.left);
  };
  const marks = (["bessel", "hipparcos", "gaia"] as const).map((key) => [key, reachLy(INSTRUMENTS[key])] as const);
  const known = shown.low_ly !== null;
  const [low, high] = [x(shown.low_ly ?? 1), x(shown.high_ly ?? 1e9)];
  return (
    <svg
      viewBox={`0 0 ${REACH.width} ${REACH.height}`}
      role="img"
      aria-label={t("experiments.parallax.view_reach")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={REACH.width / 2} y={16} fontSize={11} fontWeight={600} textAnchor="middle" fill={hue(STAR_HUE)}>
        {t("experiments.parallax.scene.distance", { name, ly: figureText(shown.distance_ly, locale) })}
      </text>
      {marks.map(([key, ly]) => (
        <g key={key}>
          <line x1={x(ly)} y1={40} x2={x(ly)} y2={REACH.line} stroke={hue(EARTH_HUE)} strokeWidth={1.5} />
          <text x={x(ly)} y={36} fontSize={10} textAnchor="middle" fill={hue(EARTH_HUE)}>
            {t(`experiments.parallax.instruments.${key}`)}
          </text>
        </g>
      ))}
      <line x1={REACH.left} y1={REACH.line} x2={REACH.right} y2={REACH.line} stroke="currentColor" />
      {Array.from({ length: REACH.decades + 1 }, (_, k) => 10 ** k).map((ly) => (
        <g key={ly}>
          <line x1={x(ly)} y1={REACH.line - 3} x2={x(ly)} y2={REACH.line + 3} stroke="currentColor" />
          <text x={x(ly)} y={REACH.line + 20} fontSize={10} textAnchor="middle" className="fill-current">
            {formatNumber(ly, 0, locale)}
          </text>
        </g>
      ))}
      {known && (
        <rect
          x={low}
          y={REACH.line - 6}
          width={Math.max(1, high - low)}
          height={12}
          fill={hue(STAR_HUE)}
          fillOpacity={0.35}
        />
      )}
      <circle cx={x(shown.distance_ly)} cy={REACH.line} r={4.5} fill={hue(STAR_HUE)} />
      <text x={REACH.width - 8} y={REACH.height - 4} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.parallax.scene.axis_ly")}
      </text>
    </svg>
  );
}

/** The trick's chart in its own units: two years across, the star's place as seen
 *  above and with its drift taken off below. */
const CHART = { width: 340, height: 244, left: 40, right: 326, top: 26, middle: 112, low: 146, foot: 212 } as const;
const TWO_YEARS: readonly number[] = Array.from({ length: 145 }, (_, k) => k / 72);

/**
 * A star's place eastwards over two years. Above as it is seen, the drift that
 * never turns round dashed through it; below the drift taken off, enlarged: the
 * parallax, back after every year. The dots are the photographs, the bracket the
 * full shift between the first two.
 */
export function DriftChart({ trial }: { trial: Trial }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (years: number) => CHART.left + (years / 2) * (CHART.right - CHART.left);
  const most = 2 * trial.east_mas + 2 * trial.parallax_mas;
  const seen = (mas: number) =>
    CHART.middle - ((mas + 2 * trial.parallax_mas) / (most + 2 * trial.parallax_mas)) * (CHART.middle - CHART.top);
  const zero = (CHART.low + CHART.foot) / 2;
  const still = (mas: number) => zero - (mas / (1.15 * trial.parallax_mas)) * ((CHART.foot - CHART.low) / 2);
  const curve = (of: (years: number) => number) => points(TWO_YEARS.map((years) => [x(years), of(years)]));
  const east = (years: number) => wobbleMas(trial, years)[0];
  const label = (key: string, y: number): ReactNode => (
    <text x={6} y={y} fontSize={10} className="fill-current">
      {t(`experiments.parallax.chart.${key}`)}
    </text>
  );
  const tick = (value: number, y: number) => (
    <text key={value} x={CHART.left - 5} y={y + 3.5} fontSize={10} textAnchor="end" className="fill-current">
      {`${formatSig(value, locale, 2)}″`}
    </text>
  );
  const seconds = [0, 5, 10].filter((v) => 1000 * v <= most);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.parallax.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {label("seen", 14)}
      {label("still", CHART.low - 10)}
      {[0, 0.5, 1, 1.5, 2].map((years) => (
        <g key={years}>
          <line x1={x(years)} y1={CHART.top} x2={x(years)} y2={CHART.foot} stroke="currentColor" strokeOpacity={0.15} />
          <text x={x(years)} y={CHART.foot + 14} fontSize={10} textAnchor="middle" className="fill-current">
            {formatNumber(12 * years, 0, locale)}
          </text>
        </g>
      ))}
      {seconds.map((v) => tick(v, seen(1000 * v)))}
      {[trial.parallax_mas, -trial.parallax_mas].map((v) => tick(v / 1000, still(v)))}
      <line x1={CHART.left} y1={zero} x2={CHART.right} y2={zero} stroke="currentColor" strokeOpacity={0.4} />
      <polyline
        points={curve((years) => seen(trial.east_mas * years))}
        fill="none"
        stroke="currentColor"
        strokeDasharray="5 4"
      />
      <polyline
        points={curve((years) => seen(seenMas(trial, years)[0]))}
        fill="none"
        stroke={hue(STAR_HUE)}
        strokeWidth={2}
      />
      <polyline points={curve((years) => still(east(years)))} fill="none" stroke={hue(STAR_HUE)} strokeWidth={2} />
      {PHOTOS.map((years, k) => (
        <g key={years}>
          <circle cx={x(years)} cy={seen(seenMas(trial, years)[0])} r={4} fill={hue(EARTH_HUE)} />
          <circle cx={x(years)} cy={still(east(years))} r={4} fill={hue(EARTH_HUE)} />
          <text
            x={x(years) + (k === 0 ? 7 : 0)}
            y={still(east(years)) + (k === 1 ? -9 : 18)}
            textAnchor="middle"
            fontSize={11}
            fontWeight={600}
            fill={hue(EARTH_HUE)}
          >
            {k + 1}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.parallax.chart.axis_months")}
      </text>
    </svg>
  );
}
