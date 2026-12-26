/**
 * The drawings of the page about petrol and batteries: `LanesView`, the vehicle on battery above the one on fuel, each with its store as
 * a box to scale, `MassChart`, both stores' mass over the range, and `KiloBars`, what a kilogram of each gives at the wheels.
 *
 * The page (`batterycar-page.tsx`) holds the state and the play, `batterycar-sections.tsx` the text below it. Every number drawn is the
 * port's (`simulate/batterycar.ts`).
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, fuelKg, RANGE_KM, type BatterycarFigures, type Setup, type Vehicle } from "./simulate/batterycar";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

/** A mass as the page writes it: tenths below ten kilograms, tonnes from ten on. */
export function massText(kg: number, locale: string): string {
  if (kg >= 10_000) return `${formatNumber(kg / 1000, 0, locale)}${NBSP}t`;
  return `${formatNumber(kg, kg < 10 ? 1 : 0, locale)}${NBSP}kg`;
}

/** A lane: its height, the ground in it, the box's left edge, its side for a store as heavy as all the rest, and at most. */
const LANE = { high: 158, ground: 142, box: 176, side: 70, most: 100 } as const;

/** The side of a store's box: its area goes with its mass, until it would leave the lane. */
function sideOf(kg: number, rest: number): number {
  return Math.min(LANE.most, LANE.side * Math.sqrt(kg / rest));
}

/** Whether a store is too heavy for its box to be drawn to scale. */
export function boxStops(kg: number, rest: number): boolean {
  return LANE.side * Math.sqrt(kg / rest) > LANE.most;
}

/** The vehicle from the side, its nose to the right, in 130 by 60 above the ground. */
function VehicleShape({ vehicle }: { vehicle: Vehicle }) {
  const body = {
    fill: "var(--bg-surface-2)",
    stroke: "currentColor",
    strokeWidth: 2.5,
    strokeLinejoin: "round",
  } as const;
  if (vehicle === "plane")
    return (
      <>
        <path d="M2,-62 L16,-62 L31,-37 L104,-37 Q126,-35 130,-24 Q126,-14 104,-13 L34,-13 Q12,-18 2,-62 Z" {...body} />
        <path d="M48,-38 L92,-38" stroke="currentColor" strokeWidth={6} strokeLinecap="round" />
        <path d="M98,-53 V-24" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" />
        <path d="M44,-28 H94" stroke="currentColor" strokeWidth={4} strokeDasharray="4 5" opacity={0.5} />
      </>
    );
  return (
    <>
      <path
        d="M2,-10 L3,-27 Q4,-33 11,-35 L27,-49 Q31,-52 39,-52 L66,-52 Q74,-52 80,-47 L98,-33 L118,-29 Q128,-26 128,-17 L128,-10 Z"
        {...body}
      />
      <path
        d="M18,-34 L30,-45 Q32,-47 38,-47 L50,-47 L50,-34 Z M56,-34 V-47 H66 Q71,-47 76,-43 L88,-34 Z"
        fill="currentColor"
        opacity={0.3}
      />
      {[28, 102].map((x) => (
        <circle key={x} cx={x} cy={-11} r={10} {...body} />
      ))}
    </>
  );
}

/** One lane: the vehicle, the ground gliding away under it, its store with the mass beside it. */
function Lane({
  vehicle,
  title,
  rest,
  store,
  none,
  way,
}: {
  vehicle: Vehicle;
  title: string;
  rest: string;
  /** The box: its side, how full it is, its colour, its two lines; null where no store is enough, and `none` says so. */
  store: { side: number; full: number; fill: string; mass: string; note: string } | null;
  none: string;
  way: number;
}) {
  const { ground, box } = LANE;
  const middle = store === null ? 0 : ground - Math.max(store.side / 2, 20);
  return (
    <>
      <text x={12} y={24} fontSize={15} fontWeight={600} className="fill-current">
        {title}
      </text>
      <text x={388} y={24} fontSize={12.5} textAnchor="end" className="fill-current">
        {rest}
      </text>
      <path
        d={`M12,${ground + 3} H388`}
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="16 8"
        strokeDashoffset={(store === null ? 0 : way) * 960}
        opacity={0.6}
      />
      <g transform={`translate(18 ${ground})`}>
        <VehicleShape vehicle={vehicle} />
      </g>
      {store === null ? (
        <text x={box} y={ground - 24} fontSize={14} fontWeight={600} className="fill-current">
          {none}
        </text>
      ) : (
        <>
          <rect
            x={box}
            y={ground - store.side}
            width={store.side}
            height={store.side}
            fill={store.fill}
            fillOpacity={0.25}
            stroke={store.fill}
            strokeWidth={1.5}
          />
          <rect
            x={box}
            y={ground - store.side * store.full}
            width={store.side}
            height={store.side * store.full}
            fill={store.fill}
          />
          <text x={box + store.side + 12} y={middle - 1} fontSize={17} fontWeight={600} className="fill-current">
            {store.mass}
          </text>
          <text x={box + store.side + 12} y={middle + 17} fontSize={13} className="fill-current">
            {store.note}
          </text>
        </>
      )}
    </>
  );
}

/** Both vehicles with `share` of the way behind them: the battery is as big as at the start, the fuel's box has shrunk. */
export function LanesView({ setup, shown, share }: { setup: Setup; shown: BatterycarFigures; share: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.batterycar.view.${key}`, values);
  const { vehicle } = setup;
  const { battery_kg, rest_kg } = shown;
  const gone = Math.min(1, share);
  const left = fuelKg(setup, setup.range_km * (1 - gone));
  const rest = p("rest", { mass: massText(rest_kg, locale) });
  return (
    <svg
      viewBox={`0 0 400 ${2 * LANE.high}`}
      role="img"
      aria-label={t(`experiments.batterycar.view_lanes_${vehicle}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Lane
        vehicle={vehicle}
        title={p(`electric_${vehicle}`)}
        rest={rest}
        way={gone}
        none={p("none")}
        store={
          battery_kg === null
            ? null
            : {
                side: sideOf(battery_kg, rest_kg),
                full: 1 - gone,
                fill: hue(0),
                mass: massText(battery_kg, locale),
                note: p("charge", { charge: formatNumber(100 * (1 - gone), 0, locale) }),
              }
        }
      />
      <g transform={`translate(0 ${LANE.high})`} data-testid="fuel-lane">
        <Lane
          vehicle={vehicle}
          title={p(`burning_${vehicle}`)}
          rest={rest}
          way={gone}
          none={p("none")}
          store={{
            side: sideOf(left, rest_kg),
            full: 1,
            fill: hue(1),
            mass: massText(left, locale),
            note: p(`fuel_${vehicle}`),
          }}
        />
      </g>
    </svg>
  );
}

/** The chart: range along, mass upwards, both even; the top in kg for each vehicle. */
const CHART = { left: 58, right: 386, top: 96, base: 262, points: 101 } as const;
const TOP_KG = { car: 3000, plane: 30_000 } as const;
const chartX = (km: number) => CHART.left + (km / RANGE_KM[1]) * (CHART.right - CHART.left);

/** What battery and fuel weigh over the range, beside everything else's mass; the upright line marks the range set. */
export function MassChart({ setup, shown }: { setup: Setup; shown: BatterycarFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const p = (key: string) => t(`experiments.batterycar.chart.${key}`);
  const top = TOP_KG[setup.vehicle];
  const y = (kg: number) => CHART.base - (kg / top) * (CHART.base - CHART.top);
  const curves = useMemo(() => {
    const [low, high] = RANGE_KM;
    const rows = Array.from({ length: CHART.points }, (_, k) => {
      const range_km = low + ((high - low) * k) / (CHART.points - 1);
      return { km: range_km, ...figures({ ...setup, range_km }) };
    });
    /** Far above the frame the curve is held, where the clip hides it. */
    const line = (points: [number, number][]) =>
      points
        .map(([km, kg]) => {
          const height = CHART.base - (Math.min(kg, 5 * top) / top) * (CHART.base - CHART.top);
          return `${chartX(km).toFixed(2)},${height.toFixed(2)}`;
        })
        .join(" ");
    return {
      battery: line(
        rows.flatMap((row): [number, number][] => (row.battery_kg === null ? [] : [[row.km, row.battery_kg]])),
      ),
      fuel: line(rows.map((row) => [row.km, row.fuel_kg])),
    };
  }, [setup, top]);
  const stores = [
    { key: "battery", kg: shown.battery_kg, color: hue(0), dash: undefined },
    { key: `fuel_${setup.vehicle}`, kg: shown.fuel_kg, color: hue(1), dash: "7 4" },
    { key: "rest", kg: shown.rest_kg, color: "currentColor", dash: "2 4" },
  ];
  const at = chartX(setup.range_km);
  return (
    <svg
      viewBox="0 0 400 306"
      role="img"
      aria-label={t("experiments.batterycar.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect x={CHART.left} y={CHART.top} width={CHART.right - CHART.left} height={CHART.base - CHART.top + 2} />
      </clipPath>
      {stores.map(({ key, kg, color, dash }, k) => (
        <g key={key}>
          <path d={`M10,${16 + 19 * k} h28`} stroke={color} strokeWidth={3} strokeDasharray={dash} />
          <text x={46} y={20 + 19 * k} fontSize={13} className="fill-current">
            {p(key)}
          </text>
          <text x={388} y={20 + 19 * k} fontSize={13} fontWeight={600} textAnchor="end" className="fill-current">
            {kg === null ? "–" : massText(kg, locale)}
          </text>
        </g>
      ))}
      <text x={10} y={82} fontSize={13} className="fill-current">
        {p("mass")}
      </text>
      {[0, 1, 2, 3].map((k) => (
        <g key={k}>
          <path d={`M${CHART.left},${y((k * top) / 3)} H${CHART.right}`} stroke="currentColor" opacity={k ? 0.25 : 1} />
          <text x={CHART.left - 6} y={y((k * top) / 3) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber((k * top) / 3, 0, locale)}
          </text>
        </g>
      ))}
      <path d={`M${at},${CHART.top} V${CHART.base}`} stroke="currentColor" strokeWidth={1.5} data-testid="range-set" />
      <path
        d={`M${CHART.left},${y(shown.rest_kg)} H${CHART.right}`}
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="2 4"
      />
      <g clipPath={`url(#${clip})`} fill="none" strokeWidth={3} strokeLinejoin="round">
        <polyline points={curves.battery} stroke={hue(0)} />
        <polyline points={curves.fuel} stroke={hue(1)} strokeDasharray="7 4" />
      </g>
      {stores
        .slice(0, 2)
        .map(
          ({ key, kg, color }) =>
            kg !== null && kg <= top && <circle key={key} cx={at} cy={y(kg)} r={4.5} fill={color} />,
        )}
      {[0, 500, 1000, 1500, 2000].map((km) => (
        <text
          key={km}
          x={chartX(km)}
          y={CHART.base + 17}
          fontSize={12}
          textAnchor={km === RANGE_KM[1] ? "end" : "middle"}
          className="fill-current"
        >
          {formatNumber(km, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 36} fontSize={13} textAnchor="end" className="fill-current">
        {p("range")}
      </text>
    </svg>
  );
}

/** What a kilogram of petrol and one of battery hold, pale, and what of it reaches the wheels, full, on one scale. */
export function KiloBars({ setup, shown }: { setup: Setup; shown: BatterycarFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const whole = 372;
  const kwh = (wh: number) => `${formatNumber(wh / 1000, 2, locale)}${NBSP}kWh`;
  const rows = [
    { key: "petrol", holds: shown.fuel_gives_wh / setup.engine, gives: shown.fuel_gives_wh, color: hue(1) },
    { key: "battery", holds: setup.battery_wh_kg, gives: shown.battery_gives_wh, color: hue(0) },
  ];
  const most = Math.max(...rows.map(({ holds }) => holds));
  return (
    <svg
      viewBox="0 0 400 150"
      role="img"
      aria-label={t("experiments.batterycar.view_kilo")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, holds, gives, color }, k) => (
        <g key={key} transform={`translate(14 ${70 * k})`}>
          <text x={0} y={22} fontSize={14} fontWeight={600} className="fill-current">
            {t(`experiments.batterycar.kilo.${key}`, { energy: kwh(holds) })}
          </text>
          <text x={0} y={40} fontSize={13} className="fill-current">
            {t("experiments.batterycar.kilo.wheels", { energy: kwh(gives) })}
          </text>
          <rect x={0} y={47} width={(whole * holds) / most} height={16} fill={color} fillOpacity={0.3} />
          <rect x={0} y={47} width={(whole * gives) / most} height={16} fill={color} />
        </g>
      ))}
    </svg>
  );
}
