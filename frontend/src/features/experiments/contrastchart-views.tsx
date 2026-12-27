/**
 * The drawings of the page "The hill everyone sees differently": `ChartView`, `HillsChart`.
 *
 * Apart from `contrastchart-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `contrastchart-sections.tsx` the text below it. The picture is
 * drawn in its own greys in either appearance, and no word stands on it: a letter would hide the
 * faint stripes one is looking for.
 */

import { useMemo, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries, svgPoint } from "@eifi1/ui-kit";
import { log10Value, logAxis, logX } from "@eifi1/ui-kit/chart";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { bothHills, levelAt, outline, placeOf, type Setup, type Who } from "./simulate/contrastchart";
import { uniforms } from "./simulate/galton";
import { STAGE, VIEW_FRAME } from "./stage";
import { bmpUrl } from "./tiles-views";

/** The picture above, the stripes a degree written under it. */
const VIEW = { width: 560, height: 324, picture: 290, tick: 298, words: 317 } as const;
/** The picture's own points: eight to the finest wave, more than most screens draw it wide. */
const POINTS = { across: 1024, up: 530 } as const;
/** The doublings of a stripe a degree that are written, and how near the picture's edge the last may stand. */
const DOUBLINGS = Array.from({ length: 16 }, (_, i) => i - 6);
const CLEAR = 26;
const HUES: Record<Who, number> = { drawn: 0, measured: 3 };

const xOf = (across: number) => across * VIEW.width;
const yOf = (up: number) => (1 - up) * VIEW.picture;
const share = (v: number) => Math.min(1, Math.max(0, v));

/**
 * The stripes. A screen has 256 greys and the faintest stripes need less than one step, so each point
 * takes the grey above or below at random, as often as its light asks: an eye averages the points. The
 * draw is always the same one.
 */
function drawStripes(): string {
  const { across, up } = POINTS;
  const draws = uniforms(1964, across * up);
  return bmpUrl(across, up, (i, j) =>
    Math.min(255, Math.floor(levelAt((i + 0.5) / across, 1 - (j + 0.5) / up) + draws[j * across + i])),
  );
}

/** How many pairs of stripes fill a degree along the picture's foot: it moves with the distance. */
function Degrees({ setup }: { setup: Setup }) {
  const locale = useLocale();
  const ticks = DOUBLINGS.map((d) => ({ rate: 2 ** d, x: xOf(placeOf(setup, 2 ** d)) }));
  return (
    <g className="fill-current" fontSize={16} textAnchor="middle">
      {ticks
        .filter(({ x }) => x >= CLEAR && x <= VIEW.width - CLEAR)
        .map(({ rate, x }) => (
          <g key={rate}>
            <line x1={x} x2={x} y1={VIEW.picture} y2={VIEW.tick} stroke="currentColor" strokeWidth={1.5} />
            <text x={x} y={VIEW.words}>
              {formatSig(rate, locale, 3)}
            </text>
          </g>
        ))}
    </g>
  );
}

/** The visitor's mark, a ring in black and white, so it is seen on every grey. */
function Mark({ setup }: { setup: Setup }) {
  const at = { cx: xOf(setup.across), cy: yOf(setup.up), r: 9, fill: "none" };
  return (
    <>
      <circle {...at} stroke="#ffffff" strokeWidth={5} />
      <circle {...at} stroke="#000000" strokeWidth={2} />
    </>
  );
}

/** The chart; on it one of the two hills, and with `onMark` the visitor's mark, set by a click. */
export function ChartView({
  setup,
  hill,
  onMark,
}: {
  setup: Setup;
  hill: Who | null;
  onMark?: (across: number, up: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const url = useMemo(() => drawStripes(), []);
  const line = hill
    ? outline(setup, hill)
        .map(([across, up], i) => `${i === 0 ? "M" : "L"}${xOf(across).toFixed(1)},${yOf(up).toFixed(1)}`)
        .join(" ")
    : null;
  const click = (event: MouseEvent<SVGSVGElement>) => {
    const p = svgPoint(event.currentTarget, event.clientX, event.clientY);
    if (p && p[1] <= VIEW.picture) onMark?.(share(p[0] / VIEW.width), share(1 - p[1] / VIEW.picture));
  };
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.contrastchart.view")}
      onClick={onMark ? click : undefined}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none ${onMark ? "cursor-crosshair" : ""}`}
    >
      <image href={url} width={VIEW.width} height={VIEW.picture} preserveAspectRatio="none" />
      {line && hill && (
        <>
          <path d={line} fill="none" stroke="#ffffff" strokeOpacity={0.7} strokeWidth={6} />
          <path d={line} fill="none" stroke={hue(HUES[hill])} strokeWidth={3} />
        </>
      )}
      {onMark && <Mark setup={setup} />}
      <Degrees setup={setup} />
    </svg>
  );
}

/** Both hills over the stripes a degree, on two logarithmic axes; below sensitivity 1 nothing is seen. */
export function HillsChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.contrastchart.chart.${key}`);
  const rows = useMemo(() => {
    const seen = (sensitivity: number) => (sensitivity >= 1 ? log10Value(sensitivity) : undefined);
    return bothHills().map(([f, drawn, measured]) => ({
      f: log10Value(f),
      drawn: seen(drawn),
      measured: seen(measured),
    }));
  }, []);
  const series = (["drawn", "measured"] as const).map((who) => ({ key: who, label: c(who), color: hue(HUES[who]) }));
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[logAxis({ id: "y", title: c("sensitivity"), locale, domain: [0, 3] })]}
        x={logX({ key: "f", title: c("rate"), locale })}
        valueFormat={(v) => formatSig(10 ** v, locale, 2)}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}
