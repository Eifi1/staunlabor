/**
 * The drawings of the page of the liquid that waits: `BeakersView`, `InsideChart`, `WarmthChart`, and a time as they
 * write it.
 *
 * Apart from `iodineclock-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `iodineclock-sections.tsx` the text below it, and this file the drawings. Every number drawn is the
 * port's (`simulate/iodineclock.ts`).
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  COLDEST_C,
  MEASURED,
  moment,
  REFERENCE,
  waitS,
  WARMEST_C,
  type Moment,
  type Setup,
} from "./simulate/iodineclock";
import { STAGE, VIEW_FRAME } from "./stage";

/** The helper, all iodine ever made and the iodine left over wear these hues. */
const HELPER_HUE = 1;
const MADE_HUE = 2;
const FREE_HUE = 0;

/** The clear liquid and the starch's blue: the liquid's own colours, alike in light and dark, as the glass before a
 *  white card. How dark a share of iodine looks is drawn, not computed: `DARK` mmol/l cover it to 63 %. */
const CLEAR = "#eaf2f6";
const BLUE = "#161d52";
const DARK = 0.06;

/** A time in the unit that suits it: seconds, minutes from ten minutes on. */
export function timeParts(seconds: number): { value: number; unit: string; digits: number } {
  const [value, unit] = seconds < 599.5 ? [seconds, "s"] : [seconds / 60, "min"];
  return { value, unit, digits: value < 9.95 ? 1 : 0 };
}

export function timeText(seconds: number, locale: string): string {
  const { value, unit, digits } = timeParts(seconds);
  return `${formatNumber(value, digits, locale)}\u00a0${unit}`;
}

const SCENE = { width: 360, height: 262, left: 92, right: 268 };
const GLASS = { half: 54, top: 44, liquid: 66, base: 162 };
const GAUGE = { top: 202, height: 10 };

/** One beaker: its liquid as blue as it is, when it turned, and how much helper is left under it. */
function Beaker({
  x,
  name,
  now,
  helper,
  turned,
}: {
  x: number;
  name: string;
  now: Moment;
  helper: number;
  turned: string;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { half, top, liquid, base } = GLASS;
  const left = helper > 0 ? now.thiosulfate / helper : 0;
  const water = { x: x - half, y: liquid, width: 2 * half, height: base - liquid, rx: 6 };
  return (
    <g textAnchor="middle" fontSize={12} className="fill-current">
      <text x={x} y={22} fontWeight={600}>
        {name}
      </text>
      <rect {...water} fill={CLEAR} />
      <rect {...water} fill={BLUE} fillOpacity={1 - Math.exp(-now.iodine / DARK)} />
      <path
        d={`M ${x - half - 6} ${top} L ${x - half} ${top + 6} V ${base - 6} Q ${x - half} ${base} ${x - half + 6} ${base} H ${x + half - 6} Q ${x + half} ${base} ${x + half} ${base - 6} V ${top + 6} L ${x + half + 6} ${top}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <text x={x} y={184} fontSize={14} fontWeight={600}>
        {turned}
      </text>
      <rect x={x - half} y={GAUGE.top} width={2 * half * left} height={GAUGE.height} fill={hue(HELPER_HUE)} />
      <rect
        x={x - half}
        y={GAUGE.top}
        width={2 * half}
        height={GAUGE.height}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <text x={x} y={GAUGE.top + 26}>
        {`${t("experiments.iodineclock.scene.helper")} ${formatNumber(100 * left, 0, locale)}\u00a0%`}
      </text>
    </g>
  );
}

/** Both beakers so long after pouring together, the clock between them. */
export function BeakersView({ setup, seconds }: { setup: Setup; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.iodineclock.${key}`);
  const beakers = [
    { key: "reference", x: SCENE.left, name: p("scene.reference"), of: REFERENCE },
    { key: "you", x: SCENE.right, name: p("scene.you"), of: setup },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={p("view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {beakers.map(({ key, x, name, of }) => {
        const wait = waitS(of);
        const turned = seconds >= wait ? `✓ ${timeText(wait, locale)}` : "";
        return <Beaker key={key} x={x} name={name} now={moment(of, seconds)} helper={of.thiosulfate} turned={turned} />;
      })}
      <text
        data-testid="clock"
        x={SCENE.width / 2}
        y={252}
        textAnchor="middle"
        fontSize={16}
        fontWeight={600}
        className="fill-current"
      >
        {timeText(seconds, locale)}
      </text>
    </svg>
  );
}

const CHART = { width: 360, height: 244, left: 44, right: 344, top: 34, base: 200 };

interface Mark {
  at: number;
  says: string;
}

/** A chart's axes with their marks and titles. */
function ChartFrame({
  label,
  across,
  up,
  acrossTitle,
  upTitle,
  children,
}: {
  label: string;
  across: Mark[];
  up: Mark[];
  acrossTitle: string;
  upTitle: string;
  children: ReactNode;
}) {
  const { left, right, top, base } = CHART;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={11} className="fill-current">
        {up.map(({ at, says }) => (
          <g key={says}>
            <line x1={left} y1={at} x2={right} y2={at} stroke="currentColor" strokeOpacity={0.15} />
            <text x={left - 5} y={at + 4} textAnchor="end">
              {says}
            </text>
          </g>
        ))}
        {across.map(({ at, says }) => (
          <g key={says}>
            <line x1={at} y1={base} x2={at} y2={base + 4} stroke="currentColor" />
            <text x={at} y={base + 16} textAnchor="middle">
              {says}
            </text>
          </g>
        ))}
        <text x={6} y={14}>
          {upTitle}
        </text>
        <text x={right} y={CHART.height - 8} textAnchor="end">
          {acrossTitle}
        </text>
      </g>
      {children}
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
    </svg>
  );
}

const points = (xs: readonly number[], at: (x: number) => readonly [number, number]) =>
  xs
    .map((x) =>
      at(x)
        .map((v) => v.toFixed(1))
        .join(","),
    )
    .join(" ");

/** The inside chart's ends: time, s, and amount, mmol/l. */
const INSIDE = { seconds: 200, most: 1.4, steps: 100 };
const INSIDE_TIMES = Array.from({ length: INSIDE.steps + 1 }, (_, i) => (INSIDE.seconds * i) / INSIDE.steps);
const insideX = (s: number) => CHART.left + ((CHART.right - CHART.left) * s) / INSIDE.seconds;
const insideY = (v: number) => CHART.base - ((CHART.base - CHART.top) * v) / INSIDE.most;

/** What goes on in the left beaker while nothing is seen: the helper falls, iodine is made all the time, none is left. */
export function InsideChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.iodineclock.inside.${key}`);
  const lines = useMemo(() => {
    const run = INSIDE_TIMES.map((s) => moment(REFERENCE, s));
    const line = (of: "thiosulfate" | "made" | "iodine") =>
      points([...run.keys()], (i) => [insideX(INSIDE_TIMES[i]), insideY(run[i][of])]);
    return { helper: line("thiosulfate"), made: line("made"), free: line("iodine") };
  }, []);
  const blue = insideX(waitS(REFERENCE));
  return (
    <ChartFrame
      label={t("experiments.iodineclock.view_inside")}
      across={[0, 50, 100, 150, 200].map((s) => ({ at: insideX(s), says: formatNumber(s, 0, locale) }))}
      up={[0, 0.5, 1].map((v) => ({ at: insideY(v), says: formatNumber(v, 1, locale) }))}
      acrossTitle={p("time")}
      upTitle={p("amount")}
    >
      <rect
        x={blue}
        y={CHART.top}
        width={CHART.right - blue}
        height={CHART.base - CHART.top}
        fill={hue(FREE_HUE)}
        fillOpacity={0.12}
      />
      <g fill="none" strokeWidth={2.6}>
        <polyline points={lines.made} stroke={hue(MADE_HUE)} strokeDasharray="6 4" />
        <polyline points={lines.helper} stroke={hue(HELPER_HUE)} />
        <polyline points={lines.free} stroke={hue(FREE_HUE)} />
      </g>
      <g fontSize={12} fontWeight={600} className="fill-current">
        <text x={(blue + CHART.right) / 2} y={CHART.top - 6} textAnchor="middle">
          {p("blue")}
        </text>
        <text x={insideX(30)} y={insideY(1.02)}>
          {p("helper")}
        </text>
        <text x={insideX(138)} y={insideY(1.02)} textAnchor="end">
          {p("made")}
        </text>
        <text x={CHART.right - 4} y={insideY(0.05)} textAnchor="end">
          {p("free")}
        </text>
      </g>
    </ChartFrame>
  );
}

/** The report's mixture whose waits were timed at four temperatures. */
const TIMED: Omit<Setup, "celsius"> = { iodide: 42.1, persulfate: 21.1, thiosulfate: 1.26 };
const WARMTH = { least: 30, most: 1000 };
const CELSIUS = Array.from({ length: 41 }, (_, i) => COLDEST_C + ((WARMEST_C - COLDEST_C) * i) / 40);
const warmX = (c: number) => CHART.left + ((CHART.right - CHART.left) * (c - COLDEST_C)) / (WARMEST_C - COLDEST_C);
const warmY = (s: number) =>
  CHART.base - ((CHART.base - CHART.top) * Math.log(s / WARMTH.least)) / Math.log(WARMTH.most / WARMTH.least);

/** The wait against the temperature: the model's line and the four times of the report. */
export function WarmthChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const line = useMemo(() => points(CELSIUS, (celsius) => [warmX(celsius), warmY(waitS({ ...TIMED, celsius }))]), []);
  return (
    <ChartFrame
      label={t("experiments.iodineclock.view_warmth")}
      across={[10, 20, 30, 40].map((c) => ({ at: warmX(c), says: formatNumber(c, 0, locale) }))}
      up={[30, 100, 300, 1000].map((s) => ({ at: warmY(s), says: formatNumber(s, 0, locale) }))}
      acrossTitle={t("experiments.iodineclock.warmth.celsius")}
      upTitle={t("experiments.iodineclock.warmth.wait")}
    >
      <polyline points={line} fill="none" stroke={hue(FREE_HUE)} strokeWidth={2.6} />
      {MEASURED.map(([kelvin, seconds]) => (
        <circle
          key={kelvin}
          cx={warmX(kelvin - 273.15)}
          cy={warmY(seconds)}
          r={5}
          fill={hue(HELPER_HUE)}
          stroke="currentColor"
        />
      ))}
    </ChartFrame>
  );
}
