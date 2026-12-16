/**
 * The inverted pendulum's play card's figures and charts: `CartPoleFigures`
 * (the angles, the cart, the verdict for the sliders' setting, the closed
 * loop's largest eigenvalue and, once tried, the limits), `MotionChart` (the
 * angles and the cart against time) and `LimitsMap` (the sample rate against
 * the latency, where each chain holds).
 *
 * Apart from `cartpole-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11). Every number is the port's (`simulate/cartpole*.ts`), held to
 * the engine by `simulate.test.ts`, or the engine's stored map from the defaults.
 */

import { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { logX } from "@eifi1/ui-kit/chart";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { Figures, type Tile } from "@/shared/ui/widget";
import type { CartPoleExhibitRequest } from "@/shared/types/experiments";
import { HeldAnswer, type Held } from "./held";
import { delay, design, largestEigenvalue, wrapped, type Chain, type Controller } from "./simulate/cartpole";
import { holds, leastRateHz, mostLatencyS, type Twin } from "./simulate/cartpole-run";
import { TO_DEG } from "./simulate/python";

/** The links' hues, first to third, and the cart's. */
export const LINK_HUES = [2, 4, 0] as const;
const CART_HUE = 1;

/** A row of the motion chart: the time, s, the angles from upright, °, and the cart, cm. */
export interface MotionRow {
  t: number;
  a1: number;
  a2?: number;
  a3?: number;
  x: number;
}

/** What the twin is doing, in the play's words. */
function statusOf(twin: Twin): string {
  if (twin.failed) return twin.failed;
  if (twin.mode === "energy" || twin.mode === "track") return "swinging";
  return twin.mode === "off" ? "off" : "holding";
}

/** Beside the cart: what it does, the angles and its place now, the verdict
 *  and the largest eigenvalue for the sliders' setting, and, once tried, the
 *  least rate and the most latency for these links. */
export function CartPoleFigures({
  chain,
  ctrl,
  y,
  twin,
  held,
}: {
  chain: Chain;
  /** The sliders' setting, settled. */
  ctrl: Controller;
  y: readonly number[];
  twin: Twin;
  held?: Held;
}) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.cartpole.figures.${key}`);
  const verdict = useMemo(
    () => ({ holds: holds(chain, ctrl), size: largestEigenvalue(design(chain, ctrl)) }),
    [chain, ctrl],
  );
  const shown = held?.shown ?? true;
  const limits = useMemo(
    () => (shown ? { rate: leastRateHz(chain), latency: mostLatencyS(chain, ctrl.rate_hz) } : null),
    [shown, chain, ctrl],
  );
  const angles: Tile[] = Array.from({ length: chain.links }, (_, k) => ({
    key: `angle${k + 1}`,
    label: t("experiments.cartpole.figures.angle", { n: k + 1 }),
    value: wrapped(y[1 + k]) * TO_DEG,
    digits: 1,
    unit: "°",
  }));
  const tiles: Tile[] = [
    ...angles,
    { key: "cart", label: f("cart"), value: 100 * y[0], digits: 1, unit: "cm" },
    { key: "samples", label: f("samples"), value: delay(ctrl), digits: 0, unit: "" },
    { key: "eigen", label: f("eigen"), value: verdict.size, digits: 4, unit: "" },
    { key: "least", label: f("least"), value: limits?.rate, digits: 1, unit: "Hz", held: !shown },
    {
      key: "most",
      label: f("most"),
      value: limits?.latency === null || limits === null ? null : 1000 * limits.latency,
      digits: 0,
      unit: "ms",
      held: !shown,
    },
  ];
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {t(`experiments.cartpole.status.${statusOf(twin)}`)}
      </p>
      <p className="text-sm text-secondary">{t(`experiments.cartpole.verdict.${verdict.holds ? "holds" : "falls"}`)}</p>
      <Figures tiles={tiles} />
      {held && !held.shown && <HeldAnswer held={held}>{null}</HeldAnswer>}
    </>
  );
}

/** The angles from upright and the cart's place against time, the last ten seconds. */
export const MotionChart = memo(function MotionChart({ rows, links }: { rows: MotionRow[]; links: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.cartpole.motion.${key}`);
  const series = [
    ...LINK_HUES.slice(0, links).map((h, k) => ({
      key: `a${k + 1}`,
      label: t("experiments.cartpole.motion.angle", { n: k + 1 }),
      color: hue(h),
      axis: "angle",
    })),
    { key: "x", label: c("cart"), color: hue(CART_HUE), axis: "cart", dashed: true },
  ];
  return (
    <figure className="space-y-2">
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          { id: "angle", title: `${c("angles")} (°)`, orientation: "left", format: (v) => formatNumber(v, 0, locale) },
          { id: "cart", title: `${c("cart")} (cm)`, orientation: "right", format: (v) => formatNumber(v, 0, locale) },
        ]}
        x={{ key: "t", title: `${c("time")} (s)`, format: (v) => formatNumber(v, 0, locale) }}
        valueFormat={(v) => formatNumber(v, 1, locale)}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
      <figcaption className="text-center text-caption text-muted">{c("caption")}</figcaption>
    </figure>
  );
});

interface MapRow {
  x: number;
  one?: number;
  two?: number;
  three?: number;
}

const KEYS = ["one", "two", "three"] as const;

/** The stored map as rows: the rate's logarithm and each chain's most latency, ms. */
function mapRows(data: CartPoleExhibitRequest): MapRow[] {
  const rates = [...new Set(data.limits.map((l) => l.rate_hz))].sort((p, q) => p - q);
  return rates.map((rate) => {
    const row: MapRow = { x: Math.log10(rate) };
    for (const limit of data.limits) {
      if (limit.rate_hz === rate && limit.latency_s !== null) row[KEYS[limit.links - 1]] = 1000 * limit.latency_s;
    }
    return row;
  });
}

/** The sample rate against the latency: where one, two and three links hold
 *  the nudge, shaded up to the most latency each holds, and the sliders' setting. */
export const LimitsMap = memo(function LimitsMap({ data, ctrl }: { data: CartPoleExhibitRequest; ctrl: Controller }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.cartpole.map.${key}`);
  const rows = useMemo(() => mapRows(data), [data]);
  const series = KEYS.map((key, k) => ({
    key,
    label: t(`experiments.cartpole.links.${k + 1}`),
    color: hue(LINK_HUES[k]),
    type: "area" as const,
    fillOpacity: 0.22,
    curve: "linear" as const,
  }));
  return (
    <figure className="space-y-2">
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${c("latency")} (ms)`,
            domain: [0, 200],
            format: (v) => formatNumber(v, 0, locale),
          },
        ]}
        x={logX({ key: "x", title: `${c("rate")} (Hz)`, locale })}
        valueFormat={(v) => `${formatNumber(v, 0, locale)} ms`}
        markers={[{ x: Math.log10(ctrl.rate_hz), y: 1000 * ctrl.latency_s, label: c("here") }]}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
      <figcaption className="text-center text-caption text-muted">{c("caption")}</figcaption>
    </figure>
  );
});
