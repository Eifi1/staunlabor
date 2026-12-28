/**
 * The drawings of the page of why ice cream is creamy: `IceCreamView`, `GrowthChart` and `HourView`.
 *
 * Apart from `icecream-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `icecream-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/icecream.ts`); the
 * crystals under the microscope stand to scale, and only their places and the spread of their sizes are the picture's own
 * (`icecream-crystals.ts`), as are the bubbles in the litre's air.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { crystalsIn, WINDOW_UM } from "./icecream-crystals";
import {
  COLD_C,
  DAYS,
  FELT_UM,
  figures,
  MEASURED,
  MEASURED_WARM_C,
  type IceCreamFigures,
  type Setup,
} from "./simulate/icecream";
import { STAGE, VIEW_FRAME } from "./stage";

const ICE_FILL = "rgb(196,226,244)";
const ICE_INK = "rgb(70,104,130)";
const REST_FILL = "rgb(238,208,146)";
const AIR_FILL = "var(--bg-surface-2)";

const VIEW = { width: 360, height: 316 } as const;
/** The litre: a block seen from the front. */
const LITRE = { x: 14, y: 32, width: 92, height: 184 } as const;
/** The square under the microscope: 0.4 mm on 184 px. */
const SCOPE = { x: 162, y: 32, side: 184 } as const;
const PX_UM = SCOPE.side / WINDOW_UM;
/** The rows that name the parts: the first one's middle and their step. */
const ROWS = { x: 14, y: 254, step: 20 } as const;
/** Where the air's bubbles are drawn, as shares of the litre's width and of the air's height. */
const BUBBLES = [
  [0.14, 0.2, 5],
  [0.42, 0.34, 7],
  [0.72, 0.18, 6],
  [0.88, 0.52, 5],
  [0.2, 0.7, 7],
  [0.56, 0.74, 5],
  [0.8, 0.84, 4],
] as const;

/** A litre cut into its parts, one above the other: air, ice, and what stays liquid with the fat in it. */
function Litre({ shown }: { shown: IceCreamFigures }) {
  const { x, y, width, height } = LITRE;
  const air = height * shown.air;
  const ice = height * shown.ice;
  return (
    <g>
      <rect x={x} y={y} width={width} height={air} fill={AIR_FILL} data-testid="air" />
      {BUBBLES.map(([across, down, r]) => (
        <circle
          key={across}
          cx={x + width * across}
          cy={y + air * down}
          r={Math.min(r, air / 5)}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.6}
        />
      ))}
      <rect x={x} y={y + air} width={width} height={ice} fill={ICE_FILL} />
      <rect x={x} y={y + air + ice} width={width} height={height - air - ice} fill={REST_FILL} />
      <path d={`M${x},${y + air} H${x + width} M${x},${y + air + ice} H${x + width}`} stroke={ICE_INK} />
      <rect x={x} y={y} width={width} height={height} fill="none" stroke="currentColor" strokeWidth={2} />
      <path
        d={`M${x + width},${y + air} L${SCOPE.x},${SCOPE.y} M${x + width},${y + height} L${SCOPE.x},${SCOPE.y + SCOPE.side}`}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="3 3"
      />
    </g>
  );
}

/** What lies between the air bubbles, much enlarged: crystals of ice in what stays liquid. */
function Microscope({ setup, shown }: { setup: Setup; shown: IceCreamFigures }) {
  const clip = useId();
  // Their number is the cold ice cream's: what melts in the warm hours makes the crystals smaller, not fewer.
  const cold = figures({ ...setup, days: 0 });
  const crystals = crystalsIn(cold.ice / (cold.ice + cold.rest), shown.cold_um, shown.size_um);
  const { x, y, side } = SCOPE;
  return (
    <g>
      <clipPath id={clip}>
        <rect x={x} y={y} width={side} height={side} />
      </clipPath>
      <rect x={x} y={y} width={side} height={side} fill={REST_FILL} />
      <g clipPath={`url(#${clip})`} data-testid="crystals">
        {crystals.map((crystal, i) => (
          <circle
            key={i}
            cx={x + PX_UM * crystal.x}
            cy={y + PX_UM * crystal.y}
            r={PX_UM * crystal.r}
            fill={ICE_FILL}
            stroke={ICE_INK}
          />
        ))}
      </g>
      <rect x={x} y={y} width={side} height={side} fill="none" stroke="currentColor" strokeWidth={2} />
    </g>
  );
}

/** A litre of the ice cream, the crystals in it much enlarged, the temperature and what each part fills. */
export function IceCreamView({ setup, shown }: { setup: Setup; shown: IceCreamFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.icecream.scene.${key}`, values);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const rows = [
    { key: "air", fill: AIR_FILL, share: shown.air },
    { key: "ice", fill: ICE_FILL, share: shown.ice },
    { key: "rest", fill: REST_FILL, share: shown.rest },
  ];
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.icecream.view_tub")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={LITRE.x + LITRE.width / 2} y={21} fontSize={13} textAnchor="middle" className="fill-current">
        {s("litre")}
      </text>
      <text x={SCOPE.x + SCOPE.side / 2} y={21} fontSize={13} textAnchor="middle" className="fill-current">
        {s("window", { side: n(WINDOW_UM / 1000, 1) })}
      </text>
      <Litre shown={shown} />
      <Microscope setup={setup} shown={shown} />
      <text x={ROWS.x} y={ROWS.y - 15} fontSize={14} fontWeight={600} className="fill-current">
        {s("temperature", { celsius: n(shown.temperature_c, 1) })}
      </text>
      {rows.map(({ key, fill, share }, i) => (
        <g key={key}>
          <rect x={ROWS.x} y={ROWS.y - 6 + ROWS.step * i} width={18} height={12} fill={fill} stroke="currentColor" />
          <text x={ROWS.x + 26} y={ROWS.y + 5 + ROWS.step * i} fontSize={13} className="fill-current">
            {s(key, { share: n(100 * share, 0) })}
          </text>
        </g>
      ))}
    </svg>
  );
}

const CHART = { width: 360, height: 300, left: 40, right: 346, top: 94, foot: 250, most: 160 } as const;
const WARM_HUE = 1;
const COLD_HUE = 0;
const chartX = (days: number) => CHART.left + ((CHART.right - CHART.left) * days) / DAYS[1];
const chartY = (um: number) => CHART.foot - ((CHART.foot - CHART.top) * um) / CHART.most;
const line = (sizes: readonly number[]) =>
  sizes.map((um, day) => `${chartX(day).toFixed(1)},${chartY(um).toFixed(1)}`).join(" ");

/** The crystals' size over four weeks: with the warm hours the reader set and without any, and what was measured where it was the same. */
export function GrowthChart({ setup, shown }: { setup: Setup; shown: IceCreamFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const w = (key: string, values?: Record<string, string>) => t(`experiments.icecream.chart.${key}`, values);
  // The dots belong to one start and one warmth only: beside another setting they would mislead.
  const measured = setup.start_um === MEASURED[0][1] && setup.warm_c === MEASURED_WARM_C;
  const legend = [
    { key: "warm", text: w("warm", { celsius: n(setup.warm_c, 1) }), hue: WARM_HUE, width: 3.5, dash: undefined },
    { key: "steady", text: w("steady", { celsius: n(COLD_C) }), hue: COLD_HUE, width: 2, dash: "6 4" },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.icecream.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {legend.map(({ key, text, hue: colour, width, dash }, i) => (
        <g key={key}>
          <line
            x1={12}
            y1={14 + 19 * i}
            x2={40}
            y2={14 + 19 * i}
            stroke={hue(colour)}
            strokeWidth={width}
            strokeDasharray={dash}
          />
          <text x={48} y={18 + 19 * i} fontSize={13} className="fill-current">
            {text}
          </text>
        </g>
      ))}
      {measured && (
        <g>
          <circle cx={26} cy={52} r={4.5} fill="none" stroke="currentColor" strokeWidth={2} />
          <text x={48} y={56} fontSize={13} className="fill-current">
            {w("measured")}
          </text>
        </g>
      )}
      <text x={8} y={78} fontSize={13} className="fill-current">
        {w("axis_y")}
      </text>
      {[0, FELT_UM, 100, 150].map((um) => (
        <g key={um}>
          <line
            x1={CHART.left}
            y1={chartY(um)}
            x2={CHART.right}
            y2={chartY(um)}
            stroke="currentColor"
            strokeOpacity={um === 0 || um === FELT_UM ? 1 : 0.25}
          />
          <text x={CHART.left - 6} y={chartY(um) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {n(um)}
          </text>
        </g>
      ))}
      <line
        x1={chartX(setup.days)}
        y1={CHART.top}
        x2={chartX(setup.days)}
        y2={CHART.foot}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <polyline points={line(shown.steady)} fill="none" stroke={hue(COLD_HUE)} strokeWidth={2} strokeDasharray="6 4" />
      <polyline points={line(shown.course)} fill="none" stroke={hue(WARM_HUE)} strokeWidth={3.5} />
      {measured &&
        MEASURED.map(([days, um]) => (
          <circle
            key={days}
            cx={chartX(days)}
            cy={chartY(um)}
            r={4.5}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            data-testid="measured"
          />
        ))}
      <circle cx={chartX(setup.days)} cy={chartY(shown.cold_um)} r={4.5} fill={hue(WARM_HUE)} />
      {[0, 7, 14, 21, 28].map((day) => (
        <text key={day} x={chartX(day)} y={CHART.foot + 17} fontSize={13} textAnchor="middle" className="fill-current">
          {n(day)}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 12}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {w("axis_x")}
      </text>
    </svg>
  );
}

const HOUR = { width: 360, height: 158, left: 78, long: 226, top: 12, step: 28, tall: 18 } as const;
/** The temperatures whose hours are weighed against the freezer's, °C. */
const WEIGHED = [-15, -12, -10, -8, -5] as const;

/** How many hours at −15 °C one hour at a warmer temperature counts for, as bars from naught. */
export function HourView({ page }: { page: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const hours = WEIGHED.map((warm_c) => figures({ ...page, warm_c }).warm_hour);
  const most = Math.max(...hours);
  return (
    <svg
      viewBox={`0 0 ${HOUR.width} ${HOUR.height}`}
      role="img"
      aria-label={t("experiments.icecream.view_hour")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {hours.map((value, i) => {
        const y = HOUR.top + HOUR.step * i;
        const long = (HOUR.long * value) / most;
        return (
          <g key={WEIGHED[i]}>
            <text x={HOUR.left - 8} y={y + 14} fontSize={13} textAnchor="end" className="fill-current">
              {`${formatNumber(WEIGHED[i], 0, locale)}\u00a0°C`}
            </text>
            <rect x={HOUR.left} y={y} width={long} height={HOUR.tall} fill={hue(WARM_HUE)} />
            <text x={HOUR.left + long + 6} y={y + 14} fontSize={13} fontWeight={600} className="fill-current">
              {`${formatNumber(value, value < 10 ? 1 : 0, locale)}\u00a0h`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
