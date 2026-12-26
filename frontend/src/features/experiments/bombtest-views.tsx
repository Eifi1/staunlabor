/**
 * The drawings of the test without touching: `ChainView`, the two rows with their splitters, the sensor and one photon on
 * its way, `TallyView`, how the photons ended, and `EfficiencyChart`, how many sensors are found before they go off.
 *
 * Apart from `bombtest-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `bombtest-sections.tsx` the text below it. Every number drawn is the port's (`simulate/bombtest.ts`). A
 * detector or the sensor lights once per photon, at most every 0.9 s (WCAG 2.3.1).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, SPLITTERS, type BombtestFigures, type Course, type End, type Fate } from "./simulate/bombtest";
import { STAGE, VIEW_FRAME } from "./stage";

const LIGHT_HUE = 4;
const GLASS_HUE = 0;
const ALARM_HUE = 3;

/** The source at the left, the splitters from `first` to `last`, the detectors at the right; two rows. */
const SCENE = { width: 400, height: 226, source: 14, first: 50, last: 316, detector: 366, upper: 74, lower: 160 };
/** A photon crosses the drawing in so many seconds, and what it did stands for so many more. */
const FLIGHT_S = 2.2;
export const REST_S = 0.9;
/** A row's line at the full share, and the photon's radius there. */
const FULL = { line: 10, radius: 10 };

const splitterX = (k: number, splitters: number) =>
  SCENE.first + ((k - 1) * (SCENE.last - SCENE.first)) / (splitters - 1);
const gapOf = (splitters: number) => (SCENE.last - SCENE.first) / (splitters - 1);

/** Where a photon of this fate ends in the drawing. */
function endX(fate: Fate, splitters: number): number {
  if (fate.end === "swallowed") return splitterX(fate.splitter, splitters) + 0.5 * gapOf(splitters);
  if (fate.end === "lost") return splitterX(fate.splitter, splitters) + 0.8 * gapOf(splitters);
  return SCENE.detector;
}

/** How long a photon of this fate flies, in seconds. */
export function flightSeconds(fate: Fate, splitters: number): number {
  return ((endX(fate, splitters) - SCENE.source) / (SCENE.detector - SCENE.source)) * FLIGHT_S;
}

/** The chance to find a photon still under way in the upper row, `x` along the drawing. */
function upperShare(way: Course, hasSensor: boolean, x: number): number {
  const splitters = way.passages.length + 1;
  const passed = x < SCENE.first ? 0 : Math.min(splitters, 1 + Math.floor((x - SCENE.first) / gapOf(splitters) + 1e-9));
  if (passed === 0) return 1;
  if (passed === splitters) return way.dark / (way.dark + way.bright);
  const { upper, lower } = way.passages[passed - 1];
  const behindSensor = hasSensor && x > splitterX(passed, splitters) + 0.5 * gapOf(splitters);
  return behindSensor ? 1 : upper / (upper + lower);
}

/** The photon: a dot in each row, as large as the chance to find it there; once it has ended, one dot at
 *  its detector, a ring round the sensor that swallowed it, or a dashed ring where it was lost. */
function Photon({ way, hasSensor, fate, seconds }: { way: Course; hasSensor: boolean; fate: Fate; seconds: number }) {
  const hue = useChartHue();
  const splitters = way.passages.length + 1;
  const stop = endX(fate, splitters);
  const x = Math.min(stop, SCENE.source + (seconds / FLIGHT_S) * (SCENE.detector - SCENE.source));
  const dot = (y: number, share: number) =>
    share > 1e-6 && (
      <circle
        cx={x}
        cy={y}
        r={FULL.radius * Math.sqrt(share)}
        fill={hue(LIGHT_HUE)}
        stroke="var(--text-primary)"
        strokeWidth={1}
      />
    );
  if (seconds < flightSeconds(fate, splitters)) {
    const upper = upperShare(way, hasSensor, x);
    return (
      <>
        {dot(SCENE.upper, upper)}
        {dot(SCENE.lower, 1 - upper)}
      </>
    );
  }
  if (fate.end === "lost") {
    const y = (SCENE.upper + SCENE.lower) / 2;
    return (
      <circle cx={x} cy={y} r={8} fill="none" stroke="var(--text-primary)" strokeWidth={2} strokeDasharray="3 3" />
    );
  }
  // Swallowed: a ring round the sensor, which is a hair's breadth among fifty splitters.
  if (fate.end === "swallowed")
    return <circle cx={x} cy={SCENE.lower} r={21} fill="none" stroke={hue(ALARM_HUE)} strokeWidth={3} />;
  return dot(fate.end === "dark" ? SCENE.upper : SCENE.lower, 1);
}

/** The rows, each line as wide as the share of all photons sent that is under way there. */
function Rows({ way, hasSensor }: { way: Course; hasSensor: boolean }) {
  const hue = useChartHue();
  const splitters = way.passages.length + 1;
  const gap = gapOf(splitters);
  const piece = (key: string, from: number, to: number, y: number, share: number) => (
    <line
      key={key}
      x1={from}
      x2={to}
      y1={y}
      y2={y}
      stroke={hue(LIGHT_HUE)}
      strokeOpacity={0.55}
      strokeWidth={FULL.line * share}
    />
  );
  return (
    <>
      <line
        x1={SCENE.source}
        x2={SCENE.detector}
        y1={SCENE.upper}
        y2={SCENE.upper}
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      <line
        x1={SCENE.first}
        x2={SCENE.detector}
        y1={SCENE.lower}
        y2={SCENE.lower}
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      {piece("in", SCENE.source, SCENE.first, SCENE.upper, 1)}
      {way.passages.map((passage, k) => {
        const from = splitterX(k + 1, splitters);
        return [
          piece(`upper-${k}`, from, from + gap, SCENE.upper, passage.upper),
          piece(`lower-${k}`, from, from + (hasSensor ? 0.5 : 1) * gap, SCENE.lower, passage.lower),
        ];
      })}
      {piece("dark", SCENE.last, SCENE.detector, SCENE.upper, way.dark)}
      {piece("bright", SCENE.last, SCENE.detector, SCENE.lower, way.bright)}
    </>
  );
}

/** The splitters between the rows, the sensor in the lower one, the detectors; one photon `seconds` after it set out. */
export function ChainView({
  way,
  hasSensor,
  fate,
  seconds,
}: {
  way: Course;
  hasSensor: boolean;
  fate: Fate;
  seconds: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const words = (key: string) => t(`experiments.bombtest.scene.${key}`);
  const splitters = way.passages.length + 1;
  const gap = gapOf(splitters);
  const glass = Math.min(8, 0.35 * gap);
  const sensor = Math.min(20, 0.5 * gap);
  const over = seconds >= flightSeconds(fate, splitters);
  const detector = (end: End, y: number) => (
    <path
      d={`M${SCENE.detector - 4},${y - 15} a15,15 0 0 1 0,30 z`}
      fill={over && fate.end === end ? hue(LIGHT_HUE) : "var(--bg-surface-2)"}
      stroke="var(--text-primary)"
      strokeWidth={2}
    />
  );
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.bombtest.view_chain")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Rows way={way} hasSensor={hasSensor} />
      {Array.from({ length: splitters }, (_, k) => (
        <rect
          key={k}
          x={splitterX(k + 1, splitters) - glass / 2}
          y={SCENE.upper - 18}
          width={glass}
          height={SCENE.lower - SCENE.upper + 36}
          fill={hue(GLASS_HUE)}
          fillOpacity={0.35}
          stroke={hue(GLASS_HUE)}
          strokeWidth={Math.min(1, glass / 3)}
        />
      ))}
      {hasSensor &&
        way.passages.map((_, k) => (
          <rect
            key={k}
            x={splitterX(k + 1, splitters) + 0.5 * gap - sensor / 2}
            y={SCENE.lower - 14}
            width={sensor}
            height={28}
            rx={Math.min(3, sensor / 4)}
            fill={over && fate.end === "swallowed" && fate.splitter === k + 1 ? hue(ALARM_HUE) : "var(--text-primary)"}
          />
        ))}
      {detector("dark", SCENE.upper)}
      {detector("bright", SCENE.lower)}
      <Photon way={way} hasSensor={hasSensor} fate={fate} seconds={seconds} />
      <text x={SCENE.width - 10} y={34} fontSize={14} textAnchor="end" className="fill-current">
        {words("dark")}
      </text>
      <text x={SCENE.width - 10} y={SCENE.height - 12} fontSize={14} textAnchor="end" className="fill-current">
        {words("bright")}
      </text>
      {hasSensor && (
        <text
          x={(SCENE.first + SCENE.last) / 2}
          y={SCENE.height - 12}
          fontSize={14}
          textAnchor="middle"
          className="fill-current"
        >
          {words("sensor")}
        </text>
      )}
    </svg>
  );
}

const ENDS: readonly End[] = ["dark", "bright", "swallowed", "lost"];
const TALLY = { width: 400, left: 12, right: 388, row: 44, top: 6, bar: 12 };

/** How the photons ended: a bar for each end that is possible, as long as its share, and a stroke where the model expects it. */
export function TallyView({
  counts,
  sent,
  expected,
}: {
  counts: Record<End, number>;
  sent: number;
  expected: BombtestFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const ends = ENDS.filter((end) => end === "dark" || expected[end] > 0);
  const long = TALLY.right - TALLY.left;
  const colour: Record<End, string> = {
    dark: hue(LIGHT_HUE),
    bright: hue(GLASS_HUE),
    swallowed: hue(ALARM_HUE),
    lost: "currentColor",
  };
  return (
    <svg
      viewBox={`0 0 ${TALLY.width} ${2 * TALLY.top + ends.length * TALLY.row}`}
      role="img"
      aria-label={t("experiments.bombtest.view_tally")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {ends.map((end, k) => {
        const y = TALLY.top + k * TALLY.row;
        const mark = TALLY.left + long * expected[end];
        return (
          <g key={end}>
            <text x={TALLY.left} y={y + 16} fontSize={14} className="fill-current">
              {t(`experiments.bombtest.ends.${end}`)}
            </text>
            <text x={TALLY.right} y={y + 16} fontSize={14} textAnchor="end" className="fill-current">
              {formatNumber(counts[end], 0, locale)}
            </text>
            <rect x={TALLY.left} y={y + 24} width={long} height={TALLY.bar} fill="currentColor" fillOpacity={0.12} />
            <rect
              x={TALLY.left}
              y={y + 24}
              width={sent > 0 ? (long * counts[end]) / sent : 0}
              height={TALLY.bar}
              fill={colour[end]}
            />
            <line x1={mark} x2={mark} y1={y + 21} y2={y + 39} stroke="var(--text-primary)" strokeWidth={2.5} />
          </g>
        );
      })}
    </svg>
  );
}

const CHART = { width: 460, height: 344, left: 48, right: 446, top: 34, base: 290 };
/** The losses drawn, percent, and where the words of each line stand. */
const LINES = [
  { loss: 0, y: 68, width: 3 },
  { loss: 5, y: 102, width: 2.5 },
  { loss: 10, y: 222, width: 2 },
] as const;

/** The sensors found before they go off over the number of splitters: without a loss, with 5 and with 10 percent. */
export function EfficiencyChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const words = (key: string, o?: Record<string, string>) => t(`experiments.bombtest.trick_chart.${key}`, o);
  const n = (value: number) => formatNumber(value, 0, locale);
  const x = (splitters: number) => CHART.left + (splitters / SPLITTERS[1]) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.base - share * (CHART.base - CHART.top);
  const lines = useMemo(
    () =>
      LINES.map(({ loss }) =>
        Array.from({ length: SPLITTERS[1] - SPLITTERS[0] + 1 }, (_, k) => {
          const splitters = SPLITTERS[0] + k;
          return { splitters, share: figures({ way: "sensor", splitters, loss_pct: loss }).efficiency ?? 0 };
        }),
      ),
    [],
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.bombtest.view_efficiency")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={8} y={18} fontSize={14} className="fill-current">
        {words("share")}
      </text>
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {[0, 0.5, 1].map((share) => (
        <text key={share} x={CHART.left - 8} y={y(share) + 5} fontSize={14} textAnchor="end" className="fill-current">
          {n(100 * share)}
        </text>
      ))}
      {[2, 10, 20, 30, 40, 50].map((splitters) => (
        <g key={splitters}>
          <line x1={x(splitters)} x2={x(splitters)} y1={CHART.base} y2={CHART.base + 6} stroke="currentColor" />
          <text x={x(splitters)} y={CHART.base + 22} fontSize={14} textAnchor="middle" className="fill-current">
            {n(splitters)}
          </text>
        </g>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 10}
        fontSize={14}
        textAnchor="middle"
        className="fill-current"
      >
        {words("splitters")}
      </text>
      <line x1={CHART.left} x2={CHART.right} y1={y(0.5)} y2={y(0.5)} stroke="currentColor" strokeDasharray="5 5" />
      <text x={86} y={y(0.5) + 18} fontSize={14} className="fill-current">
        {words("half")}
      </text>
      {LINES.map(({ loss, y: at, width }, line) => (
        <g key={loss}>
          <polyline
            points={lines[line]
              .map(({ splitters, share }) => `${x(splitters).toFixed(1)},${y(share).toFixed(1)}`)
              .join(" ")}
            fill="none"
            stroke={hue(line === 0 ? LIGHT_HUE : line === 1 ? GLASS_HUE : ALARM_HUE)}
            strokeWidth={width}
          />
          <text x={CHART.right} y={at} fontSize={14} textAnchor="end" className="fill-current">
            {loss === 0 ? words("lossless") : words("loss", { loss: n(loss) })}
          </text>
        </g>
      ))}
    </svg>
  );
}
