/**
 * The drawings of the page of hot and cold water in a freezer: `BeakerScene` (the two beakers on their foam, the water's warmth, its
 * ice and what has evaporated), `CoursesChart` (both temperatures against time), `SeriesBoard` (who was first in the experiments
 * so far) and `StartChart` (how long all ice takes against the starting temperature, for three beakers).
 *
 * Apart from `mpemba-page.tsx` (the size limits): the page holds the state and the play, `mpemba-sections.tsx` the text below it.
 * Every number drawn is the port's (`simulate/mpemba.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { RUNS, sweep, type Cup, type MpembaFigures, type Setup } from "./simulate/mpemba";
import { STAGE, VIEW_FRAME } from "./stage";

const HOT_HUE = 1;
const COLD_HUE = 2;
const GLASS_HUE = 4;
const LID_HUE = 3;
const WATERS = ["hot", "cold"] as const;
type Water = (typeof WATERS)[number];

/** What a beaker is like at a minute: its temperature, how much of it is ice, how much has evaporated. */
interface Moment {
  celsius: number;
  ice: number;
  lost: number;
}

/** The curve's temperature at `minute`, in a straight line between its points. */
function celsiusAt(cup: Cup, minute: number): number {
  const next = cup.curve.findIndex(([at]) => at > minute);
  if (next === 0) return cup.curve[0][1];
  if (next < 0) return 0;
  const [[t0, c0], [t1, c1]] = [cup.curve[next - 1], cup.curve[next]];
  return c0 + ((c1 - c0) * (minute - t0)) / (t1 - t0);
}

function momentOf(cup: Cup, minute: number): Moment {
  const freezing = Math.min(1, Math.max(0, (minute - cup.first_min) / (cup.solid_min - cup.first_min)));
  const later = Math.min(1, Math.max(0, (minute - cup.zero_min) / (cup.solid_min - cup.zero_min)));
  return {
    celsius: minute < cup.first_min ? celsiusAt(cup, minute) : 0,
    ice: minute < cup.first_min ? 0 : minute >= cup.solid_min ? 1 : cup.ice_share + (1 - cup.ice_share) * freezing,
    lost: cup.lost_zero * Math.min(1, minute / cup.zero_min) + (cup.lost_end - cup.lost_zero) * later,
  };
}

const SCENE = { width: 340, height: 212, floor: 160, across: 90, deep: 63, wall: 84, foam: 14 } as const;
const PLACES: Record<Water, number> = { hot: 92, cold: 248 };

/** One beaker: glass, foam at its sides as far as the wall is insulated, water, ice from the top down, lid or steam. */
function Beaker({ water, moment, setup }: { water: Water; moment: Moment; setup: Setup }) {
  const hue = useChartHue();
  const { floor, across, deep, wall, foam } = SCENE;
  const left = PLACES[water] - across / 2;
  const level = deep * (1 - moment.lost);
  const side = foam * Math.max(0, 1 - setup.wall_w_m2k / 4.5);
  const warm = Math.min(1, Math.max(0, moment.celsius / 100));
  const steams = !setup.lid && moment.celsius > 30;
  return (
    <g>
      <rect x={left - foam} y={floor} width={across + 2 * foam} height={10} fill="currentColor" fillOpacity={0.18} />
      {side > 0.5 &&
        [left - side, left + across].map((x) => (
          <rect key={x} x={x} y={floor - wall} width={side} height={wall} fill="currentColor" fillOpacity={0.18} />
        ))}
      <rect x={left} y={floor - level} width={across} height={level} fill={hue(COLD_HUE)} fillOpacity={0.4} />
      <rect x={left} y={floor - level} width={across} height={level} fill={hue(HOT_HUE)} fillOpacity={0.8 * warm} />
      {moment.ice > 0 && (
        <rect
          data-testid={`ice-${water}`}
          x={left}
          y={floor - level}
          width={across}
          height={level * moment.ice}
          fill="var(--bg-surface)"
          fillOpacity={0.8}
          stroke={hue(COLD_HUE)}
          strokeWidth={1.2}
        />
      )}
      <path
        d={`M${left},${floor - wall} V${floor} H${left + across} V${floor - wall}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
      />
      {setup.lid && (
        <rect
          data-testid="lid"
          x={left - 5}
          y={floor - wall - 6}
          width={across + 10}
          height={6}
          rx={2}
          fill="currentColor"
        />
      )}
      {steams &&
        [-22, 0, 22].map((dx) => (
          <path
            key={dx}
            d={`M${PLACES[water] + dx},${floor - deep - 26} q6,-8 0,-16 t0,-16`}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.7 * warm}
            strokeWidth={2}
          />
        ))}
    </g>
  );
}

/** The two beakers in the freezer at `minute`: what each was at the start above it, its temperature now below. */
export function BeakerScene({ shown, setup, minute }: { shown: MpembaFigures; setup: Setup; minute: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.mpemba.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {WATERS.map((water) => {
        const moment = momentOf(shown[water], minute);
        const digits = Math.abs(moment.celsius) < 10 && moment.celsius !== 0 ? 1 : 0;
        const now =
          moment.ice >= 1
            ? t("experiments.mpemba.scene.ice")
            : `${formatNumber(moment.celsius, digits, locale)}\u00a0°C`;
        return (
          <g key={water}>
            <Beaker water={water} moment={moment} setup={setup} />
            <text x={PLACES[water]} y={20} fontSize={13} textAnchor="middle" className="fill-current">
              {t(`experiments.mpemba.scene.${water}`)}
            </text>
            <text x={PLACES[water]} y={194} fontSize={16} fontWeight={600} textAnchor="middle" className="fill-current">
              {now}
            </text>
          </g>
        );
      })}
      <text x={SCENE.width / 2} y={194} fontSize={12} textAnchor="middle" className="fill-current">
        {`${formatNumber(minute / 60, 1, locale)}\u00a0h`}
      </text>
    </svg>
  );
}

/** Which colour is which water, for the curve and the board. */
export function WaterKey() {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <span className="flex flex-wrap justify-center gap-x-4 gap-y-1">
      {WATERS.map((water) => (
        <span key={water} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden
            className="inline-block h-3 w-3 rounded-full border-2"
            style={{
              borderColor: hue(water === "hot" ? HOT_HUE : COLD_HUE),
              backgroundColor: water === "hot" ? hue(HOT_HUE) : "transparent",
            }}
          />
          {t(`experiments.mpemba.scene.${water}`)}
        </span>
      ))}
    </span>
  );
}

const CHART = { width: 340, height: 210, left: 34, right: 330, top: 24, base: 170 } as const;
const HOUR_STEPS = [0.5, 1, 2, 5, 10, 20] as const;

/** Both temperatures up to `minute`: a dot where ice begins, a square where all is ice; dashed, the freezer. */
export function CoursesChart({ shown, setup, minute }: { shown: MpembaFigures; setup: Setup; minute: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const end = Math.max(shown.hot.solid_min, shown.cold.solid_min);
  const x = (min: number) => left + (min / end) * (right - left);
  const y = (celsius: number) => base - ((celsius - setup.air_c) / (100 - setup.air_c)) * (base - top);
  const step = HOUR_STEPS.find((hours) => end / 60 / hours <= 6) ?? 50;
  const hours = Array.from({ length: Math.floor(end / 60 / step) + 1 }, (_, k) => k * step);
  const drawn = (cup: Cup) => {
    const past = cup.curve.filter(([at]) => at <= minute);
    const now = Math.min(minute, cup.solid_min);
    return [...past, [now, minute < cup.first_min ? celsiusAt(cup, minute) : 0] as const]
      .map(([at, celsius]) => `${x(at).toFixed(1)},${y(celsius).toFixed(1)}`)
      .join(" ");
  };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.mpemba.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 50, 100].map((celsius) => (
        <g key={celsius}>
          <line
            x1={left}
            y1={y(celsius)}
            x2={right}
            y2={y(celsius)}
            stroke="currentColor"
            strokeOpacity={celsius === 0 ? 0.7 : 0.2}
          />
          <text x={left - 5} y={y(celsius) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {celsius}
          </text>
        </g>
      ))}
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" strokeDasharray="5 4" />
      <text x={5} y={11} fontSize={11} className="fill-current">
        °C
      </text>
      {hours.map((hour) => (
        <text key={hour} x={x(hour * 60)} y={base + 16} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(hour, step < 1 ? 1 : 0, locale)}
        </text>
      ))}
      <text x={right} y={base + 33} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.mpemba.chart.hours")}
      </text>
      {WATERS.map((water) => {
        const cup = shown[water];
        const colour = hue(water === "hot" ? HOT_HUE : COLD_HUE);
        return (
          <g key={water}>
            <polyline points={drawn(cup)} fill="none" stroke={colour} strokeWidth={2.4} />
            {minute >= cup.first_min && (
              <circle cx={x(cup.first_min)} cy={y(cup.freezes_c)} r={4.5} fill={colour} data-testid="first-ice" />
            )}
            {minute >= cup.solid_min && (
              <rect x={x(cup.solid_min) - 4.5} y={y(0) - 4.5} width={9} height={9} fill={colour} />
            )}
          </g>
        );
      })}
    </svg>
  );
}

const BOARD = { width: 340, height: 98, left: 16, pitch: 16.2 } as const;

/** The experiments so far, one column each: above who had the first ice, below who was all ice first; a wedge marks the last. */
export function SeriesBoard({ series, played }: { series: MpembaFigures["series"]; played: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (run: number) => BOARD.left + run * BOARD.pitch;
  const last = x(played - 1);
  return (
    <svg
      viewBox={`0 0 ${BOARD.width} ${BOARD.height}`}
      role="img"
      aria-label={t("experiments.mpemba.view_board")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {(["first", "solid"] as const).map((clock, row) => (
        <g key={clock}>
          <text x={BOARD.left - 6} y={16 + row * 42} fontSize={12} className="fill-current">
            {t(`experiments.mpemba.clocks.${clock}`)}
          </text>
          {Array.from({ length: RUNS }, (_, run) => {
            const hot = series[run][row];
            if (run >= played)
              return <circle key={run} cx={x(run)} cy={32 + row * 42} r={1.5} fill="currentColor" fillOpacity={0.4} />;
            return (
              <circle
                key={run}
                data-testid={`${clock}-${hot ? "hot" : "cold"}`}
                cx={x(run)}
                cy={32 + row * 42}
                r={5.5}
                fill={hot ? hue(HOT_HUE) : "none"}
                stroke={hue(hot ? HOT_HUE : COLD_HUE)}
                strokeWidth={2}
              />
            );
          })}
        </g>
      ))}
      {played > 0 && <path d={`M${last},85 l5,8 h-10 Z`} fill="currentColor" />}
    </svg>
  );
}

const START = { width: 340, height: 214, left: 40, right: 330, top: 26, base: 174, least: -16, most: 16 } as const;
/** The start the others are compared with, °C, and the three beakers with their labels' places. */
const AGAINST_C = 35;
const BEAKERS = [
  { key: "lid", hue: LID_HUE, change: { lid: true, wall_w_m2k: 0 }, x: 66, y: 9.6, up: 9 },
  { key: "glass", hue: GLASS_HUE, change: { lid: false, wall_w_m2k: 4.5 }, x: 95, y: 2.6, up: 6 },
  { key: "foam", hue: HOT_HUE, change: { lid: false, wall_w_m2k: 0 }, x: 95, y: -2.2, up: -15 },
] as const;

/** How much longer all ice takes than from 35 °C, in per cent, against the starting temperature, each water freezing at 0 °C. */
export function StartChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, least, most } = START;
  const x = (celsius: number) => left + (celsius / 100) * (right - left);
  const y = (percent: number) => base - ((percent - least) / (most - least)) * (base - top);
  return (
    <svg
      viewBox={`0 0 ${START.width} ${START.height}`}
      role="img"
      aria-label={t("experiments.mpemba.view_start")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[-10, 0, 10].map((percent) => (
        <g key={percent}>
          <line
            x1={left}
            y1={y(percent)}
            x2={right}
            y2={y(percent)}
            stroke="currentColor"
            strokeOpacity={percent === 0 ? 0.7 : 0.2}
          />
          <text x={left - 5} y={y(percent) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {`${percent > 0 ? "+" : ""}${formatNumber(percent, 0, locale)}`}
          </text>
        </g>
      ))}
      <text x={5} y={13} fontSize={11} className="fill-current">
        {t("experiments.mpemba.start.percent")}
      </text>
      {[0, 20, 40, 60, 80, 100].map((celsius) => (
        <text key={celsius} x={x(celsius)} y={base + 16} fontSize={11} textAnchor="middle" className="fill-current">
          {celsius}
        </text>
      ))}
      <text x={right} y={base + 33} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.mpemba.start.celsius")}
      </text>
      {BEAKERS.map((beaker) => {
        const rows = sweep({ ...setup, ...beaker.change });
        const same = rows.find(([start]) => start === AGAINST_C)?.[2] ?? 1;
        const points = rows.map(
          ([start, , solid]) => `${x(start).toFixed(1)},${y(100 * (solid / same - 1)).toFixed(1)}`,
        );
        return (
          <g key={beaker.key}>
            <polyline points={points.join(" ")} fill="none" stroke={hue(beaker.hue)} strokeWidth={2.4} />
            <text x={x(beaker.x)} y={y(beaker.y) - beaker.up} fontSize={11} textAnchor="end" className="fill-current">
              {t(`experiments.mpemba.start.${beaker.key}`)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
