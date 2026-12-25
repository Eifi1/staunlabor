/**
 * The drawings of the page of the push like two sheets of paper: `RaceView`, `SpeedChart`, `VoltageChart`.
 *
 * Apart from `iondrive-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `iondrive-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/iondrive.ts`).
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CHEMICAL, DAY_S, ionEngine, moment, type Craft, type IondriveFigures, type Moment } from "./simulate/iondrive";
import { STAGE, VIEW_FRAME } from "./stage";

const ION_HUE = 0;
const CHEMICAL_HUE = 4;

/** The race in its own units: where the ways begin, where the leading ship stands, the two lanes' lines. */
const RACE = { width: 420, height: 276, from: 62, lead: 356, chemical: 86, ion: 162 } as const;
/** The sheets of paper: where they begin, a sheet's size and the step from one to the next. */
const SHEET = { x: 14, y: 226, wide: 26, tall: 37, step: 33 } as const;
/** Until this share of the race the scale waits for the ships, so that they leave the start instead of jumping off it. */
const SCALE_WAITS = 0.03;

/** The largest round step that marks `reach` at most `most` times. */
function niceStep(reach: number, most: number): number {
  const power = 10 ** Math.floor(Math.log10(reach / most));
  return power * ([1, 2, 5].find((n) => reach / (n * power) <= most) ?? 10);
}

const marks = (reach: number, most: number) => {
  const step = niceStep(reach, most);
  return Array.from({ length: Math.floor(reach / step + 1e-9) + 1 }, (_, k) => k * step);
};

/** As many digits as a round step needs to be told from its neighbours. */
const digitsOf = (step: number) => Math.max(0, -Math.floor(Math.log10(step) + 1e-9));

/** A ship from the side, its nose at the origin: the body with the tank and what is left in it, nozzle, jet. */
function Ship({ left, hue, jet }: { left: number; hue: string; jet: boolean }) {
  return (
    <g>
      {jet && <path d="M-36,-4 L-36,4 L-46,0 Z" fill={hue} fillOpacity={0.8} />}
      <rect x={-26} y={-13} width={18} height={26} rx={3} fill="var(--bg-surface-2)" stroke="currentColor" />
      <rect x={-25} y={12 - 24 * left} width={16} height={24 * left} fill={hue} />
      <path d="M-8,-8 L0,0 L-8,8 Z M-26,-4 L-34,-7 V7 L-26,4 Z" fill="currentColor" />
    </g>
  );
}

/** One ship's lane: its name, speed and way over the line it runs along. */
function Lane({ y, name, now, x, children }: { y: number; name: string; now: Moment; x: number; children: ReactNode }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const told = t("experiments.iondrive.scene.lane", {
    v: formatNumber(now.speed_m_s / 1000, 2, locale),
    s: formatNumber(now.way_m / 1e9, 1, locale),
  });
  return (
    <g>
      <g fontSize={13} className="fill-current">
        <text x={14} y={y - 38}>
          {name}
        </text>
        <text x={RACE.width - 14} y={y - 38} textAnchor="end">
          {told}
        </text>
      </g>
      <line x1={14} y1={y} x2={RACE.width - 14} y2={y} stroke="currentColor" strokeWidth={1} />
      <g transform={`translate(${x.toFixed(1)} ${y - 17})`}>{children}</g>
    </g>
  );
}

/** The push as sheets of A4 paper, the last one cut to what is left over. */
function Sheets({ shown }: { shown: IondriveFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const count = Math.ceil(shown.sheets - 1e-9);
  return (
    <g>
      <text x={14} y={SHEET.y - 10} fontSize={13} className="fill-current">
        {t("experiments.iondrive.scene.sheets", {
          mn: formatNumber(shown.thrust_n * 1000, 0, locale),
          n: formatNumber(shown.sheets, 1, locale),
        })}
      </text>
      {Array.from({ length: count }, (_, k) => {
        const part = Math.min(1, shown.sheets - k);
        const x = SHEET.x + k * SHEET.step;
        return (
          <g key={k}>
            <rect
              x={x}
              y={SHEET.y}
              width={SHEET.wide}
              height={SHEET.tall}
              fill="none"
              stroke="currentColor"
              strokeDasharray="2 3"
            />
            <rect
              x={x}
              y={SHEET.y + SHEET.tall * (1 - part)}
              width={SHEET.wide}
              height={SHEET.tall * part}
              fill="currentColor"
              fillOpacity={0.35}
              stroke="currentColor"
            />
          </g>
        );
      })}
    </g>
  );
}

/**
 * Both ships side by side on the same scale, which grows with the way of the one in front, so that it stands still at the
 * right and the other one falls back or draws up. Under them the ion engine's push as sheets of paper.
 */
export function RaceView({ craft, shown, days }: { craft: Craft; shown: IondriveFigures; days: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.iondrive.scene.${key}`, o);
  const time = days * DAY_S;
  const engine = ionEngine(craft);
  const ion = moment(craft, engine, time);
  const chemical = moment(craft, CHEMICAL, time);
  const reach = Math.max(ion.way_m, chemical.way_m, moment(craft, CHEMICAL, SCALE_WAITS * shown.race_s).way_m);
  const x = (way: number) => RACE.from + (way / reach) * (RACE.lead - RACE.from);
  const far = (reach / 1e9) * ((RACE.width - 20 - RACE.from) / (RACE.lead - RACE.from));
  const step = niceStep(far, 5);
  return (
    <svg
      viewBox={`0 0 ${RACE.width} ${RACE.height}`}
      role="img"
      aria-label={t("experiments.iondrive.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={14} y={22} fontSize={15} fontWeight={600} className="fill-current">
        {s("day", { day: formatNumber(days, 0, locale) })}
      </text>
      <Lane y={RACE.chemical} name={s("chemical")} now={chemical} x={x(chemical.way_m)}>
        <Ship left={1 - chemical.used_kg / craft.xenon_kg} hue={hue(CHEMICAL_HUE)} jet={false} />
      </Lane>
      <Lane y={RACE.ion} name={s("ion")} now={ion} x={x(ion.way_m)}>
        <Ship
          left={1 - ion.used_kg / craft.xenon_kg}
          hue={hue(ION_HUE)}
          jet={time > 0 && ion.used_kg < craft.xenon_kg}
        />
      </Lane>
      {marks(far, 5).map((at, k) => (
        <g key={k}>
          {[RACE.chemical, RACE.ion].map((y) => (
            <line key={y} x1={x(at * 1e9)} y1={y} x2={x(at * 1e9)} y2={y + 5} stroke="currentColor" />
          ))}
          <text x={x(at * 1e9)} y={RACE.ion + 17} fontSize={11} textAnchor="middle" className="fill-current">
            {formatNumber(at, digitsOf(step), locale)}
          </text>
        </g>
      ))}
      <text x={RACE.width - 14} y={RACE.ion + 31} fontSize={11} textAnchor="end" className="fill-current">
        {s("unit")}
      </text>
      <Sheets shown={shown} />
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 360, height: 200, left: 38, right: 346, top: 28, base: 158 } as const;

/** A chart's frame: the axes with their words and figures, shared by both charts. */
function Chart({
  label,
  upright,
  level,
  heights,
  places,
  x,
  y,
  children,
}: {
  label: string;
  upright: string;
  level: string;
  heights: readonly number[];
  places: readonly number[];
  x: (value: number) => number;
  y: (value: number) => number;
  children: ReactNode;
}) {
  const locale = useLocale();
  const digits = heights.length > 1 ? digitsOf(heights[1] - heights[0]) : 0;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${CHART.left},${CHART.top - 6} V${CHART.base} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
      {children}
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {upright}
        </text>
        <text x={CHART.right} y={CHART.base + 32} textAnchor="end">
          {level}
        </text>
        {heights.map((value) => (
          <text key={value} x={CHART.left - 8} y={y(value) + 3} textAnchor="end">
            {formatNumber(value, digits, locale)}
          </text>
        ))}
        {places.map((value) => (
          <text key={value} x={x(value)} y={CHART.base + 14} textAnchor="middle">
            {formatNumber(value, 0, locale)}
          </text>
        ))}
      </g>
    </svg>
  );
}

const point = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** How many moments the ion ship's speed is drawn at, and where along the race its name stands. */
const MOMENTS = 80;
const NAME_AT = 0.6;

/** Both speeds over the race, the day it has got to, and the day the ion ship draws level. */
export function SpeedChart({ craft, shown, days }: { craft: Craft; shown: IondriveFigures; days: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.iondrive.chart.${key}`);
  const race = shown.race_s / DAY_S;
  const most = (1.06 * shown.end_m_s) / 1000;
  const x = (day: number) => CHART.left + (day / race) * (CHART.right - CHART.left);
  const y = (km: number) => CHART.base - (km / most) * (CHART.base - CHART.top);
  const speeds = useMemo(() => {
    const engine = ionEngine(craft);
    // The day the tank is empty is a corner, which the even moments would cut.
    const at = Array.from({ length: MOMENTS + 1 }, (_, k) => (k / MOMENTS) * race);
    return [...at, shown.burn_s / DAY_S]
      .sort((a, b) => a - b)
      .map((day) => [day, moment(craft, engine, day * DAY_S).speed_m_s / 1000] as const);
  }, [craft, race, shown.burn_s]);
  const chemical = shown.chemical_end_m_s / 1000;
  const now = moment(craft, ionEngine(craft), days * DAY_S).speed_m_s / 1000;
  const caught = x(shown.catch_s / DAY_S);
  const late = caught > (CHART.left + CHART.right) / 2;
  const named = moment(craft, ionEngine(craft), NAME_AT * shown.race_s).speed_m_s / 1000;
  return (
    <Chart
      label={t("experiments.iondrive.view_chart")}
      upright={c("axis_speed")}
      level={c("axis_day")}
      heights={marks(most, 5)}
      places={marks(race, 5)}
      x={x}
      y={y}
    >
      <line x1={caught} y1={CHART.top} x2={caught} y2={CHART.base} stroke="currentColor" strokeDasharray="4 4" />
      <polyline
        points={`${point(x(0), y(0))} ${point(x(shown.chemical_burn_s / DAY_S), y(chemical))} ${point(x(race), y(chemical))}`}
        fill="none"
        stroke={hue(CHEMICAL_HUE)}
        strokeWidth={2}
      />
      <polyline
        points={speeds.map(([day, km]) => point(x(day), y(km))).join(" ")}
        fill="none"
        stroke={hue(ION_HUE)}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <g fontSize={10} className="fill-current">
        <text
          x={caught + (late ? -5 : 5)}
          y={late ? CHART.base - 45 : CHART.top + 6}
          textAnchor={late ? "end" : "start"}
        >
          {c("caught")}
        </text>
        <text x={CHART.right} y={y(chemical) - 5} textAnchor="end">
          {c("chemical")}
        </text>
        <text x={x(NAME_AT * race) - 8} y={y(named) - 6} textAnchor="end">
          {c("ion")}
        </text>
      </g>
      <circle cx={x(days)} cy={y(now)} r={4.5} fill={hue(ION_HUE)} stroke="var(--bg-surface-2)" />
      {days * DAY_S > shown.chemical_burn_s && (
        <circle cx={x(days)} cy={y(chemical)} r={4.5} fill={hue(CHEMICAL_HUE)} stroke="var(--bg-surface-2)" />
      )}
    </Chart>
  );
}

/** The voltages the trick's curve runs over and those it names. */
const VOLTAGES = { from: 400, to: 2500, steps: 42, named: [500, 1100, 2500] } as const;

/** The push over the exhaust speed at one power: the faster the jet, the weaker it pushes. */
export function VoltageChart({ craft }: { craft: Craft }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.iondrive.trick.${key}`);
  const at = (voltage_v: number) => {
    const { exhaust_m_s, thrust_n } = ionEngine({ ...craft, voltage_v });
    return [exhaust_m_s / 1000, thrust_n * 1000] as const;
  };
  const curve = Array.from({ length: VOLTAGES.steps + 1 }, (_, k) =>
    at(VOLTAGES.from + (k / VOLTAGES.steps) * (VOLTAGES.to - VOLTAGES.from)),
  );
  const most = 1.15 * curve[0][1];
  const x = (km: number) => CHART.left + (km / 50) * (CHART.right - CHART.left);
  const y = (mn: number) => CHART.base - (mn / most) * (CHART.base - CHART.top);
  return (
    <Chart
      label={t("experiments.iondrive.view_trick")}
      upright={c("axis_thrust")}
      level={c("axis_exhaust")}
      heights={marks(most, 5)}
      places={marks(50, 5)}
      x={x}
      y={y}
    >
      <polyline
        points={curve.map(([km, mn]) => point(x(km), y(mn))).join(" ")}
        fill="none"
        stroke={hue(ION_HUE)}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {VOLTAGES.named.map((voltage) => {
        const [km, mn] = at(voltage);
        return (
          <g key={voltage}>
            <circle cx={x(km)} cy={y(mn)} r={4} fill={hue(ION_HUE)} stroke="var(--bg-surface-2)" />
            <text x={x(km)} y={y(mn) - 9} fontSize={10} textAnchor="middle" className="fill-current">
              {`${formatNumber(voltage, 0, locale)} V`}
            </text>
          </g>
        );
      })}
    </Chart>
  );
}
