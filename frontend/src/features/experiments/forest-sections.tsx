/**
 * The text below the forest fire's play: `ForestModel`, `ForestComputed`, `ForestTrick`.
 *
 * Apart from `forest-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `forest-views.tsx` the
 * drawing.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { Figures } from "@/shared/ui/widget";
import { FIRE_HUE } from "./forest-views";
import { type Lattice, SWEEP_FORESTS, SWEEP_SIZE, THRESHOLDS, crossingChance, sweep } from "./simulate/forest";

/** The sweep's densities: 30 % to 90 % in steps of two. */
const SWEEP_DENSITIES = Array.from({ length: 31 }, (_, k) => Math.round(30 + 2 * k) / 100);
/** The steps' colour in the sweep; the burnt share takes the fire's. */
const STEPS_HUE = 2;

export function ForestModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.forest.symbols.${key}`);
  const p = { tex: "p", meaning: s("p"), unit: "1" };
  const size = { tex: "L", meaning: s("L"), unit: "1" };
  return (
    <>
      <p>{t("experiments.forest.model.intro")}</p>
      <Equation
        tex={String.raw`P(\text{tree}) = p, \qquad \langle N \rangle = p\,L^2`}
        reads={t("experiments.forest.model.planted")}
        symbols={[p, { tex: String.raw`\langle N \rangle`, meaning: s("N"), unit: "1" }, size]}
      />
      <p>{t("experiments.forest.model.by_hand")}</p>
      <Equation
        tex={String.raw`P_{2 \times 2} = 1 - (1 - p^2)^2 = 2p^2 - p^4`}
        reads={t("experiments.forest.model.two")}
        symbols={[{ tex: String.raw`P_{2 \times 2}`, meaning: s("P2"), unit: "1" }, p]}
      />
      <p>{t("experiments.forest.model.threshold")}</p>
      <Equation
        tex={String.raw`p_c^{\square} = 0.592746\ldots, \qquad p_c^{\triangle} = \tfrac{1}{2}`}
        reads={t("experiments.forest.model.pc")}
        symbols={[
          { tex: String.raw`p_c^{\square}`, meaning: s("pc_square"), unit: "1" },
          { tex: String.raw`p_c^{\triangle}`, meaning: s("pc_triangle"), unit: "1" },
        ]}
      />
      <p>{t("experiments.forest.model.finite")}</p>
      <Equation
        tex={String.raw`w_L \propto L^{-1/\nu} = L^{-3/4}, \qquad \frac{w_{2L}}{w_L} = 2^{-3/4} \approx 0.59`}
        reads={t("experiments.forest.model.width")}
        symbols={[
          { tex: "w_L", meaning: s("w"), unit: "1" },
          size,
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "1" },
        ]}
      />
      <p>{t("experiments.forest.model.cardy")}</p>
    </>
  );
}

export function ForestComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.forest.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\text{tree}_i \iff u_i < p`}
        reads={c("tree")}
        symbols={[
          { tex: "u_i", meaning: c("ui"), unit: "1" },
          { tex: "p", meaning: c("p"), unit: "1" },
          { tex: "i", meaning: c("i"), unit: "1" },
        ]}
      />
      <p>{c("fire")}</p>
      <Equation
        tex={String.raw`t_i = 0 \;\; (i \in E), \qquad t_i = 1 + \min_{j \in N(i)} t_j \;\; (i \notin E)`}
        reads={c("step")}
        symbols={[
          { tex: "t_i", meaning: c("ti"), unit: c("steps") },
          { tex: "E", meaning: c("E"), unit: "1" },
          { tex: "N(i)", meaning: c("Ni"), unit: "1" },
        ]}
      />
      <p>{c("own")}</p>
      <Equation
        tex={String.raw`p^*_k = \min_{C} \max_{i \in C} u_i, \qquad R_L(p) = \frac{\#\{k : p^*_k < p\}}{N}`}
        reads={c("share")}
        symbols={[
          { tex: String.raw`p^*_k`, meaning: c("pstar"), unit: "1" },
          { tex: "C", meaning: c("C"), unit: "1" },
          { tex: "R_L(p)", meaning: c("R"), unit: "1" },
          { tex: "N", meaning: c("N"), unit: "1" },
        ]}
      />
      <p>{c("random")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The fire's mean steps and burnt share against the density, fifty forests
 *  of 32 × 32 at each, on the grid as set. */
function SweepChart({ lattice, seed }: { lattice: Lattice; seed: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => {
    const swept = sweep(SWEEP_SIZE, lattice, SWEEP_DENSITIES, SWEEP_FORESTS, seed);
    return SWEEP_DENSITIES.map((p, k) => ({ x: 100 * p, steps: swept.steps[k], burnt: 100 * swept.shares[k] }));
  }, [lattice, seed]);
  const series = [
    { key: "steps", label: t("experiments.forest.sweet.steps"), color: hue(STEPS_HUE), axis: "steps" },
    { key: "burnt", label: t("experiments.forest.sweet.burnt"), color: hue(FIRE_HUE), axis: "burnt", dashed: true },
  ];
  return (
    <>
      <p className="text-sm text-secondary">
        {t("experiments.forest.sweet.chart_hint", { size: SWEEP_SIZE, forests: SWEEP_FORESTS })}
      </p>
      <SeriesChart
        rows={rows}
        series={series}
        references={[{ axis: "x", value: 100 * THRESHOLDS[lattice], label: "p_c" }]}
        axes={[
          { id: "steps", title: t("experiments.forest.sweet.steps"), format: (v) => formatNumber(v, 0, locale) },
          {
            id: "burnt",
            title: t("experiments.forest.sweet.burnt"),
            orientation: "right",
            domain: [0, 100],
            format: (v) => formatNumber(v, 0, locale),
          },
        ]}
        x={{ key: "x", title: t("experiments.forest.density_axis"), format: (v) => formatNumber(v, 0, locale) }}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

/** The trick: a forest's own threshold, the Hex board's one half, the small
 *  forests counted exactly at the density as set, and the fire's length
 *  against the density. The sweep's forests are the exhibit's seed's. */
export function ForestTrick({ lattice, density, seed }: { lattice: Lattice; density: number; seed: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <>
      <p>{t("experiments.forest.sweet.own")}</p>
      <p>{t("experiments.forest.sweet.hex")}</p>
      <Equation
        tex={String.raw`P_L(p) + P_L(1 - p) = 1 \;\Longrightarrow\; P_L\!\left(\tfrac{1}{2}\right) = \tfrac{1}{2}`}
        reads={t("experiments.forest.sweet.hex_reads")}
        symbols={[
          { tex: "P_L(p)", meaning: t("experiments.forest.symbols.PL"), unit: "1" },
          { tex: "p", meaning: t("experiments.forest.symbols.p"), unit: "1" },
          { tex: "L", meaning: t("experiments.forest.symbols.L"), unit: "1" },
        ]}
      />
      <p>{t("experiments.forest.sweet.small")}</p>
      <Figures
        title={t("experiments.forest.sweet.small_title", { density: formatNumber(100 * density, 1, locale) })}
        tiles={[2, 3, 4].map((size) => ({
          key: `exact${size}`,
          label: t("experiments.forest.sweet.exact", { size }),
          value: 100 * crossingChance(size, lattice, density),
          digits: 1,
        }))}
      />
      <p>{t("experiments.forest.sweet.longest")}</p>
      <SweepChart lattice={lattice} seed={seed} />
    </>
  );
}
