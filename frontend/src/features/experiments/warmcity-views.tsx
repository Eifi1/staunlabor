/**
 * The drawings of the warm city's page: `SceneView`, `DayChart`, `CausesChart`, and how a moment of the day is read and written.
 *
 * Apart from `warmcity-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `warmcity-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/warmcity.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { heatColour } from "./egg-views";
import { ABOVE, STEPS, type Causes, type Day, type Setup, type WarmcityFigures } from "./simulate/warmcity";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

const degrees = (celsius: number, locale: string) => `${formatNumber(celsius, 1, locale)}${NBSP}°C`;

/** An hour of the day as a clock shows it. */
export const clock = (hour: number) => {
  const minutes = Math.round(hour * 60);
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
};

/** A day's curve at any hour, straight between its quarters; 24 o'clock is the next midnight. */
export function at(curve: readonly number[], hour: number): number {
  const place = (hour * STEPS) / 24;
  const k = Math.floor(place);
  const [here, next] = [curve[k % STEPS], curve[(k + 1) % STEPS]];
  return here + (place - k) * (next - here);
}

/** The scene in its own units: the sky's upper edge, the ground, the two places' middles, the street at its widest, the houses at
 *  their highest and how wide each is. */
const SCENE = {
  width: 400,
  height: 282,
  sky: 56,
  ground: 182,
  town: 100,
  meadow: 300,
  street: 56,
  highest: 96,
  house: 40,
} as const;
/** The surfaces' colours run from blue at the one temperature to red at the other, °C. */
const COLD_C = 5;
const HOT_C = 45;
const colourOf = (celsius: number) => heatColour((100 * (celsius - COLD_C)) / (HOT_C - COLD_C));

/** The sky from night to noon. */
function skyColour(height: number): string {
  const part = (night: number, noon: number) => Math.round(night + (noon - night) * Math.sqrt(height));
  return `rgb(${part(22, 158)},${part(30, 205)},${part(62, 240)})`;
}

/** The heat into the ground or out of it: the arrow points where it goes and is as wide as it is strong. */
function GroundArrow({ x, power }: { x: number; power: number }) {
  const hue = useChartHue();
  if (Math.abs(power) < 0.5) return null;
  const half = 2 + Math.min(560, Math.abs(power)) / 40;
  const d = `M${-half},-16 H${half} V4 H${half + 6} L0,16 L${-half - 6},4 H${-half} Z`;
  return (
    <path
      data-testid={power > 0 ? "in" : "out"}
      transform={`translate(${x} 210)${power > 0 ? "" : " scale(1 -1)"}`}
      d={d}
      fill={hue(power > 0 ? 0 : 1)}
    />
  );
}

/** The air's temperature over one place, its surfaces' and the heat in its ground below. */
function PlaceWords({ x, place, day, hour }: { x: number; place: "town" | "meadow"; day: Day; hour: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string> = {}) => t(`experiments.warmcity.scene.${key}`, values);
  const power = at(day.stored_w_m2, hour);
  const watts = `${formatNumber(Math.abs(power), 0, locale)}${NBSP}W/m²`;
  return (
    <g textAnchor="middle" className="fill-current">
      <text x={x} y={18} fontSize={14}>
        {s(place)}
      </text>
      <text x={x} y={44} fontSize={22} fontWeight={600}>
        {degrees(at(day.air_c, hour), locale)}
      </text>
      <text x={x} y={247} fontSize={13}>
        {s("surface", { celsius: degrees(at(day.surface_c, hour), locale) })}
      </text>
      <text x={x} y={269} fontSize={13}>
        {s(power > 0 ? "takes" : "gives", { watts })}
      </text>
    </g>
  );
}

/** A street between two houses and a meadow, their air's temperatures above and the heat in their ground below. */
export function SceneView({ setup, hour, shown }: { setup: Setup; hour: number; shown: WarmcityFigures }) {
  const { t } = useTranslation();
  const { sky, ground, town, meadow, house } = SCENE;
  const width = setup.walls > 0 ? Math.min(SCENE.street, SCENE.highest / setup.walls) : SCENE.street;
  const roof = ground - setup.walls * width;
  const [left, right] = [town - width / 2, town + width / 2];
  const day = ((hour % 24) - 6) / 12;
  const height = day > 0 && day < 1 ? Math.sin(Math.PI * day) : 0;
  const blades = Array.from({ length: 18 }, (_, k) => 208 + k * 10.6);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.warmcity.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={-SCENE.width} y={sky} width={3 * SCENE.width} height={ground - sky} fill={skyColour(height)} />
      {height > 0 ? (
        <circle data-testid="sun" cx={20 + 360 * day} cy={166 - 90 * height} r={9} fill="rgb(255,214,64)" />
      ) : (
        [30, 88, 150, 214, 262, 318, 372].map((x, k) => (
          <circle key={x} cx={x} cy={64 + ((k * 7) % 12)} r={1.4} fill="rgb(235,235,220)" />
        ))
      )}
      {setup.walls > 0 &&
        [left - house, right].map((x) => (
          <rect
            key={x}
            data-testid="house"
            x={x}
            y={roof}
            width={house}
            height={ground - roof}
            fill="rgb(150,142,134)"
          />
        ))}
      {blades.map((x) => (
        <path key={x} d={`M${x},${ground} l-2,-8 M${x},${ground} l2,-7`} stroke="rgb(74,140,62)" strokeWidth={1.6} />
      ))}
      <path
        d={`M${left},${roof} V${ground} H${right} V${roof}`}
        fill="none"
        stroke={colourOf(at(shown.town.surface_c, hour))}
        strokeWidth={6}
      />
      <path d={`M204,${ground} H396`} stroke={colourOf(at(shown.meadow.surface_c, hour))} strokeWidth={6} />
      <GroundArrow x={town} power={at(shown.town.stored_w_m2, hour)} />
      <GroundArrow x={meadow} power={at(shown.meadow.stored_w_m2, hour)} />
      <PlaceWords x={town} place="town" day={shown.town} hour={hour} />
      <PlaceWords x={meadow} place="meadow" day={shown.meadow} hour={hour} />
      <text x={200} y={18} fontSize={14} fontWeight={600} textAnchor="middle" className="fill-current">
        {clock(hour)}
      </text>
    </svg>
  );
}

/** The day's chart in its own units. */
const DAY = { width: 360, height: 268, left: 36, right: 344, top: 76, base: 222 } as const;
const STEP_C = 5;

/** The air between the houses, over the meadow and above the roofs through the day. */
export function DayChart({ hour, shown }: { hour: number; shown: WarmcityFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.warmcity.chart.${key}`);
  const curves = [
    { key: "town", curve: shown.town.air_c, colour: hue(1), wide: 3.5, dash: undefined },
    { key: "meadow", curve: shown.meadow.air_c, colour: hue(2), wide: 3.5, dash: undefined },
    { key: "above", curve: ABOVE, colour: "currentColor", wide: 1.5, dash: "5 4" },
  ];
  const all = curves.flatMap(({ curve }) => curve);
  const low = STEP_C * Math.floor(Math.min(...all) / STEP_C);
  const high = STEP_C * Math.ceil(Math.max(...all) / STEP_C);
  const x = (h: number) => DAY.left + (h / 24) * (DAY.right - DAY.left);
  const y = (celsius: number) => DAY.base - ((celsius - low) / (high - low)) * (DAY.base - DAY.top);
  const line = (curve: readonly number[]) =>
    Array.from({ length: STEPS + 1 }, (_, k) => (24 * k) / STEPS)
      .map((h, k) => `${k ? "L" : "M"}${x(h).toFixed(2)},${y(at(curve, h)).toFixed(2)}`)
      .join(" ");
  const ticks = Array.from({ length: Math.round((high - low) / STEP_C) + 1 }, (_, k) => low + k * STEP_C);
  return (
    <svg
      viewBox={`0 0 ${DAY.width} ${DAY.height}`}
      role="img"
      aria-label={t("experiments.warmcity.view_day")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {curves.map(({ key, curve, colour, wide, dash }, k) => (
        <g key={key}>
          <path d={`M10,${14 + 19 * k} h20`} stroke={colour} strokeWidth={wide} strokeDasharray={dash} />
          <text x={36} y={18 + 19 * k} fontSize={13} className="fill-current">
            {c(key)}
          </text>
          <path d={line(curve)} fill="none" stroke={colour} strokeWidth={wide} strokeDasharray={dash} />
        </g>
      ))}
      <path d={`M${DAY.left},${DAY.top} V${DAY.base} H${DAY.right}`} fill="none" stroke="currentColor" />
      {curves.slice(0, 2).map(({ key, curve, colour }) => (
        <circle key={key} cx={x(hour)} cy={y(at(curve, hour))} r={5} fill={colour} stroke="currentColor" />
      ))}
      {ticks.map((celsius) => (
        <text key={celsius} x={DAY.left - 9} y={y(celsius) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {formatNumber(celsius, 0, locale)}
        </text>
      ))}
      {[0, 6, 12, 18, 24].map((h) => (
        <text key={h} x={x(h)} y={DAY.base + 18} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(h, 0, locale)}
        </text>
      ))}
      <text x={DAY.right} y={DAY.base + 38} fontSize={13} textAnchor="end" className="fill-current">
        {c("hour")}
      </text>
    </svg>
  );
}

/** The causes' chart in its own units: the bars' room and a row's height. */
const BARS = { width: 360, left: 14, right: 288, row: 38 } as const;
/** The axis is never shorter than this, °C, or rounding would fill the chart. */
const LEAST_K = 1;

/** How much warmer midnight is with each of the town's properties alone, and with all of them. */
export function CausesChart({ alone, together }: { alone: Causes; together: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = [
    { key: "stone", value: alone.stone },
    { key: "dry", value: alone.dry },
    { key: "walls", value: alone.walls },
    { key: "dark", value: alone.dark },
    { key: "together", value: together },
  ];
  const values = rows.map(({ value }) => value);
  const low = Math.min(0, ...values);
  const high = Math.max(low + LEAST_K, ...values);
  const x = (k: number) => BARS.left + ((k - low) / (high - low)) * (BARS.right - BARS.left);
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${rows.length * BARS.row + 10}`}
      role="img"
      aria-label={t("experiments.warmcity.view_causes")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, value }, k) => (
        <g key={key} transform={`translate(0 ${k * BARS.row})`}>
          <text x={BARS.left} y={18} fontSize={13} className="fill-current">
            {t(`experiments.warmcity.causes.${key}`)}
          </text>
          <rect
            x={x(Math.min(0, value))}
            y={24}
            width={Math.abs(x(value) - x(0))}
            height={11}
            fill={hue(key === "together" ? 1 : 0)}
          />
          {/* The axis stands beside the bars only: drawn through, it cut the words above them. */}
          <path d={`M${x(0)},21 v17`} stroke="currentColor" />
          <text x={x(Math.max(0, value)) + 6} y={34} fontSize={13} fontWeight={600} className="fill-current">
            {degrees(value, locale)}
          </text>
        </g>
      ))}
    </svg>
  );
}
