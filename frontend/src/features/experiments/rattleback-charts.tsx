/**
 * The charts of the rattleback's page: `SpinChart`, the spin and the rocking's
 * share of the energy since the push, as the twin runs; `TrickChart`, the
 * page's stone spun at its first spin either way, the full model against
 * Garcia & Hubbard's hyperbolic tangent.
 *
 * Apart from `rattleback-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11).
 */

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { G } from "./simulate/constants";
import { START_SPIN, ghSpinRadS, run, spun, timeUnitS, type Stone } from "./simulate/rattleback";

/** One sample of the twin: the time since the push, the spin in turns a second, the rocking's share in %. */
export interface Row {
  t: number;
  spin: number;
  rocking: number;
}

const SPIN_HUE = 0;
const ROCK_HUE = 4;
const WRONG_HUE = 4;
const RIGHT_HUE = 2;
/** The trick's runs: this many time units, sampled every `EVERY`. */
const TRICK_UNITS = 1000;
const EVERY = 4;

/** The axis' half-height: the next tenth of a turn a second above the fastest spin. */
const reach = (values: number[]) => Math.max(0.1, Math.ceil(Math.max(...values.map(Math.abs)) * 10 + 1e-9) / 10);

/** The spin and the rocking's share since the push; the moment it turned back marked. */
export function SpinChart({ rows, backS }: { rows: readonly Row[]; backS: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.rattleback.chart.${key}`);
  const top = reach(rows.map((r) => r.spin));
  return (
    <div className="mt-4 space-y-2">
      <p className="text-sm text-secondary">{c("hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "spin", label: c("spin"), color: hue(SPIN_HUE), curve: "linear" },
          { key: "rocking", label: c("rocking"), color: hue(ROCK_HUE), dashed: true, curve: "linear", axis: "share" },
        ]}
        axes={[
          {
            id: "y",
            title: `${c("spin")} (${t("experiments.rattleback.play.turns_unit")})`,
            domain: [-top, top],
            format: (v) => formatNumber(v, 1, locale),
          },
          {
            id: "share",
            title: `${c("rocking")} (%)`,
            orientation: "right",
            domain: [0, 100],
            format: (v) => formatNumber(v, 0, locale),
          },
        ]}
        x={{ key: "t", title: `${c("time")} (s)`, format: (v) => formatNumber(v, 1, locale) }}
        valueFormat={(v) => formatNumber(v, 2, locale)}
        references={backS === null ? [] : [{ axis: "x", value: backS, label: c("back") }]}
        animationMs={0}
      />
    </div>
  );
}

interface TrickRow {
  t: number;
  wrong: number;
  wrong_gh: number;
  right: number;
  right_gh: number;
}

/** The page's stone spun at its first spin each way, a thousand time units. */
function trickRows(stone: Stone): TrickRow[] {
  const unit = timeUnitS(stone);
  const n = START_SPIN * Math.sqrt(G / stone.height_m);
  const [wrong, right] = [spun(stone, n), spun(stone, -n)];
  const [a, b] = [wrong, right].map((start) => run(stone, start, TRICK_UNITS * unit, EVERY * unit));
  const hz = (w: number) => w / (2 * Math.PI);
  return a.times_s.map((time, k) => ({
    t: time,
    wrong: a.spins_hz[k],
    wrong_gh: hz(ghSpinRadS(stone, wrong, time)),
    right: b.spins_hz[k],
    right_gh: hz(ghSpinRadS(stone, right, time)),
  }));
}

/** The spin over time either way, the full model solid, Garcia & Hubbard's dashed.
 *  Some 50 000 steps each way: worked out once the page stands, not in its first paint. */
export function TrickChart({ stone }: { stone: Stone }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [rows, setRows] = useState<TrickRow[] | null>(null);
  useEffect(() => {
    const id = window.setTimeout(() => setRows(trickRows(stone)), 0);
    return () => window.clearTimeout(id);
  }, [stone]);
  const c = (key: string) => t(`experiments.rattleback.trick.${key}`);
  if (!rows) return <LoadingState className="py-6" label={t("common.loading")} />;
  return (
    <SeriesChart
      rows={rows}
      series={[
        { key: "wrong", label: c("wrong"), color: hue(WRONG_HUE), curve: "linear" },
        { key: "wrong_gh", label: c("wrong_gh"), color: hue(WRONG_HUE), dashed: true, curve: "linear" },
        { key: "right", label: c("right"), color: hue(RIGHT_HUE), curve: "linear" },
        { key: "right_gh", label: c("right_gh"), color: hue(RIGHT_HUE), dashed: true, curve: "linear" },
      ]}
      axes={[
        {
          id: "y",
          title: `${c("spin")} (${t("experiments.rattleback.play.turns_unit")})`,
          format: (v) => formatNumber(v, 1, locale),
        },
      ]}
      x={{ key: "t", title: `${c("time")} (s)`, format: (v) => formatNumber(v, 0, locale) }}
      valueFormat={(v) => formatNumber(v, 3, locale)}
      animationMs={0}
      aria-label={t("experiments.rattleback.view_trick")}
    />
  );
}
