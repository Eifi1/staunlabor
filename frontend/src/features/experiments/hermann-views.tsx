/**
 * The drawings of the sparkling grid's page: `GridView`, `FilteredView`,
 * `ProfileChart`, `DarkeningChart`.
 *
 * Apart from `hermann-page.tsx` from the first line, as every page since the
 * size limits (Marcel, 2026-12-11): the page holds the state and the play,
 * `hermann-sections.tsx` the text below it, and this file the drawings. Each
 * view's own comment says what it shows.
 *
 * The grid is drawn in its own black and white in either appearance, as it
 * hangs: the illusion is the drawing itself, so nothing is drawn over it.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { DISC_LINES, DISC_RATIO, PICTURE, amplitude, period, type Grid } from "./simulate/hermann";
import { STAGE, VIEW_FRAME } from "./stage";
import { bmpUrl, srgb } from "./tiles-views";

/** The grid's view: this many degrees across and up, the crossing read in its
 *  middle, and units a degree in the drawing. */
const VIEW_DEG = { width: 12, height: 9 } as const;
const UNIT = 40;
const VIEW = { width: VIEW_DEG.width * UNIT, height: VIEW_DEG.height * UNIT } as const;
/** The filtered picture's pixels a degree. */
const PIXELS_PER_DEG = 20;
/** The filtered picture drawn white at this much and above, black at its negative. */
const SHADE = 0.6;
/** A wavy line's edge drawn as this many straight pieces a period. */
const WAVE_PIECES = 32;
const RESPONSE_HUE = 0;
const DARKENING_HUE = 2;

const sx = (x: number) => (x + VIEW_DEG.width / 2) * UNIT;
const sy = (y: number) => (VIEW_DEG.height / 2 - y) * UNIT;

/** The lines' middles that cross the view one way: every period from the middle. */
function middles(p: number, half: number): number[] {
  const n = Math.ceil(half / p) + 1;
  return Array.from({ length: 2 * n + 1 }, (_, i) => (i - n) * p);
}

/** One wavy line's outline, as the engine's raster has it: its middle swung by
 *  `A·sin(κt)`, its half width across the line `w/2`, so `(w/2)·√(1 + s²)`
 *  along the axis, `s` the middle's slope. `up` swings it sideways (an up
 *  line, its middle at `c − A·sin(κy)`), else up and down. */
function wavyOutline(c: number, grid: Grid, up: boolean, span: number): string {
  const p = period(grid);
  const a = amplitude(grid);
  const k = (2 * Math.PI) / p;
  const steps = Math.ceil((2 * span * WAVE_PIECES) / p);
  const ts = Array.from({ length: steps + 1 }, (_, i) => -span + (2 * span * i) / steps);
  const side = (sign: number) =>
    ts.map((t) => {
      const swing = up ? -a * Math.sin(k * t) : a * Math.sin(k * t);
      const slope = a * k * Math.cos(k * t);
      const off = c + swing + (sign * grid.line_deg * Math.sqrt(1 + slope * slope)) / 2;
      return up ? `${sx(off).toFixed(2)},${sy(t).toFixed(2)}` : `${sx(t).toFixed(2)},${sy(off).toFixed(2)}`;
    });
  return [...side(-1), ...side(1).reverse()].join(" ");
}

/**
 * The grid as it hangs: black squares, white lines between them (grey under
 * white discs at the crossings, the scintillating grid), straight or wavy, a
 * crossing in the middle. Nothing is marked on it: the spots are the reader's.
 */
export function GridView({ grid }: { grid: Grid }) {
  const { t } = useTranslation();
  const p = period(grid);
  const w = grid.line_deg;
  const ink = grid.discs ? `rgb(${srgb(DISC_LINES)} ${srgb(DISC_LINES)} ${srgb(DISC_LINES)})` : "#fff";
  const xs = middles(p, VIEW_DEG.width / 2);
  const ys = middles(p, VIEW_DEG.height / 2);
  const reach = VIEW_DEG.width / 2 + p;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.hermann.view_grid")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <rect x={0} y={0} width={VIEW.width} height={VIEW.height} fill="#000" />
      {grid.wavy ? (
        <g fill={ink}>
          {xs.map((c) => (
            <polygon key={`u${c}`} points={wavyOutline(c, grid, true, reach)} />
          ))}
          {ys.map((c) => (
            <polygon key={`a${c}`} points={wavyOutline(c, grid, false, reach)} />
          ))}
        </g>
      ) : (
        <g fill={ink}>
          {xs.map((c) => (
            <rect key={`u${c}`} x={sx(c - w / 2)} y={0} width={w * UNIT} height={VIEW.height} />
          ))}
          {ys.map((c) => (
            <rect key={`a${c}`} x={0} y={sy(c + w / 2)} width={VIEW.width} height={w * UNIT} />
          ))}
        </g>
      )}
      {grid.discs && (
        <g fill="#fff">
          {xs.flatMap((x) =>
            ys.map((y) => <circle key={`${x},${y}`} cx={sx(x)} cy={sy(y)} r={(DISC_RATIO * w * UNIT) / 2} />),
          )}
        </g>
      )}
    </svg>
  );
}

/** The period's picture read anywhere: bilinear between its points, wrapped. */
function sample(values: number[][], p: number, x: number, y: number): number {
  const at = (v: number) => {
    const u = (((v + p / 2) % p) + p) % p;
    return (u / p) * PICTURE - 0.5;
  };
  const fx = at(x);
  const fy = at(y);
  const i0 = Math.floor(fx);
  const j0 = Math.floor(fy);
  const tx = fx - i0;
  const ty = fy - j0;
  const v = (i: number, j: number) => values[(j + PICTURE) % PICTURE][(i + PICTURE) % PICTURE];
  const low = v(i0, j0) * (1 - tx) + v(i0 + 1, j0) * tx;
  const high = v(i0, j0 + 1) * (1 - tx) + v(i0 + 1, j0 + 1) * tx;
  return low * (1 - ty) + high * ty;
}

/**
 * The grid as the eye's first cells pass it on, a field as large as the
 * slider's distance from the gaze asks everywhere: bright where the picture
 * is lighter than its surround, dark where darker, grey where even. The
 * crossings' grey spots are the filter's.
 */
export function FilteredView({ grid, values }: { grid: Grid; values: number[][] }) {
  const { t } = useTranslation();
  const image = useMemo(() => {
    const p = period(grid);
    const width = VIEW_DEG.width * PIXELS_PER_DEG;
    const height = VIEW_DEG.height * PIXELS_PER_DEG;
    return bmpUrl(width, height, (i, j) => {
      const x = -VIEW_DEG.width / 2 + (i + 0.5) / PIXELS_PER_DEG;
      const y = VIEW_DEG.height / 2 - (j + 0.5) / PIXELS_PER_DEG;
      const shade = 0.5 + sample(values, p, x, y) / (2 * SHADE);
      return Math.round(255 * Math.min(1, Math.max(0, shade)));
    });
  }, [grid, values]);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.hermann.view_filtered")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <image href={image} x={0} y={0} width={VIEW.width} height={VIEW.height} preserveAspectRatio="none" />
    </svg>
  );
}

/** The filtered picture along a line through crossings, two periods; the crossings marked. */
export function ProfileChart({ xs, values, p }: { xs: number[]; values: number[]; p: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = xs.map((x, i) => ({ x, response: values[i] }));
  return (
    <SeriesChart
      rows={rows}
      series={[{ key: "response", label: t("experiments.hermann.chart.response"), color: hue(RESPONSE_HUE) }]}
      axes={[{ id: "y", title: t("experiments.hermann.chart.response"), format: (v) => formatNumber(v, 2, locale) }]}
      x={{
        key: "x",
        title: `${t("experiments.hermann.chart.place")} (°)`,
        format: (v) => formatNumber(v, 1, locale),
      }}
      references={[-p, 0, p].map((x) => ({
        key: `c${x}`,
        axis: "x" as const,
        value: x,
        label: t("experiments.hermann.chart.crossing"),
      }))}
    />
  );
}

/** The darkening at a crossing against the distance from the gaze; the reader's marked. */
export function DarkeningChart({
  eccentricities,
  darkenings,
  now,
}: {
  eccentricities: number[];
  darkenings: number[];
  now: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = eccentricities.map((e, i) => ({ e, darkening: darkenings[i] }));
  return (
    <SeriesChart
      rows={rows}
      series={[{ key: "darkening", label: t("experiments.hermann.sweet.darkening"), color: hue(DARKENING_HUE) }]}
      axes={[
        {
          id: "y",
          title: t("experiments.hermann.sweet.darkening"),
          format: (v) => formatNumber(v, 2, locale),
          includeZero: true,
        },
      ]}
      x={{
        key: "e",
        title: `${t("experiments.hermann.sweet.eccentricity_axis")} (°)`,
        format: (v) => formatNumber(v, 0, locale),
      }}
      references={[{ key: "now", axis: "x", value: now, label: t("experiments.hermann.sweet.now") }]}
    />
  );
}
