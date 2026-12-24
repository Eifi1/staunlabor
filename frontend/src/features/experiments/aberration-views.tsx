/**
 * The drawings of the page "The rain that comes from ahead": `SkyView`, `RainView`,
 * `FourStarsView`, `YearChart`.
 *
 * `aberration-page.tsx` holds the state and the play, `aberration-sections.tsx` the
 * text below it. Every place and angle drawn is the port's (`simulate/aberration.ts`);
 * only the tilt of the light at the earth is exaggerated, or nobody would see it.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { dateText } from "./parallax-views";
import {
  EARTH_KM_S,
  figures,
  parallaxPlace,
  place,
  star,
  STAR_NAMES,
  type Setup,
  type Shift,
} from "./simulate/aberration";
import { distanceLy, sunDeg } from "./simulate/parallax";
import { STAGE, VIEW_FRAME } from "./stage";

const EARTH_HUE = 0;
const SUN_HUE = 3;
/** The parallax in the telescope, and the walker's head wind. */
const BESIDE_HUE = 1;
const STAR_HUE = 2;

type Xy = readonly [number, number];
type Xyz = readonly [number, number, number];

const radians = (deg: number) => (deg * Math.PI) / 180;
const points = (at: readonly Xy[]) => at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
/** The year in 73 steps of five days, closed. */
const YEAR: readonly number[] = Array.from({ length: 74 }, (_, k) => (k * 365.25) / 73);

/** The scene in its own units: the earth's path on the left, the eyepiece on the right. */
const SCENE = { width: 560, height: 320, divide: 292 } as const;
/** Where the drawing of space may stand; the key's two lines stand below it. */
const SPACE = { left: 20, right: 272, top: 44, bottom: 258 } as const;
/** In radii of the earth's path: the lines to the star, how far the light's
 *  direction is tipped at the earth's own speed (in truth a ten-thousandth of
 *  the line), and the arrow of her way. */
const DRAWN = { sight: 1.5, tip: 0.42, way: 0.6 } as const;
/** The camera: how far round it stands from the star's direction, and how high. */
const TURN = radians(65);
const TILT = radians(24);
/** The eyepiece: its middle, its radius, and the seconds of arc the radius spans. */
const EYEPIECE = { cx: 426, cy: 150, r: 108, span: 35 } as const;

/** The scene of one star, the first axis towards its longitude, the third to the ecliptic's pole. */
function spaceOf(setup: Setup) {
  const [cos, sin] = [Math.cos(radians(setup.lat_deg)), Math.sin(radians(setup.lat_deg))];
  const speed = setup.speed_km_s / EARTH_KM_S;
  /** The earth stands opposite the sun as seen that day, and runs a quarter turn ahead of that. */
  const earth = (day: number): Xyz => {
    const at = radians(sunDeg(day) - setup.lon_deg + 180);
    return [Math.cos(at), Math.sin(at), 0];
  };
  const ahead = (day: number): Xyz => {
    const [x, y] = earth(day);
    return [-y, x, 0];
  };
  const from = (day: number, by: Xyz): Xyz => earth(day).map((v, k) => v + by[k]) as unknown as Xyz;
  const truth = (day: number) => from(day, [DRAWN.sight * cos, 0, DRAWN.sight * sin]);
  const seen = (day: number) => {
    const [vx, vy] = ahead(day);
    return from(day, [
      DRAWN.sight * (cos + DRAWN.tip * speed * vx),
      DRAWN.sight * DRAWN.tip * speed * vy,
      DRAWN.sight * sin,
    ]);
  };
  const way = (day: number) => from(day, ahead(day).map((v) => DRAWN.way * speed * v) as unknown as Xyz);
  /** A star south of the earth's path is looked at from the south, or it hung below her. */
  const flat = ([x, y, z]: Xyz): Xy => {
    const [u, w] = setup.lat_deg < 0 ? [-y, -z] : [y, z];
    const depth = x * Math.sin(TURN) + u * Math.cos(TURN);
    return [x * Math.cos(TURN) - u * Math.sin(TURN), -(w * Math.cos(TILT) + depth * Math.sin(TILT))];
  };
  const all = YEAR.flatMap((day) => [earth(day), truth(day), seen(day), way(day)].map(flat));
  const [xs, ys] = [all.map(([x]) => x), all.map(([, y]) => y)];
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min((SPACE.right - SPACE.left) / (right - left), (SPACE.bottom - SPACE.top) / (bottom - top));
  const onPaper = (p: Xyz): Xy => {
    const [x, y] = flat(p);
    return [
      (SPACE.left + SPACE.right) / 2 + (x - (left + right) / 2) * scale,
      (SPACE.top + SPACE.bottom) / 2 + (y - (top + bottom) / 2) * scale,
    ];
  };
  return { earth, truth, seen, way, onPaper };
}

/** An arrow with a head of a fixed size; none where it has no length. */
function Arrow({ from, to, color }: { from: Xy; to: Xy; color: string }) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy);
  if (long < 1) return null;
  const [ux, uy] = [dx / long, dy / long];
  const head: Xy[] = [
    [to[0] + 6 * ux, to[1] + 6 * uy],
    [to[0] - 2 * ux - 4 * uy, to[1] - 2 * uy + 4 * ux],
    [to[0] - 2 * ux + 4 * uy, to[1] - 2 * uy - 4 * ux],
  ];
  return (
    <g>
      <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={color} strokeWidth={2.5} />
      <polygon points={points(head)} fill={color} />
    </g>
  );
}

/** The earth on her path, the arrow of her way, the star's true direction dashed
 *  and the one she sees, tipped forwards. */
function Space({ setup, day }: { setup: Setup; day: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { earth, truth, seen, way, onPaper } = spaceOf(setup);
  const [sun, now, real, shown] = [[0, 0, 0] as const, earth(day), truth(day), seen(day)].map(onPaper);
  return (
    <g>
      <polyline points={points(YEAR.map((at) => onPaper(earth(at))))} fill="none" stroke={hue(EARTH_HUE)} />
      <circle cx={sun[0]} cy={sun[1]} r={8} fill={hue(SUN_HUE)} />
      <line x1={now[0]} y1={now[1]} x2={real[0]} y2={real[1]} stroke="currentColor" strokeDasharray="4 4" />
      <line x1={now[0]} y1={now[1]} x2={shown[0]} y2={shown[1]} stroke={hue(STAR_HUE)} strokeWidth={2} />
      <circle cx={real[0]} cy={real[1]} r={4} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <circle cx={shown[0]} cy={shown[1]} r={4.5} fill={hue(STAR_HUE)} />
      <Arrow from={now} to={onPaper(way(day))} color={hue(EARTH_HUE)} />
      <circle cx={now[0]} cy={now[1]} r={5.5} fill={hue(EARTH_HUE)} />
      <line x1={14} y1={281} x2={38} y2={281} stroke={hue(STAR_HUE)} strokeWidth={2} />
      <text x={46} y={286} fontSize={14} className="fill-current">
        {t("experiments.aberration.scene.seen")}
      </text>
      <line x1={14} y1={303} x2={38} y2={303} stroke="currentColor" strokeDasharray="4 4" />
      <text x={46} y={308} fontSize={14} className="fill-current">
        {t("experiments.aberration.scene.truth")}
      </text>
    </g>
  );
}

/** A cross where the star truly stands. */
function TruePlace({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <path
      d={`M${x - size} ${y}h${2 * size}M${x} ${y - size}v${2 * size}`}
      stroke="currentColor"
      strokeWidth={1.5}
      fill="none"
    />
  );
}

/** The star's year in the telescope, north above and east on the left, always to the
 *  same scale; the parallax beside it on demand, enlarged to the same size. */
function Eyepiece({ setup, name, day, parallax }: { setup: Setup; name: string; day: number; parallax: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const scale = EYEPIECE.r / EYEPIECE.span;
  const onPaper = ([x, y]: Shift): Xy => [EYEPIECE.cx - x * scale, EYEPIECE.cy - y * scale];
  const now = onPaper(place(setup, day));
  const factor = figures(setup).factor;
  const beside = parallax && factor !== null;
  const [px, py] = parallaxPlace(setup, day);
  const other = onPaper([px * (factor ?? 0), py * (factor ?? 0)]);
  const bar = 10 * scale;
  return (
    <g>
      <text x={EYEPIECE.cx} y={24} fontSize={14} textAnchor="middle" className="fill-current">
        {t("experiments.aberration.scene.scope", { name })}
      </text>
      <circle
        cx={EYEPIECE.cx}
        cy={EYEPIECE.cy}
        r={EYEPIECE.r}
        className="fill-current"
        fillOpacity={0.08}
        stroke="currentColor"
        strokeWidth={2}
      />
      <TruePlace x={EYEPIECE.cx} y={EYEPIECE.cy} size={6} />
      <polyline
        points={points(YEAR.map((at) => onPaper(place(setup, at))))}
        fill="none"
        stroke={hue(STAR_HUE)}
        strokeWidth={1.8}
      />
      {beside && <circle cx={other[0]} cy={other[1]} r={6} fill="none" stroke={hue(BESIDE_HUE)} strokeWidth={3} />}
      <circle cx={now[0]} cy={now[1]} r={5.5} fill={hue(STAR_HUE)} />
      <path d={`M310 ${278}h${bar}M310 273v10M${310 + bar} 273v10`} stroke="currentColor" strokeWidth={2} fill="none" />
      <text x={318 + bar} y={283} fontSize={14} className="fill-current">
        10″
      </text>
      <path d="M430 278h12M436 272v12" stroke="currentColor" strokeWidth={1.5} />
      <text x={448} y={283} fontSize={14} className="fill-current">
        {t("experiments.aberration.scene.place")}
      </text>
      {beside && (
        <g>
          <circle cx={316} cy={303} r={5} fill="none" stroke={hue(BESIDE_HUE)} strokeWidth={3} />
          <text x={328} y={308} fontSize={14} className="fill-current">
            {t("experiments.aberration.scene.parallax", { factor: formatNumber(factor, 0, locale) })}
          </text>
        </g>
      )}
    </g>
  );
}

/**
 * On the left the earth on her path, the arrow of her way and the direction she
 * sees the star in, tipped forwards, exaggerated. On the right the telescope:
 * the star's ellipse of a year round its true place, to scale.
 */
export function SkyView({
  setup,
  name,
  day,
  parallax,
}: {
  setup: Setup;
  /** What the star is called in the drawing. */
  name: string;
  day: number;
  /** Whether the telescope shows the parallax too, enlarged. */
  parallax: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.aberration.view_sky")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={12} y={24} fontSize={15} fontWeight={600} fill={hue(EARTH_HUE)}>
        {t("experiments.aberration.scene.earth", { date: dateText(day, locale) })}
      </text>
      <Space setup={setup} day={day} />
      <line
        x1={SCENE.divide}
        y1={10}
        x2={SCENE.divide}
        y2={SCENE.height - 10}
        stroke="currentColor"
        strokeOpacity={0.2}
      />
      <Eyepiece setup={setup} name={name} day={day} parallax={parallax} />
    </svg>
  );
}

/** The rain in its own units: the walker in the slanting rain on the left, the speeds put together on the right. */
const RAIN = { width: 340, height: 190, pane: 186, ground: 176, hand: [92, 122], corner: [318, 32], per: 11 } as const;

/** The walker's own look at the rain: it comes from ahead, and the umbrella is tilted
 *  to meet it. Beside it the rain's speed and the head wind make one slanting arrow. */
export function RainView({ setup, tilt }: { setup: Setup; tilt: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [ux, uy] = [Math.sin(radians(tilt)), Math.cos(radians(tilt))];
  const [hx, hy] = RAIN.hand;
  const top: Xy = [hx + 40 * ux, hy - 40 * uy];
  /** The canopy's rim stands square to the pole. */
  const rim = (side: number): Xy => [top[0] + side * 34 * uy - 10 * ux, top[1] + side * 34 * ux + 10 * uy];
  const [front, back] = [rim(1), rim(-1)];
  const [cx, cy] = RAIN.corner;
  const down: Xy = [cx, cy + RAIN.per * setup.rain_m_s];
  const across: Xy = [cx - RAIN.per * setup.walk_m_s, down[1]];
  const speed = (v: number) => formatNumber(v, 1, locale);
  const said = (key: string, o: Record<string, string>) => t(`experiments.aberration.rain.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${RAIN.width} ${RAIN.height}`}
      role="img"
      aria-label={t("experiments.aberration.view_rain")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id="aberration-rain">
          <rect x={0} y={0} width={RAIN.pane} height={RAIN.ground} />
        </clipPath>
      </defs>
      <g clipPath="url(#aberration-rain)" stroke={hue(EARTH_HUE)} strokeOpacity={0.55} strokeWidth={1.4}>
        {Array.from({ length: 60 }, (_, k) => {
          const [x, y] = [((k * 47) % 200) - 4, ((k * 29) % 190) - 6];
          return <line key={k} x1={x} y1={y} x2={x - 13 * ux} y2={y + 13 * uy} />;
        })}
      </g>
      <line x1={0} y1={RAIN.ground} x2={RAIN.pane} y2={RAIN.ground} stroke="currentColor" />
      <g stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" fill="none">
        <circle cx={84} cy={104} r={7} className="fill-current" stroke="none" />
        <path d={`M84 113V146L74 ${RAIN.ground - 2}M84 146L95 ${RAIN.ground - 2}M84 121L${hx} ${hy}`} />
        <path d={`M${hx} ${hy}L${top[0]} ${top[1]}`} strokeWidth={2} />
      </g>
      <path
        d={`M${back[0]} ${back[1]}Q${top[0] + 24 * ux} ${top[1] - 24 * uy} ${front[0]} ${front[1]}Z`}
        fill={hue(STAR_HUE)}
      />
      <Arrow from={[cx, cy]} to={down} color={hue(EARTH_HUE)} />
      <Arrow from={down} to={across} color={hue(BESIDE_HUE)} />
      {setup.walk_m_s > 0 && <Arrow from={[cx, cy]} to={across} color={hue(STAR_HUE)} />}
      <text x={332} y={18} fontSize={12} fontWeight={600} textAnchor="end" fill={hue(STAR_HUE)}>
        {said("tilt", { deg: formatNumber(tilt, 0, locale) })}
      </text>
      <text x={332} y={168} fontSize={11} textAnchor="end" fill={hue(EARTH_HUE)}>
        {said("rain", { speed: speed(setup.rain_m_s) })}
      </text>
      <text x={332} y={183} fontSize={11} textAnchor="end" fill={hue(BESIDE_HUE)}>
        {said("walk", { speed: speed(setup.walk_m_s) })}
      </text>
    </svg>
  );
}

/** Four stars in two rows of two, each in a cell of its own, all to one scale. */
const FOUR = { width: 340, height: 212, cell: [170, 106], reach: 40, span: 31 } as const;

/** Bradley's two stars, the Pole Star and Regulus on the same day: ellipses of
 *  every height, all equally wide, however far the star. */
export function FourStarsView({ speed, day }: { speed: number; day: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const scale = FOUR.reach / FOUR.span;
  return (
    <svg
      viewBox={`0 0 ${FOUR.width} ${FOUR.height}`}
      role="img"
      aria-label={t("experiments.aberration.view_four")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {STAR_NAMES.map((name, k) => {
        const setup = { ...star(name), speed_km_s: speed };
        const [cx, cy] = [FOUR.cell[0] * ((k % 2) + 0.5), FOUR.cell[1] * Math.floor(k / 2) + 62];
        const onPaper = ([x, y]: Shift): Xy => [cx - x * scale, cy - y * scale];
        const now = onPaper(place(setup, day));
        return (
          <g key={name}>
            <text x={cx} y={cy - 46} fontSize={10} textAnchor="middle" className="fill-current">
              {t("experiments.aberration.scene.away", {
                name: t(`experiments.aberration.stars.${name}`),
                ly: formatNumber(distanceLy(setup.parallax_mas), 0, locale),
              })}
            </text>
            <TruePlace x={cx} y={cy} size={4} />
            <polyline
              points={points(YEAR.map((at) => onPaper(place(setup, at))))}
              fill="none"
              stroke={hue(STAR_HUE)}
              strokeWidth={1.4}
            />
            <circle cx={now[0]} cy={now[1]} r={4} fill={hue(STAR_HUE)} />
          </g>
        );
      })}
    </svg>
  );
}

/** The trick's chart in its own units: a year across, the shift northwards up. */
const CHART = { width: 340, height: 226, left: 40, right: 330, top: 62, bottom: 200, most: 22 } as const;
/** The first days of January, April, July and October, and of the next January. */
const QUARTERS: readonly number[] = [1, 91, 182, 274, 366];

/**
 * How far north Bradley's two stars are seen over the year: down in March for
 * the one, up for the other. Dashed the parallax he looked for at the first, enlarged
 * to the same height: its lowest place would have come in December.
 */
export function YearChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [eltanin, camel] = [star("eltanin"), star("camel")];
  const factor = figures(eltanin).factor ?? 0;
  const x = (day: number) => CHART.left + ((day - 1) / 365) * (CHART.right - CHART.left);
  const middle = (CHART.top + CHART.bottom) / 2;
  const y = (north: number) => middle - (north / CHART.most) * ((CHART.bottom - CHART.top) / 2);
  const days = Array.from({ length: 74 }, (_, k) => 1 + 5 * k);
  const curve = (north: (day: number) => number) => points(days.map((day) => [x(day), y(north(day))]));
  const lines = [
    { key: "eltanin", color: hue(STAR_HUE), dash: undefined, north: (day: number) => place(eltanin, day)[1] },
    { key: "camel", color: hue(EARTH_HUE), dash: undefined, north: (day: number) => place(camel, day)[1] },
    {
      key: "parallax",
      color: "currentColor",
      dash: "5 4",
      north: (day: number) => factor * parallaxPlace(eltanin, day)[1],
    },
  ];
  const month = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.aberration.view_year")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {lines.map(({ key, color, dash, north }, k) => (
        <g key={key}>
          <line
            x1={10}
            y1={12 + 15 * k}
            x2={34}
            y2={12 + 15 * k}
            stroke={color}
            strokeDasharray={dash}
            strokeWidth={2}
          />
          <text x={40} y={16 + 15 * k} fontSize={11} className="fill-current">
            {t(`experiments.aberration.chart.${key}`)}
          </text>
          <polyline points={curve(north)} fill="none" stroke={color} strokeDasharray={dash} strokeWidth={2} />
        </g>
      ))}
      {[20, 0, -20].map((north) => (
        <g key={north}>
          <line
            x1={CHART.left}
            y1={y(north)}
            x2={CHART.right}
            y2={y(north)}
            stroke="currentColor"
            strokeOpacity={north ? 0.15 : 0.5}
          />
          <text x={CHART.left - 5} y={y(north) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {`${formatNumber(north, 0, locale)}″`}
          </text>
        </g>
      ))}
      {QUARTERS.map((day, k) => (
        <g key={day}>
          <line x1={x(day)} y1={CHART.top} x2={x(day)} y2={CHART.bottom} stroke="currentColor" strokeOpacity={0.15} />
          <text
            x={x(day)}
            y={CHART.bottom + 16}
            fontSize={11}
            textAnchor={k === QUARTERS.length - 1 ? "end" : "middle"}
            className="fill-current"
          >
            {month.format(Date.UTC(2027, 0, day))}
          </text>
        </g>
      ))}
    </svg>
  );
}
