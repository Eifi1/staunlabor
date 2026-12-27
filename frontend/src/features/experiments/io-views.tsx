/**
 * The drawings of the kneaded moon's page: `SceneView`, `HeatChart`, `LapChart`.
 *
 * Apart from `io-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `io-sections.tsx` the text below it. Every number drawn is the
 * port's (`simulate/io.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DISTANCE_KM,
  EARTH_W_M2,
  figures,
  IO_KM,
  place,
  PLACES_KM,
  tide,
  type IoFigures,
  type Moon,
} from "./simulate/io";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: Io's orbit from above, Io enlarged beside it. */
const SCENE = { width: 480, height: 300 };
const ORBIT = { cx: 112, cy: 150, r: 62 };
const BALL = { cx: 345, cy: 150, r: 56 };
const JUPITER_KM = 71_488;
const IO_HUE = 0;
const JUPITER_HUE = 3;
const HOT_HUE = 1;
/** The drawn ellipse is so many times as far from a circle as the real one. */
const ELLIPSE_DRAWN = 30;
/** Io's drawn length at the mean distance, over a ball's, and how much of the pull's change is added to it. */
const LENGTH = { still: 0.3, change: 5 } as const;
/** Jupiter's swaying in Io's sky, drawn so many times as wide. */
const SWAY_DRAWN = 12;
/** The glowing spots, at shares of the drawn half axes; their radius goes with the root of the heat. */
const SPOTS = [
  [-0.55, 0.3],
  [-0.2, -0.45],
  [0.1, 0.15],
  [0.5, -0.3],
  [0.35, 0.6],
  [-0.35, 0.75],
  [0.75, 0.2],
] as const;
const SPOT = { at_io: 7, most: 13, flux: 1.6 } as const;
/** The points round a drawn ellipse. */
const ROUND = Array.from({ length: 73 }, (_, i) => i / 72);

const line = (points: [number, number][]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
const whole = (laps: number) => ((laps % 1) + 1) % 1;

/** The drawn place on the exaggerated ellipse, against the clock, the nearest point at the right. */
function drawnPlace(eccentricity: number, lap: number): [number, number] {
  const [share, angle] = place(eccentricity * ELLIPSE_DRAWN, lap);
  return [ORBIT.cx + ORBIT.r * share * Math.cos(angle), ORBIT.cy - ORBIT.r * share * Math.sin(angle)];
}

/** Jupiter, Io on its ellipse and, while it is there, Europa on its circle. */
function OrbitFromAbove({ moon, now, laps, held }: SceneProps) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { cx, cy, r } = ORBIT;
  const outer = (r * PLACES_KM.europa) / PLACES_KM.io;
  const [x, y] = drawnPlace(now.eccentricity, whole(laps));
  const europa = Math.PI * laps;
  return (
    <>
      {held && (
        <>
          <circle
            cx={cx}
            cy={cy}
            r={outer}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.4}
            strokeDasharray="2 4"
          />
          <circle cx={cx + outer * Math.cos(europa)} cy={cy - outer * Math.sin(europa)} r={4.5} fill="currentColor" />
        </>
      )}
      <polyline
        points={line(ROUND.map((lap) => drawnPlace(now.eccentricity, lap)))}
        fill="none"
        stroke={hue(IO_HUE)}
        strokeWidth={1.5}
      />
      <circle cx={cx} cy={cy} r={(r * JUPITER_KM) / moon.distance_km} fill={hue(JUPITER_HUE)} />
      <circle cx={x} cy={y} r={5} fill={hue(IO_HUE)} stroke="var(--bg-surface-2)" />
      <text x={cx - 16} y={cy + 28} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.io.drawing.jupiter")}
      </text>
    </>
  );
}

/** The half axes of an Io drawn out by `stretch`: as much rock as in the ball. */
const axes = (stretch: number): [number, number] => [BALL.r * (1 + stretch), BALL.r / Math.sqrt(1 + stretch)];

/** Io enlarged: its length towards Jupiter, always at the left, its swaying, and the glow of its heat. */
function IoEnlarged({ moon, now, laps }: SceneProps) {
  const hue = useChartHue();
  const { cx, cy } = BALL;
  const seen = tide(moon, now.eccentricity, whole(laps));
  const [long, wide] = axes(LENGTH.still + LENGTH.change * ((moon.distance_km / seen.distance_km) ** 3 - 1));
  const [meanLong, meanWide] = axes(LENGTH.still);
  const sway = -seen.sway_deg * SWAY_DRAWN;
  const spot = Math.min(SPOT.most, SPOT.at_io * Math.sqrt(now.flux_w_m2 / SPOT.flux));
  const tip = cx - long;
  return (
    <>
      <g transform={`rotate(${sway.toFixed(2)} ${cx} ${cy})`}>
        <ellipse cx={cx} cy={cy} rx={long} ry={wide} fill="var(--bg-surface-2)" stroke={hue(IO_HUE)} strokeWidth={2} />
        <path
          d={`M${tip - 6},${cy} H${tip - 24} m6,-5 l-6,5 l6,5`}
          fill="none"
          stroke={hue(JUPITER_HUE)}
          strokeWidth={2}
        />
      </g>
      {SPOTS.map(([along, up]) => (
        <circle key={along} cx={cx + along * long} cy={cy - up * wide} r={spot} fill={hue(HOT_HUE)} fillOpacity={0.8} />
      ))}
      <ellipse
        cx={cx}
        cy={cy}
        rx={meanLong}
        ry={meanWide}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="4 4"
      />
    </>
  );
}

interface SceneProps {
  moon: Moon;
  /** The port's figures of this moment: the ellipse as far as it has faded. */
  now: IoFigures;
  /** The laps gone by since the nearest point. */
  laps: number;
  /** Whether the neighbours are there. */
  held: boolean;
}

/** Years as the page tells them: two figures that count. */
export const roundedYears = (years: number) => Number(years.toPrecision(2));

export function SceneView(props: SceneProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { width, height } = SCENE;
  const { moon, now, laps, held } = props;
  const km = tide(moon, now.eccentricity, whole(laps)).distance_km;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.io.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <OrbitFromAbove {...props} />
      <IoEnlarged {...props} />
      <text x={ORBIT.cx} y={24} fontSize={14} textAnchor="middle" className="fill-current">
        {t("experiments.io.drawing.orbit")}
      </text>
      <text x={BALL.cx} y={24} fontSize={14} textAnchor="middle" className="fill-current">
        {t("experiments.io.drawing.big")}
      </text>
      {!held && (
        <text x={12} y={height - 12} fontSize={14} className="fill-current">
          {t("experiments.io.drawing.years", { years: formatNumber(roundedYears(now.years), 0, locale) })}
        </text>
      )}
      <text x={width - 12} y={height - 12} fontSize={14} textAnchor="end" className="fill-current">
        {t("experiments.io.drawing.distance", { km: formatNumber(Math.round(km / 100) * 100, 0, locale) })}
      </text>
    </svg>
  );
}

/** Both charts' frame, in their own units. */
const CHART = { width: 320, height: 184, left: 40, right: 308, base: 148, top: 34 };
/** The heat's scale, in powers of ten. */
const POWERS = { low: -4, high: 3.5, ticks: [-3, -1, 1, 3] } as const;
/** What has been measured at Io, TW (Tobie et al. 2025). */
const MEASURED_TW = [65, 125] as const;
const IO_M2 = 4 * Math.PI * (IO_KM * 1000) ** 2;
const CURVE = Array.from({ length: 81 }, (_, i) => DISTANCE_KM[0] + ((DISTANCE_KM[1] - DISTANCE_KM[0]) * i) / 80);

/** The heat per square metre over the distance, each step of the scale a hundredfold: the set moon as it was before its
 *  neighbours went, the dot as it is now; the Earth's value dashed, the measured one as a box at Io. */
export function HeatChart({ moon, now }: { moon: Moon; now: IoFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, base, top, width, height } = CHART;
  const x = (km: number) => left + ((km - DISTANCE_KM[0]) / (DISTANCE_KM[1] - DISTANCE_KM[0])) * (right - left);
  const y = (flux: number) => {
    const power = flux > 0 ? Math.log10(flux) : POWERS.low;
    const held = Math.min(POWERS.high, Math.max(POWERS.low, power));
    return base - ((held - POWERS.low) / (POWERS.high - POWERS.low)) * (base - top);
  };
  const flux = CURVE.map((km) => [km, figures({ ...moon, distance_km: km }).flux_w_m2] as const);
  const [low, high] = MEASURED_TW.map((tw) => y((tw * 1e12) / IO_M2));
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.io.view_heat")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {(["io", "europa", "ganymede"] as const).map((key) => (
        <g key={key}>
          <line
            x1={x(PLACES_KM[key])}
            y1={top}
            x2={x(PLACES_KM[key])}
            y2={base}
            stroke="currentColor"
            strokeOpacity={0.3}
          />
          <text
            x={key === "ganymede" ? right : x(PLACES_KM[key])}
            y={top - 5}
            fontSize={9}
            textAnchor={key === "ganymede" ? "end" : "middle"}
            className="fill-current"
          >
            {t(`experiments.io.chart.places.${key}`)}
          </text>
        </g>
      ))}
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={y(EARTH_W_M2)} x2={right} y2={y(EARTH_W_M2)} stroke="currentColor" strokeDasharray="4 3" />
      <text x={left + 5} y={y(EARTH_W_M2) - 4} fontSize={9} className="fill-current">
        {t("experiments.io.chart.earth")}
      </text>
      <polyline
        points={line(
          flux
            .filter(([, w]) => w >= 10 ** POWERS.low && w <= 10 ** POWERS.high)
            .map(([km, w]): [number, number] => [x(km), y(w)]),
        )}
        fill="none"
        stroke={hue(IO_HUE)}
        strokeWidth={2}
      />
      <rect
        x={x(PLACES_KM.io) - 8}
        y={high}
        width={16}
        height={low - high}
        fill="none"
        stroke={hue(HOT_HUE)}
        strokeWidth={1.5}
      />
      <circle cx={x(moon.distance_km)} cy={y(now.flux_w_m2)} r={4} fill={hue(HOT_HUE)} stroke="var(--bg-surface-2)" />
      {POWERS.ticks.map((power) => (
        <text key={power} x={left - 5} y={y(10 ** power) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(10 ** power, Math.max(0, -power), locale)}
        </text>
      ))}
      {[400, 600, 800, 1000].map((km) => (
        <text key={km} x={x(km * 1000)} y={base + 14} fontSize={9} textAnchor="middle" className="fill-current">
          {km}
        </text>
      ))}
      <text x={4} y={12} fontSize={9} className="fill-current">
        {t("experiments.io.chart.flux")}
      </text>
      <text x={right} y={height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.io.chart.distance")}
      </text>
    </svg>
  );
}

/** The moon the trick is told of: Io itself. */
const IO: Moon = { distance_km: PLACES_KM.io, eccentricity: 0.0041, loss: 0.0109 };
/** The lift's scale, m to either side. */
const LIFT_M = 10;

/** How much higher or lower the bulge stands along a lap: not at all on the circle, up and down on Io's ellipse. */
export function LapChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, base, top, width, height } = CHART;
  const x = (lap: number) => left + lap * (right - left);
  const y = (lift: number) => (base + top) / 2 - ((lift / LIFT_M) * (base - top)) / 2;
  const lift = ROUND.map((lap): [number, number] => [x(lap), y(tide(IO, IO.eccentricity, lap).lift_m)]);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.io.view_lap")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={y(0)} x2={right} y2={y(0)} stroke={hue(JUPITER_HUE)} strokeWidth={2} />
      <polyline points={line(lift)} fill="none" stroke={hue(IO_HUE)} strokeWidth={2} />
      <text x={x(0.5)} y={y(0) - 6} fontSize={9} textAnchor="middle" className="fill-current">
        {t("experiments.io.chart.circle")}
      </text>
      <text x={x(0.17)} y={y(7)} fontSize={9} className="fill-current">
        {t("experiments.io.chart.ellipse")}
      </text>
      {[-LIFT_M, 0, LIFT_M].map((m) => (
        <text key={m} x={left - 5} y={y(m) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {m < 0 ? `−${-m}` : m}
        </text>
      ))}
      <text x={left} y={base + 14} fontSize={9} className="fill-current">
        {t("experiments.io.chart.near")}
      </text>
      <text x={x(0.5)} y={base + 14} fontSize={9} textAnchor="middle" className="fill-current">
        {t("experiments.io.chart.far")}
      </text>
      <text x={right} y={base + 14} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.io.chart.near")}
      </text>
      <text x={4} y={12} fontSize={9} className="fill-current">
        {t("experiments.io.chart.lift")}
      </text>
    </svg>
  );
}
