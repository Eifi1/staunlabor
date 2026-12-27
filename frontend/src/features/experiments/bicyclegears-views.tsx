/**
 * The drawings of the right gear's page: `DriveView`, `GearChart`, `LegsView`. The page holds the state and the play,
 * `bicyclegears-sections.tsx` the text below it. Every number is the port's (`simulate/bicyclegears.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CRANK_M,
  legs,
  ride,
  RINGS,
  SPROCKETS,
  type GearFigures,
  type Legs,
  type Ride,
  type Setup,
} from "./simulate/bicyclegears";
import { STAGE, VIEW_FRAME } from "./stage";

const SMALL_HUE = 0;
const LARGE_HUE = 1;
const BEST_HUE = 2;
/** Words over a line: the drawing's ground around each letter. */
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4, strokeLinejoin: "round" } as const;

/** The gear at a place in the list of rides, "34/25". */
export function gearName(at: number): string {
  return `${RINGS[Math.floor(at / SPROCKETS.length)]}/${SPROCKETS[at % SPROCKETS.length]}`;
}

/** The bicycle's drive to one scale, 298 units a metre: the wheel's middle, the pedals' axle, the road, the strip below. */
const DRIVE = { width: 360, height: 308, scale: 298, wheel: [130, 118], crank: [252, 138], road: 218 } as const;
const STRIP = { left: 14, metre: 33, top: 276 } as const;
/** A chain link is half an inch: the radius on which `teeth` of them close. */
const radiusOf = (teeth: number) => (DRIVE.scale * teeth * 0.0127) / (2 * Math.PI);

/** A toothed wheel from the side: a dashed circle with a dash for each tooth. */
function Cog({ at, teeth, hue }: { at: readonly [number, number]; teeth: number; hue: string }) {
  const r = radiusOf(teeth);
  const half = (Math.PI * r) / teeth;
  return (
    <>
      <circle cx={at[0]} cy={at[1]} r={r} fill="none" stroke={hue} strokeWidth={1.5} />
      <circle cx={at[0]} cy={at[1]} r={r + 1.5} fill="none" stroke={hue} strokeWidth={3} strokeDasharray={half} />
    </>
  );
}

/** The rear wheel on the road, one spoke marked, and the sprocket on its axle. */
function Wheel({ setup, turns }: { setup: Setup; turns: number }) {
  const [x, y] = DRIVE.wheel;
  const r = DRIVE.road - y;
  const spokes = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <>
      <circle cx={x} cy={y} r={r - 3} fill="none" stroke="currentColor" strokeWidth={6} strokeOpacity={0.6} />
      <g transform={`rotate(${((360 * turns * setup.ring) / setup.sprocket) % 360} ${x} ${y})`}>
        {spokes.map((deg) => (
          <line
            key={deg}
            x1={x}
            y1={y}
            x2={x}
            y2={y - r + 6}
            stroke="currentColor"
            strokeWidth={deg === 0 ? 3 : 1}
            strokeOpacity={deg === 0 ? 0.9 : 0.25}
            transform={`rotate(${deg} ${x} ${y})`}
          />
        ))}
      </g>
    </>
  );
}

/** One turn of the pedals laid out along the road: the bicycle's way and, under it, the pedal's. */
function TurnStrip({ metres, hue }: { metres: number; hue: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, metre, top } = STRIP;
  const pedal = 2 * Math.PI * CRANK_M;
  const words = (key: string, m: number, digits: number) =>
    t(`experiments.bicyclegears.play.${key}`, { metres: formatNumber(m, digits, locale) });
  return (
    <g fontSize={12} className="fill-current">
      <text x={left} y={top - 5} fontWeight={600}>
        {words("turn_strip", metres, 1)}
      </text>
      <rect x={left} y={top} width={metre * metres} height={9} rx={2} fill={hue} />
      <rect x={left} y={top + 14} width={metre * pedal} height={9} rx={2} fillOpacity={0.6} />
      <text x={left + metre * pedal + 6} y={top + 23}>
        {words("pedal_strip", pedal, 2)}
      </text>
    </g>
  );
}

/** The drive from the side, chain ring, chain, sprocket and rear wheel to scale, on the slope; `turns` of the pedals done. */
export function DriveView({ setup, shown, turns }: { setup: Setup; shown: GearFigures; turns: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue()(setup.ring === RINGS[0] ? SMALL_HUE : LARGE_HUE);
  const { width, height, wheel, crank, road, scale } = DRIVE;
  const [back, front] = [radiusOf(setup.sprocket), radiusOf(setup.ring)];
  const arm = scale * CRANK_M;
  const metres = shown.rides[shown.chosen].development_m;
  // Marks on the road, half a metre apart, run back under the wheel.
  const gap = scale / 2;
  const shift = (turns * metres * scale) % gap;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.bicyclegears.view_drive")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g transform={`rotate(${(-Math.atan(setup.slope_pct / 100) * 180) / Math.PI} ${wheel[0]} ${road})`}>
        <line x1={-20} y1={road + 1} x2={width + 20} y2={road + 1} stroke="currentColor" strokeWidth={2} />
        {[0, 1, 2, 3].map((i) => (
          <line
            key={i}
            x1={(i + 1) * gap - shift - 20}
            y1={road + 6}
            x2={(i + 1) * gap - shift + 10}
            y2={road + 6}
            stroke="currentColor"
            strokeWidth={3}
            strokeOpacity={0.5}
          />
        ))}
        <Wheel setup={setup} turns={turns} />
        <Cog at={wheel} teeth={setup.sprocket} hue={hue} />
        <Cog at={crank} teeth={setup.ring} hue={hue} />
        {[-1, 1].map((side) => (
          <line
            key={side}
            x1={wheel[0]}
            y1={wheel[1] + side * back}
            x2={crank[0]}
            y2={crank[1] + side * front}
            stroke="currentColor"
            strokeWidth={2.5}
          />
        ))}
        <g transform={`rotate(${(360 * turns) % 360} ${crank[0]} ${crank[1]})`}>
          <line
            x1={crank[0] - arm}
            y1={crank[1]}
            x2={crank[0] + arm}
            y2={crank[1]}
            stroke="currentColor"
            strokeWidth={4}
          />
          <circle cx={crank[0] - arm} cy={crank[1]} r={6} fill="currentColor" />
          <circle cx={crank[0] + arm} cy={crank[1]} r={6} fill="currentColor" />
        </g>
      </g>
      <text x={width - 8} y={22} fontSize={16} fontWeight={700} textAnchor="end" className="fill-current">
        {gearName(shown.chosen)}
      </text>
      <text x={width - 8} y={250} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.bicyclegears.play.slope_label", {
          slope: formatNumber(setup.slope_pct, setup.slope_pct % 1 === 0 ? 0 : 1, locale),
        })}
      </text>
      <TurnStrip metres={metres} hue={hue} />
    </svg>
  );
}

const CHART = { width: 360, height: 216, left: 34, right: 346, top: 34, base: 172, least: 2, most: 10 } as const;
const SAMPLES = 120;

/** A round step that gives an axis up to `most` three to six marks. */
function stepOf(most: number): number {
  return [1, 2, 5, 10].find((step) => most / step <= 6) ?? 20;
}

/** The chart's two scales: metres a turn on a logarithmic one, so that equal steps between gears look equal. */
function chartScales(rides: readonly Ride[], best: number) {
  const { left, right, top, base, least, most } = CHART;
  const highest = Math.max(4, 1.1 * rides[best].speed_kmh);
  return {
    highest,
    x: (metres: number) => left + ((right - left) * Math.log(metres / least)) / Math.log(most / least),
    y: (kmh: number) => base - ((base - top) * kmh) / highest,
  };
}

/** One gear on the curve: a circle on the small ring, a square on the large one, the chosen gear larger. */
function GearDot({ at, x, y, chosen }: { at: number; x: number; y: number; chosen: boolean }) {
  const hue = useChartHue();
  const r = chosen ? 7 : 4;
  const edge = chosen ? { stroke: "currentColor", strokeWidth: 2 } : {};
  return at < SPROCKETS.length ? (
    <circle cx={x} cy={y} r={r} fill={hue(SMALL_HUE)} {...edge} />
  ) : (
    <rect x={x - r} y={y - r} width={2 * r} height={2 * r} fill={hue(LARGE_HUE)} {...edge} />
  );
}

/** The speed the same effort gives in every gear on this slope, over the metres a turn; the fastest gear dashed. */
export function GearChart({ setup, shown }: { setup: Setup; shown: GearFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, base, least, most } = CHART;
  const { rides, chosen, best } = shown;
  const { x, y, highest } = chartScales(rides, best);
  const curve = Array.from({ length: SAMPLES + 1 }, (_, i) => {
    const metres = least * (most / least) ** (i / SAMPLES);
    return `${x(metres).toFixed(1)},${y(ride(setup, metres).speed_kmh).toFixed(1)}`;
  }).join(" ");
  const step = stepOf(highest);
  const marks = Array.from({ length: Math.floor(highest / step) + 1 }, (_, i) => i * step);
  const place = (at: number) => [x(rides[at].development_m), y(rides[at].speed_kmh)] as const;
  const [bestX] = place(best);
  const [chosenX, chosenY] = place(chosen);
  const moves = rides[best].speed_kmh > 0;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.bicyclegears.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} className="fill-current">
        {marks.map((kmh) => (
          <g key={kmh}>
            <line x1={left} y1={y(kmh)} x2={right} y2={y(kmh)} stroke="currentColor" strokeOpacity={0.2} />
            <text x={left - 5} y={y(kmh) + 4} textAnchor="end">
              {kmh}
            </text>
          </g>
        ))}
        {[2, 3, 4, 6, 8, 10].map((metres) => (
          <text key={metres} x={x(metres)} y={base + 17} textAnchor="middle">
            {metres}
          </text>
        ))}
        <text x={6} y={15}>
          km/h
        </text>
        <text x={(left + right) / 2} y={height - 8} textAnchor="middle">
          {t("experiments.bicyclegears.chart.axis")}
        </text>
      </g>
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      {moves && (
        <>
          <line x1={bestX} y1={20} x2={bestX} y2={base} stroke={hue(BEST_HUE)} strokeWidth={2} strokeDasharray="5 4" />
          <text
            x={Math.min(290, Math.max(104, bestX))}
            y={15}
            fontSize={13}
            fontWeight={600}
            textAnchor="middle"
            className="fill-current"
          >
            {t("experiments.bicyclegears.chart.best", { gear: gearName(best) })}
          </text>
        </>
      )}
      <polyline points={curve} fill="none" stroke="currentColor" strokeWidth={1.5} strokeOpacity={0.7} />
      {rides.map((_, at) => {
        if (at === chosen) return null;
        const [cx, cy] = place(at);
        return <GearDot key={at} at={at} x={cx} y={cy} chosen={false} />;
      })}
      <GearDot at={chosen} x={chosenX} y={chosenY} chosen />
      <text
        x={Math.min(right - 16, Math.max(left + 18, chosenX + (chosenX < bestX ? -14 : 14)))}
        y={chosenY - 12}
        fontSize={13}
        fontWeight={700}
        textAnchor="middle"
        className="fill-current"
        style={HALO}
      >
        {formatNumber(rides[chosen].speed_kmh, 1, locale)}
      </text>
    </svg>
  );
}

const HUMP = { width: 360, height: 216, left: 40, right: 346, top: 34, base: 172, rpm: 150 } as const;
/** The cadences at which the riders were measured: outside them the curve is drawn on, dashed. */
const MEASURED = [60, 120] as const;

/** The power the legs give at one effort over the cadence, and where on it three gears let them work on this slope. */
export function LegsView({ setup, shown, gears }: { setup: Setup; shown: GearFigures; gears: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, base, rpm } = HUMP;
  const line: Legs = legs(setup.oxygen_l);
  const highest = 1.1 * line.best_w;
  const x = (n: number) => left + ((right - left) * n) / rpm;
  const y = (watts: number) => base - ((base - top) * watts) / highest;
  const part = (from: number, to: number) =>
    Array.from({ length: 61 }, (_, i) => from + ((to - from) * i) / 60)
      .map((n) => `${x(n).toFixed(1)},${y(n * (line.b - line.a * n)).toFixed(1)}`)
      .join(" ");
  const end = Math.min(rpm, 2 * line.best_rpm);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.bicyclegears.view_legs")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} className="fill-current">
        {[0, 50, 100, 150, 200, 250, 300]
          .filter((watts) => watts <= highest)
          .map((watts) => (
            <text key={watts} x={left - 5} y={y(watts) + 4} textAnchor="end">
              {watts}
            </text>
          ))}
        {[0, 30, 60, 90, 120, 150].map((n) => (
          <text key={n} x={x(n)} y={base + 17} textAnchor="middle">
            {n}
          </text>
        ))}
        <text x={10} y={15}>
          W
        </text>
        <text x={(left + right) / 2} y={height - 8} textAnchor="middle">
          {t("experiments.bicyclegears.sweet.axis")}
        </text>
      </g>
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <g fill="none" stroke={hue(BEST_HUE)} strokeWidth={2.5}>
        <polyline points={part(0, MEASURED[0])} strokeDasharray="5 4" />
        <polyline points={part(MEASURED[0], MEASURED[1])} />
        <polyline points={part(MEASURED[1], end)} strokeDasharray="5 4" />
      </g>
      {gears.map((at) => {
        const { cadence_rpm: n, crank_w: watts } = shown.rides[at];
        const side = Math.abs(n - line.best_rpm) < 10 ? 0 : n < line.best_rpm ? -1 : 1;
        return (
          <g key={at}>
            <GearDot at={at} x={x(n)} y={y(watts)} chosen={false} />
            <text
              x={x(n) + 9 * side}
              y={y(watts) - (side === 0 ? 12 : 2)}
              fontSize={13}
              fontWeight={600}
              textAnchor={side === 0 ? "middle" : side < 0 ? "end" : "start"}
              className="fill-current"
            >
              {`${gearName(at)}: ${formatNumber(n, 0, locale)}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
