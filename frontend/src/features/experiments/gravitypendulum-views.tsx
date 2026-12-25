/**
 * The drawings of the pendulum clock's page: `ClocksView`, `PartsChart`, `HeightChart`, and `duration`, how a clock's
 * error is written. The page (`gravitypendulum-page.tsx`) holds the state and the play, `gravitypendulum-sections.tsx`
 * the text below it. Every number drawn is the port's (`simulate/gravitypendulum.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, HEIGHT_M, measured, type Figures, type Trip } from "./simulate/gravitypendulum";
import { STAGE, VIEW_FRAME } from "./stage";

const HOME_HUE = 2;
const THERE_HUE = 4;

const radians = (deg: number) => (deg * Math.PI) / 180;
const place = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** A clock's error without its sign, whole seconds: "11 min 30 s". */
export function duration(seconds: number): string {
  const whole = Math.round(Math.abs(seconds));
  const minutes = Math.floor(whole / 60);
  return minutes > 0 ? `${minutes} min ${whole % 60} s` : `${whole} s`;
}

const SCENE = { width: 560, height: 304 };
/** The northern half of the earth: its middle, its radius, and how high the highest place is drawn. */
const EARTH = { x: 146, y: 256, radius: 98, high: 36 };
/** The clocks: the dial's middle and radius, the pendulum's pivot, its length and its swing, degrees. */
const CLOCK = { homeX: 342, thereX: 480, dialY: 66, dial: 46, pivotY: 112, long: 84, swing: 10 };

/** A place on the half earth, home on the left and the new one on the right: the rock under it, wider the more of it
 *  counts, or only a dashed line in free air, and its dot. */
function PlaceMark({
  side,
  deg,
  height,
  rock,
  hue,
}: {
  side: 1 | -1;
  deg: number;
  height: number;
  rock: number;
  hue: string;
}) {
  const at = (angle: number, out: number) => {
    const r = EARTH.radius + out;
    return [EARTH.x + side * r * Math.cos(radians(angle)), EARTH.y - r * Math.sin(radians(angle))] as const;
  };
  const top = (height / HEIGHT_M[1]) * EARTH.high;
  const [x, y] = at(deg, top);
  const [footX, footY] = at(deg, 0);
  const half = 4 + rock / 12;
  const foot = [Math.max(0, deg - half), deg + half].map((angle) => place(...at(angle, 0)));
  return (
    <g>
      {rock > 0 ? (
        <path d={`M${foot[0]} L${place(x, y)} L${foot[1]} Z`} fill="currentColor" fillOpacity={0.45} />
      ) : (
        <line x1={footX} y1={footY} x2={x} y2={y} stroke="currentColor" strokeDasharray="3 3" />
      )}
      <circle cx={x} cy={y} r={5} fill={hue} />
    </g>
  );
}

/** The half earth with its pole and equator, and the two places on it. */
function EarthHalf({ trip }: { trip: Trip }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { x, y, radius } = EARTH;
  return (
    <g>
      <path
        d={`M${x - radius},${y} A${radius},${radius} 0 0 1 ${x + radius},${y} Z`}
        fill="currentColor"
        fillOpacity={0.12}
        stroke="currentColor"
      />
      <line
        x1={x}
        y1={y}
        x2={x}
        y2={y - radius + 36}
        stroke="currentColor"
        strokeOpacity={0.45}
        strokeDasharray="4 4"
      />
      <text x={x} y={y - radius + 28} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.gravitypendulum.scene.pole")}
      </text>
      <text x={x} y={y + 16} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.gravitypendulum.scene.equator")}
      </text>
      <PlaceMark side={-1} deg={trip.home_deg} height={trip.home_m} rock={trip.rock_pct} hue={hue(HOME_HUE)} />
      <PlaceMark side={1} deg={trip.there_deg} height={trip.there_m} rock={trip.rock_pct} hue={hue(THERE_HUE)} />
    </g>
  );
}

/** One hand of a dial, turned by `turns` from twelve o'clock. */
function Hand({ x, turns, long, wide }: { x: number; turns: number; long: number; wide: number }) {
  const angle = 2 * Math.PI * turns;
  return (
    <line
      x1={x}
      y1={CLOCK.dialY}
      x2={x + long * Math.sin(angle)}
      y2={CLOCK.dialY - long * Math.cos(angle)}
      stroke="currentColor"
      strokeWidth={wide}
      strokeLinecap="round"
    />
  );
}

/** A clock in its case: the hands `error` seconds past noon, the pendulum `swings` seconds on its way, and under it
 *  gravity, the error and which clock it is. */
function PendulumClock({
  x,
  hue,
  error,
  swings,
  lines,
}: {
  x: number;
  hue: string;
  error: number;
  swings: number;
  lines: [string, string, string];
}) {
  const { dialY, dial, pivotY, long, swing } = CLOCK;
  const angle = radians(swing) * Math.cos(Math.PI * swings);
  const [bobX, bobY] = [x + long * Math.sin(angle), pivotY + long * Math.cos(angle)];
  return (
    <g>
      <rect x={x - 54} y={12} width={108} height={214} rx={10} fill="var(--bg-surface)" stroke="currentColor" />
      <line x1={x} y1={pivotY} x2={bobX} y2={bobY} stroke="currentColor" strokeWidth={2} />
      <circle cx={bobX} cy={bobY} r={10} fill={hue} />
      <circle cx={x} cy={dialY} r={dial} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={1.5} />
      {Array.from({ length: 12 }, (_, k) => (k * Math.PI) / 6).map((tick) => (
        <line
          key={tick}
          x1={x + (dial - 7) * Math.sin(tick)}
          y1={dialY - (dial - 7) * Math.cos(tick)}
          x2={x + (dial - 2) * Math.sin(tick)}
          y2={dialY - (dial - 2) * Math.cos(tick)}
          stroke="currentColor"
        />
      ))}
      <Hand x={x} turns={error / 43200} long={22} wide={4} />
      <Hand x={x} turns={error / 3600} long={35} wide={2} />
      <circle cx={x} cy={dialY} r={3.5} fill={hue} />
      {lines.map((line, k) => (
        <text
          key={k}
          x={x}
          y={246 + 20 * k}
          fontSize={13}
          fontWeight={k === 1 ? 600 : 400}
          textAnchor="middle"
          className="fill-current"
        >
          {line}
        </text>
      ))}
    </g>
  );
}

/**
 * The two clocks at noon after `day` days: on the left the half earth with where the one was set right and where the
 * other stands, their heights drawn much too tall; on the right the clocks themselves, the second one's hands as far off
 * as the port says. `swings` is how long the pendulums have swung, s.
 */
export function ClocksView({ trip, shown, day, swings }: { trip: Trip; shown: Figures; day: number; swings: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.gravitypendulum.scene.${key}`, values);
  const days = Math.floor(day);
  const error = shown.gain_s * days;
  const gravity = (g: number) => `${formatNumber(g, 4, locale)} m/s²`;
  const off =
    Math.round(Math.abs(error)) === 0 ? s("right") : s(error < 0 ? "slow" : "fast", { time: duration(error) });
  const places: [number, number, number][] = [
    [HOME_HUE, trip.home_deg, trip.home_m],
    [THERE_HUE, trip.there_deg, trip.there_m],
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.gravitypendulum.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {places.map(([of, deg, height], k) => (
        <g key={of}>
          <circle cx={20} cy={24 + 22 * k} r={5} fill={hue(of)} />
          <text x={32} y={28 + 22 * k} fontSize={13} className="fill-current">
            {`${formatNumber(deg, 2, locale)}° · ${formatNumber(height, 0, locale)} m`}
          </text>
        </g>
      ))}
      <EarthHalf trip={trip} />
      <text x={EARTH.x} y={294} fontSize={13} textAnchor="middle" className="fill-current">
        {s("days", { n: String(days) })}
      </text>
      <PendulumClock
        x={CLOCK.homeX}
        hue={hue(HOME_HUE)}
        error={0}
        swings={swings}
        lines={[gravity(shown.home_g), s("right"), s("home")]}
      />
      <PendulumClock
        x={CLOCK.thereX}
        hue={hue(THERE_HUE)}
        error={error}
        swings={swings * (1 + shown.gain_s / 86400)}
        lines={[gravity(shown.there_g), off, s("there")]}
      />
    </svg>
  );
}

/** The bars' frame in its own units: the middle they start from, their longest, the first row, a row's height. */
const PARTS = { width: 320, height: 168, middle: 160, long: 146, first: 34, row: 28 };

/** What the latitude, the height, the rock and the warmth change in the rate, and their sum: bars to the left slow the
 *  clock, bars to the right speed it up. */
export function PartsChart({ shown }: { shown: Figures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.gravitypendulum.parts.${key}`);
  const rows: [string, number][] = [
    ["latitude", shown.latitude_s],
    ["height", shown.height_s],
    ["rock", shown.rock_s],
    ["warmth", shown.warmth_s],
    ["total", shown.gain_s],
  ];
  const most = Math.max(1, ...rows.map(([, value]) => Math.abs(value)));
  return (
    <svg
      viewBox={`0 0 ${PARTS.width} ${PARTS.height}`}
      role="img"
      aria-label={t("experiments.gravitypendulum.view_parts")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={12} y={14} fontSize={9} className="fill-current">
        {p("slow")}
      </text>
      <text x={PARTS.width - 12} y={14} fontSize={9} textAnchor="end" className="fill-current">
        {p("fast")}
      </text>
      {rows.map(([key, value], k) => {
        const y = PARTS.first + PARTS.row * k;
        const long = (Math.abs(value) / most) * PARTS.long;
        const weight = key === "total" ? 600 : 400;
        return (
          <g key={key}>
            <text x={12} y={y} fontSize={10} fontWeight={weight} className="fill-current">
              {p(key)}
            </text>
            <text
              x={PARTS.width - 12}
              y={y}
              fontSize={10}
              fontWeight={weight}
              textAnchor="end"
              className="fill-current"
            >
              {`${formatNumber(Math.abs(value) < 0.05 ? 0 : value, 1, locale)} s`}
            </text>
            <rect
              x={value < 0 ? PARTS.middle - long : PARTS.middle}
              y={y + 5}
              width={long}
              height={7}
              fill={hue(key === "total" ? THERE_HUE : HOME_HUE)}
            />
            <line x1={PARTS.middle} y1={y + 3} x2={PARTS.middle} y2={y + 14} stroke="currentColor" />
          </g>
        );
      })}
    </svg>
  );
}

/** The chart's frame in its own units: the heights and the loss at its ends, and where the model's lines stop, m, so that
 *  the words have room behind them. */
const CHART = {
  width: 320,
  height: 196,
  left: 30,
  right: 308,
  top: 24,
  base: 160,
  from: 600,
  to: 4200,
  most: 36,
  end: 3100,
};
/** The clock's home in the valley by the Zugspitze, latitude and height, as the page's start has them. */
const VALLEY = { home_deg: 47.5, home_m: 735, there_deg: 47.5, warmer_c: 0 } as const;

/** What a clock from the valley loses a day over the height: the model's lines in free air and on a wide plateau, and the
 *  dots by the gravity measured on the Wank and on the Zugspitze. */
export function HeightChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.gravitypendulum.chart.${key}`);
  const x = (m: number) => CHART.left + ((m - CHART.from) / (CHART.to - CHART.from)) * (CHART.right - CHART.left);
  const y = (loss: number) => CHART.base - (loss / CHART.most) * (CHART.base - CHART.top);
  const loss = (there_m: number, rock_pct: number) => -figures({ ...VALLEY, there_m, rock_pct }).gain_s;
  const heights = Array.from({ length: 41 }, (_, k) => VALLEY.home_m + ((CHART.end - VALLEY.home_m) * k) / 40);
  const line = (rock: number) => heights.map((m) => place(x(m), y(loss(m, rock)))).join(" ");
  const [valley, wank, summit] = measured();
  const beside = x(CHART.end) + 6;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.gravitypendulum.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.left} y2={CHART.top} stroke="currentColor" />
      {[0, 10, 20, 30].map((s) => (
        <text key={s} x={CHART.left - 4} y={y(s) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {s}
        </text>
      ))}
      {[1000, 2000, 3000, 4000].map((m) => (
        <text key={m} x={x(m)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {m}
        </text>
      ))}
      <polyline points={line(0)} fill="none" stroke={hue(HOME_HUE)} strokeWidth={1.8} />
      <polyline points={line(100)} fill="none" stroke={hue(HOME_HUE)} strokeWidth={1.8} strokeDasharray="5 3" />
      {[valley, wank, summit].map(([m, gain]) => (
        <circle key={m} cx={x(m)} cy={y(-gain)} r={4} fill={hue(THERE_HUE)} />
      ))}
      <text x={beside} y={y(loss(CHART.end, 0)) + 3} fontSize={9} className="fill-current">
        {c("air")}
      </text>
      <text x={x(summit[0]) + 6} y={y(-summit[1]) - 2} fontSize={9} className="fill-current">
        {`Zugspitze ${formatNumber(-summit[1], 1, locale)} s`}
      </text>
      <text x={beside} y={y(loss(CHART.end, 100)) + 9} fontSize={9} className="fill-current">
        {c("plate")}
      </text>
      <text x={x(wank[0]) + 6} y={y(-wank[1]) + 14} fontSize={9} className="fill-current">
        {`Wank ${formatNumber(-wank[1], 1, locale)} s`}
      </text>
      <text x={CHART.left} y={12} fontSize={9} className="fill-current">
        {c("loss")}
      </text>
      <text x={CHART.right} y={CHART.height - 8} fontSize={9} textAnchor="end" className="fill-current">
        {c("height")}
      </text>
    </svg>
  );
}
