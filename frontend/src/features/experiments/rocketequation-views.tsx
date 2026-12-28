/**
 * The drawings of the rocket equation page: `RocketView` and `PlanetChart`.
 *
 * Apart from `rocketequation-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `rocketequation-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/rocketequation.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ESCAPE_KM_S,
  LEAST_LEFT_PCT,
  figures,
  launchRatio,
  moment,
  slices,
  type Moment,
  type Setup,
  type Slice,
} from "./simulate/rocketequation";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

/** One digit from a tonne up; below, as many as show that something is left. */
export const massDigits = (tonnes: number) => (tonnes >= 1 ? 1 : tonnes >= 0.1 ? 2 : 3);

/** A speed has one digit, as its slider steps; one between two steps (3.4335) has two. */
export const speedDigits = (kmS: number) => (Math.abs(10 * kmS - Math.round(10 * kmS)) < 1e-6 ? 1 : 2);

/** The candle in its own units: the ladder of speed at the left, the rocket from `left` to `right`, its words beside it. */
const VIEW = { width: 360, height: 334, top: 50, base: 298, ladder: 46, left: 144, right: 230, words: 240 } as const;
const HIGH = VIEW.base - VIEW.top;
/** So high a slice has room for its number; so near the top a rung's number would touch the goal's. */
const ROOM = { slice: 17, goal: 15 } as const;
/** From so many km/s on only every second rung has its number. */
const CROWDED_KM_S = 14;
const GLOW = "#f97316";

/** The rocket's bottom with so much of its 100 t left. */
const bottomAt = (leftT: number) => VIEW.top + (HIGH * leftT) / 100;

/** The ladder: equal steps of speed, a line from each to where the rocket has burnt down to by then, and the speed reached. */
function Ladder({ parts, goal, speed }: { parts: Slice[]; goal: number; speed: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const at = (kmS: number) => VIEW.base - (HIGH * kmS) / goal;
  const every = goal > CROWDED_KM_S ? 2 : 1;
  const rungs = [{ to_km_s: 0, left_t: 100 }, ...parts];
  return (
    <g fontSize={13} className="fill-current">
      <text x={VIEW.ladder + 6} y={22} textAnchor="middle">
        {t("experiments.rocketequation.scene.speed")}
      </text>
      <path d={`M${VIEW.ladder},${VIEW.base} V${VIEW.top}`} stroke="currentColor" strokeWidth={2} />
      <path
        data-testid="reached"
        d={`M${VIEW.ladder},${VIEW.base} V${at(speed)}`}
        stroke={GLOW}
        strokeWidth={6}
        fill="none"
      />
      {rungs.map(({ to_km_s: kmS, left_t: leftT }) => {
        const y = at(kmS);
        const last = kmS === goal;
        const named = last || (kmS % every === 0 && y - VIEW.top >= ROOM.goal);
        return (
          <g key={kmS}>
            <path
              d={`M${VIEW.ladder},${y} h6 L${VIEW.left},${bottomAt(leftT)}`}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.45}
            />
            {named && (
              <text x={VIEW.ladder - 7} y={y + 4.5} textAnchor="end" fontWeight={last ? 600 : undefined}>
                {formatNumber(kmS, last ? speedDigits(kmS) : 0, locale)}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

/** The rocket: at its foot the fuel for the first km/s, above it that for the next, on top what arrives; pale what is gone. */
function Candle({ parts, now, burning }: { parts: Slice[]; now: Moment; burning: boolean }) {
  const locale = useLocale();
  const hue = useChartHue();
  const middle = (VIEW.left + VIEW.right) / 2;
  const width = VIEW.right - VIEW.left;
  const left = parts[parts.length - 1].left_t;
  const foot = bottomAt(now.left_t);
  return (
    <g>
      <rect
        x={VIEW.left}
        y={VIEW.top}
        width={width}
        height={bottomAt(left) - VIEW.top}
        fill={hue(2)}
        data-testid="left"
      />
      {parts.map(({ to_km_s: kmS, fuel_t: fuelT, left_t: leftT }, k) => (
        <rect
          key={kmS}
          data-testid="slice"
          x={VIEW.left}
          y={bottomAt(leftT)}
          width={width}
          height={(HIGH * fuelT) / 100}
          fill={hue(0)}
          fillOpacity={k % 2 ? 0.2 : 0.4}
        />
      ))}
      {/* What has been used up: covered by the ground, so that only a breath of the slices shows through. */}
      <rect
        data-testid="gone"
        x={VIEW.left}
        y={foot}
        width={width}
        height={VIEW.base - foot}
        fill="var(--bg-surface-2)"
        fillOpacity={0.8}
      />
      <path
        d={`M${VIEW.left},${foot} V${VIEW.top} Q${VIEW.left + 8},${VIEW.top - 28} ${middle},${VIEW.top - 38} Q${VIEW.right - 8},${VIEW.top - 28} ${VIEW.right},${VIEW.top} V${foot} Z`}
        fill="none"
        stroke="var(--text-primary)"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {burning && (
        <path
          data-testid="flame"
          d={`M${middle - 20},${foot + 1} Q${middle - 16},${foot + 18} ${middle},${foot + 32} Q${middle + 16},${foot + 18} ${middle + 20},${foot + 1} Z`}
          fill={GLOW}
        />
      )}
      {parts.map(({ to_km_s: kmS, fuel_t: fuelT, left_t: leftT }) => {
        const y = bottomAt(leftT) + (HIGH * fuelT) / 200;
        // Its number goes with the slice, before the flame gets there.
        if ((HIGH * fuelT) / 100 < ROOM.slice || foot < y + ROOM.slice / 2) return null;
        return (
          <text key={kmS} x={middle} y={y + 4.5} fontSize={13} textAnchor="middle" fill="var(--text-primary)">
            {`${formatNumber(fuelT, 1, locale)}${NBSP}t`}
          </text>
        );
      })}
    </g>
  );
}

/** The words at the rocket's right: what arrives, at the top, and the fuel still there, beside it. */
function Words({ left, now }: { left: number; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const digits = massDigits(left);
  const beside = (bottomAt(left) + bottomAt(now.left_t)) / 2;
  const rows = [
    { key: "left", y: VIEW.top + 8, tonnes: left },
    { key: "fuel", y: Math.min(VIEW.base - 20, Math.max(VIEW.top + 62, beside)), tonnes: now.left_t - left },
  ];
  return (
    <g fontSize={13}>
      {rows.map(({ key, y, tonnes }) => (
        <g key={key}>
          <text x={VIEW.words} y={y} className="fill-current">
            {t(`experiments.rocketequation.scene.${key}`)}
          </text>
          <text x={VIEW.words} y={y + 17} fontWeight={600} fill="var(--text-primary)">
            {`${formatNumber(tonnes, digits, locale)}${NBSP}t`}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The rocket of 100 t as a candle that burns from below, once the share `used` of its fuel is gone. */
export function RocketView({ setup, used }: { setup: Setup; used: number }) {
  const { t } = useTranslation();
  const parts = slices(setup);
  const now = moment(setup, used);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.rocketequation.view_rocket")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ladder parts={parts} goal={setup.speed_km_s} speed={now.speed_km_s} />
      <Candle parts={parts} now={now} burning={used > 0 && used < 1} />
      <Words left={parts[parts.length - 1].left_t} now={now} />
    </svg>
  );
}

/** The chart in its own units: a world's radius along, in Earth radii, up to `radii`; launch mass for each tonne up, to `tonnes`. */
const CHART = { width: 360, height: 280, left: 40, right: 344, top: 44, base: 226, radii: 3, tonnes: 50 } as const;
const along = (radii: number) => CHART.left + ((CHART.right - CHART.left) * radii) / CHART.radii;
const up = (tonnes: number) => CHART.base - ((CHART.base - CHART.top) * tonnes) / CHART.tonnes;
const POINTS = 60;

const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4, strokeLinejoin: "round" } as const;

/** The axes with their numbers and names, and the line of what can be built, its words at the end where the curve is not. */
function Axes({ widest }: { widest: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const limit = up(100 / LEAST_LEFT_PCT);
  const atLeft = widest > 0.6 * CHART.radii;
  const c = (key: string, values?: Record<string, string>) => t(`experiments.rocketequation.chart.${key}`, values);
  return (
    <g fontSize={13} className="fill-current">
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {[0, 10, 20, 30, 40, 50].map((tonnes) => (
        <text key={tonnes} x={CHART.left - 6} y={up(tonnes) + 4.5} textAnchor="end">
          {formatNumber(tonnes, 0, locale)}
        </text>
      ))}
      {[0, 1, 2, 3].map((radii) => (
        <text key={radii} x={along(radii)} y={CHART.base + 18} textAnchor="middle">
          {formatNumber(radii, 0, locale)}
        </text>
      ))}
      <path d={`M${CHART.left},${limit} H${CHART.right}`} stroke="currentColor" strokeDasharray="5 4" />
      <text x={atLeft ? CHART.left + 6 : CHART.right} y={limit - 7} textAnchor={atLeft ? "start" : "end"}>
        {c("limit", { left: formatNumber(LEAST_LEFT_PCT, 0, locale) })}
      </text>
      <text x={CHART.left} y={22}>
        {c("up")}
      </text>
      <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 40} textAnchor="middle">
        {c("along")}
      </text>
    </g>
  );
}

/** How much a rocket must weigh at launch to leave worlds of the Earth's density for good, by their radius. */
export function PlanetChart({ exhaust }: { exhaust: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const needs = (radii: number) => launchRatio(ESCAPE_KM_S * radii, exhaust);
  // The curve ends where it leaves the chart.
  const last = Math.min(CHART.radii, (exhaust * Math.log(CHART.tonnes)) / ESCAPE_KM_S);
  const curve = Array.from({ length: POINTS + 1 }, (_, k) => (last * k) / POINTS);
  const widest = figures({ speed_km_s: 1, exhaust_km_s: exhaust }).widest_radii;
  const dots = [
    { key: "earth", radii: 1, colour: hue(0) },
    { key: "widest", radii: widest, colour: GLOW },
  ].filter(({ radii }) => radii <= last);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.rocketequation.view_planet")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes widest={widest} />
      <path
        d={curve.map((r, k) => `${k ? "L" : "M"}${along(r).toFixed(2)},${up(needs(r)).toFixed(2)}`).join(" ")}
        fill="none"
        stroke="var(--text-primary)"
        strokeWidth={2.5}
      />
      {dots.map(({ key, radii, colour }) => (
        <circle
          key={key}
          data-testid={`dot-${key}`}
          cx={along(radii)}
          cy={up(needs(radii))}
          r={6}
          fill={colour}
          stroke="var(--text-primary)"
        />
      ))}
      {last >= 1 && (
        <text
          x={along(1) - 9}
          y={up(needs(1)) - 6}
          fontSize={13}
          fontWeight={600}
          textAnchor="end"
          fill="var(--text-primary)"
          {...HALO}
        >
          {t("experiments.rocketequation.chart.earth")}
        </text>
      )}
    </svg>
  );
}
