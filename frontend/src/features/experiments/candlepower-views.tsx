/**
 * The drawings of the light-bulb person's page: `DayView` and `HallView`.
 *
 * Apart from `candlepower-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `candlepower-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/candlepower.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BULB_W, blocks, figures, type Activity, type Setup } from "./simulate/candlepower";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** A bulb's light, the same in the light and the dark appearance. */
const GLOW = "#facc15";

/** The time of day as a clock shows it, the minute that has begun. */
export function clockText(hour: number): string {
  const minutes = Math.floor(hour * 60 + 1e-6);
  const two = (n: number) => String(n).padStart(2, "0");
  return `${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`;
}

const LINE = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
const LIMB = { ...LINE, stroke: "var(--text-primary)", strokeWidth: 7 } as const;

/** What the person does, drawn: the head's place, the body and its limbs, and what stands around it, on a floor at 130. */
const POSES: Readonly<Record<Activity, { head: readonly [number, number]; body: string; around: string }>> = {
  sleep: { head: [36, 106], body: "M52,109 H112", around: "M20,130 V94 M20,118 H126 M126,130 V108" },
  still: { head: [50, 64], body: "M50,80 V104 H76 V126", around: "M36,130 V78 M36,113 H66 V130" },
  desk: {
    head: [50, 64],
    body: "M50,80 V104 H76 V126 M50,85 L68,96 L86,90",
    around: "M36,130 V78 M36,113 H66 V130 M84,98 H128 M122,98 V130 M98,98 L106,78",
  },
  house: {
    head: [58, 44],
    body: "M58,60 V92 L50,126 M58,92 L68,126 M58,66 L82,80",
    around: "M94,48 L84,116 M74,130 L84,116 L96,130 Z",
  },
  walk: {
    head: [68, 44],
    body: "M67,60 L65,92 L80,108 L82,126 M65,92 L56,110 L42,124 M67,66 L82,82 M67,66 L52,82",
    around: "",
  },
  run: {
    head: [82, 46],
    body: "M76,61 L66,90 L88,98 L82,120 M66,90 L54,108 L34,102 M75,66 L88,82 L100,72 M75,66 L58,76 L50,62",
    around: "",
  },
};

function Person({ what }: { what: Activity }) {
  const { head, body, around } = POSES[what];
  return (
    <g data-testid="person" data-doing={what}>
      <path d="M14,130 H134" {...LINE} strokeOpacity={0.4} />
      {around && <path d={around} {...LINE} />}
      <path d={body} {...LIMB} />
      <circle cx={head[0]} cy={head[1]} r={9} fill="var(--text-primary)" />
    </g>
  );
}

/** Two rows of four bulbs: enough for the strongest day the sliders allow, 767 W. */
const BULBS = { rows: 2, across: 4, left: 178, gap: 46, top: 50, down: 44, r: 13 } as const;

/** One bulb, dimmed to the part of its power that is still needed. */
function Bulb({ x, y, lit }: { x: number; y: number; lit: number }) {
  return (
    <g>
      <circle
        data-testid="bulb"
        cx={x}
        cy={y}
        r={BULBS.r}
        fill={GLOW}
        fillOpacity={lit}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <path d={`M${x - 5},${y + 14} h10 M${x - 5},${y + 17.5} h10 M${x - 3},${y + 21} h6`} {...LINE} />
    </g>
  );
}

/** The day in the drawing's own units: hours along, watts up. */
const DAY = { width: 360, height: 304, left: 52, right: 344, top: 166, base: 262 } as const;
const HOURS = [0, 6, 12, 18, 24] as const;
const along = (hour: number) => DAY.left + (hour / 24) * (DAY.right - DAY.left);

/** The day's power, hour by hour; strong what is past, pale what is to come. */
function DayChart({ setup, mean }: { setup: Setup; mean: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const day = blocks(setup);
  const most = Math.max(200, 100 * Math.ceil(Math.max(...day.map((b) => b.watts)) / 100));
  const up = (watts: number) => DAY.base - (watts / most) * (DAY.base - DAY.top);
  const now = along(setup.hour);
  return (
    <g fontSize={12} className="fill-current">
      {day.map((b) => {
        const [x, y] = [along(b.from_h), up(b.watts)];
        const past = Math.max(0, Math.min(now, along(b.to_h)) - x);
        return (
          <g key={b.from_h} fill={hue(0)}>
            <rect x={x} y={y} width={along(b.to_h) - x} height={DAY.base - y} fillOpacity={0.25} />
            <rect x={x} y={y} width={past} height={DAY.base - y} />
          </g>
        );
      })}
      {[0, BULB_W, most].map((watts) => (
        <g key={watts}>
          <path d={`M${DAY.left},${up(watts)} H${DAY.right}`} stroke="currentColor" strokeOpacity={0.5} />
          <text x={DAY.left - 6} y={up(watts) + 4} textAnchor="end">
            {`${formatNumber(watts, 0, locale)}${NBSP}W`}
          </text>
        </g>
      ))}
      <path
        data-testid="mean"
        d={`M${DAY.left},${up(mean)} H${DAY.right}`}
        stroke="var(--text-primary)"
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <path data-testid="now" d={`M${now},${DAY.top - 6} V${DAY.base}`} stroke="var(--text-primary)" strokeWidth={2} />
      {HOURS.map((hour) => (
        <text key={hour} x={along(hour)} y={DAY.base + 16} textAnchor="middle">
          {hour}
        </text>
      ))}
      <text x={(DAY.left + DAY.right) / 2} y={DAY.base + 34} textAnchor="middle">
        {t("experiments.candlepower.scene.hours")}
      </text>
    </g>
  );
}

/** What the person does at this hour, the bulbs that need as much, and the whole day below. */
export function DayView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = figures(setup);
  const what = t(`experiments.candlepower.activities.${shown.now}`);
  return (
    <svg
      viewBox={`0 0 ${DAY.width} ${DAY.height}`}
      role="img"
      aria-label={t("experiments.candlepower.view_day")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={16} y={22} fontSize={14} className="fill-current">
        {`${clockText(setup.hour)}, ${what}`}
      </text>
      <text x={DAY.right} y={22} fontSize={16} fontWeight={600} textAnchor="end" fill="var(--text-primary)">
        {`${formatNumber(shown.now_w, 0, locale)}${NBSP}W`}
      </text>
      <Person what={shown.now} />
      {Array.from({ length: BULBS.rows * BULBS.across }, (_, k) => (
        <Bulb
          key={k}
          x={BULBS.left + (k % BULBS.across) * BULBS.gap}
          y={BULBS.top + Math.floor(k / BULBS.across) * BULBS.down}
          lit={Math.min(1, Math.max(0, shown.bulbs - k))}
        />
      ))}
      <text x={BULBS.left + 1.5 * BULBS.gap} y={138} fontSize={13} textAnchor="middle" className="fill-current">
        {`${formatNumber(shown.bulbs, 1, locale)} × ${formatNumber(BULB_W, 0, locale)}${NBSP}W`}
      </text>
      <DayChart setup={setup} mean={shown.mean_w} />
    </svg>
  );
}

/** The hall in its own units: 40 people in a row, ten rows at most; below them the heaters, 30 at most. */
const HALL = { width: 360, height: 162, across: 40, left: 20, top: 38, gap: 8.2, heaters: 124 } as const;

/** Everybody in the hall as a dot, and as many fan heaters as give the same heat. */
export function HallView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(setup);
  const s = (key: string, values: Record<string, string>) => t(`experiments.candlepower.scene.${key}`, values);
  return (
    <svg
      viewBox={`0 0 ${HALL.width} ${HALL.height}`}
      role="img"
      aria-label={t("experiments.candlepower.view_hall")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={16} y={22} fontSize={14} className="fill-current">
        {s("people", { people: formatNumber(setup.people, 0, locale) })}
      </text>
      <text x={344} y={22} fontSize={16} fontWeight={600} textAnchor="end" fill="var(--text-primary)">
        {`${formatNumber(shown.hall_kw, 1, locale)}${NBSP}kW`}
      </text>
      {Array.from({ length: setup.people }, (_, k) => (
        <circle
          key={k}
          data-testid="guest"
          cx={HALL.left + (k % HALL.across) * HALL.gap}
          cy={HALL.top + Math.floor(k / HALL.across) * HALL.gap}
          r={3}
          fill={hue(0)}
        />
      ))}
      {Array.from({ length: Math.ceil(shown.heaters) }, (_, k) => (
        <rect
          key={k}
          data-testid="heater"
          x={16 + k * 11}
          y={HALL.heaters}
          width={8}
          height={14}
          rx={1.5}
          fill={GLOW}
          fillOpacity={Math.min(1, shown.heaters - k)}
          stroke="currentColor"
        />
      ))}
      <text x={16} y={HALL.heaters + 30} fontSize={13} className="fill-current">
        {s("heaters", { heaters: formatNumber(shown.heaters, 1, locale) })}
      </text>
    </svg>
  );
}
