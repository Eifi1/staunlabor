/**
 * The text and the charts around the ferrofluid's dish: `GrowthChart` (how
 * fast each wavelength grows at the reader's field), `FerrofluidNumbers`,
 * `FerrofluidModel`, `FerrofluidComputed`, `FerrofluidTrick` (the band of
 * growing wavelengths against the field).
 *
 * Apart from `ferrofluid-page.tsx`, as every page since the size limits
 * (Marcel, 2026-12-11): the page holds the state and the play,
 * `ferrofluid-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import {
  FIELD_MAX_MT,
  FLUIDS,
  WATER_DENSITY_KG_M3,
  WATER_TENSION_N_M,
  band,
  fastest,
  growthPerS,
  pullPa,
  slowestRippleM,
  type Dish,
  type FerrofluidFigures,
} from "./simulate/ferrofluid";

/** The growth chart's wavelengths, mm, and how many. */
const SHORTEST_MM = 2;
const LONGEST_MM = 40;
const ROWS = 200;
/** The trick's fields, every this many mT. */
const TRICK_STEP_MT = 0.2;

const mmOf = (k: number) => ((2 * Math.PI) / k) * 1000;

/** How fast each wavelength grows at the dish's field, with the fluid's
 *  viscosity and without; the onset's wavelength and the fastest marked. */
export function GrowthChart({ dish, f }: { dish: Dish; f: FerrofluidFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const g = (key: string) => t(`experiments.ferrofluid.growth.${key}`);
  const rows = useMemo(() => {
    const fluid = FLUIDS[dish.fluid];
    const pull = pullPa(fluid, dish.field_mt / 1000);
    return Array.from({ length: ROWS + 1 }, (_, i) => {
      const mm = SHORTEST_MM + ((LONGEST_MM - SHORTEST_MM) * i) / ROWS;
      const k = (2 * Math.PI) / (mm / 1000);
      return { mm, viscous: growthPerS(fluid, pull, k), ideal: growthPerS(fluid, pull, k, false) };
    });
  }, [dish]);
  const series = [
    { key: "viscous", label: g("viscous"), color: hue(0) },
    { key: "ideal", label: g("ideal"), color: hue(4), dashed: true },
  ];
  const markers =
    f.fastest_mm === null ? [] : [{ x: f.fastest_mm, y: f.rate_per_s, label: g("fastest"), tone: "brand" as const }];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${g("rate")} (1/s)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{ key: "mm", title: `${g("wavelength")} (mm)`, format: (v) => formatNumber(v, 0, locale) }}
        references={[{ axis: "x", value: f.wavelength_mm, label: "λ_c" }]}
        markers={markers}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

/** The fluid's figures: when it spikes, how far apart, and at the dish's field. */
export function FerrofluidNumbers({ f, held }: { f: FerrofluidFigures; held: boolean }) {
  const { t } = useTranslation();
  const n = (key: string) => t(`experiments.ferrofluid.numbers.${key}`);
  const water = 1000 * slowestRippleM(WATER_DENSITY_KG_M3, WATER_TENSION_N_M);
  return (
    <WidgetCard title={n("title")} hint={n("hint")}>
      <Figures
        title={n("when")}
        tiles={[
          { key: "onset", label: n("onset"), value: f.onset_mt, digits: 2, unit: "mT", held: !held },
          { key: "line", label: n("line"), value: f.line_onset_mt, digits: 1, unit: "mT", held: !held },
          { key: "measured", label: n("measured"), value: f.measured_mt, digits: 1, unit: "mT", held: !held },
          { key: "critical", label: n("critical"), value: f.critical_ka_m, digits: 2, unit: "kA/m" },
        ]}
      />
      <Figures
        title={n("where")}
        tiles={[
          { key: "wavelength", label: n("wavelength"), value: f.wavelength_mm, digits: 2, unit: "mm", held: !held },
          { key: "spacing", label: n("spacing"), value: f.spike_mm, digits: 1, unit: "mm", held: !held },
          { key: "capillary", label: n("capillary"), value: f.capillary_mm, digits: 2, unit: "mm" },
          { key: "water", label: n("water"), value: water, digits: 1, unit: "mm" },
        ]}
      />
      <Figures
        title={n("now")}
        tiles={[
          { key: "inside", label: n("inside"), value: f.inside_ka_m, digits: 2, unit: "kA/m" },
          { key: "magnetisation", label: n("magnetisation"), value: f.magnetisation_ka_m, digits: 2, unit: "kA/m" },
          { key: "ratio", label: n("ratio"), value: f.ratio, digits: 3, unit: "" },
          { key: "pull", label: n("pull"), value: 100 * f.pull_share, digits: 0, unit: "%" },
          { key: "shortest", label: n("shortest"), value: f.band_mm?.[0] ?? null, digits: 1, unit: "mm" },
          { key: "longest", label: n("longest"), value: f.band_mm?.[1] ?? null, digits: 1, unit: "mm" },
          { key: "rate", label: n("rate"), value: f.rate_per_s, digits: 1, unit: "1/s" },
          { key: "ideal", label: n("ideal"), value: f.ideal_rate_per_s, digits: 1, unit: "1/s" },
        ]}
      />
    </WidgetCard>
  );
}

export function FerrofluidModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.ferrofluid.model.${key}`);
  const s = (key: string) => t(`experiments.ferrofluid.symbols.${key}`);
  const fluid = [
    { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
    { tex: "g", meaning: s("g"), unit: "m/s²" },
    { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "N/m" },
  ];
  return (
    <>
      <p>{m("intro")}</p>
      <p>{m("ripple")}</p>
      <Equation
        tex={String.raw`\rho\,\omega^2 = \rho g k + \sigma k^3 - C k^2, \qquad C = \frac{\mu_0 M^2\, r_0}{1 + r_0}`}
        reads={m("dispersion")}
        symbols={[
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          ...fluid,
          { tex: "C", meaning: s("C"), unit: "Pa" },
          { tex: String.raw`\mu_0`, meaning: s("mu0"), unit: "N/A²" },
          { tex: "M", meaning: s("M"), unit: "A/m" },
          { tex: "r_0", meaning: s("r0"), unit: "1" },
        ]}
      />
      <p>{m("onset")}</p>
      <Equation
        tex={String.raw`M_c^2 = \frac{2}{\mu_0}\left(1 + \frac{1}{r_0}\right)\sqrt{\rho g \sigma}, \qquad \lambda_c = 2\pi\sqrt{\frac{\sigma}{\rho g}}`}
        reads={m("critical")}
        symbols={[
          { tex: "M_c", meaning: s("Mc"), unit: "A/m" },
          { tex: String.raw`\lambda_c`, meaning: s("lambda_c"), unit: "m" },
          ...fluid,
        ]}
      />
      <p>{m("curve")}</p>
      <Equation
        tex={String.raw`M = M_S\left(\coth \gamma H - \frac{1}{\gamma H}\right), \quad \gamma = \frac{3\chi_0}{M_S}, \quad B = \mu_0 (H + M), \quad r_0 = \frac{\sqrt{\mu_c\,\mu_t}}{\mu_0}`}
        reads={m("law")}
        symbols={[
          { tex: "M_S", meaning: s("MS"), unit: "A/m" },
          { tex: String.raw`\chi_0`, meaning: s("chi0"), unit: "1" },
          { tex: "H", meaning: s("H"), unit: "A/m" },
          { tex: "B", meaning: s("B"), unit: "T" },
          { tex: String.raw`\mu_c, \mu_t`, meaning: s("mu_ct"), unit: "N/A²" },
        ]}
      />
      <p>{m("measured")}</p>
      <p>{m("hexagons")}</p>
      <Equation
        tex={String.raw`a = \frac{2\lambda}{\sqrt{3}}`}
        reads={m("distance")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
        ]}
      />
    </>
  );
}

export function FerrofluidComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.ferrofluid.computed.${key}`);
  const s = (key: string) => t(`experiments.ferrofluid.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("viscous")}</p>
      <Equation
        tex={String.raw`\left(1 + \frac{s}{2\nu k^2}\right)^2 + \frac{\rho g k + \sigma k^3 - C k^2}{4 \rho \nu^2 k^4} = \sqrt{1 + \frac{s}{\nu k^2}}`}
        reads={c("lange")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "1/s" },
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "m²/s" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: "C", meaning: s("C"), unit: "Pa" },
        ]}
      />
      <p>{c("fastest")}</p>
      <p>{c("slowed")}</p>
      <p>{c("drawing")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The wavelengths that grow against the field for the reader's fluid: the
 *  band opens at the onset round λ_c, and the fastest shortens past it. */
export function FerrofluidTrick({ dish }: { dish: Dish }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const k = (key: string) => t(`experiments.ferrofluid.sweet.${key}`);
  const rows = useMemo(() => {
    const fluid = FLUIDS[dish.fluid];
    return Array.from({ length: Math.round(FIELD_MAX_MT / TRICK_STEP_MT) + 1 }, (_, i) => {
      const mt = i * TRICK_STEP_MT;
      const pull = pullPa(fluid, mt / 1000);
      const edges = band(fluid, pull);
      const top = fastest(fluid, pull);
      return {
        mt,
        shortest: edges === null ? null : mmOf(edges[1]),
        longest: edges === null ? null : mmOf(edges[0]),
        fastest: top === null ? null : mmOf(top[0]),
      };
    });
  }, [dish.fluid]);
  const series = [
    { key: "longest", label: k("longest"), color: hue(1), dashed: true },
    { key: "fastest", label: k("fastest"), color: hue(0) },
    { key: "shortest", label: k("shortest"), color: hue(4), dashed: true },
  ];
  return (
    <>
      <p>{k("magnet")}</p>
      <p>{k("water")}</p>
      <p>{k("stronger")}</p>
      <p className="text-sm text-secondary">{k("chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: `${k("wavelength")} (mm)`, format: (v) => formatNumber(v, 0, locale) }]}
        x={{ key: "mt", title: `${k("field")} (mT)`, format: (v) => formatNumber(v, 0, locale) }}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}
