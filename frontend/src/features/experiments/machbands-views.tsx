/**
 * The drawings of the page "Stripes nobody drew": `StripesView`, `BandChart`.
 *
 * Apart from `machbands-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `machbands-sections.tsx` the text below it, and this file the
 * drawings. The picture is drawn in its own greys in either appearance, and no word or line stands
 * on it: an edge drawn there would be one more thing for the eye to react to.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { byRamp, HIGH, levelOf, lightAt, LOW, profile, type Picture } from "./simulate/machbands";
import { STAGE, VIEW_FRAME } from "./stage";
import { bmpUrl } from "./tiles-views";

/** The picture above, the meter's curve below it, both as wide as the drawing. */
const VIEW = { width: 560, height: 326, picture: 176, top: 196, bottom: 318 } as const;
/** What the curves' axis runs over: the readings at the sliders' ends stay within it. */
const AXIS = { lowest: -0.23, highest: 1.03 } as const;
/** The picture's columns, more than a drawing is wide on most screens. */
const COLUMNS = 1000;
/** How far the sheet reaches beyond the ramp, of the picture's width. */
const OVERLAP = 0.03;
const SUBTRACTION_HUE = 0;
const EVENED_HUE = 3;

/** Which calculation's curve stands beside the light's. */
export type Shown = "light" | "subtraction" | "evened";

const yOf = (light: number) =>
  VIEW.bottom - ((light - AXIS.lowest) / (AXIS.highest - AXIS.lowest)) * (VIEW.bottom - VIEW.top);

const path = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, v], i) => `${i === 0 ? "M" : "L"}${(x * VIEW.width).toFixed(1)},${yOf(v).toFixed(2)}`).join(" ");

/** The light itself, a light and a dark area with the ramp between, one row of greys drawn tall. */
function Greys({ ramp }: { ramp: number }) {
  const url = useMemo(() => bmpUrl(COLUMNS, 1, (i) => levelOf(lightAt(ramp, (i + 0.5) / COLUMNS))), [ramp]);
  return <image href={url} width={VIEW.width} height={VIEW.picture} preserveAspectRatio="none" />;
}

/** The two even areas' light, each written where the curves are far from its line. */
function Levels() {
  const locale = useLocale();
  const percent = (light: number) => `${formatNumber(100 * light, 0, locale)} %`;
  return (
    <>
      {[LOW, HIGH].map((light) => (
        <line
          key={light}
          x2={VIEW.width}
          y1={yOf(light)}
          y2={yOf(light)}
          stroke="currentColor"
          strokeOpacity={0.5}
          strokeDasharray="2 4"
        />
      ))}
      <g className="fill-current" fontSize={16}>
        <text x={8} y={yOf(HIGH) - 6}>
          {percent(HIGH)}
        </text>
        <text x={VIEW.width - 8} y={yOf(LOW) + 18} textAnchor="end">
          {percent(LOW)}
        </text>
      </g>
    </>
  );
}

/**
 * The picture, and under it the light along it with the meter's place, a mark that points up at the
 * picture without touching it, and one calculation's reading. `covered`: a sheet of one grey lies
 * over the ramp.
 */
export function StripesView({
  picture,
  place,
  shown,
  covered,
}: {
  picture: Picture;
  place: number | null;
  shown: Shown;
  covered: boolean;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const rows = useMemo(() => profile(picture), [picture]);
  const column = shown === "evened" ? 3 : 2;
  const half = picture.ramp / 2 + OVERLAP;
  const sheet = levelOf((LOW + HIGH) / 2);
  const x = place === null ? null : place * VIEW.width;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t(`experiments.machbands.${covered ? "view_covered" : "view"}`)}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <Greys ramp={picture.ramp} />
      {covered && (
        <rect
          x={(0.5 - half) * VIEW.width}
          width={2 * half * VIEW.width}
          height={VIEW.picture}
          fill={`rgb(${sheet} ${sheet} ${sheet})`}
        />
      )}
      <Levels />
      {x !== null && (
        <>
          <path d={`M${x},${VIEW.picture + 5} l-7,11 h14 z`} className="fill-current" />
          <line
            x1={x}
            x2={x}
            y1={VIEW.top - 4}
            y2={VIEW.bottom}
            stroke="currentColor"
            strokeOpacity={0.7}
            strokeWidth={1.5}
          />
        </>
      )}
      <path d={path(rows.map((r) => [r[0], r[1]]))} fill="none" stroke="currentColor" strokeWidth={2} />
      {shown !== "light" && (
        <path
          d={path(rows.map((r) => [r[0], r[column]]))}
          fill="none"
          stroke={hue(shown === "evened" ? EVENED_HUE : SUBTRACTION_HUE)}
          strokeWidth={2.5}
        />
      )}
    </svg>
  );
}

/** How high each calculation draws the bright band, by the ramp's width; at the left end a hard edge. */
export function BandChart({ picture }: { picture: Picture }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.machbands.chart.${key}`);
  const rows = byRamp(picture).map(([ramp, subtraction, evened]) => ({
    ramp: 100 * ramp,
    subtraction: 100 * subtraction,
    evened: 100 * evened,
  }));
  const series = [
    { key: "subtraction", label: c("subtraction"), color: hue(SUBTRACTION_HUE) },
    { key: "evened", label: c("evened"), color: hue(EVENED_HUE) },
  ];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: c("band"), format: (v) => formatNumber(v, 0, locale), includeZero: true }]}
        x={{ key: "ramp", title: c("ramp"), format: (v) => formatNumber(v, 0, locale) }}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}
