/**
 * The drawings of the butterfly's wing: `WingsView`, the two weathers' paths on Lorenz's butterfly; `TimeView`, how strongly each turns
 * over, from the start to now; `PrecisionView`, when starts that differ in one digit part; `ClimateView`, how often each strength
 * comes in the long run. The page holds the state, `butterflyeffect-sections.tsx` the text.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BIN,
  DURATION,
  REACH,
  STEPS,
  climate,
  growthRate,
  precision,
  type Climate,
  type Pair,
  type State,
  type WingFigures,
} from "./simulate/butterflyeffect";
import { STAGE, VIEW_FRAME } from "./stage";

/** The two weathers' colours. */
const HUES = { first: 0, twin: 1 } as const;
const LABEL = 13;

function useName() {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.butterflyeffect.chart.${key}`);
}

/** The butterfly's sheet: 7.5 to a unit across and 5.4 up, the height from naught to 50. */
const WINGS = { width: 360, height: 312, middle: 180, base: 282, x: 7.5, z: 5.4 } as const;
/** The bright end of each path, in steps, and how many steps lie between two points of a line. */
const TAIL = 300;
const EVERY = 3;
const wingX = (x: number) => WINGS.middle + WINGS.x * x;
const wingY = (z: number) => WINGS.base - WINGS.z * z;

/** A path's stretch as the points of a line; its last state is always among them. */
function line(path: State[], from: number, to: number, place: (s: State, i: number) => string): string {
  const points: string[] = [];
  for (let i = from; i < to; i += EVERY) points.push(place(path[i], i));
  points.push(place(path[to], to));
  return points.join(" ");
}

export function WingsView({ seen, shown, t: now }: { seen: Pair; shown: WingFigures; t: number }) {
  const { t } = useTranslation();
  const name = useName();
  const hue = useChartHue();
  const at = Math.floor(now * STEPS + 0.5);
  const place = ([x, , z]: State) => `${wingX(x).toFixed(1)},${wingY(z).toFixed(1)}`;
  // The twin below, so that one path is seen as long as they agree.
  const paths = [
    { key: "twin", path: seen.twin, colour: hue(HUES.twin), radius: 7 },
    { key: "first", path: seen.first, colour: hue(HUES.first), radius: 4.5 },
  ];
  return (
    <svg
      viewBox={`0 0 ${WINGS.width} ${WINGS.height}`}
      role="img"
      aria-label={t("experiments.butterflyeffect.view_wings")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={12} x2={WINGS.width - 12} y1={WINGS.base} y2={WINGS.base} stroke="currentColor" strokeOpacity={0.5} />
      <line
        x1={WINGS.middle}
        x2={WINGS.middle}
        y1={12}
        y2={WINGS.base}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="3 4"
      />
      <g fill="none" strokeLinejoin="round">
        {paths.map(({ key, path, colour }) => (
          <polyline key={key} points={line(path, 0, at, place)} stroke={colour} strokeWidth={1} strokeOpacity={0.35} />
        ))}
        {paths.map(({ key, path, colour }) => (
          <polyline
            key={key}
            points={line(path, Math.max(0, at - TAIL), at, place)}
            stroke={colour}
            strokeWidth={2.5}
          />
        ))}
        {[-1, 1].map((side) => (
          <circle
            key={side}
            cx={wingX(side * shown.middle)}
            cy={wingY(shown.heat - 1)}
            r={5}
            stroke="currentColor"
            strokeWidth={2}
          />
        ))}
      </g>
      {paths.map(({ key, path, colour, radius }) => (
        <circle
          key={key}
          cx={wingX(path[at][0])}
          cy={wingY(path[at][2])}
          r={radius}
          fill={colour}
          stroke="var(--bg-surface)"
          strokeWidth={1.5}
        />
      ))}
      <circle cx={16} cy={14} r={4.5} fill={hue(HUES.first)} />
      <circle cx={WINGS.width - 16} cy={14} r={4.5} fill={hue(HUES.twin)} />
      <g fontSize={LABEL} className="fill-current">
        <text x={26} y={18}>
          {name("first")}
        </text>
        <text x={WINGS.width - 26} y={18} textAnchor="end">
          {name("twin")}
        </text>
        <text x={12} y={WINGS.height - 9}>{`← ${name("left")}`}</text>
        <text x={WINGS.width - 12} y={WINGS.height - 9} textAnchor="end">{`${name("right")} →`}</text>
      </g>
    </svg>
  );
}

/** The time line: 6 to a unit of time, 3.3 to one of the turning over. */
const TIME = { width: 360, height: 196, left: 42, right: 342, middle: 96, x: 6, y: 3.3 } as const;
const timeX = (t: number) => TIME.left + TIME.x * t;

export function TimeView({ seen, t: now }: { seen: Pair; t: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const name = useName();
  const hue = useChartHue();
  const at = Math.floor(now * STEPS + 0.5);
  const place = ([x]: State, i: number) => `${timeX(i / STEPS).toFixed(1)},${(TIME.middle - TIME.y * x).toFixed(1)}`;
  const parted = seen.parted !== null && seen.parted <= now ? seen.parted : null;
  return (
    <svg
      viewBox={`0 0 ${TIME.width} ${TIME.height}`}
      role="img"
      aria-label={t("experiments.butterflyeffect.view_time")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${TIME.left},26 V166 M${TIME.left},${TIME.middle} H${TIME.right}`}
        stroke="currentColor"
        strokeOpacity={0.5}
        fill="none"
      />
      {parted !== null && (
        <rect
          x={timeX(parted)}
          y={26}
          width={TIME.right - timeX(parted)}
          height={140}
          fill="currentColor"
          fillOpacity={0.12}
        />
      )}
      <g fill="none" strokeLinejoin="round">
        <polyline points={line(seen.twin, 0, at, place)} stroke={hue(HUES.twin)} strokeWidth={3} />
        <polyline points={line(seen.first, 0, at, place)} stroke={hue(HUES.first)} strokeWidth={1.5} />
      </g>
      <g fontSize={LABEL} className="fill-current">
        <text x={8} y={17}>
          {name("turning")}
        </text>
        <text x={TIME.right} y={TIME.height - 3} textAnchor="end">
          {name("time")}
        </text>
        {[-20, 0, 20].map((x) => (
          <text key={x} x={TIME.left - 6} y={TIME.middle - TIME.y * x + 4} textAnchor="end">
            {formatNumber(x, 0, locale)}
          </text>
        ))}
        {[0, 10, 20, 30, 40, 50].map((unit) => (
          <text key={unit} x={timeX(unit)} y={179} textAnchor="middle">
            {formatNumber(unit, 0, locale)}
          </text>
        ))}
      </g>
    </svg>
  );
}

/** The chart of the digits: 25 to a digit, 4.6 to a unit of time. */
const DIGIT = { width: 360, height: 268, left: 42, right: 346, base: 222, x: 25, y: 4.6 } as const;
const digitX = (digit: number) => DIGIT.left + DIGIT.x * (digit - 0.4);
const digitY = (t: number) => DIGIT.base - DIGIT.y * t;
/** The straight line the growth rate asks for, laid through the middle of the dots. */
function predicted(rows: readonly { digit: number; mean: number }[]) {
  const each = Math.LN10 / growthRate();
  const [first, last] = [rows[0].digit, rows[rows.length - 1].digit];
  const middle = rows.reduce((sum, row) => sum + row.mean, 0) / rows.length;
  const at = (digit: number) => middle + each * (digit - (first + last) / 2);
  return { x1: digitX(first), y1: digitY(at(first)), x2: digitX(last), y2: digitY(at(last)) };
}
/** The digits whose mean is written beside its dot. */
const NAMED = [3, 12];

export function PrecisionView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const name = useName();
  const hue = useChartHue();
  const rows = useMemo(() => precision(), []);
  const straight = useMemo(() => predicted(rows), [rows]);
  return (
    <svg
      viewBox={`0 0 ${DIGIT.width} ${DIGIT.height}`}
      role="img"
      aria-label={t("experiments.butterflyeffect.view_precision")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${DIGIT.left},${digitY(41)} V${DIGIT.base} H${DIGIT.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      {rows.map(({ digit, mean, least, most }) => (
        <g key={digit}>
          <line
            x1={digitX(digit)}
            x2={digitX(digit)}
            y1={digitY(least)}
            y2={digitY(most)}
            stroke={hue(HUES.first)}
            strokeOpacity={0.45}
            strokeWidth={7}
            strokeLinecap="round"
          />
          <circle cx={digitX(digit)} cy={digitY(mean)} r={4.5} fill={hue(HUES.first)} />
          {NAMED.includes(digit) && (
            <text
              x={digitX(digit) - 7}
              y={digitY(mean) - 6}
              textAnchor="end"
              fontSize={LABEL}
              fontWeight={600}
              className="fill-current"
            >
              {formatNumber(mean, 0, locale)}
            </text>
          )}
        </g>
      ))}
      <line {...straight} stroke="currentColor" strokeWidth={1.5} strokeDasharray="5 4" />
      <g fontSize={LABEL} className="fill-current">
        <text x={8} y={17}>
          {name("until")}
        </text>
        {[0, 10, 20, 30, 40].map((unit) => (
          <text key={unit} x={DIGIT.left - 6} y={digitY(unit) + 4} textAnchor="end">
            {formatNumber(unit, 0, locale)}
          </text>
        ))}
        {rows.map(({ digit }) => (
          <text key={digit} x={digitX(digit)} y={DIGIT.base + 17} textAnchor="middle">
            {formatNumber(digit, 0, locale)}
          </text>
        ))}
        <text x={DIGIT.right} y={DIGIT.height - 9} textAnchor="end">
          {name("digit")}
        </text>
      </g>
    </svg>
  );
}

/** The long run's histogram: 7.5 to a unit of the turning over, 14.5 to a per cent of the time. */
const LONG = { width: 360, height: 250, middle: 192, base: 204, x: 7.5, y: 14.5 } as const;
const longX = (x: number) => LONG.middle + LONG.x * x;
const longY = (percent: number) => LONG.base - LONG.y * percent;

/** The outline of the bars. */
function outline({ shares }: Climate): string {
  const steps = shares.map((share, k) => `V${longY(share).toFixed(1)} H${longX(-REACH + BIN * (k + 1))}`);
  return `M${longX(-REACH)},${LONG.base} ${steps.join(" ")} V${LONG.base}`;
}

export function ClimateView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const name = useName();
  const hue = useChartHue();
  const [first, twin] = useMemo(() => climate(), []);
  return (
    <svg
      viewBox={`0 0 ${LONG.width} ${LONG.height}`}
      role="img"
      aria-label={t("experiments.butterflyeffect.view_climate")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={outline(twin)} fill={hue(HUES.twin)} fillOpacity={0.2} stroke={hue(HUES.twin)} strokeWidth={3} />
      <path d={outline(first)} fill="none" stroke={hue(HUES.first)} strokeWidth={1.5} />
      <line
        x1={longX(-REACH)}
        x2={longX(REACH)}
        y1={LONG.base}
        y2={LONG.base}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <g fontSize={LABEL} className="fill-current">
        <text x={8} y={17}>
          {name("share")}
        </text>
        {[0, 5, 10].map((percent) => (
          <text key={percent} x={longX(-REACH) - 6} y={longY(percent) + 4} textAnchor="end">
            {formatNumber(percent, 0, locale)}
          </text>
        ))}
        {[-20, -10, 0, 10, 20].map((x) => (
          <text key={x} x={longX(x)} y={LONG.base + 17} textAnchor="middle">
            {formatNumber(x, 0, locale)}
          </text>
        ))}
        <text x={LONG.width - 10} y={LONG.height - 8} textAnchor="end">
          {name("turning")}
        </text>
      </g>
    </svg>
  );
}
